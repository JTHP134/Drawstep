/* auth.js: the login and register forms. The browser checks every field first (see validate.js),
   then sends the data to the PHP files in api/. */
(function () {
    "use strict";

    var form = document.getElementById("authForm");
    if (!form) {
        return;
    }
    var V = window.Validate;
    var Kit = window.FormKit;
    var isRegister = !!form.elements.confirm;

    var rules = isRegister
        ? {
              username: V.username,
              email: V.email,
              password: V.newPassword,
              confirm: function (value, data) {
                  return V.confirm(data.password, value);
              }
          }
        : {
              login: V.loginName,
              password: V.currentPassword
          };

    // After logging in, go back to the page that asked for it (only our own pages are allowed).
    function nextPage() {
        var wanted = (/[?&]next=([a-z]+\.html)/.exec(location.search) || [])[1];
        var allowed = ["index.html", "profile.html", "cart.html", "contact.html", "admin.html"];
        return allowed.indexOf(wanted) !== -1 ? wanted : form.getAttribute("data-next");
    }

    // Already logged in? Nothing to do here.
    Kit.session().then(
        function (s) {
            if (s.user) {
                location.replace("index.html");
            }
        },
        function () {
            Kit.showMessage(form, Kit.SERVER_HELP, "error");
        }
    );

    if (/[?&]registered=1/.test(location.search)) {
        Kit.showMessage(form, "Account created. You can log in now.", "ok");
    }

    // Password strength advice (register page only).
    var meter = document.getElementById("strengthBar");
    if (isRegister && meter) {
        var label = document.getElementById("strengthText");
        form.elements.password.addEventListener("input", function () {
            var result = V.strength(form.elements.password.value);
            meter.setAttribute("data-level", result.score);
            label.textContent = result.label ? "Password strength: " + result.label : "";
        });
    }

    Kit.attach(form, rules, function (data) {
        return Kit.post(form.getAttribute("data-endpoint"), data).then(function () {
            location.href = isRegister ? form.getAttribute("data-next") : nextPage();
        });
    });
})();
