package com.fitzone.ai;

import java.time.Duration;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.errors.AnthropicIoException;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.errors.BadRequestException;
import com.anthropic.errors.InternalServerException;
import com.anthropic.errors.NoCredentialsException;
import com.anthropic.errors.PaymentRequiredException;
import com.anthropic.errors.PermissionDeniedException;
import com.anthropic.errors.RateLimitException;
import com.anthropic.errors.UnauthorizedException;
import com.anthropic.models.beta.AnthropicBeta;
import com.anthropic.models.beta.messages.BetaCacheControlEphemeral;
import com.anthropic.models.beta.messages.BetaOutputConfig;
import com.anthropic.models.beta.messages.BetaStopReason;
import com.anthropic.models.beta.messages.BetaTextBlockParam;
import com.anthropic.models.beta.messages.MessageCreateParams;
import com.anthropic.models.beta.messages.StructuredMessage;
import com.anthropic.models.beta.messages.StructuredMessageCreateParams;
import com.anthropic.models.beta.messages.StructuredOutputConfig;
import com.anthropic.models.beta.messages.StructuredTextBlock;
import com.fitzone.common.ApiException;
import com.fitzone.config.AppProperties;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;

/**
 * The only place FitZone talks to Claude.
 *
 * <p>Every AI feature asks for <b>structured output</b>: we pass a Java record type, the SDK turns it into
 * a JSON schema, Claude's reply is constrained to that schema, and the SDK parses it back into the record.
 * We then run Bean Validation on the record (ranges, sizes, required fields) before anything reaches
 * the frontend. API failures become {@link ApiException}s with messages that are safe to show to the user.
 */
@Component
public class ClaudeClient {

    private static final Logger log = LoggerFactory.getLogger(ClaudeClient.class);

    /** A validated AI result plus the model that produced it (it may be a fallback model). */
    public record Result<T>(T value, String model) {}

    private final AppProperties.Ai config;
    private final Validator validator;
    private final AnthropicClient client;

    public ClaudeClient(AppProperties props, Validator validator) {
        this.config = props.ai();
        this.validator = validator;
        this.client = buildClient(config);
    }

    private static AnthropicClient buildClient(AppProperties.Ai config) {
        try {
            // fromEnv() reads ANTHROPIC_API_KEY, or the credentials saved by `ant auth login`.
            AnthropicOkHttpClient.Builder builder = AnthropicOkHttpClient.builder()
                .fromEnv()
                .timeout(Duration.ofSeconds(120));
            if (config.apiKey() != null && !config.apiKey().isBlank()) {
                builder.apiKey(config.apiKey());
            }
            AnthropicClient c = builder.build();
            log.info("Claude client ready (model {}, effort {})", config.model(), config.effort());
            return c;
        } catch (Exception e) {
            log.warn("Claude client not configured ({}). AI features will return 503 until ANTHROPIC_API_KEY is set.",
                e.getMessage());
            return null;
        }
    }

    /**
     * True when credentials are present: the API key setting, the usual environment variables, or the
     * profile folder `ant auth login` creates. Lets the UI show "AI not set up" before the first request.
     */
    public boolean isConfigured() {
        if (client == null) {
            return false;
        }
        if (notBlank(config.apiKey()) || notBlank(System.getenv("ANTHROPIC_API_KEY"))
            || notBlank(System.getenv("ANTHROPIC_AUTH_TOKEN")) || notBlank(System.getenv("ANTHROPIC_PROFILE"))) {
            return true;
        }
        return java.nio.file.Files.isDirectory(
            java.nio.file.Path.of(System.getProperty("user.home"), ".config", "anthropic"));
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    public String model() {
        return config.model();
    }

    /**
     * Sends one request and returns the parsed, validated result.
     *
     * @param feature       short name for logs ("meal-parse", "coach"...)
     * @param type          record type Claude must answer with
     * @param system        system prompt
     * @param cacheSystem   mark the system prompt for prompt caching (worth it for long, stable prompts)
     * @param conversation  adds the user / assistant messages
     */
    public <T> Result<T> structured(String feature, Class<T> type, String system, boolean cacheSystem,
                                    Consumer<StructuredMessageCreateParams.Builder<T>> conversation) {
        if (client == null) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "AI is not set up yet. Set ANTHROPIC_API_KEY and restart the backend.");
        }

        BetaTextBlockParam.Builder systemBlock = BetaTextBlockParam.builder().text(system);
        if (cacheSystem) {
            systemBlock.cacheControl(BetaCacheControlEphemeral.builder().build());
        }

        // JSON schema derived from the record, plus effort (thinking depth; Opus 5.5 always thinks adaptively).
        StructuredOutputConfig<T> output = StructuredOutputConfig.<T>builder()
            .format(type)
            .effort(BetaOutputConfig.Effort.of(config.effort().toLowerCase()))
            .build();

        StructuredMessageCreateParams.Builder<T> builder = MessageCreateParams.builder()
            .model(config.model())
            .maxTokens(config.maxTokens())
            .systemOfBetaTextBlockParams(List.of(systemBlock.build()))
            .outputConfig(output);
        if (config.refusalFallback()) {
            // If Claude's safety filters decline a request, the API retries it on a fallback model (beta).
            builder.addBeta(AnthropicBeta.SERVER_SIDE_FALLBACK_2026_07_01).fallbacksDefault();
        }
        conversation.accept(builder);

        StructuredMessage<T> message = send(feature, builder.build());
        T value = extract(feature, message);
        validate(feature, value);
        return new Result<>(value, message.model().asString());
    }

    private <T> StructuredMessage<T> send(String feature, StructuredMessageCreateParams<T> params) {
        long started = System.currentTimeMillis();
        try {
            StructuredMessage<T> message = client.beta().messages().create(params);
            log.info("AI {}: {} ms, model {}, input {} tok (cache read {}), output {} tok", feature,
                System.currentTimeMillis() - started, message.model().asString(), message.usage().inputTokens(),
                message.usage().cacheReadInputTokens().orElse(0L), message.usage().outputTokens());
            return message;
        } catch (UnauthorizedException | PermissionDeniedException | NoCredentialsException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "AI is not set up correctly: check ANTHROPIC_API_KEY.", e);
        } catch (PaymentRequiredException e) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "AI is unavailable: the Claude account needs credits or billing set up.", e);
        } catch (RateLimitException e) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "AI is busy right now. Try again in a minute.", e);
        } catch (InternalServerException e) { // includes 529 overloaded and 503 unavailable
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "AI service is temporarily unavailable. Try again shortly.", e);
        } catch (BadRequestException e) {
            log.error("AI {} request rejected: {}", feature, e.getMessage());
            throw new ApiException(HttpStatus.BAD_GATEWAY, "The AI couldn't process this request.", e);
        } catch (AnthropicIoException e) {
            throw new ApiException(HttpStatus.GATEWAY_TIMEOUT, "Couldn't reach the AI service. Check your connection.", e);
        } catch (AnthropicServiceException e) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "The AI service returned an error.", e);
        }
    }

    private <T> T extract(String feature, StructuredMessage<T> message) {
        BetaStopReason stop = message.stopReason().orElse(null);
        if (BetaStopReason.REFUSAL.equals(stop)) {
            log.warn("AI {} refused: {}", feature, message.stopDetails().flatMap(d -> d.explanation()).orElse("-"));
            throw new ApiException(HttpStatus.UNPROCESSABLE_CONTENT,
                "The AI couldn't help with that. Try rephrasing your request.");
        }
        if (BetaStopReason.MAX_TOKENS.equals(stop)) {
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                "The AI response was too long and got cut off. Try a shorter request.");
        }
        try {
            return message.content().stream()
                .flatMap(block -> block.text().stream())
                .map(StructuredTextBlock::text) // parses the JSON into the record
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("no text block in response"));
        } catch (RuntimeException e) {
            log.error("AI {} returned unparseable output", feature, e);
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                "The AI returned data in an unexpected format. Please try again.", e);
        }
    }

    /** Backend check of the AI's JSON: required fields, number ranges, list sizes. */
    private <T> void validate(String feature, T value) {
        Set<ConstraintViolation<T>> violations = validator.validate(value);
        if (!violations.isEmpty()) {
            String details = violations.stream()
                .map(v -> v.getPropertyPath() + " " + v.getMessage())
                .collect(Collectors.joining("; "));
            log.warn("AI {} output failed validation: {}", feature, details);
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                "The AI response didn't pass our checks. Please try again.");
        }
    }
}
