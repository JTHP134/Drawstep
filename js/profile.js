/* profile.js: the Profile page. Shows the account details and lets the person change their email
   address or password. Anyone who is not logged in is sent to the login page. */
(function () {
    "use strict";

    var V = window.Validate;
    var Kit = window.FormKit;
    var emailForm = document.getElementById("emailForm");
    var passwordForm = document.getElementById("passwordForm");

    function show(id, text) {
        document.getElementById(id).textContent = text;
    }

    function fill(profile) {
        show("pf-username", profile.username);
        show("pf-email", profile.email);
        show("pf-role", profile.role.charAt(0).toUpperCase() + profile.role.slice(1));
        show("pf-avatar", profile.username.charAt(0).toUpperCase());
        var joined = new Date(profile.created.replace(" ", "T"));
        show(
            "pf-since",
            isNaN(joined)
                ? profile.created
                : joined.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                      year: "numeric"
                  })
        );
        emailForm.elements.email.value = profile.email;
        document.getElementById("staffLink").hidden = !(
            profile.role === "admin" || profile.role === "employee"
        );
    }

    Kit.session().then(function (s) {
        if (!s.user) {
            location.replace("login.html?next=profile.html");
            return;
        }
        Kit.get("api/profile.php").then(
            function (res) {
                fill(res.profile);
                document.getElementById("profileBody").hidden = false;
                document.getElementById("profileLoading").hidden = true;
            },
            function (err) {
                show("profileLoading", err.message);
            }
        );
    });

    Kit.attach(emailForm, { email: V.email }, function (data) {
        return Kit.post("api/profile_update.php", data).then(function (res) {
            show("pf-email", res.email);
            emailForm.querySelector("button[type=submit]").disabled = false;
            Kit.showMessage(emailForm, "Your email address was updated.", "ok");
        });
    });

    Kit.attach(
        passwordForm,
        {
            current: V.currentPassword,
            password: V.newPassword,
            confirm: function (value, data) {
                return V.confirm(data.password, value);
            }
        },
        function (data) {
            return Kit.post("api/change_password.php", data).then(function () {
                passwordForm.reset();
                passwordForm.querySelector("button[type=submit]").disabled = false;
                Kit.showMessage(passwordForm, "Your password was changed.", "ok");
            });
        }
    );

    document.getElementById("logout").addEventListener("click", function () {
        Kit.post("api/logout.php", {}).then(function () {
            location.href = "index.html";
        });
    });
})();
