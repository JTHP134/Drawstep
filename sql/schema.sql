-- Drawstep Cards database.
-- Import this file in phpMyAdmin (Import tab). It is safe to import again:
-- on an older install it adds the new columns and tables without deleting your data.
-- (Written for XAMPP's MariaDB.)
CREATE DATABASE IF NOT EXISTS drawstep CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE drawstep;

-- ---------- Users ----------
CREATE TABLE IF NOT EXISTS users (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username        VARCHAR(30)  NOT NULL,
  email           VARCHAR(190) NOT NULL,
  password_hash   VARCHAR(255) NOT NULL,            -- never store the plain password
  role            ENUM('customer','employee','admin') NOT NULL DEFAULT 'customer',
  is_active       TINYINT(1)   NOT NULL DEFAULT 1,  -- 0 = account switched off by an admin
  failed_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until    DATETIME NULL,                    -- set after 5 wrong passwords
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_username (username),
  UNIQUE KEY uq_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- For installs made before roles existed:
ALTER TABLE users ADD COLUMN IF NOT EXISTS role ENUM('customer','employee','admin') NOT NULL DEFAULT 'customer' AFTER password_hash;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER role;

-- ---------- Products ----------
CREATE TABLE IF NOT EXISTS products (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  game       ENUM('ygo','cfv','sve','ws') NOT NULL,
  type       ENUM('single','pack','box')  NOT NULL,
  name       VARCHAR(80) NOT NULL,
  set_name   VARCHAR(60) NOT NULL,
  rarity     ENUM('Common','Uncommon','Rare','Mythic') NULL,   -- singles only
  price      DECIMAL(8,2) NOT NULL,                            -- Near Mint price for singles
  stock      INT UNSIGNED NOT NULL DEFAULT 0,
  popularity TINYINT UNSIGNED NOT NULL DEFAULT 50,             -- 0 to 100, used for "Most popular"
  image      VARCHAR(40) NULL,                                 -- file name inside uploads/products/
  is_active  TINYINT(1) NOT NULL DEFAULT 1,                    -- 0 = hidden from the shop
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_product (game, type, name, set_name),
  KEY idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Activity log (who changed what) ----------
CREATE TABLE IF NOT EXISTS activity_log (
  id         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NULL,
  action     VARCHAR(40)  NOT NULL,
  detail     VARCHAR(255) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_created (created_at),
  CONSTRAINT fk_log_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Messages sent from the Contact page ----------
CREATE TABLE IF NOT EXISTS contact_messages (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(60)  NOT NULL,
  email      VARCHAR(190) NOT NULL,
  topic      ENUM('order','product','trade','other') NOT NULL DEFAULT 'other',
  message    TEXT NOT NULL,
  user_id    INT UNSIGNED NULL,                     -- set when the sender was logged in
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_created (created_at),
  CONSTRAINT fk_msg_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Sample products (INSERT IGNORE skips any that already exist) ----------
INSERT IGNORE INTO products (game, type, name, set_name, rarity, price, stock, popularity) VALUES
('ygo','single','Obsidian Warden','Dark Archive','Mythic',65.00,2,82),
('ygo','single','Rune Scribe','Dark Archive','Rare',7.50,9,55),
('ygo','pack','Dark Archive Booster Pack','Dark Archive',NULL,4.50,120,74),
('ygo','box','Dark Archive Booster Box','Dark Archive',NULL,96.00,8,85),
('cfv','single','Crimson Vanguard','Starfall Rift','Mythic',38.00,3,80),
('cfv','single','Aurora Squire','Starfall Rift','Uncommon',2.50,20,48),
('cfv','pack','Starfall Rift Booster Pack','Starfall Rift',NULL,4.25,150,68),
('cfv','box','Starfall Rift Booster Box','Starfall Rift',NULL,88.00,10,79),
('sve','single','Verdant Seraph','Eternal Bloom','Mythic',29.00,4,76),
('sve','single','Clockwork Familiar','Eternal Bloom','Common',0.90,40,42),
('sve','pack','Eternal Bloom Booster Pack','Eternal Bloom',NULL,3.75,140,61),
('sve','box','Eternal Bloom Booster Box','Eternal Bloom',NULL,79.00,12,72),
('ws','single','Moonlit Idol','Stage Encore','Rare',16.00,6,70),
('ws','single','Cafe Apprentice','Stage Encore','Common',0.60,50,38),
('ws','pack','Stage Encore Booster Pack','Stage Encore',NULL,4.00,130,58),
('ws','box','Stage Encore Booster Box','Stage Encore',NULL,92.00,9,83);
