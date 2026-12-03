/* validate.js: the checking rules for every form on the site (login, register, contact, profile).
   Each function returns an error message, or an empty string when the value is fine.
   The server checks the same rules again, because anyone can bypass the browser. */
(function (root) {
    "use strict";

    var TOPICS = ["order", "product", "trade", "other"];
    var COMMON_PASSWORDS = [
        "password",
        "password1",
        "password123",
        "12345678",
        "123456789",
        "qwertyui",
        "qwerty123",
        "iloveyou",
        "admin123",
        "letmein1"
    ];

    function text(value) {
        return String(value == null ? "" : value);
    }

    function trimmed(value) {
        return text(value).trim();
    }

    function length(value) {
        return Array.from(text(value)).length; // counts letters, not code units
    }

    function username(value) {
        var s = trimmed(value);
        if (!s) {
            return "Enter a username.";
        }
        if (s.length < 3) {
            return "Use at least 3 characters.";
        }
        if (s.length > 30) {
            return "Use 30 characters or fewer.";
        }
        if (!/^[A-Za-z0-9_]+$/.test(s)) {
            return "Use only letters, numbers and underscores.";
        }
        return "";
    }

    function email(value) {
        var s = trimmed(value);
        if (!s) {
            return "Enter your email address.";
        }
        if (s.length > 190) {
            return "Use 190 characters or fewer.";
        }
        if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(s)) {
            return "Enter a valid email address, such as name@example.com.";
        }
        return "";
    }

    // For choosing a new password (register, change password).
    function newPassword(value) {
        var s = text(value);
        if (!s) {
            return "Enter a password.";
        }
        if (s.length < 8) {
            return "Use at least 8 characters (you have " + s.length + ").";
        }
        if (s.length > 72) {
            return "Use 72 characters or fewer.";
        }
        return "";
    }

    // For typing an existing password (login): only checks that something was entered.
    function currentPassword(value) {
        return text(value) ? "" : "Enter your password.";
    }

    function confirm(password, again) {
        if (!text(again)) {
            return "Re-enter your password.";
        }
        return text(password) === text(again) ? "" : "The passwords do not match.";
    }

    function loginName(value) {
        return trimmed(value) ? "" : "Enter your username or email address.";
    }

    function personName(value) {
        var s = trimmed(value);
        if (!s) {
            return "Enter your name.";
        }
        if (s.length < 2) {
            return "Use at least 2 characters.";
        }
        if (s.length > 60) {
            return "Use 60 characters or fewer.";
        }
        if (/[<>]/.test(s)) {
            return "Do not use the characters < or >.";
        }
        return "";
    }

    function topic(value) {
        return TOPICS.indexOf(text(value)) === -1 ? "Choose a topic." : "";
    }

    function message(value) {
        var n = length(trimmed(value));
        if (!n) {
            return "Write a message.";
        }
        if (n < 10) {
            return "Write at least 10 characters (you have " + n + ").";
        }
        if (n > 1000) {
            return "Use 1000 characters or fewer (you have " + n + ").";
        }
        return "";
    }

    // Advice only: a score from 0 to 4 and a label. It never blocks a password the server accepts.
    function strength(value) {
        var s = text(value);
        if (!s) {
            return {
                score: 0,
                label: ""
            };
        }
        if (COMMON_PASSWORDS.indexOf(s.toLowerCase()) !== -1) {
            return {
                score: 1,
                label: "Weak (very common password)"
            };
        }
        var score = 0;
        if (s.length >= 8) {
            score += 1;
        }
        if (s.length >= 12) {
            score += 1;
        }
        if (/[a-z]/.test(s) && /[A-Z]/.test(s)) {
            score += 1;
        }
        if (/\d/.test(s) && /[^A-Za-z0-9]/.test(s)) {
            score += 1;
        }
        if (s.length < 8) {
            score = Math.min(score, 1);
        }
        score = Math.max(score, 1); // anything typed shows at least a small red bar
        var labels = ["Weak", "Weak", "Fair", "Good", "Strong"];
        return {
            score: score,
            label: labels[score]
        };
    }

    var api = {
        username: username,
        email: email,
        newPassword: newPassword,
        currentPassword: currentPassword,
        confirm: confirm,
        loginName: loginName,
        personName: personName,
        topic: topic,
        message: message,
        strength: strength,
        length: length
    };
    if (typeof module !== "undefined" && module.exports) {
        module.exports = api; // lets the tests load this file in Node
    } else {
        root.Validate = api;
    }
})(typeof window !== "undefined" ? window : this);
