# Drawstep Cards

A TCG shop (Yu-Gi-Oh!, Cardfight!! Vanguard, Shadowverse: Evolve, Weiss Schwarz) with customer accounts and an
admin panel for staff. Front end is HTML, CSS and JavaScript. Back end is PHP and MySQL, run with XAMPP.

## Set up with XAMPP

1. Install XAMPP, open the Control Panel and start **Apache** and **MySQL**.
2. Copy this `drawstep` folder into XAMPP's `htdocs` folder
   (Windows: `C:\xampp\htdocs\drawstep`, macOS: `/Applications/XAMPP/htdocs/drawstep`).
3. Open `http://localhost/phpmyadmin`, click **Import**, choose `sql/schema.sql`, click **Import**.
   This creates the database, the tables and 16 sample products.
   *Upgrading from the earlier version?* Import `sql/schema.sql` again. It is safe to repeat: it adds the new
   columns and tables and keeps your existing accounts.
4. Open `http://localhost/drawstep/` and **register** a normal account.
5. Make that account an admin: open `sql/make_admin.sql`, put your username in it, and run it in phpMyAdmin
   (SQL tab). Log out and back in, and an **Admin panel** link appears in the header.
6. Only if you set a MySQL password in XAMPP: put it in `DB_PASS` in `config/db.php`.

Register, login and the admin panel only work through `http://localhost/drawstep/`, because PHP has to run.

On macOS or Linux, the `uploads/products` folder must be writable by Apache (for example `chmod -R 775 uploads`).

## Who can do what

| | Customer | Employee | Admin |
| --- | :---: | :---: | :---: |
| Browse the shop, use the cart, change own password | yes | yes | yes |
| Open the admin panel | | yes | yes |
| Add and edit products (price, stock, popularity, visibility) | | yes | yes |
| Upload, replace or remove card and box art | | yes | yes |
| Assign art to many products at once from a folder | | yes | yes |
| Delete a product for good | | | yes |
| Create employees, change roles, deactivate accounts, reset passwords | | | yes |
| See the activity log | | | yes |

Employees start with the customer shop and gain the panel when an admin gives them the role.
New accounts made through the Register page are always customers.

## Using the admin panel

- **Products tab:** the stats at the top show hidden, low-stock and out-of-stock items. Use *Add product* to create
  one, *Edit* to change it, and *Add art / Change art / Remove art* to manage its picture. Untick "Show this product in
  the shop" to hide something without deleting it.
- **Staff and accounts tab (admin):** create an employee with a temporary password, change anyone's role, switch an
  account off, or reset a password. Admins cannot change their own role or status, so the shop can never be left
  without an admin.
- **Activity log (admin):** the 100 most recent changes and who made them.
- **My account:** change your own password.

Art tips: JPG, PNG or WebP up to 2 MB, between 50 and 4000 pixels on each side. Portrait images suit single cards.
Boxes look best on a plain or transparent background. Pictures are shown whole (never cropped).

## Assigning art in bulk

In the **Products** tab, click **Assign art from folder**, then choose a folder of pictures. The panel matches each
picture to a product, shows a preview, and uploads them all when you click **Assign**. Nothing is uploaded until
you click, and anything it cannot match is listed with the reason.

How a picture is matched (the first rule that works wins):

| Name the picture like this | It is assigned to |
| --- | --- |
| `12.png` | product number 12 (shown as "No. 12" under each product name in the admin panel) |
| `obsidian-warden.png` | the product named Obsidian Warden. Capitals, spaces, hyphens and underscores do not matter |
| `obsidian warden dark archive.png` | name plus set also works |
| `ygo obsidian warden front.png` | a file name that contains the whole product name works too |

If two products share a name, put the picture in a folder named after its game or set so the right one is chosen:

```
card-art/
    ygo/rune-scribe.png               -> the Yu-Gi-Oh! Rune Scribe
    eternal-bloom/rune-scribe.png     -> the Rune Scribe from the Eternal Bloom set
    dark-archive-booster-box.jpg      -> Dark Archive Booster Box
    3.png                             -> product number 3
```

Things to know:

- Products that already have art are **skipped** unless you tick "Replace art that products already have".
- If two pictures match the same product, **both are skipped**, because choosing one would be a guess.
- Files that are not JPG, PNG or WebP, files over 2 MB, and hidden system files (such as `.DS_Store`) are not used.
- Up to 300 files per folder. Larger collections can be done in parts.
- Replaced pictures are deleted from the server, so old art does not pile up.
- Each picture goes through the same checks as a single upload, and every change is written to the activity log.

**Try it now:** the `sample-art` folder holds a placeholder picture for each of the 16 sample products.
Choose it in the dialog and all 16 are matched. Replace them with your real artwork later.

## Folder structure

```
drawstep/
  index.html            Shop page
  login.html            Log in
  register.html         Create account
  admin.html            Admin panel (staff only)
  contact.html          Contact form, shop details and FAQ
  profile.html          My profile (logged-in customers)
  cart.html             My cart
  css/
    base.css  layout.css  hero.css  shop.css  cart.css  auth.css  admin.css  responsive.css (keep last)
  js/
    data.js             Games, types, settings, and loading products from the database
    utils.js            Helpers, HTML escaping and shared page state
    cart.js             Cart
    shop.js             Filters, search, sorting, product grid
    main.js             Shop events and start-up
    validate.js         Validation rules shared by every form
    form.js             Shared form behaviour (errors, sending with the CSRF token)
    site.js             Menu highlight and cart count on every page
    contact.js  profile.js  cart-page.js   One script per page
    account.js          Header: Log in / Register, or name, Admin panel link, Log out
    auth.js             Login and register forms
    admin.js            The admin panel
    art-match.js        Matches the pictures in an art folder to products (also used by the tests)
  api/
    _boot.php           Session, JSON, CSRF, role checks, validation, image upload, activity log
    me.php  login.php  logout.php  register.php  change_password.php
    products.php        Public: products shown in the shop
    admin/              Staff and admin only
      products.php  product_save.php  product_image.php      (employee and admin)
      product_delete.php  users.php  user_create.php  user_update.php  log.php   (admin only)
  config/db.php         Database settings
  sql/schema.sql        Tables and sample products (safe to re-import)
  sql/make_admin.sql    Turns a registered account into an admin
  uploads/products/     Uploaded art (images only, scripts blocked by .htaccess)
  sample-art/           Placeholder pictures named to match the sample products
```

Shop scripts load in this order (already set in `index.html`): data, utils, cart, shop, main.

## Security features (useful to mention in your report)

| Feature | Where |
| --- | --- |
| Passwords hashed with bcrypt (`password_hash`) | `_boot.php`, `login.php` |
| SQL injection blocked with PDO prepared statements | all of `api/` |
| CSRF token required on every change | `_boot.php` |
| Role checked in the **database on every request**, so a demoted or deactivated employee loses access at once | `require_staff()` in `_boot.php` |
| Role can never be set from the Register page | `register.php` |
| Admins cannot demote or deactivate themselves | `user_update.php` |
| Uploads: type read from the real image header, size and dimension limits, random file name, old file deleted | `save_product_image()` |
| Uploaded folder cannot run PHP | `uploads/.htaccess` |
| Product text rejects `<` and `>`, and every name is escaped again when shown (stops stored XSS) | `valid_text()`, `esc()` in `utils.js` |
| Account lock after 5 wrong passwords, and the same error for unknown users | `login.php` |
| Every staff action is recorded with who did it | `log_action()` |
| `config/` and `sql/` blocked from the web | `.htaccess` files |

Not included: HTTPS (XAMPP is plain HTTP locally), email verification and password reset by email,
two-factor login, order handling and payments.

## Ideas for further admin functions

Orders (with statuses and a packing list), low-stock alerts by email, bulk product import and export by CSV,
discount codes, a sales dashboard, customer and refund management, trade-in (buylist) handling, and a forgot-password
email flow.

All card names, set names and prices are sample data.
