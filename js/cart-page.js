/* cart-page.js: the full My Cart page. It uses the same cart as the drawer on the shop page
   (stored in the browser), so items added there appear here. */
(function () {
    "use strict";

    var COND = DS.COND;
    var esc = DS.esc;
    var $ = DS.$;
    var money = DS.money;
    var price = DS.price;
    var find = DS.find;
    var typeOf = DS.typeOf;
    var state = DS.state;

    // Builds an element safely: text always goes in as text, never as HTML.
    function h(tag, props, kids) {
        var el = document.createElement(tag);
        Object.keys(props || {}).forEach(function (k) {
            if (k === "text") {
                el.textContent = props[k];
            } else if (k.indexOf("on") === 0) {
                el.addEventListener(k.slice(2), props[k]);
            } else if (props[k] === true) {
                el.setAttribute(k, "");
            } else if (props[k] !== false && props[k] != null) {
                el.setAttribute(k, props[k]);
            }
        });
        (kids || []).forEach(function (c) {
            el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
        });
        return el;
    }

    function art(p) {
        if (p.img) {
            return h("img", {
                class: "cart-art",
                src: "uploads/products/" + p.img,
                alt: p.n + " art"
            });
        }
        return h("div", {
            class: "cart-art swatch " + (p.t === "single" ? String(p.r).toLowerCase() : p.t),
            "aria-hidden": "true"
        });
    }

    function row(item) {
        var p = find(DS.PRODUCTS, item.id);
        var key = item.id + "|" + item.c;
        var unit = price(p, item.c);
        var atMax = item.q >= p.st;
        return h("tr", {}, [
            h("td", {}, [art(p)]),
            h("td", {}, [
                h("strong", { text: p.n }),
                h("small", { text: typeOf(p.t).one + ", " + p.s + ", " + COND[item.c].label })
            ]),
            h("td", {
                class: "num",
                text: money(unit)
            }),
            h("td", {}, [
                h("div", { class: "qty" }, [
                    h("button", {
                        type: "button",
                        "aria-label": "Decrease quantity of " + p.n,
                        text: "\u2212",
                        onclick: function () {
                            DS.cart.changeQty(key, -1);
                        }
                    }),
                    h("span", {
                        text: String(item.q),
                        "aria-live": "polite"
                    }),
                    h("button", {
                        type: "button",
                        "aria-label": "Increase quantity of " + p.n,
                        text: "+",
                        disabled: atMax,
                        onclick: function () {
                            DS.cart.changeQty(key, 1);
                        }
                    })
                ]),
                atMax
                    ? h("small", {
                          class: "limit",
                          text: "Maximum in stock"
                      })
                    : ""
            ]),
            h("td", {
                class: "num",
                text: money(unit * item.q)
            }),
            h("td", {}, [
                h("button", {
                    type: "button",
                    class: "link-btn",
                    "aria-label": "Remove " + p.n + " from the cart",
                    text: "Remove",
                    onclick: function () {
                        DS.cart.changeQty(key, -item.q);
                    }
                })
            ])
        ]);
    }

    function render() {
        var items = state.cart;
        var body = $("cartRows");
        body.textContent = "";
        var count = 0;
        var subtotal = 0;
        items.forEach(function (item) {
            var p = find(DS.PRODUCTS, item.id);
            count += item.q;
            subtotal += price(p, item.c) * item.q;
            body.appendChild(row(item));
        });

        var empty = !items.length;
        $("cartFull").hidden = empty;
        $("cartEmpty").hidden = !empty;

        var shipping = empty || subtotal >= DS.FREE_SHIPPING ? 0 : DS.SHIPPING_FEE;
        $("sumItems").textContent = count + (count === 1 ? " item" : " items");
        $("sumSubtotal").textContent = money(subtotal);
        $("sumShipping").textContent = shipping ? money(shipping) : "Free";
        $("sumTotal").textContent = money(subtotal + shipping);
        $("shipHint").textContent =
            !empty && subtotal < DS.FREE_SHIPPING
                ? "Add " + money(DS.FREE_SHIPPING - subtotal) + " more to get free shipping."
                : "";
        $("checkoutNote").hidden = true;
    }

    $("checkoutBtn").addEventListener("click", function () {
        var note = $("checkoutNote");
        note.textContent =
            "Checkout is not part of this project. A live shop would open a secure payment page here.";
        note.hidden = false;
    });

    DS.loadProducts().then(function () {
        DS.cart.init();
        DS.cart.onChange(render);
        render();
    });
})();
