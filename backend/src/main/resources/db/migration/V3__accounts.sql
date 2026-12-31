CREATE TABLE member (
    username VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
    password_hash VARCHAR(255) NOT NULL,
    admin BOOLEAN NOT NULL DEFAULT FALSE,
    large_cards BOOLEAN NOT NULL DEFAULT FALSE,
    large_text BOOLEAN NOT NULL DEFAULT FALSE
) ENGINE=InnoDB;

CREATE TABLE favorite_card (
    username VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    card_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    position INT UNSIGNED NOT NULL,
    PRIMARY KEY (username, card_id),
    UNIQUE (username, position),
    FOREIGN KEY (username) REFERENCES member(username) ON DELETE CASCADE,
    FOREIGN KEY (card_id) REFERENCES aac_card(id)
) ENGINE=InnoDB;

CREATE TABLE saved_sentence (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    FOREIGN KEY (username) REFERENCES member(username) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE sentence_card (
    sentence_id BIGINT NOT NULL,
    position SMALLINT UNSIGNED NOT NULL,
    card_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    PRIMARY KEY (sentence_id, position),
    FOREIGN KEY (sentence_id) REFERENCES saved_sentence(id) ON DELETE CASCADE,
    FOREIGN KEY (card_id) REFERENCES aac_card(id)
) ENGINE=InnoDB;

-- Snapshot the original packaged assets before administrators start editing cards.
CREATE TABLE card_image (
    filename VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY
) ENGINE=InnoDB;
INSERT INTO card_image SELECT DISTINCT image FROM aac_card;
