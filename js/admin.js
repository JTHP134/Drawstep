/* admin.js: the admin panel. Staff manage products and art; admins also manage accounts and see the log.
   The server checks every permission again, so hiding a button here is only for convenience. */
(function () {
    "use strict";

    var GAMES = {
        ygo: "Yu-Gi-Oh!",
        cfv: "Cardfight!! Vanguard",
        sve: "Shadowverse: Evolve",
        ws: "Weiss Schwarz"
    };
    var TYPES = {
        single: "Single card",
        pack: "Booster pack",
        box: "Booster box"
    };
    var RARITIES = ["Common", "Uncommon", "Rare", "Mythic"];
    var LOW_STOCK = 5;

    var csrf = "",
        me = null,
        myId = 0,
        isAdmin = false;
    var products = [],
        users = [],
        resetTarget = 0,
        toastTimer = null;

    /* ---------- Helpers ---------- */
    function $(id) {
        return document.getElementById(id);
    }
    function money(n) {
        return n.toLocaleString("en-US", {
            style: "currency",
            currency: "USD"
        });
    }

    // Builds an element safely: text always goes in as text, never as HTML.
    function h(tag, props, kids) {
        var el = document.createElement(tag);
        Object.keys(props || {}).forEach(function (k) {
            var v = props[k];
            if (k === "text") {
                el.textContent = v;
            } else if (k.indexOf("on") === 0) {
                el.addEventListener(k.slice(2), v);
            } else if (v === true) {
                el.setAttribute(k, "");
            } else if (v !== false && v != null) {
                el.setAttribute(k, v);
            }
        });
        (kids || []).forEach(function (c) {
            el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
        });
        return el;
    }
    function options(select, map, first) {
        select.textContent = "";
        if (first) {
            select.appendChild(
                h("option", {
                    value: "",
                    text: first
                })
            );
        }
        (Array.isArray(map)
            ? map.map(function (v) {
                  return [v, v];
              })
            : Object.keys(map).map(function (k) {
                  return [k, map[k]];
              })
        ).forEach(function (p) {
            select.appendChild(
                h("option", {
                    value: p[0],
                    text: p[1]
                })
            );
        });
    }

    function toast(text, kind) {
        var t = $("toast");
        t.textContent = text;
        t.className = "msg " + (kind || "ok");
        t.hidden = !text;
        clearTimeout(toastTimer);
        if (text) {
            toastTimer = setTimeout(function () {
                t.hidden = true;
            }, 6000);
        }
    }

    // Calls the server. Rejects with an Error that carries .fields when the server says what is wrong.
    function call(url, opts) {
        opts = opts || {};
        opts.credentials = "same-origin";
        opts.headers = Object.assign({ "X-CSRF-Token": csrf }, opts.headers || {});
        return fetch(url, opts).then(function (r) {
            return r.json().then(
                function (d) {
                    if (r.status === 401) {
                        location.replace("login.html");
                    }
                    if (!d.ok) {
                        var e = new Error(d.error || "Something went wrong.");
                        e.fields = d.fields || {};
                        throw e;
                    }
                    return d;
                },
                function () {
                    throw new Error(
                        "The server sent an unexpected reply. Check that Apache and MySQL are running."
                    );
                }
            );
        });
    }
    function post(url, data) {
        return call(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
    }
    function uploadArt(id, file) {
        var fd = new FormData();
        fd.append("id", id);
        fd.append("image", file);
        return call("api/admin/product_image.php", {
            method: "POST",
            body: fd
        });
    }
    function fail(err) {
        toast(err.message, "error");
    }

    /* ---------- Forms ---------- */
    function clearErrors(form) {
        Array.prototype.forEach.call(form.querySelectorAll("[data-for]"), function (p) {
            p.textContent = "";
        });
        Array.prototype.forEach.call(form.elements, function (el) {
            el.removeAttribute("aria-invalid");
        });
        var m = form.querySelector("[data-msg]");
        if (m) {
            m.hidden = true;
        }
    }
    function showErrors(form, err) {
        var m = form.querySelector("[data-msg]");
        m.textContent = err.message;
        m.className = "msg error";
        m.hidden = false;
        Object.keys(err.fields || {}).forEach(function (k) {
            var p = form.querySelector('[data-for="' + k + '"]');
            if (p) {
                p.textContent = err.fields[k];
            }
            if (form.elements[k]) {
                form.elements[k].setAttribute("aria-invalid", "true");
            }
        });
    }
    // Runs `work` when the form is submitted, with the button disabled meanwhile.
    function onSubmit(form, work) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            clearErrors(form);
            var b = form.querySelector("button[type=submit]");
            b.disabled = true;
            Promise.resolve()
                .then(work)
                .catch(function (err) {
                    showErrors(form, err);
                })
                .then(function () {
                    b.disabled = false;
                });
        });
    }

    /* ---------- Tabs ---------- */
    function showTab(name) {
        Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function (b) {
            b.setAttribute("aria-selected", b.getAttribute("data-tab") === name ? "true" : "false");
        });
        ["products", "staff", "messages", "log", "account"].forEach(function (t) {
            $("tab-" + t).hidden = t !== name;
        });
        if (name === "staff") {
            loadUsers();
        }
        if (name === "messages") {
            loadMessages();
        }
        if (name === "log") {
            loadLog();
        }
    }

    /* ---------- Products ---------- */
    function loadProducts() {
        return call("api/admin/products.php")
            .then(function (d) {
                products = d.products;
                renderProducts();
            })
            .catch(fail);
    }

    function renderStats() {
        var visible = products.filter(function (p) {
            return p.active;
        });
        var low = products.filter(function (p) {
            return p.stock > 0 && p.stock <= LOW_STOCK;
        }).length;
        var out = products.filter(function (p) {
            return p.stock === 0;
        }).length;
        var data = [
            ["Products", products.length, ""],
            ["Visible in shop", visible.length, ""],
            ["Hidden", products.length - visible.length, ""],
            ["Low stock (" + LOW_STOCK + " or fewer)", low, low ? "warn" : ""],
            ["Out of stock", out, out ? "warn" : ""]
        ];
        var box = $("stats");
        box.textContent = "";
        data.forEach(function (s) {
            box.appendChild(
                h("div", { class: "stat " + s[2] }, [
                    h("b", { text: String(s[1]) }),
                    h("span", { text: s[0] })
                ])
            );
        });
    }

    function thumb(p) {
        return p.image
            ? h("img", {
                  class: "thumb",
                  src: "uploads/products/" + p.image,
                  alt: p.name + " art"
              })
            : h("div", {
                  class: "thumb none",
                  text: "No art"
              });
    }

    function stockCell(p) {
        var cls = p.stock === 0 ? "out" : p.stock <= LOW_STOCK ? "low" : "";
        return h("td", {}, [
            String(p.stock) + " ",
            cls
                ? h("span", {
                      class: "pill " + cls,
                      text: p.stock === 0 ? "Out" : "Low"
                  })
                : ""
        ]);
    }

    function renderProducts() {
        renderStats();
        var q = $("fq").value.trim().toLowerCase(),
            g = $("fg").value,
            t = $("ft").value;
        var list = products.filter(function (p) {
            return (
                (!g || p.game === g) &&
                (!t || p.type === t) &&
                (!q || (p.name + " " + p.set).toLowerCase().indexOf(q) !== -1)
            );
        });
        var body = $("pBody");
        body.textContent = "";
        if (!list.length) {
            body.appendChild(
                h("tr", {}, [
                    h("td", {
                        colspan: "7",
                        text: "No products match. Try clearing the filters or add a product."
                    })
                ])
            );
            return;
        }
        list.forEach(function (p) {
            var acts = [
                h("button", {
                    type: "button",
                    text: "Edit",
                    onclick: function () {
                        openProduct(p);
                    }
                }),
                h("button", {
                    type: "button",
                    text: p.image ? "Change art" : "Add art",
                    onclick: function () {
                        pickArt(p);
                    }
                })
            ];
            if (p.image) {
                acts.push(
                    h("button", {
                        type: "button",
                        text: "Remove art",
                        onclick: function () {
                            removeArt(p);
                        }
                    })
                );
            }
            if (isAdmin) {
                acts.push(
                    h("button", {
                        type: "button",
                        class: "danger",
                        text: "Delete",
                        onclick: function () {
                            deleteProduct(p);
                        }
                    })
                );
            }
            body.appendChild(
                h("tr", { class: p.active ? "" : "hidden-row" }, [
                    h("td", {}, [thumb(p)]),
                    h("td", {}, [
                        h("strong", { text: p.name }),
                        h("small", {
                            text: "No. " + p.id + ", " + p.set + (p.rarity ? ", " + p.rarity : "")
                        })
                    ]),
                    h("td", { text: GAMES[p.game] + ", " + TYPES[p.type] }),
                    h("td", { text: money(p.price) }),
                    stockCell(p),
                    h("td", {}, [
                        h("span", {
                            class: "pill " + (p.active ? "on" : ""),
                            text: p.active ? "Visible" : "Hidden"
                        })
                    ]),
                    h("td", { class: "acts" }, acts)
                ])
            );
        });
    }

    function pickArt(p) {
        var input = h("input", {
            type: "file",
            accept: "image/jpeg,image/png,image/webp"
        });
        input.addEventListener("change", function () {
            if (!input.files[0]) {
                return;
            }
            uploadArt(p.id, input.files[0])
                .then(function () {
                    toast("Art updated for " + p.name + ".", "ok");
                    return loadProducts();
                })
                .catch(fail);
        });
        input.click();
    }
    function removeArt(p) {
        if (
            !window.confirm(
                "Remove the art from " +
                    p.name +
                    "? The shop will show the default card design instead."
            )
        ) {
            return;
        }
        var fd = new FormData();
        fd.append("id", p.id);
        fd.append("remove", "1");
        call("api/admin/product_image.php", {
            method: "POST",
            body: fd
        })
            .then(function () {
                toast("Art removed from " + p.name + ".", "ok");
                return loadProducts();
            })
            .catch(fail);
    }
    function deleteProduct(p) {
        if (
            !window.confirm(
                "Permanently delete " +
                    p.name +
                    '? This cannot be undone. To keep it, use Edit and untick "Show this product in the shop" instead.'
            )
        ) {
            return;
        }
        post("api/admin/product_delete.php", { id: p.id })
            .then(function () {
                toast(p.name + " was deleted.", "ok");
                return loadProducts();
            })
            .catch(fail);
    }

    /* ---------- Assign art from a folder ---------- */
    var ArtMatch = window.ArtMatch;
    var ART_MAX_FILES = 300;
    var artFiles = []; // the File objects chosen in the folder picker
    var artPlan = null; // what ArtMatch.plan decided for them
    var artUrls = []; // preview picture addresses, released when the window closes
    var artBusy = false;

    // status -> [pill style, label]
    var ART_STATUS = {
        ready: ["on", "Will be assigned"],
        replace: ["on", "Will replace current art"],
        skip: ["", "Skipped: already has art"],
        duplicate: ["warn", "Skipped: two pictures match"],
        ambiguous: ["warn", "Skipped: unclear which product"],
        none: ["out", "No matching product"],
        invalid: ["out", "Cannot use this file"]
    };

    function releaseArtUrls() {
        artUrls.forEach(function (url) {
            URL.revokeObjectURL(url);
        });
        artUrls = [];
    }

    function setArtBusy(busy) {
        artBusy = busy;
        $("a-folder").disabled = busy;
        $("a-replace").disabled = busy;
        $("aClose").disabled = busy;
        $("aAssign").disabled = busy || !artPlan || !artPlan.counts.assignable;
    }

    function openArtDialog() {
        artFiles = [];
        artPlan = null;
        $("a-folder").value = "";
        $("a-replace").checked = false;
        setArtBusy(false);
        renderArtPlan();
        $("aDialog").showModal();
    }

    function readArtFolder() {
        artFiles = Array.prototype.slice.call($("a-folder").files);
        computeArtPlan();
    }

    function computeArtPlan() {
        artPlan = null;
        if (artFiles.length > ART_MAX_FILES) {
            renderArtPlan(
                "This folder has " +
                    artFiles.length +
                    " files. Choose a folder with at most " +
                    ART_MAX_FILES +
                    ", or split it into parts."
            );
            return;
        }
        if (artFiles.length) {
            var entries = artFiles.map(function (f) {
                return {
                    path: f.webkitRelativePath || f.name,
                    name: f.name,
                    size: f.size
                };
            });
            artPlan = ArtMatch.plan(entries, products, $("a-replace").checked);
        }
        renderArtPlan();
    }

    function setArtPill(row, style, text) {
        row.pill.className = "pill " + style;
        row.pill.textContent = text;
    }

    // Draws the preview table and the summary line. `problem` shows an error instead.
    function renderArtPlan(problem) {
        releaseArtUrls();
        var body = $("aBody");
        var summary = $("a-summary");
        body.textContent = "";
        if (problem || !artPlan) {
            summary.textContent = problem || "";
            summary.className = "msg error";
            summary.hidden = !problem;
            setArtBusy(artBusy);
            $("aAssign").textContent = "Assign art";
            return;
        }

        var c = artPlan.counts;
        var parts = [c.assignable + " ready to assign"];
        [
            ["skip", "already have art"],
            ["duplicate", "have two matching pictures"],
            ["ambiguous", "unclear"],
            ["none", "match no product"],
            ["invalid", "cannot be used"]
        ].forEach(function (p) {
            if (c[p[0]]) {
                parts.push(c[p[0]] + " " + p[1]);
            }
        });
        summary.textContent = c.total + " pictures found: " + parts.join(", ") + ".";
        summary.className = "msg " + (c.assignable ? "ok" : "error");
        summary.hidden = false;

        if (!c.total) {
            summary.textContent = "No pictures were found in that folder.";
        }

        artPlan.rows.forEach(function (row) {
            var file = artFiles[row.index];
            var status = ART_STATUS[row.status];
            var preview = h("div", {
                class: "thumb none",
                text: "No preview"
            });
            if (row.status !== "invalid") {
                var url = URL.createObjectURL(file);
                artUrls.push(url);
                preview = h("img", {
                    class: "thumb",
                    src: url,
                    alt: ""
                });
            }
            var product = h("td", { text: "None" });
            if (row.product) {
                product = h("td", {}, [
                    h("strong", { text: row.product.name }),
                    h("small", {
                        text:
                            row.product.set +
                            ", " +
                            GAMES[row.product.game] +
                            ", " +
                            TYPES[row.product.type]
                    })
                ]);
            } else if (row.candidates.length) {
                product = h("td", {
                    text:
                        "Could be: " +
                        row.candidates
                            .map(function (p) {
                                return p.name + " (" + GAMES[p.game] + ", " + p.set + ")";
                            })
                            .join("; ")
                });
            }
            row.pill = h("span", {
                class: "pill " + status[0],
                text: status[1]
            });
            body.appendChild(
                h("tr", {}, [
                    h("td", {}, [preview]),
                    h("td", { text: row.path }),
                    product,
                    h("td", {}, [row.pill, h("small", { text: row.note })])
                ])
            );
        });

        setArtBusy(false);
        var n = c.assignable;
        $("aAssign").textContent = n
            ? "Assign " + n + (n === 1 ? " picture" : " pictures")
            : "Assign art";
    }

    // Uploads the matched pictures one at a time with the same secure endpoint as a single upload.
    function assignArt() {
        if (!artPlan || artBusy) {
            return;
        }
        var todo = artPlan.rows.filter(function (r) {
            return r.status === "ready" || r.status === "replace";
        });
        if (!todo.length) {
            return;
        }
        setArtBusy(true);
        var done = 0;
        var failed = 0;
        var chain = Promise.resolve();
        todo.forEach(function (row, i) {
            chain = chain.then(function () {
                setArtPill(row, "", "Uploading " + (i + 1) + " of " + todo.length + "...");
                return uploadArt(row.product.id, artFiles[row.index]).then(
                    function () {
                        done += 1;
                        setArtPill(row, "on", "Assigned");
                    },
                    function (err) {
                        failed += 1;
                        setArtPill(row, "out", "Failed: " + err.message);
                    }
                );
            });
        });
        chain
            .then(function () {
                var text =
                    "Art assigned to " +
                    done +
                    " " +
                    (done === 1 ? "product" : "products") +
                    (failed ? ". " + failed + " failed, see the Result column." : ".");
                $("a-summary").textContent = text;
                $("a-summary").className = "msg " + (failed ? "error" : "ok");
                toast(text, failed ? "error" : "ok");
                return loadProducts();
            })
            .then(function () {
                artBusy = false;
                $("a-folder").disabled = false;
                $("a-replace").disabled = false;
                $("aClose").disabled = false;
                $("aAssign").disabled = true; // choose a folder again to assign more
            });
    }

    /* ---------- Product form (add and edit) ---------- */
    var pForm = $("pForm");
    function syncRarity() {
        var single = pForm.elements.type.value === "single";
        pForm.elements.rarity.disabled = !single;
        if (!single) {
            pForm.elements.rarity.value = "";
        }
    }
    function openProduct(p) {
        clearErrors(pForm);
        pForm.reset();
        pForm.dataset.id = p ? p.id : "";
        $("pTitle").textContent = p ? "Edit " + p.name : "Add product";
        pForm.elements.name.value = p ? p.name : "";
        pForm.elements.set.value = p ? p.set : "";
        pForm.elements.game.value = p ? p.game : "ygo";
        pForm.elements.type.value = p ? p.type : "single";
        pForm.elements.rarity.value = p && p.rarity ? p.rarity : "Common";
        pForm.elements.price.value = p ? p.price.toFixed(2) : "";
        pForm.elements.stock.value = p ? p.stock : "";
        pForm.elements.popularity.value = p ? p.popularity : 50;
        pForm.elements.active.checked = p ? p.active : true;
        $("p-image").parentNode.querySelector("label").textContent =
            p && p.image ? "Replace art (optional)" : "Art (optional)";
        syncRarity();
        $("pDialog").showModal();
    }
    onSubmit(pForm, function () {
        var f = pForm.elements,
            file = f.image.files[0];
        return post("api/admin/product_save.php", {
            id: pForm.dataset.id || 0,
            name: f.name.value,
            set: f.set.value,
            game: f.game.value,
            type: f.type.value,
            rarity: f.rarity.value,
            price: f.price.value,
            stock: f.stock.value,
            popularity: f.popularity.value,
            active: f.active.checked
        })
            .then(function (d) {
                return file
                    ? uploadArt(d.id, file).then(function () {
                          return d;
                      })
                    : d;
            })
            .then(function () {
                $("pDialog").close();
                toast("Saved " + f.name.value + ".", "ok");
                return loadProducts();
            });
    });

    /* ---------- Staff and accounts (admin only) ---------- */
    function loadUsers() {
        return call("api/admin/users.php")
            .then(function (d) {
                users = d.users;
                myId = d.me;
                renderUsers();
            })
            .catch(fail);
    }
    function renderUsers() {
        var filter = $("uf").value,
            body = $("uBody");
        body.textContent = "";
        users
            .filter(function (u) {
                return filter === "all" || u.role === filter;
            })
            .forEach(function (u) {
                var self = u.id === myId;
                var role = h("select", {
                    "aria-label": "Role for " + u.username,
                    disabled: self,
                    onchange: function () {
                        post("api/admin/user_update.php", {
                            id: u.id,
                            role: role.value
                        })
                            .then(function () {
                                toast(u.username + " is now " + role.value + ".", "ok");
                                return loadUsers();
                            })
                            .catch(function (e) {
                                fail(e);
                                loadUsers();
                            });
                    }
                });
                options(role, {
                    customer: "Customer",
                    employee: "Employee",
                    admin: "Admin"
                });
                role.value = u.role;
                body.appendChild(
                    h("tr", { class: u.active ? "" : "hidden-row" }, [
                        h("td", {}, [
                            h("strong", { text: u.username }),
                            self ? h("small", { text: "You" }) : ""
                        ]),
                        h("td", { text: u.email }),
                        h("td", {}, [role]),
                        h("td", {}, [
                            h("span", {
                                class: "pill " + (u.active ? "on" : ""),
                                text: u.active ? "Active" : "Deactivated"
                            })
                        ]),
                        h("td", { class: "acts" }, [
                            h("button", {
                                type: "button",
                                text: u.active ? "Deactivate" : "Reactivate",
                                disabled: self,
                                onclick: function () {
                                    post("api/admin/user_update.php", {
                                        id: u.id,
                                        active: !u.active
                                    })
                                        .then(function () {
                                            toast(
                                                u.username +
                                                    (u.active
                                                        ? " was deactivated."
                                                        : " was reactivated."),
                                                "ok"
                                            );
                                            return loadUsers();
                                        })
                                        .catch(fail);
                                }
                            }),
                            h("button", {
                                type: "button",
                                text: "Reset password",
                                disabled: self,
                                onclick: function () {
                                    resetTarget = u.id;
                                    clearErrors($("rForm"));
                                    $("rForm").reset();
                                    $("rWho").textContent =
                                        "Set a new password for " + u.username + ".";
                                    $("rDialog").showModal();
                                }
                            })
                        ])
                    ])
                );
            });
    }
    onSubmit($("staffForm"), function () {
        var f = $("staffForm").elements;
        return post("api/admin/user_create.php", {
            username: f.username.value,
            email: f.email.value,
            password: f.password.value,
            role: f.role.value
        }).then(function () {
            toast(
                "Account created for " +
                    f.username.value +
                    ". Tell them to change the temporary password.",
                "ok"
            );
            $("staffForm").reset();
            return loadUsers();
        });
    });
    onSubmit($("rForm"), function () {
        return post("api/admin/user_update.php", {
            id: resetTarget,
            new_password: $("rForm").elements.new_password.value
        }).then(function () {
            $("rDialog").close();
            toast("Password reset.", "ok");
        });
    });

    var TOPIC_LABELS = {
        order: "Order or delivery",
        product: "Product or condition",
        trade: "Selling or trading",
        other: "Something else"
    };

    // Messages sent from the Contact page. Text is always shown as text, never as HTML.
    function loadMessages() {
        return call("api/admin/messages.php")
            .then(function (d) {
                var body = $("mBody");
                body.textContent = "";
                d.messages.forEach(function (m) {
                    body.appendChild(
                        h("tr", {}, [
                            h("td", { text: m.created_at }),
                            h("td", {}, [
                                h("strong", { text: m.name }),
                                h("small", { text: m.email + (m.username ? " (account: " + m.username + ")" : "") })
                            ]),
                            h("td", { text: TOPIC_LABELS[m.topic] || m.topic }),
                            h("td", { class: "msg-text", text: m.message })
                        ])
                    );
                });
                if (!d.messages.length) {
                    body.appendChild(h("tr", {}, [h("td", { colspan: "4", text: "No messages yet." })]));
                }
            })
            .catch(fail);
    }

    function loadLog() {
        return call("api/admin/log.php")
            .then(function (d) {
                var body = $("lBody");
                body.textContent = "";
                d.log.forEach(function (e) {
                    var label = e.action.replace(/_/g, " ");
                    body.appendChild(
                        h("tr", {}, [
                            h("td", { text: e.created_at }),
                            h("td", { text: e.username || "(deleted account)" }),
                            h("td", { text: label.charAt(0).toUpperCase() + label.slice(1) }),
                            h("td", { text: e.detail })
                        ])
                    );
                });
                if (!d.log.length) {
                    body.appendChild(
                        h("tr", {}, [
                            h("td", {
                                colspan: "4",
                                text: "Nothing has been logged yet."
                            })
                        ])
                    );
                }
            })
            .catch(fail);
    }

    onSubmit($("pwForm"), function () {
        var f = $("pwForm").elements;
        return post("api/change_password.php", {
            current: f.current.value,
            password: f.password.value,
            confirm: f.confirm.value
        }).then(function () {
            toast("Your password was changed.", "ok");
            $("pwForm").reset();
        });
    });

    /* ---------- Start ---------- */
    function start(user) {
        me = user;
        isAdmin = user.role === "admin";
        $("roleBadge").textContent = isAdmin ? "Admin" : "Employee";
        Array.prototype.forEach.call(document.querySelectorAll(".admin-only"), function (el) {
            el.hidden = !isAdmin;
        });
        options($("fg"), GAMES, "All games");
        options($("ft"), TYPES, "All types");
        options(pForm.elements.game, GAMES);
        options(pForm.elements.type, TYPES);
        options(pForm.elements.rarity, RARITIES);

        Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function (b) {
            b.addEventListener("click", function () {
                showTab(b.getAttribute("data-tab"));
            });
        });
        ["fq", "fg", "ft"].forEach(function (id) {
            $(id).addEventListener("input", renderProducts);
        });
        $("uf").addEventListener("change", renderUsers);
        $("addProduct").addEventListener("click", function () {
            openProduct(null);
        });
        $("bulkArt").addEventListener("click", openArtDialog);
        $("a-folder").addEventListener("change", readArtFolder);
        $("a-replace").addEventListener("change", computeArtPlan);
        $("aAssign").addEventListener("click", assignArt);
        $("aClose").addEventListener("click", function () {
            $("aDialog").close();
        });
        $("aDialog").addEventListener("cancel", function (e) {
            if (artBusy) {
                e.preventDefault(); // do not close in the middle of uploading
            }
        });
        $("aDialog").addEventListener("close", releaseArtUrls);
        pForm.elements.type.addEventListener("change", syncRarity);
        Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (b) {
            b.addEventListener("click", function () {
                b.closest("dialog").close();
            });
        });
        $("logout").addEventListener("click", function () {
            post("api/logout.php", {})
                .then(function () {
                    location.href = "index.html";
                })
                .catch(fail);
        });
        loadProducts();
    }

    function denied(text) {
        var main = $("adminMain");
        main.textContent = "";
        main.appendChild(h("h1", { text: "Admin panel" }));
        main.appendChild(
            h("p", {
                class: "msg error",
                text: text
            })
        );
        main.appendChild(
            h("p", {}, [
                h("a", {
                    href: "index.html",
                    text: "Back to the shop"
                })
            ])
        );
    }

    fetch("api/me.php", { credentials: "same-origin" })
        .then(function (r) {
            return r.json();
        })
        .then(function (d) {
            csrf = d.csrf;
            if (!d.user) {
                location.replace("login.html");
                return;
            }
            if (d.user.role !== "admin" && d.user.role !== "employee") {
                denied("Your account does not have access to the admin panel.");
                return;
            }
            start(d.user);
        })
        .catch(function () {
            denied(
                "Could not reach the server. Open this page through XAMPP (http://localhost/drawstep/admin.html) and start Apache and MySQL."
            );
        });
})();
