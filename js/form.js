/* form.js: shared form behaviour. Shows errors next to fields, checks fields as the person types,
   and sends the data to the server with the CSRF token. Used by the login, register, contact and profile pages. */
(function () {
    "use strict";

    var SERVER_HELP =
        "Something went wrong. Open this page through XAMPP (http://localhost/drawstep/), " +
        "start Apache and MySQL, and import sql/schema.sql.";
    var sessionPromise = null;

    function readJson(response) {
        return response.json().then(
            function (data) {
                return {
                    status: response.status,
                    data: data
                };
            },
            function () {
                throw new Error(SERVER_HELP);
            }
        );
    }

    // Who is logged in, plus the CSRF token. Asked once per page.
    function session() {
        if (!sessionPromise) {
            sessionPromise = fetch("api/me.php", { credentials: "same-origin" })
                .then(readJson)
                .then(function (res) {
                    return res.data;
                });
        }
        return sessionPromise;
    }

    function request(url, options) {
        return fetch(url, options)
            .then(readJson)
            .then(function (res) {
                if (!res.data.ok) {
                    var err = new Error(res.data.error || "Something went wrong.");
                    err.fields = res.data.fields || {};
                    err.status = res.status;
                    throw err;
                }
                return res.data;
            })
            .catch(function (err) {
                if (err.fields) {
                    throw err;
                }
                throw new Error(SERVER_HELP);
            });
    }

    function get(url) {
        return request(url, { credentials: "same-origin" });
    }

    // POSTs JSON with the CSRF token.
    function post(url, data) {
        return session().then(function (s) {
            return request(url, {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": s.csrf
                },
                body: JSON.stringify(data)
            });
        });
    }

    function read(form) {
        var data = {};
        new FormData(form).forEach(function (value, key) {
            data[key] = value;
        });
        return data;
    }

    function setError(form, name, message) {
        var holder = form.querySelector('[data-for="' + name + '"]');
        var input = form.elements[name];
        if (holder) {
            holder.textContent = message || "";
            if (!holder.id) {
                holder.id = (form.id || "form") + "-error-" + name;
            }
        }
        if (input && input.setAttribute) {
            if (message) {
                input.setAttribute("aria-invalid", "true");
                if (holder) {
                    input.setAttribute("aria-describedby", holder.id);
                }
            } else {
                input.removeAttribute("aria-invalid");
                input.removeAttribute("aria-describedby");
            }
        }
    }

    function showMessage(form, message, kind) {
        var box = form.querySelector("[data-msg]");
        if (!box) {
            return;
        }
        box.textContent = message || "";
        box.className = "msg " + (kind || "");
        box.hidden = !message;
    }

    /* rules:  { fieldName: function (value, allValues) { return "error message" or "" } }
       work:   function (data) { return a promise }. It runs only when every rule passes. */
    function attach(form, rules, work) {
        var touched = {};

        function check(name) {
            var data = read(form);
            var message = rules[name](data[name], data);
            setError(form, name, message);
            return message;
        }

        Object.keys(rules).forEach(function (name) {
            var input = form.elements[name];
            if (!input) {
                return;
            }
            input.addEventListener("blur", function () {
                touched[name] = true;
                check(name);
            });
            input.addEventListener("input", function () {
                if (touched[name]) {
                    check(name);
                }
                if (name === "password" && touched.confirm && rules.confirm) {
                    check("confirm"); // the two passwords must stay in step
                }
            });
        });

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            showMessage(form, "");
            var firstBad = "";
            Object.keys(rules).forEach(function (name) {
                touched[name] = true;
                if (check(name) && !firstBad) {
                    firstBad = name;
                }
            });
            if (firstBad) {
                form.elements[firstBad].focus();
                showMessage(form, "Please fix the highlighted fields.", "error");
                return;
            }

            var button = form.querySelector("button[type=submit]");
            button.disabled = true;
            work(read(form)).then(
                function () {
                    /* success: the page decides what happens next */
                },
                function (err) {
                    showMessage(form, err.message, "error");
                    Object.keys(err.fields || {}).forEach(function (name) {
                        setError(form, name, err.fields[name]);
                    });
                    button.disabled = false;
                }
            );
        });
    }

    window.FormKit = {
        session: session,
        get: get,
        post: post,
        read: read,
        setError: setError,
        showMessage: showMessage,
        attach: attach,
        SERVER_HELP: SERVER_HELP
    };
})();
