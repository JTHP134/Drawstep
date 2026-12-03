/* cart.js: cart storage, quantity changes, totals and the cart drawer. */
(function () {
    "use strict";
    var PRODUCTS = DS.PRODUCTS,
        COND = DS.COND,
        FREE_SHIPPING = DS.FREE_SHIPPING,
        KEY = DS.KEY;
    var esc = DS.esc,
        $ = DS.$,
        money = DS.money,
        price = DS.price,
        find = DS.find,
        typeOf = DS.typeOf,
        state = DS.state;
    var lastFocus = null;
    var listeners = []; // functions to call whenever the cart changes

    /* ---------- Saving and loading ---------- */
    function load() {
        try {
            return JSON.parse(localStorage.getItem(KEY)) || [];
        } catch (e) {
            return [];
        }
    }
    function save() {
        try {
            localStorage.setItem(KEY, JSON.stringify(state.cart));
        } catch (e) {
            /* storage unavailable */
        }
    }

    /* ---------- Cart ---------- */
    function addToCart(id, c) {
        var item = state.cart.filter(function (i) {
            return i.id === id && i.c === c;
        })[0];
        var max = find(PRODUCTS, id).st;
        if (item) {
            item.q = Math.min(item.q + 1, max);
        } else {
            state.cart.push({
                id: id,
                c: c,
                q: 1
            });
        }
        save();
        renderCart();
    }

    function changeQty(key, delta) {
        var parts = key.split("|");
        state.cart.forEach(function (i) {
            if (String(i.id) === parts[0] && i.c === parts[1]) {
                i.q = Math.max(0, Math.min(i.q + delta, find(PRODUCTS, i.id).st));
            }
        });
        state.cart = state.cart.filter(function (i) {
            return i.q > 0;
        });
        save();
        renderCart();
    }

    function renderCart() {
        var count = 0,
            sub = 0,
            html = "";
        state.cart.forEach(function (i) {
            var p = find(PRODUCTS, i.id),
                line = price(p, i.c) * i.q,
                key = i.id + "|" + i.c;
            count += i.q;
            sub += line;
            html +=
                "<li><div><strong>" +
                esc(p.n) +
                "</strong><br><small>" +
                COND[i.c].label +
                ", " +
                typeOf(p.t).one +
                "</small></div>" +
                "<span>" +
                money(line) +
                "</span>" +
                '<div class="qty"><button type="button" data-k="' +
                key +
                '" data-d="-1" aria-label="Decrease quantity of ' +
                esc(p.n) +
                '">&minus;</button>' +
                "<span>" +
                i.q +
                "</span>" +
                '<button type="button" data-k="' +
                key +
                '" data-d="1" aria-label="Increase quantity of ' +
                esc(p.n) +
                '">+</button>' +
                '<button type="button" class="rm" data-k="' +
                key +
                '" data-d="-99">Remove</button></div></li>';
        });
        // The drawer only exists on the shop page, so each part is optional.
        if ($("cartList")) {
            $("cartList").innerHTML =
                html ||
                '<li class="noitems">Your cart is empty. Add a product to get started.</li>';
            $("subtotal").textContent = money(sub);
            $("shipNote").textContent = !count
                ? ""
                : sub >= FREE_SHIPPING
                  ? "Your order qualifies for free shipping."
                  : "Add " + money(FREE_SHIPPING - sub) + " more for free shipping.";
            $("checkout").disabled = !count;
        }
        if ($("cartCount")) {
            $("cartCount").textContent = count;
        }
        listeners.forEach(function (fn) {
            fn({
                count: count,
                subtotal: sub
            });
        });
    }

    function openCart() {
        lastFocus = document.activeElement;
        $("drawer").classList.add("open");
        $("drawer").removeAttribute("inert"); // reachable again by keyboard and screen readers
        $("scrim").hidden = false;
        $("closeCart").focus();
    }
    function closeCart() {
        $("drawer").classList.remove("open");
        $("drawer").setAttribute("inert", ""); // hidden from keyboard and screen readers while closed
        $("scrim").hidden = true;
        if (lastFocus) {
            lastFocus.focus();
        }
    }

    // Load the saved cart, drop anything that no longer exists, then draw it.
    function init() {
        state.cart = load().filter(function (i) {
            return find(PRODUCTS, i.id) && COND[i.c];
        });
        renderCart();
    }

    DS.cart = {
        init: init,
        add: addToCart,
        changeQty: changeQty,
        render: renderCart,
        onChange: function (fn) {
            listeners.push(fn);
        },
        open: openCart,
        close: closeCart
    };
})();
