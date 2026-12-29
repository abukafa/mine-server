-- MineServe MySQL 8 Schema (Single Source of Truth for Store, News & Server Nodes)

CREATE TABLE IF NOT EXISTS orders (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    order_id VARCHAR(64) NOT NULL,
    event_id VARCHAR(64) NOT NULL,
    player_uuid CHAR(36) NOT NULL,
    player_name VARCHAR(32) NOT NULL,
    target_server VARCHAR(32) NOT NULL,
    reward_type ENUM('RANK', 'ITEM', 'CURRENCY') NOT NULL DEFAULT 'RANK',
    commands_json JSON NOT NULL,
    status ENUM('PAID_QUEUED', 'DELIVERED', 'FAILED') NOT NULL DEFAULT 'PAID_QUEUED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    delivered_at TIMESTAMP NULL DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_orders_order_id (order_id),
    KEY idx_orders_player_uuid (player_uuid),
    KEY idx_orders_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    slug VARCHAR(64) NOT NULL,
    title VARCHAR(128) NOT NULL,
    badge VARCHAR(24) NULL,
    badge_color VARCHAR(16) NOT NULL DEFAULT '#52A535',
    price_cents INT UNSIGNED NOT NULL DEFAULT 0,
    reward_type ENUM('RANK', 'ITEM', 'CURRENCY') NOT NULL DEFAULT 'ITEM',
    target_server VARCHAR(32) NOT NULL DEFAULT 'survival',
    commands_json JSON NOT NULL,
    image_path VARCHAR(255) NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_products_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS server_nodes (
    server_id VARCHAR(32) NOT NULL,
    server_name VARCHAR(64) NOT NULL,
    description VARCHAR(255) NOT NULL DEFAULT '',
    image_path VARCHAR(255) NOT NULL DEFAULT '',
    online_players INT UNSIGNED NOT NULL DEFAULT 0,
    max_players INT UNSIGNED NOT NULL DEFAULT 100,
    tps DECIMAL(4,2) NOT NULL DEFAULT 20.00,
    status ENUM('ONLINE', 'OFFLINE') NOT NULL DEFAULT 'ONLINE',
    last_heartbeat TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (server_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS news_posts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    slug VARCHAR(64) NOT NULL,
    title VARCHAR(128) NOT NULL,
    description VARCHAR(255) NOT NULL,
    image_path VARCHAR(255) NOT NULL,
    featured TINYINT(1) NOT NULL DEFAULT 0,
    published_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_news_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    google_sub VARCHAR(64) NOT NULL,
    email VARCHAR(191) NOT NULL,
    name VARCHAR(128) NOT NULL,
    avatar_url VARCHAR(512) NULL,
    role ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP NULL DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_google_sub (google_sub),
    KEY idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
