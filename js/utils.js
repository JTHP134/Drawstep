/* utils.js: small helper functions and the shared page state. */
(function () {
    "use strict";
    var COND = DS.COND,
        TYPES = DS.TYPES;

    function $(id) {
        return document.getElementById(id);
    }
    function money(n) {
        return n.toLocaleString("en-US", {
            style: "currency",
            currency: "USD"
        });
    }

    function price(p, c) {
        return Math.round(p.p * COND[c].mult * 100) / 100;
    }
    
    function find(list, id) {
        return list.filter(function (x) {
            return x.id === id;
        })[0];
    }
    function typeOf(id) {
        return find(TYPES, id);
    }

    // Turns <, >, & and quotes into harmless text before a value is placed inside HTML.
    function esc(v) {
        return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[c];
        });
    }

    DS.$ = $;
    DS.esc = esc;
    DS.money = money;
    DS.price = price;
    DS.find = find;
    DS.typeOf = typeOf;

    // Current filters and the cart contents. cart.js fills in the cart.
    DS.state = {
        game: "all",
        type: "all",
        q: "",
        sort: "trend",
        cart: []
    };
})();
