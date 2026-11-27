package com.prafulmartis.website;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.forwardedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(ProfileController.class)
class ProfileControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @Test
    void servesBundledFrontendOrRedirectsToDevelopmentServer() throws Exception {
        if (new ClassPathResource("static/index.html").exists()) {
            mockMvc.perform(get("/"))
                    .andExpect(status().isOk())
                    .andExpect(forwardedUrl("/index.html"));
        } else {
            mockMvc.perform(get("/"))
                    .andExpect(status().isFound())
                    .andExpect(header().string("Location", "http://localhost:5173/"));
        }
    }

    @Test
    void returnsProfileAndCareerHistory() throws Exception {
        mockMvc.perform(get("/api/profile"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Praful Martis"))
                .andExpect(jsonPath("$.career", hasSize(5)))
                .andExpect(jsonPath("$.career[0].company").value("JPMORGAN CHASE"));
    }

    @Test
    void reportsHealthyStatus() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void servesResumePdf() throws Exception {
        mockMvc.perform(get("/api/resume"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(header().string("Content-Disposition",
                        "inline; filename=\"Praful_Martis_VP_Software_Engineering_Resume.pdf\""));
    }
}
