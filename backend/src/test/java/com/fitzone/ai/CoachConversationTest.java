package com.fitzone.ai;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.fitzone.ai.CoachService.ChatTurn;
import com.fitzone.ai.CoachService.Role;

class CoachConversationTest {

    @Test
    void dropsLeadingAssistantAndMergesRepeatedRoles() {
        List<ChatTurn> turns = CoachService.conversation(List.of(
            new ChatTurn(Role.ASSISTANT, "Hi, I'm your coach"),
            new ChatTurn(Role.USER, "I ate 2 eggs"),
            new ChatTurn(Role.USER, "and a banana")
        ), "How much protein is left?");

        assertThat(turns).hasSize(1);
        assertThat(turns.getFirst().role()).isEqualTo(Role.USER);
        assertThat(turns.getFirst().content()).contains("2 eggs", "banana", "protein is left");
    }

    @Test
    void keepsOnlyRecentTurnsAndEndsWithTheNewMessage() {
        List<ChatTurn> history = new ArrayList<>();
        for (int i = 0; i < 30; i++) {
            history.add(new ChatTurn(i % 2 == 0 ? Role.USER : Role.ASSISTANT, "turn " + i));
        }
        List<ChatTurn> turns = CoachService.conversation(history, "latest question");

        assertThat(turns.size()).isLessThanOrEqualTo(CoachService.MAX_HISTORY_TURNS);
        assertThat(turns.getFirst().role()).isEqualTo(Role.USER);
        assertThat(turns.getLast().content()).isEqualTo("latest question");
        for (int i = 1; i < turns.size(); i++) {
            assertThat(turns.get(i).role()).isNotEqualTo(turns.get(i - 1).role());
        }
    }
}
