/* art-match.js: decides which product each picture in an art folder belongs to.
   It only reads names and sizes. Nothing is uploaded here, so it is easy to test on its own.

   How a picture is matched (first rule that works wins):
     1. The file name is just a number, such as 12.png: that is the product number.
     2. The file name is the product name, such as obsidian-warden.png
        (capitals, spaces, hyphens and underscores do not matter).
        "name set" and "set name" also count, such as obsidian warden dark archive.png.
     3. The file name contains the whole product name, such as ygo obsidian warden front.png.
   If several products share a name, the folder names (ygo/, dark-archive/, packs/) are used to choose. */
(function (root) {
    "use strict";

    var IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
    var MAX_BYTES = 2 * 1024 * 1024;

    // Words in a folder or file name that point to a game or product type.
    var GAME_WORDS = {
        ygo: ["ygo", "yu gi oh", "yugioh"],
        cfv: ["cfv", "cardfight vanguard", "cardfight", "vanguard"],
        sve: ["sve", "shadowverse evolve", "shadowverse"],
        ws: ["ws", "weiss schwarz", "weiss"]
    };
    var TYPE_WORDS = {
        single: ["single", "singles"],
        pack: ["pack", "packs", "booster pack"],
        box: ["box", "boxes", "booster box"]
    };

    // Lower case, no accents, and everything that is not a letter or number becomes one space.
    function normalize(text) {
        return String(text == null ? "" : text)
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/&/g, " and ")
            .replace(/[^a-z0-9]+/g, " ")
            .trim();
    }

    // True when the whole phrase appears in the text as separate words.
    function hasWords(text, phrase) {
        return phrase !== "" && (" " + text + " ").indexOf(" " + phrase + " ") !== -1;
    }

    function hasAny(text, phrases) {
        return (phrases || []).some(function (phrase) {
            return hasWords(text, phrase);
        });
    }

    // Splits "art/ygo/Rune Scribe.PNG" into folders, base name and extension.
    function splitPath(path) {
        var parts = String(path).replace(/\\/g, "/").split("/").filter(Boolean);
        var file = parts.pop() || "";
        var dot = file.lastIndexOf(".");
        var hidden =
            file.charAt(0) === "." ||
            /^(thumbs\.db|desktop\.ini)$/i.test(file) ||
            parts.some(function (p) {
                return p.charAt(0) === "." || p === "__MACOSX";
            });
        return {
            folders: parts,
            base: dot > 0 ? file.slice(0, dot) : file,
            ext: dot > 0 ? file.slice(dot + 1).toLowerCase() : "",
            hidden: hidden
        };
    }

    // When several products fit, folder and file words decide: game, set, then product type.
    function pickBest(candidates, hintText) {
        var scored = candidates
            .map(function (p) {
                var score = 0;
                if (hasAny(hintText, GAME_WORDS[p.game])) {
                    score += 4;
                }
                if (hasWords(hintText, normalize(p.set))) {
                    score += 2;
                }
                if (hasAny(hintText, TYPE_WORDS[p.type])) {
                    score += 1;
                }
                return {
                    product: p,
                    score: score
                };
            })
            .sort(function (a, b) {
                return b.score - a.score;
            });
        if (scored.length === 1 || scored[0].score > scored[1].score) {
            return scored[0].product;
        }
        return null;
    }

    // Returns { product, how } for a match, or { product: null, candidates, note } when none or unclear.
    function findProduct(parts, products) {
        var base = normalize(parts.base);
        var hintText = normalize(parts.folders.join(" ") + " " + parts.base);
        var found;

        // 1. A file called just "12" means product number 12.
        if (/^\d+$/.test(base)) {
            found = products.filter(function (p) {
                return p.id === Number(base);
            });
            return found.length
                ? {
                      product: found[0],
                      how: "product number"
                  }
                : {
                      product: null,
                      candidates: [],
                      note: "There is no product number " + Number(base) + "."
                  };
        }

        // 2. The file name is the product name (or name plus set).
        found = products.filter(function (p) {
            var name = normalize(p.name);
            var set = normalize(p.set);
            return base === name || base === name + " " + set || base === set + " " + name;
        });
        var how = "name";

        // 3. The file name contains the whole product name. The longest name wins.
        if (!found.length) {
            found = products.filter(function (p) {
                var name = normalize(p.name);
                return name.length >= 4 && hasWords(base, name);
            });
            var longest = Math.max.apply(
                null,
                found
                    .map(function (p) {
                        return normalize(p.name).length;
                    })
                    .concat([0])
            );
            found = found.filter(function (p) {
                return normalize(p.name).length === longest;
            });
            how = "name inside file name";
        }

        if (!found.length) {
            return {
                product: null,
                candidates: [],
                note: "No product has this name. Check the spelling or use the product number."
            };
        }
        if (found.length === 1) {
            return {
                product: found[0],
                how: how
            };
        }
        var best = pickBest(found, hintText);
        if (best) {
            return {
                product: best,
                how: how + " and folder name"
            };
        }
        return {
            product: null,
            candidates: found,
            note: "Several products share this name. Put the picture in a folder named after its game or set."
        };
    }

    /* entries:  [{ path, name, size }]  one per file in the chosen folder
       products: [{ id, name, set, game, type, image }]
       Returns { rows, counts }. Each row has a status:
         ready      will be assigned to a product with no art
         replace    will replace the art the product already has
         skip       the product already has art and replacing is switched off
         duplicate  two or more pictures match the same product, so none is used
         ambiguous  more than one product could match
         none       no product matches
         invalid    not a JPG, PNG or WebP picture, or larger than 2 MB */
    function plan(entries, products, replaceExisting) {
        var rows = [];
        var byProduct = {};

        entries.forEach(function (entry, index) {
            var path = entry.path || entry.name;
            var parts = splitPath(path);
            if (parts.hidden) {
                return;
            }
            var row = {
                index: index,
                path: path,
                size: entry.size || 0,
                status: "",
                product: null,
                candidates: [],
                note: ""
            };
            rows.push(row);

            if (IMAGE_EXTENSIONS.indexOf(parts.ext) === -1) {
                row.status = "invalid";
                row.note = "Not a JPG, PNG or WebP picture.";
                return;
            }
            if (row.size > MAX_BYTES) {
                row.status = "invalid";
                row.note = "Larger than 2 MB (" + (row.size / 1048576).toFixed(1) + " MB).";
                return;
            }

            var match = findProduct(parts, products);
            if (match.product) {
                row.product = match.product;
                row.note = "Matched by " + match.how + ".";
                row.status = match.product.image ? (replaceExisting ? "replace" : "skip") : "ready";
                (byProduct[match.product.id] = byProduct[match.product.id] || []).push(row);
            } else if (match.candidates.length) {
                row.status = "ambiguous";
                row.candidates = match.candidates;
                row.note = match.note;
            } else {
                row.status = "none";
                row.note = match.note;
            }
        });

        // Two pictures for one product: using either would be a guess, so use neither.
        Object.keys(byProduct).forEach(function (id) {
            var list = byProduct[id];
            if (list.length > 1) {
                list.forEach(function (row) {
                    row.status = "duplicate";
                    row.note = list.length + " pictures match this product. Keep only one.";
                });
            }
        });

        var counts = {
            ready: 0,
            replace: 0,
            skip: 0,
            duplicate: 0,
            ambiguous: 0,
            none: 0,
            invalid: 0
        };
        rows.forEach(function (row) {
            counts[row.status] += 1;
        });
        counts.total = rows.length;
        counts.assignable = counts.ready + counts.replace;
        return {
            rows: rows,
            counts: counts
        };
    }

    var api = {
        plan: plan,
        normalize: normalize,
        splitPath: splitPath,
        MAX_BYTES: MAX_BYTES
    };
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api; // lets the tests load this file in Node
    } else {
        root.ArtMatch = api;
    }
})(typeof window !== "undefined" ? window : this);
