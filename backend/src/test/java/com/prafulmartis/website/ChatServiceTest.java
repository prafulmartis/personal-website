package com.prafulmartis.website;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

class ChatServiceTest {
    private static final String OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
    private static final String MODEL = "nvidia/nemotron-3.5-lightning:free";

    @Test
    void sendsCareerConversationToConfiguredOpenRouterModel() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(OPENROUTER_URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer test-key"))
                .andExpect(jsonPath("$.model").value(MODEL))
                .andExpect(jsonPath("$.max_tokens").value(512))
                .andExpect(jsonPath("$.reasoning.max_tokens").value(64))
                .andExpect(jsonPath("$.messages[0].role").value("system"))
                .andExpect(jsonPath("$.messages[1].content").value("What does your team do?"))
                .andRespond(withSuccess("""
                        {"choices":[{"message":{"content":"I lead data engineering for Intraday Liquidity."}}]}
                        """, MediaType.APPLICATION_JSON));
        ChatService service = new ChatService(builder, "test-key", MODEL);

        String reply = service.reply(List.of(
                new ChatController.ChatMessage("user", "What does your team do?")));

        assertEquals("I lead data engineering for Intraday Liquidity.", reply);
        server.verify();
    }

    @Test
    void reportsWhenTheModelUsesItsTokenBudgetWithoutReturningText() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(OPENROUTER_URL))
                .andRespond(withSuccess("""
                        {"choices":[{"message":{"content":""},"finish_reason":"length"}]}
                        """, MediaType.APPLICATION_JSON));
        ChatService service = new ChatService(builder, "test-key", MODEL);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.reply(List.of(new ChatController.ChatMessage("user", "Hello"))));

        assertEquals(HttpStatus.BAD_GATEWAY, exception.getStatusCode());
        server.verify();
    }

    @Test
    void doesNotCallOpenRouterWhenKeyIsMissing() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        ChatService service = new ChatService(builder, "", MODEL);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.reply(List.of(new ChatController.ChatMessage("user", "Hello"))));

        assertEquals(503, exception.getStatusCode().value());
        server.verify();
    }

    @Test
    void reportsProviderRateLimitsWithoutExposingProviderDetails() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(OPENROUTER_URL))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));
        ChatService service = new ChatService(builder, "test-key", MODEL);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.reply(List.of(new ChatController.ChatMessage("user", "Hello"))));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, exception.getStatusCode());
        server.verify();
    }
}
