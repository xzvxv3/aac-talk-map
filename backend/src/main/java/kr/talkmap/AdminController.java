package kr.talkmap;

import java.security.Principal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api/v1/admin/cards")
class AdminController {
    private final JdbcTemplate db;

    AdminController(JdbcTemplate db) {
        this.db = db;
    }

    record Entry(String id, String label, String image, boolean active, List<String> categories) {}
    record Draft(String label, String image, Boolean active, List<String> categories) {}

    private void requireAdmin(Principal user) {
        // Revocation must apply even if an older session still has ROLE_ADMIN.
        if (!Boolean.TRUE.equals(db.queryForObject(
            "SELECT EXISTS(SELECT 1 FROM member WHERE username=? AND admin)", Boolean.class, user.getName()))) {
            throw new ResponseStatusException(FORBIDDEN);
        }
    }

    @GetMapping
    Collection<Entry> list(Principal user) {
        requireAdmin(user);
        var cards = new LinkedHashMap<String, Entry>();
        db.query("""
            SELECT c.*, link.category_id FROM aac_card c
            JOIN category_card link ON link.card_id=c.id
            JOIN card_category g ON g.id=link.category_id
            WHERE g.id <> 'common' ORDER BY g.sort_order, link.sort_order
            """, (RowCallbackHandler) row -> {
                var card = new Entry(row.getString("id"), row.getString("label"),
                    row.getString("image"), row.getBoolean("active"), new ArrayList<>());
                cards.putIfAbsent(card.id(), card);
                cards.get(card.id()).categories().add(row.getString("category_id"));
            });
        return cards.values();
    }

    @PostMapping
    @Transactional
    @ResponseStatus(CREATED)
    String create(Principal user, @RequestBody Draft draft) {
        var id = UUID.randomUUID().toString();
        write(user, id, draft, true);
        return id;
    }

    @PutMapping("/{id}")
    @Transactional
    void edit(Principal user, @PathVariable String id, @RequestBody Draft draft) {
        write(user, id, draft, false);
    }

    private void write(Principal user, String id, Draft draft, boolean create) {
        // Serialize edits so the ordering and last visible card checks remain atomic.
        var groups = db.queryForList("SELECT id FROM card_category WHERE id <> 'common' ORDER BY id FOR UPDATE",
            String.class);
        requireAdmin(user);
        var target = draft.categories();
        if (draft.label() == null || draft.label().length() > 80
                || draft.label().codePoints().allMatch(c -> Character.isSpaceChar(c) || c == 0xfeff)
                || draft.label().codePoints().anyMatch(Character::isISOControl)
                || draft.active() == null || target == null || target.isEmpty()
                || !groups.containsAll(target) || new HashSet<>(target).size() != target.size()
                || !db.queryForList("SELECT filename FROM card_image", String.class).contains(draft.image())) {
            throw new ResponseStatusException(BAD_REQUEST);
        }
        var current = db.queryForList("SELECT category_id FROM category_card WHERE card_id=?", String.class, id);
        if (create) {
            db.update("INSERT INTO aac_card(id,label,image,active) VALUES (?,?,?,?)",
                id, draft.label().strip(), draft.image(), draft.active());
        } else {
            if (current.isEmpty() || current.contains("common")) throw new ResponseStatusException(NOT_FOUND);
            db.update("UPDATE aac_card SET label=?, image=?, active=? WHERE id=?",
                draft.label().strip(), draft.image(), draft.active(), id);
        }
        for (var group : current) {
            if (!target.contains(group)) {
                db.update("DELETE FROM category_card WHERE category_id=? AND card_id=?", group, id);
            }
        }
        for (var group : target) {
            if (!current.contains(group)) {
                var next = db.queryForObject(
                    "SELECT COALESCE(MAX(sort_order),0)+1 FROM category_card WHERE category_id=?", Integer.class, group);
                db.update("INSERT INTO category_card(category_id,card_id,sort_order) VALUES (?,?,?)", group, id, next);
            }
        }
        int visible = db.queryForObject("""
            SELECT COUNT(DISTINCT category_id) FROM category_card link JOIN aac_card c ON c.id=link.card_id
            WHERE c.active AND link.category_id <> 'common'
            """, Integer.class);
        if (visible != groups.size()) throw new ResponseStatusException(CONFLICT);
    }
}
