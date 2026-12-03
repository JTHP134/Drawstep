/* main.js: connects clicks, typing and key presses to the shop and cart, then starts the page. Loaded last. */
(function () {
    "use strict";
    var PRODUCTS = DS.PRODUCTS;
    var $ = DS.$,
        money = DS.money,
        price = DS.price,
        find = DS.find,
        state = DS.state;
    var setGame = DS.shop.setGame,
        setType = DS.shop.setType,
        renderGrid = DS.shop.render;
    var addToCart = DS.cart.add,
        changeQty = DS.cart.changeQty,
        openCart = DS.cart.open,
        closeCart = DS.cart.close;

    /* ---------- Events ---------- */
    document.addEventListener("click", function (e) {
        var g = e.target.closest("[data-game]");
        if (g) {
            setGame(g.getAttribute("data-game"));
            if (g.classList.contains("tile")) {
                $("products").scrollIntoView();
            }
            return;
        }
        var t = e.target.closest("[data-type]");
        if (t) {
            setType(t.getAttribute("data-type"));
            return;
        }
        var add = e.target.closest("[data-add]");
        if (add) {
            var art = add.closest(".prod");
            var sel = art.querySelector("[data-cond]");
            addToCart(Number(art.getAttribute("data-id")), sel ? sel.value : "SEALED");
            openCart(); // quick confirmation; the drawer links to the full cart page
            return;
        }
        var q = e.target.closest("[data-k]");
        if (q) {
            changeQty(q.getAttribute("data-k"), Number(q.getAttribute("data-d")));
        }
    });

    $("grid").addEventListener("change", function (e) {
        if (!e.target.hasAttribute("data-cond")) {
            return;
        }
        var art = e.target.closest(".prod");
        var p = find(PRODUCTS, Number(art.getAttribute("data-id")));
        art.querySelector(".price").textContent = money(price(p, e.target.value));
    });

    $("searchForm").addEventListener("submit", function (e) {
        e.preventDefault();
        state.q = $("q").value;
        setGame($("game").value);
        $("products").scrollIntoView();
    });
    $("q").addEventListener("input", function () {
        state.q = $("q").value;
        renderGrid();
    });
    $("game").addEventListener("change", function () {
        setGame($("game").value);
    });
    $("sort").addEventListener("change", function () {
        state.sort = $("sort").value;
        renderGrid();
    });
    $("closeCart").addEventListener("click", closeCart);
    $("scrim").addEventListener("click", closeCart);
    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
            closeCart();
        }
    });
    $("checkout").addEventListener("click", function () {
        $("shipNote").textContent =
            "This demo has no payment backend. Connect a payment provider to take real orders.";
    });

    /* ---------- Start ---------- */
    DS.loadProducts().then(function () {
        DS.shop.build();
        DS.cart.init();
        setType("all");
        setGame("all");
    });
})();
