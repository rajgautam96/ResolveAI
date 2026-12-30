package com.resolveai;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;
import com.fasterxml.jackson.databind.ObjectMapper;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:resolve-test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1","resolve.demo=true","resolve.ai-enabled=false","resolve.vector-enabled=false"})
@AutoConfigureMockMvc
class ApiIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    String token(String email) throws Exception {
        String body=mvc.perform(post("/api/auth/login").contentType("application/json")
          .content("{\"email\":\""+email+"\",\"password\":\"ResolveDemo123!\"}"))
          .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("token").asText();
    }
    @Test void authenticatedWorkflowAndRoleBoundaries() throws Exception {
        mvc.perform(get("/api/tickets")).andExpect(status().isUnauthorized());
        String employee=token("employee@resolveai.demo");
        String admin=token("admin@resolveai.demo");
        String agent=token("agent@resolveai.demo");
        for(String staff : new String[]{admin,agent}) {
            mvc.perform(post("/api/chat").header("Authorization","Bearer "+staff)
                .contentType("application/json").content("{\"question\":\"VPN\"}"))
                .andExpect(status().isForbidden());
        }
        String body=mvc.perform(post("/api/tickets").header("Authorization","Bearer "+employee)
            .contentType("application/json").content("{\"title\":\"VPN test\",\"description\":\"VPN not connecting\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.category").value("NETWORK"))
            .andReturn().getResponse().getContentAsString();
        long id=json.readTree(body).get("id").asLong();
        mvc.perform(patch("/api/tickets/"+id).header("Authorization","Bearer "+employee)
            .contentType("application/json").content("{\"status\":\"RESOLVED\",\"resolution\":\"Fixed\"}"))
            .andExpect(status().isForbidden());
        mvc.perform(patch("/api/tickets/"+id).header("Authorization","Bearer "+admin)
            .contentType("application/json").content("{\"status\":\"RESOLVED\",\"resolution\":\"Reconnected\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("RESOLVED"));
        mvc.perform(post("/api/chat").header("Authorization","Bearer "+employee)
            .contentType("application/json").content("{\"question\":\"VPN connection\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.sources[0].title").value("VPN connection guide"));
        mvc.perform(post("/api/auth/logout").header("Authorization","Bearer "+employee)).andExpect(status().isOk());
        mvc.perform(get("/api/me").header("Authorization","Bearer "+employee)).andExpect(status().isUnauthorized());
    }
}
