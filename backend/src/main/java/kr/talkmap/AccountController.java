package kr.talkmap;

import java.security.Principal;
import java.util.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api/v1")
class AccountController {
    private final JdbcTemplate db;
    private final PasswordEncoder passwords;

    AccountController(JdbcTemplate db, PasswordEncoder passwords) {
        this.db = db;
        this.passwords = passwords;
    }

    record Registration(String username, String password) {}
    record Preferences(Boolean largeCards, Boolean largeText, List<String> favorites) {}
    record Sentence(long id, List<String> cards, String text) {}
    record Profile(String username, boolean admin, Preferences preferences, Collection<Sentence> sentences) {}
    record Session(String csrf, Profile user) {}
    record Selection(List<String> cards, String text) {}

    @PostMapping("/register")
    @ResponseStatus(CREATED)
    void register(@RequestBody Registration input) {
        if (input.username() == null || !input.username().matches("[a-z0-9_]{4,24}")
                || input.password() == null || input.password().isBlank()
                || input.password().length() < 10 || input.password().length() > 128) {
            throw new ResponseStatusException(BAD_REQUEST);
        }
        try {
            db.update("INSERT INTO member(username,password_hash) VALUES (?,?)",
                input.username(), passwords.encode(input.password()));
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(CONFLICT);
        }
    }

    @GetMapping("/session")
    @Transactional(readOnly = true)
    Session session(CsrfToken token, Principal principal) {
        if (principal == null) return new Session(token.getToken(), null);
        var name = principal.getName();
        var favorites = db.queryForList("""
            SELECT f.card_id FROM favorite_card f JOIN aac_card c ON c.id=f.card_id
            WHERE f.username=? AND c.active ORDER BY f.position
            """, String.class, name);
        var sentences = new LinkedHashMap<Long, Sentence>();
        db.query("""
            SELECT s.id, s.custom_text, sc.card_id FROM saved_sentence s JOIN sentence_card sc ON s.id=sc.sentence_id
            WHERE s.username=? ORDER BY s.id DESC, sc.position
            """, (RowCallbackHandler) row -> {
                var id = row.getLong("id");
                var text = row.getString("custom_text");
                sentences.computeIfAbsent(id, key -> new Sentence(key, new ArrayList<>(), text))
                    .cards().add(row.getString("card_id"));
            }, name);
        var profile = db.queryForObject("SELECT admin, large_cards, large_text FROM member WHERE username=?", (row, i) ->
            new Profile(name, row.getBoolean("admin"),
                new Preferences(row.getBoolean("large_cards"), row.getBoolean("large_text"), favorites),
                sentences.values()), name);
        return new Session(token.getToken(), profile);
    }

    private void validate(List<String> ids, boolean favorites) {
        if (ids == null || (!favorites && (ids.isEmpty() || ids.size() > 40))
                || (favorites && new HashSet<>(ids).size() != ids.size())) {
            throw new ResponseStatusException(BAD_REQUEST);
        }
        var allowed = db.queryForList("""
            SELECT c.id FROM aac_card c JOIN category_card link ON c.id=link.card_id
            WHERE c.active AND (link.category_id <> 'common' OR ?)
            """, String.class, !favorites);
        if (!new HashSet<>(allowed).containsAll(ids)) throw new ResponseStatusException(BAD_REQUEST);
    }

    @PutMapping("/me/preferences")
    @Transactional
    void savePreferences(Principal principal, @RequestBody Preferences input) {
        if (input.largeCards() == null || input.largeText() == null) throw new ResponseStatusException(BAD_REQUEST);
        var name = principal.getName();
        validate(input.favorites(), true);
        db.update("UPDATE member SET large_cards=?, large_text=? WHERE username=?",
            input.largeCards(), input.largeText(), name);
        db.update("DELETE FROM favorite_card WHERE username=?", name);
        for (int i = 0; i < input.favorites().size(); i++) {
            db.update("INSERT INTO favorite_card(username,card_id,position) VALUES (?,?,?)",
                name, input.favorites().get(i), i);
        }
    }

    @PostMapping("/me/sentences")
    @Transactional
    @ResponseStatus(CREATED)
    Sentence save(Principal principal, @RequestBody Selection input) {
        validate(input.cards(), false);
        String text = input.text() == null ? null : input.text().strip();
        if (text != null && (text.isEmpty() || text.length() > 240
                || text.codePoints().anyMatch(c -> Character.isISOControl(c) && c != '\n'))) {
            throw new ResponseStatusException(BAD_REQUEST);
        }
        db.update("INSERT INTO saved_sentence(username,custom_text) VALUES (?,?)", principal.getName(), text);
        // The transaction keeps LAST_INSERT_ID on the same MySQL connection.
        long id = db.queryForObject("SELECT LAST_INSERT_ID()", Long.class);
        for (int i = 0; i < input.cards().size(); i++) {
            db.update("INSERT INTO sentence_card(sentence_id,position,card_id) VALUES (?,?,?)",
                id, i, input.cards().get(i));
        }
        return new Sentence(id, input.cards(), text);
    }

    @DeleteMapping("/me/sentences/{id}")
    void remove(Principal principal, @PathVariable long id) {
        if (db.update("DELETE FROM saved_sentence WHERE id=? AND username=?", id, principal.getName()) == 0) {
            throw new ResponseStatusException(NOT_FOUND);
        }
    }
}
