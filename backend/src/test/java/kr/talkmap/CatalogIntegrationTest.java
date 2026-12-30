package kr.talkmap;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class CatalogIntegrationTest {
    @Autowired MockMvc api;
    @Autowired JdbcTemplate db;

    @Test
    void returnsOrderedCatalog() throws Exception {
        api.perform(get("/api/v1/catalog"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.common[*].id", contains("yes", "no", "help", "stop")))
            .andExpect(jsonPath("$.categories[*].id", contains("basic", "health", "food", "travel", "office")))
            .andExpect(jsonPath("$.categories[2].cards[0].label").value("물"));
    }

    @Test
    void readsUpdatesAndExcludesInactiveCards() throws Exception {
        db.update("UPDATE aac_card SET label = ? WHERE id = 'water'", "테스트 물");
        db.update("UPDATE aac_card SET active = FALSE WHERE id = 'please'");
        api.perform(get("/api/v1/catalog"))
            .andExpect(jsonPath("$.categories[2].cards[0].label").value("테스트 물"))
            .andExpect(jsonPath("$.categories[2].cards[*].id", not(hasItem("please"))));
    }

    @Test
    void preventsOrphanedCards() {
        assertThrows(org.springframework.dao.DataIntegrityViolationException.class,
            () -> db.update("INSERT INTO category_card VALUES ('food', 'unknown-id', 999)"));
    }

    @Test
    void catalogIsReadOnly() throws Exception {
        api.perform(post("/api/v1/catalog")).andExpect(status().isMethodNotAllowed());
    }
}
