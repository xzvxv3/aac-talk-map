package kr.talkmap;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.stereotype.Repository;

@Repository
class CatalogRepository {
    record Card(String id, String label, String image) {}
    record Category(String id, String name, List<Card> cards) {}
    record Catalog(List<Card> common, List<Category> categories) {}

    private final JdbcTemplate jdbc;

    CatalogRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    // One ordered query gives the entire board a consistent snapshot.
    Catalog read() {
        var groups = new LinkedHashMap<String, Category>();
        jdbc.query("""
                SELECT g.id AS category_id, g.name, c.id, c.label, c.image
                FROM card_category g
                JOIN category_card link ON link.category_id = g.id
                JOIN aac_card c ON c.id = link.card_id
                WHERE c.active = TRUE
                ORDER BY g.sort_order, link.sort_order
                """, (RowCallbackHandler) row -> {
            var id = row.getString("category_id");
            var name = row.getString("name");
            var group = groups.computeIfAbsent(id, key -> new Category(key, name, new ArrayList<>()));
            group.cards().add(new Card(row.getString("id"), row.getString("label"), row.getString("image")));
        });
        var common = groups.remove("common");
        return new Catalog(common == null ? List.of() : common.cards(), List.copyOf(groups.values()));
    }
}
