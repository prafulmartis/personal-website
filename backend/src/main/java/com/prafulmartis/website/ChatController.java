package com.prafulmartis.website;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/chat")
public class ChatController {
    private static final int MAX_MESSAGES = 12;
    private static final int MAX_MESSAGE_LENGTH = 2_000;

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    public ChatReply chat(@RequestBody ChatRequest request) {
        if (request == null || request.messages() == null || request.messages().isEmpty()
                || request.messages().size() > MAX_MESSAGES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Send up to 12 messages at a time.");
        }

        for (ChatMessage message : request.messages()) {
            if (message == null
                    || message.role() == null
                    || (!message.role().equals("user") && !message.role().equals("assistant"))
                    || message.content() == null
                    || message.content().isBlank()
                    || message.content().length() > MAX_MESSAGE_LENGTH) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "A message is empty or exceeds the 2,000 character limit.");
            }
        }

        if (!request.messages().get(request.messages().size() - 1).role().equals("user")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "The last message must be from the user.");
        }

        return new ChatReply(chatService.reply(request.messages()));
    }

    public record ChatRequest(List<ChatMessage> messages) {}

    public record ChatMessage(String role, String content) {}

    public record ChatReply(String reply) {}
}
