/* contact.js: the Contact page form. Checks the fields, then saves the message through api/contact.php. */
(function () {
    "use strict";

    var form = document.getElementById("contactForm");
    if (!form) {
        return;
    }
    var V = window.Validate;
    var Kit = window.FormKit;
    var counter = document.getElementById("messageCount");
    var done = document.getElementById("contactDone");

    function updateCounter() {
        var n = V.length(form.elements.message.value);
        counter.textContent = n + " / 1000";
        counter.classList.toggle("over", n > 1000);
    }
    form.elements.message.addEventListener("input", updateCounter);
    updateCounter();

    // A logged-in customer does not need to type their details again.
    Kit.session()
        .then(function (s) {
            if (!s.user) {
                return null;
            }
            return Kit.get("api/profile.php");
        })
        .then(function (res) {
            if (res) {
                form.elements.name.value = res.profile.username;
                form.elements.email.value = res.profile.email;
            }
        })
        .catch(function () {
            /* the form still works when typed by hand */
        });

    Kit.attach(
        form,
        {
            name: V.personName,
            email: V.email,
            topic: V.topic,
            message: V.message
        },
        function (data) {
            return Kit.post("api/contact.php", data).then(function () {
                document.getElementById("doneName").textContent = data.name;
                form.hidden = true;
                done.hidden = false;
                done.focus();
            });
        }
    );

    document.getElementById("sendAnother").addEventListener("click", function () {
        form.reset();
        updateCounter();
        form.hidden = false;
        done.hidden = true;
        form.querySelector("button[type=submit]").disabled = false;
        form.elements.message.focus();
    });
})();
