CREATE TABLE card_category (
    id VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    name VARCHAR(40) NOT NULL,
    sort_order SMALLINT UNSIGNED NOT NULL UNIQUE,
    CHECK (CHAR_LENGTH(TRIM(name)) > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE aac_card (
    id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    label VARCHAR(80) NOT NULL,
    image VARCHAR(128) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CHECK (CHAR_LENGTH(TRIM(label)) > 0),
    CHECK (CHAR_LENGTH(TRIM(image)) > 0),
    CHECK (active IN (0, 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE category_card (
    category_id VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    card_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    sort_order SMALLINT UNSIGNED NOT NULL,
    PRIMARY KEY (category_id, card_id),
    UNIQUE (category_id, sort_order),
    FOREIGN KEY (category_id) REFERENCES card_category(id),
    FOREIGN KEY (card_id) REFERENCES aac_card(id)
) ENGINE=InnoDB;
