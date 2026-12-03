/* site.js: small things every public page shares. Marks the current page in the menu and keeps the
   cart count in the header up to date (the cart lives in the browser, so no server is needed). */
(function () {
    "use strict";

    var KEY = "drawstep-cart-v2";

    function cartCount() {
        try {
            var items = JSON.parse(localStorage.getItem(KEY)) || [];
            return items.reduce(function (total, item) {
                return total + (Number(item.q) || 0);
            }, 0);
        } catch (e) {
            return 0;
        }
    }

    function showCount() {
        var badge = document.getElementById("cartCount");
        if (badge) {
            badge.textContent = cartCount();
        }
    }

    var here = location.pathname.split("/").pop() || "index.html";
    Array.prototype.forEach.call(document.querySelectorAll(".site-nav a"), function (link) {
        var target = link.getAttribute("href").split("#")[0];
        if (target === here && link.getAttribute("href").indexOf("#") === -1) {
            link.setAttribute("aria-current", "page");
        }
    });

    showCount();
    window.addEventListener("storage", showCount); // another tab changed the cart
})();
