/* shop.js: game and product-type filters, searching, sorting and drawing the product grid. */
(function () {
    "use strict";
    var GAMES = DS.GAMES,
        TYPES = DS.TYPES,
        PRODUCTS = DS.PRODUCTS,
        COND = DS.COND,
        SINGLE_CONDS = DS.SINGLE_CONDS;
    var esc = DS.esc,
        $ = DS.$,
        money = DS.money,
        find = DS.find,
        typeOf = DS.typeOf,
        state = DS.state;

    /* ---------- Game navigation, select, tiles and type filter ---------- */
    function buildFilters() {
        var opts = '<option value="all">All games</option>';
        var nav = '<li><button type="button" data-game="all">All games</button></li>';
        var tiles = "";
        GAMES.forEach(function (g) {
            var n = PRODUCTS.filter(function (p) {
                return p.g === g.id;
            }).length;
            opts += '<option value="' + g.id + '">' + g.name + "</option>";
            nav +=
                '<li><button type="button" data-game="' + g.id + '">' + g.name + "</button></li>";
            tiles +=
                '<button type="button" class="tile" data-game="' +
                g.id +
                '" style="--c:' +
                g.color +
                '">' +
                "<strong>" +
                g.name +
                "</strong><span>" +
                n +
                " products</span></button>";
        });
        var chips =
            '<button type="button" data-type="all">All products</button>' +
            TYPES.map(function (t) {
                return '<button type="button" data-type="' + t.id + '">' + t.label + "</button>";
            }).join("");
        $("game").innerHTML = opts;
        $("gameNav").innerHTML = nav;
        $("tiles").innerHTML = tiles;
        $("types").innerHTML = chips;
    }

    function setGame(id) {
        state.game = id;
        $("game").value = id;
        Array.prototype.forEach.call(document.querySelectorAll("#gameNav button"), function (b) {
            b.setAttribute("aria-current", b.getAttribute("data-game") === id ? "true" : "false");
        });
        renderGrid();
    }

    function setType(id) {
        state.type = id;
        Array.prototype.forEach.call(document.querySelectorAll("#types button"), function (b) {
            b.setAttribute("aria-pressed", b.getAttribute("data-type") === id ? "true" : "false");
        });
        renderGrid();
    }

    /* ---------- Product grid ---------- */
    function visible() {
        var q = state.q.trim().toLowerCase();
        var list = PRODUCTS.filter(function (p) {
            var okGame = state.game === "all" || p.g === state.game;
            var okType = state.type === "all" || p.t === state.type;
            var text = [p.n, p.s, p.r || "", find(GAMES, p.g).name, typeOf(p.t).one]
                .join(" ")
                .toLowerCase();
            return okGame && okType && (!q || text.indexOf(q) !== -1);
        });
        list.sort(function (a, b) {
            if (state.sort === "low") {
                return a.p - b.p;
            }
            if (state.sort === "high") {
                return b.p - a.p;
            }
            return b.pop - a.pop;
        });
        return list;
    }

    function renderGrid() {
        var list = visible();
        var grid = $("grid");
        $("pt").textContent =
            state.game === "all" ? "Trending products" : find(GAMES, state.game).name + " products";
        $("count").textContent = list.length + (list.length === 1 ? " product" : " products");
        if (!list.length) {
            grid.innerHTML = '<div class="empty"></div>';
            grid.firstChild.textContent = state.q
                ? "No products match \u201C" +
                  state.q +
                  "\u201D. Try a shorter name or choose All games."
                : "Nothing in this category yet. Try another product type.";
            return;
        }
        grid.innerHTML = list
            .map(function (p) {
                var single = p.t === "single";
                var game = find(GAMES, p.g).name;
                var buyOption = single
                    ? '<label class="sr" for="cond' +
                      p.id +
                      '">Condition for ' +
                      esc(p.n) +
                      "</label>" +
                      '<select id="cond' +
                      p.id +
                      '" data-cond>' +
                      SINGLE_CONDS.map(function (k) {
                          return '<option value="' + k + '">' + COND[k].label + "</option>";
                      }).join("") +
                      "</select>"
                    : '<p class="meta">Factory sealed</p>';
                return (
                    '<article class="prod" data-id="' +
                    p.id +
                    '">' +
                    (p.img
                        ? '<div class="art has-img"><img src="uploads/products/' +
                          esc(p.img) +
                          '" alt="' +
                          esc(p.n) +
                          '" loading="lazy"></div>'
                        : '<div class="art ' +
                          (single ? esc(String(p.r).toLowerCase()) : p.t) +
                          '"><b>' +
                          esc(p.n) +
                          "</b><span>" +
                          esc(game) +
                          "</span></div>") +
                    '<div class="info"><h3>' +
                    esc(p.n) +
                    "</h3>" +
                    '<p class="meta">' +
                    typeOf(p.t).one +
                    ", " +
                    esc(p.s) +
                    (single ? ", " + esc(p.r) : "") +
                    "</p>" +
                    buyOption +
                    '<p class="meta">' +
                    p.st +
                    " in stock</p>" +
                    '<div class="buy"><span class="price">' +
                    money(p.p) +
                    "</span>" +
                    '<button type="button" class="add" data-add>Add to cart</button></div></div></article>'
                );
            })
            .join("");
    }

    DS.shop = {
        build: buildFilters,
        setGame: setGame,
        setType: setType,
        render: renderGrid
    };
})();
