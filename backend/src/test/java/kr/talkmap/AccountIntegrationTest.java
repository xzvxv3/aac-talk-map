package kr.talkmap;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AccountIntegrationTest {
    @Autowired MockMvc api;
    @Autowired JdbcTemplate db;
    @Autowired ObjectMapper json;
    static final String ROOT = "/api/v1";
    static final String CARDS = ROOT + "/admin/cards";
    static final String SENTENCES = ROOT + "/me/sentences";
    static final String PREFS = ROOT + "/me/preferences";
    final String password = UUID.randomUUID().toString();

    MockHttpServletRequestBuilder withToken(MockHttpSession session, MockHttpServletRequestBuilder request)
            throws Exception {
        var response = api.perform(get(ROOT + "/session").session(session)).andExpect(status().isOk())
            .andReturn().getResponse();
        return request.session(session).header("X-CSRF-TOKEN", json.readTree(response.getContentAsString()).get("csrf").asText());
    }

    MockHttpSession login(boolean admin) throws Exception {
        var session = new MockHttpSession();
        var name = "user_" + UUID.randomUUID().toString().substring(0, 8);
        var account = json.createObjectNode().put("username", name).put("password", password).put("admin", true);
        var register = ROOT + "/register";
        api.perform(withToken(session, post(register)).contentType("application/json").content(account.toString()))
            .andExpect(status().isCreated());
        assertNotEquals(password, db.queryForObject("SELECT password_hash FROM member WHERE username=?", String.class, name));
        assertEquals(false, db.queryForObject("SELECT admin FROM member WHERE username=?", Boolean.class, name));
        api.perform(withToken(session, post(register)).contentType("application/json").content(account.toString()))
            .andExpect(status().isConflict());
        if (admin) db.update("UPDATE member SET admin=1 WHERE username=?", name);
        api.perform(withToken(session, post(ROOT+"/login")).param("username", name).param("password", password))
            .andExpect(status().isNoContent());
        return session;
    }

    @Test
    void rejectsShortPasswordsAndInvalidLogins() throws Exception {
        var guest = new MockHttpSession();
        api.perform(withToken(guest, post(ROOT + "/register")).contentType("application/json")
            .content("{\"username\":\"tester\",\"password\":\"short\"}"))
            .andExpect(status().isBadRequest());
        api.perform(withToken(guest, post(ROOT + "/login")).param("username", "tester").param("password", password))
            .andExpect(status().isUnauthorized());
        api.perform(get(ROOT + "/session").session(guest)).andExpect(jsonPath("$.user").doesNotExist());
    }

    @Test
    void revokingAdminAlsoBlocksExistingSession() throws Exception {
        var admin = login(true);
        var result = api.perform(get(ROOT + "/session").session(admin)).andReturn();
        String name = json.readTree(result.getResponse().getContentAsString()).at("/user/username").asText();
        db.update("UPDATE member SET admin=0 WHERE username=?", name);
        api.perform(get(CARDS).session(admin)).andExpect(status().isForbidden());
    }

    @Test
    void savesOnlyForOwnerAndRejectsBadSelections() throws Exception {
        var guest = new MockHttpSession();
        api.perform(withToken(guest, post(SENTENCES))).andExpect(status().isUnauthorized());
        var owner = login(false);
        api.perform(get(CARDS).session(owner)).andExpect(status().isForbidden());
        api.perform(post(SENTENCES).session(owner)).andExpect(status().isForbidden());
        String prefs = """
            {"largeCards":true,"largeText":false,"favorites":["water","please"]}
            """;
        api.perform(withToken(owner, put(PREFS)).contentType("application/json").content(prefs))
            .andExpect(status().isOk());
        api.perform(withToken(owner, put(PREFS)).contentType("application/json").content(prefs.replace("please","water")))
            .andExpect(status().isBadRequest());
        api.perform(withToken(owner, post(SENTENCES)).contentType("application/json").content("{\"cards\":[\"unknown\"]}"))
            .andExpect(status().isBadRequest());
        var saved = api.perform(withToken(owner, post(SENTENCES)).contentType("application/json")
            .content("{\"cards\":[\"yes\",\"water\",\"water\"]}")).andExpect(status().isCreated()).andReturn();
        long id = json.readTree(saved.getResponse().getContentAsString()).get("id").asLong();
        var other = login(false);
        api.perform(get(ROOT + "/session").session(other))
            .andExpect(jsonPath("$.user.sentences").isEmpty()).andExpect(jsonPath("$.user.preferences.favorites").isEmpty());
        api.perform(withToken(other, delete(SENTENCES+"/"+id))).andExpect(status().isNotFound());
        api.perform(get(ROOT + "/session").session(owner))
            .andExpect(jsonPath("$.user.preferences.largeCards").value(true))
            .andExpect(jsonPath("$.user.preferences.favorites[1]").value("please"))
            .andExpect(jsonPath("$.user.sentences[0].cards[2]").value("water"));
        api.perform(withToken(owner, delete(SENTENCES+"/"+id))).andExpect(status().isOk());
        api.perform(withToken(owner, post(ROOT+"/logout"))).andExpect(status().isNoContent());
        assertTrue(owner.isInvalid());
    }

    @Test
    void preservesEditedTextAndRejectsBlankOrOversizedInput() throws Exception {
        var owner = login(false);
        var request = json.createObjectNode();
        request.putArray("cards").add("water").add("please");
        for (String invalid : new String[]{"   ", "가".repeat(241)}) {
            request.put("text", invalid);
            api.perform(withToken(owner, post(SENTENCES)).contentType("application/json").content(request.toString()))
                .andExpect(status().isBadRequest());
        }
        request.put("text", "따뜻한 물 한 잔 주세요");
        api.perform(withToken(owner, post(SENTENCES)).contentType("application/json").content(request.toString()))
            .andExpect(status().isCreated());
        api.perform(get(ROOT + "/session").session(owner))
            .andExpect(jsonPath("$.user.sentences[0].text").value("따뜻한 물 한 잔 주세요"))
            .andExpect(jsonPath("$.user.sentences[0].cards[1]").value("please"));
    }

    @Test
    void adminControlsVisibilityWithoutBreakingBoard() throws Exception {
        var admin = login(true);
        String card = """
            {"label":"물 한 잔","image":"water.svg","categories":["basic","food"],"active":true}
            """;
        api.perform(withToken(admin, post(CARDS)).contentType("application/json").content(card.replace("water.svg","../x")))
            .andExpect(status().isBadRequest());
        api.perform(withToken(admin, put(CARDS+"/yes")).contentType("application/json").content(card))
            .andExpect(status().isNotFound());
        String id = api.perform(withToken(admin, post(CARDS)).contentType("application/json").content(card))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        assertEquals(2, db.queryForObject("SELECT COUNT(*) FROM category_card WHERE card_id=?", Integer.class, id));
        var hide = card.replace("true","false");
        api.perform(withToken(admin, put(CARDS+"/"+id)).contentType("application/json").content(hide))
            .andExpect(status().isOk());
        api.perform(withToken(admin, post(SENTENCES)).contentType("application/json")
            .content("{\"cards\":[\"" + id + "\"]}")).andExpect(status().isBadRequest());
        api.perform(withToken(admin, put(CARDS+"/"+id)).contentType("application/json").content(card))
            .andExpect(status().isOk());
        db.update("UPDATE aac_card SET active=0 WHERE id<>? AND id IN (SELECT card_id FROM category_card WHERE category_id='food')", id);
        api.perform(withToken(admin, put(CARDS+"/"+id)).contentType("application/json").content(hide))
            .andExpect(status().isConflict());
    }
}
