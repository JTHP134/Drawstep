/* account.js: shows "Log in / Register" or "Hi, name / Log out" in the shop header. */
(function () {
    "use strict";
    var box = document.getElementById("account");
    if (!box) {
        return;
    }

    function showGuest() {
        box.innerHTML =
            '<a href="login.html">Log in</a><a class="reg" href="register.html">Register</a>';
    }

    function showUser(name, csrf, role) {
        var hello = document.createElement("a");
        hello.href = "profile.html";
        hello.textContent = "Hi, " + name;
        var out = document.createElement("button");
        out.type = "button";
        out.textContent = "Log out";
        out.addEventListener("click", function () {
            fetch("api/logout.php", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrf
                },
                body: "{}"
            }).then(function () {
                location.reload();
            });
        });
        box.textContent = "";
        if (role === "admin" || role === "employee") {
            var panel = document.createElement("a");
            panel.href = "admin.html";
            panel.textContent = "Admin panel";
            box.appendChild(panel);
        }
        box.appendChild(hello);
        box.appendChild(out);
    }

    // If the PHP server is not running (for example the file was opened directly), fall back to guest links.
    fetch("api/me.php", { credentials: "same-origin" })
        .then(function (r) {
            return r.json();
        })
        .then(function (d) {
            if (d.user) {
                showUser(d.user.username, d.csrf, d.user.role);
            } else {
                showGuest();
            }
        })
        .catch(showGuest);
})();
