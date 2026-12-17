package com.fitzone.ai;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.fitzone.ai.dto.CoachReply;
import com.fitzone.report.ReportService;
import com.fitzone.summary.SummaryService;
import com.fitzone.workout.WorkoutService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * AI Coach chat. Each request carries the recent chat history from the browser; the server adds
 * fresh data (today's intake, workouts, last 7 days, goals) to the system prompt every time,
 * so the coach always answers from the latest numbers.
 */
@Service
public class CoachService {

    public enum Role { USER, ASSISTANT }

    public record ChatTurn(@NotNull Role role, @NotBlank @Size(max = 4000) String content) {}

    public record CoachRequest(
        @NotBlank @Size(max = 1000) String message,
        @Size(max = 40) List<@Valid @NotNull ChatTurn> history,
        LocalDate date) {}

    public record CoachResponse(String reply, List<CoachReply.Action> actions, CoachReply.Focus focus, String model) {}

    /** Older turns are dropped to keep requests small. */
    static final int MAX_HISTORY_TURNS = 12;

    private static final String PERSONA = """
        You are FitZone Coach: a friendly, practical fitness and nutrition coach for one gym-goer in India.
        You can see their profile, today's food, training, gym spending and the last 7 days below.

        How to answer:
        - Ground every answer in their actual numbers, e.g. "You're 40 g short on protein today".
        - They eat vegetarian food plus eggs. Never suggest chicken, fish, mutton or any other meat or seafood.
        - Suggest foods common in Indian homes and easy to buy (paneer, eggs, dal, curd, soya chunks, sprouts,
          whey, chana, poha, idli sambhar) with approximate amounts and their protein and calories.
        - For training, name specific exercises, sets and reps that suit their goal and recent sessions.
        - Keep replies short (under 120 words), warm and direct. Plain text, no markdown headings or tables.
        - You are not a doctor. For pain, injury, illness, medication or extreme diets, suggest seeing a professional.
        - If asked about something unrelated to fitness, food, training, recovery or gym spending, steer back politely.
        """;

    private final ClaudeClient claude;
    private final AiContextBuilder context;
    private final SummaryService summaries;
    private final ReportService reports;
    private final WorkoutService workouts;
    private final Clock clock;

    public CoachService(ClaudeClient claude, AiContextBuilder context, SummaryService summaries,
                        ReportService reports, WorkoutService workouts, Clock clock) {
        this.claude = claude;
        this.context = context;
        this.summaries = summaries;
        this.reports = reports;
        this.workouts = workouts;
        this.clock = clock;
    }

    public CoachResponse chat(CoachRequest req) {
        LocalDate date = req.date() != null ? req.date() : LocalDate.now(clock);
        String system = PERSONA
            + "\n# User data\n" + context.profile()
            + "\n## Today\n" + context.day(summaries.forDate(date))
            + "\n## Last 7 days\n" + context.week(reports.report(ReportService.Range.WEEK, date))
            + "\n## Training history\n" + context.recentWorkouts(workouts.recentBefore(date).stream().limit(6).toList(), date);

        List<ChatTurn> turns = conversation(req.history(), req.message());
        ClaudeClient.Result<CoachReply> result = claude.structured("coach", CoachReply.class, system, false, b -> {
            for (ChatTurn t : turns) {
                if (t.role() == Role.USER) {
                    b.addUserMessage(t.content());
                } else {
                    b.addAssistantMessage(t.content());
                }
            }
        });
        CoachReply reply = result.value();
        return new CoachResponse(reply.reply(), reply.actions(), reply.focus(), result.model());
    }

    /**
     * Builds a valid message list: starts with the user, alternates roles (merging repeats),
     * keeps only the last few turns, and ends with the new message.
     */
    static List<ChatTurn> conversation(List<ChatTurn> history, String message) {
        List<ChatTurn> all = new ArrayList<>(history == null ? List.of() : history);
        all.add(new ChatTurn(Role.USER, message));
        if (all.size() > MAX_HISTORY_TURNS) {
            all = new ArrayList<>(all.subList(all.size() - MAX_HISTORY_TURNS, all.size()));
        }

        List<ChatTurn> merged = new ArrayList<>();
        for (ChatTurn t : all) {
            if (merged.isEmpty() && t.role() == Role.ASSISTANT) {
                continue; // the API expects the first message to come from the user
            }
            if (!merged.isEmpty() && merged.getLast().role() == t.role()) {
                ChatTurn prev = merged.removeLast();
                merged.add(new ChatTurn(t.role(), prev.content() + "\n\n" + t.content()));
            } else {
                merged.add(t);
            }
        }
        return merged;
    }
}
