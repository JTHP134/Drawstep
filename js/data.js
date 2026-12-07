/* data.js: sample products and shop settings. Edit this file to change what the shop sells.
   Loaded first. It creates the shared DS object that the other files read from. */
window.DS = window.DS || {};

/* ---------- Fallback products ----------
   The shop normally loads its products from the database (api/products.php), which staff manage
   in the admin panel. This list is only used if the server cannot be reached (for example when
   index.html is opened without XAMPP). */
DS.GAMES = [
    {
        id: "ygo",
        name: "Yu-Gi-Oh!",
        color: "#5B4BB7"
    },
    {
        id: "cfv",
        name: "Cardfight!! Vanguard",
        color: "#B22E4A"
    },
    {
        id: "sve",
        name: "Shadowverse: Evolve",
        color: "#0E7C7B"
    },
    {
        id: "ws",
        name: "Weiss Schwarz",
        color: "#D08A12"
    }
];
DS.TYPES = [
    {
        id: "single",
        label: "Single cards",
        one: "Single card"
    },
    {
        id: "pack",
        label: "Booster packs",
        one: "Booster pack"
    },
    {
        id: "box",
        label: "Booster boxes",
        one: "Booster box"
    }
];
// g = game, t = type, n = name, s = set, r = rarity (singles only),
// p = price in USD (Near Mint for singles), st = stock, pop = popularity
DS.PRODUCTS = [
    {
        id: 1,
        g: "ygo",
        t: "single",
        n: "Obsidian Warden",
        s: "Dark Archive",
        r: "Mythic",
        p: 65,
        st: 2,
        pop: 82
    },
    {
        id: 2,
        g: "ygo",
        t: "single",
        n: "Rune Scribe",
        s: "Dark Archive",
        r: "Rare",
        p: 7.5,
        st: 9,
        pop: 55
    },
    {
        id: 3,
        g: "ygo",
        t: "pack",
        n: "Dark Archive Booster Pack",
        s: "Dark Archive",
        p: 4.5,
        st: 120,
        pop: 74
    },
    {
        id: 4,
        g: "ygo",
        t: "box",
        n: "Dark Archive Booster Box",
        s: "Dark Archive",
        p: 96,
        st: 8,
        pop: 85
    },
    {
        id: 5,
        g: "cfv",
        t: "single",
        n: "Crimson Vanguard",
        s: "Starfall Rift",
        r: "Mythic",
        p: 38,
        st: 3,
        pop: 80
    },
    {
        id: 6,
        g: "cfv",
        t: "single",
        n: "Aurora Squire",
        s: "Starfall Rift",
        r: "Uncommon",
        p: 2.5,
        st: 20,
        pop: 48
    },
    {
        id: 7,
        g: "cfv",
        t: "pack",
        n: "Starfall Rift Booster Pack",
        s: "Starfall Rift",
        p: 4.25,
        st: 150,
        pop: 68
    },
    {
        id: 8,
        g: "cfv",
        t: "box",
        n: "Starfall Rift Booster Box",
        s: "Starfall Rift",
        p: 88,
        st: 10,
        pop: 79
    },
    {
        id: 9,
        g: "sve",
        t: "single",
        n: "Verdant Seraph",
        s: "Eternal Bloom",
        r: "Mythic",
        p: 29,
        st: 4,
        pop: 76
    },
    {
        id: 10,
        g: "sve",
        t: "single",
        n: "Clockwork Familiar",
        s: "Eternal Bloom",
        r: "Common",
        p: 0.9,
        st: 40,
        pop: 42
    },
    {
        id: 11,
        g: "sve",
        t: "pack",
        n: "Eternal Bloom Booster Pack",
        s: "Eternal Bloom",
        p: 3.75,
        st: 140,
        pop: 61
    },
    {
        id: 12,
        g: "sve",
        t: "box",
        n: "Eternal Bloom Booster Box",
        s: "Eternal Bloom",
        p: 79,
        st: 12,
        pop: 72
    },
    {
        id: 13,
        g: "ws",
        t: "single",
        n: "Moonlit Idol",
        s: "Stage Encore",
        r: "Rare",
        p: 16,
        st: 6,
        pop: 70
    },
    {
        id: 14,
        g: "ws",
        t: "single",
        n: "Cafe Apprentice",
        s: "Stage Encore",
        r: "Common",
        p: 0.6,
        st: 50,
        pop: 38
    },
    {
        id: 15,
        g: "ws",
        t: "pack",
        n: "Stage Encore Booster Pack",
        s: "Stage Encore",
        p: 4,
        st: 130,
        pop: 58
    },
    {
        id: 16,
        g: "ws",
        t: "box",
        n: "Stage Encore Booster Box",
        s: "Stage Encore",
        p: 92,
        st: 9,
        pop: 83
    }
];

DS.COND = {
    NM: {
        label: "Near Mint",
        mult: 1
    },
    LP: {
        label: "Lightly Played",
        mult: 0.85
    },
    MP: {
        label: "Moderately Played",
        mult: 0.7
    },
    SEALED: {
        label: "Factory sealed",
        mult: 1
    }
};

DS.SINGLE_CONDS = ["NM", "LP", "MP"];
DS.FREE_SHIPPING = 50;
DS.SHIPPING_FEE = 4; // charged when the order is under the free-shipping amount
DS.KEY = "drawstep-cart-v2";

// Replaces the fallback list with the products from the database. Always resolves, so the shop
// still starts (with the fallback list) if the server is not running.
// The array is changed in place so every file that already holds DS.PRODUCTS sees the new list.

DS.loadProducts = function () {
    return Promise.resolve()
        .then(function () {
            return fetch("api/products.php", { credentials: "same-origin" });
        })
        .then(function (r) {
            return r.json();
        })
        .then(function (d) {
            if (d && d.ok && Array.isArray(d.products)) {
                DS.PRODUCTS.length = 0;
                d.products.forEach(function (p) {
                    DS.PRODUCTS.push(p);
                });
            }
        })
        .catch(function () {
            /* keep the fallback list */
        });
};
