-- Makes an existing account an administrator.
-- 1. Register a normal account on the website first.
-- 2. Change 'your_username' below to that username.
-- 3. Run this in phpMyAdmin (SQL tab).
USE drawstep;
UPDATE users SET role = 'admin' WHERE username = 'your_username';
