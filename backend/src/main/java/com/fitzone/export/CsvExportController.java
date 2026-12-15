package com.fitzone.export;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.fitzone.common.ApiException;
import com.fitzone.common.DateRange;
import com.fitzone.expense.ExpenseService;
import com.fitzone.meal.MealService;
import com.fitzone.weight.WeightLogRepository;
import com.fitzone.workout.WorkoutService;

/**
 * GET /api/export/{meals|workouts|expenses|weights}.csv?from=2026-12-01&to=2026-12-31
 * Defaults to the last 30 days. Opens straight in Excel / Google Sheets (UTF-8 with BOM).
 */
@RestController
@RequestMapping("/api/export")
public class CsvExportController {

    private final MealService meals;
    private final WorkoutService workouts;
    private final ExpenseService expenses;
    private final WeightLogRepository weights;
    private final Clock clock;

    public CsvExportController(MealService meals, WorkoutService workouts, ExpenseService expenses,
                               WeightLogRepository weights, Clock clock) {
        this.meals = meals;
        this.workouts = workouts;
        this.expenses = expenses;
        this.weights = weights;
        this.clock = clock;
    }

    @GetMapping("/{type}.csv")
    public ResponseEntity<byte[]> export(@PathVariable String type,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate end = to != null ? to : LocalDate.now(clock);
        DateRange range = new DateRange(from != null ? from : end.minusDays(29), end);

        String csv = switch (type) {
            case "meals" -> mealsCsv(range);
            case "workouts" -> workoutsCsv(range);
            case "expenses" -> expensesCsv(range);
            case "weights" -> weightsCsv(range);
            default -> throw ApiException.notFound("Export type '" + type + "'");
        };

        String filename = "fitzone-" + type + "-" + range.from() + "-to-" + range.to() + ".csv";
        byte[] bom = {(byte) 0xEF, (byte) 0xBB, (byte) 0xBF}; // lets Excel detect UTF-8 (the rupee sign, Hindi food names)
        byte[] body = csv.getBytes(StandardCharsets.UTF_8);
        byte[] out = new byte[bom.length + body.length];
        System.arraycopy(bom, 0, out, 0, bom.length);
        System.arraycopy(body, 0, out, bom.length, body.length);

        return ResponseEntity.ok()
            .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
            .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename).build().toString())
            .body(out);
    }

    private String mealsCsv(DateRange range) {
        StringBuilder sb = row(new StringBuilder(), "date", "meal", "food", "quantity", "unit", "calories", "protein_g", "carbs_g", "fats_g", "source");
        meals.list(range).forEach(m -> m.items().forEach(i -> row(sb, m.date(), m.mealType(), i.name(), i.quantity(),
            i.unit(), i.calories(), i.protein(), i.carbs(), i.fats(), m.source())));
        return sb.toString();
    }

    private String workoutsCsv(DateRange range) {
        StringBuilder sb = row(new StringBuilder(), "date", "body_parts", "exercise", "set", "reps", "weight_kg", "duration_min", "notes");
        workouts.list(range).forEach(w -> {
            String parts = w.bodyParts().stream().map(Enum::name).collect(Collectors.joining(" + "));
            if (w.exercises().isEmpty()) {
                row(sb, w.date(), parts, "", "", "", "", w.durationMinutes(), w.notes());
            }
            w.exercises().forEach(e -> {
                var sets = e.sets() == null ? List.<com.fitzone.workout.WorkoutLog.SetEntry>of() : e.sets();
                for (int i = 0; i < Math.max(1, sets.size()); i++) {
                    var s = i < sets.size() ? sets.get(i) : null;
                    row(sb, w.date(), parts, e.name(), s == null ? "" : i + 1, s == null ? "" : s.reps(),
                        s == null ? "" : s.weightKg(), w.durationMinutes(), e.notes());
                }
            });
        });
        return sb.toString();
    }

    private String expensesCsv(DateRange range) {
        StringBuilder sb = row(new StringBuilder(), "date", "category", "amount_inr", "note");
        expenses.list(range).forEach(e -> row(sb, e.date(), e.category(), e.amount().toPlainString(), e.note()));
        return sb.toString();
    }

    private String weightsCsv(DateRange range) {
        StringBuilder sb = row(new StringBuilder(), "date", "weight_kg");
        weights.findInRange(range.from(), range.to()).forEach(w -> row(sb, w.date(), w.weightKg()));
        return sb.toString();
    }

    /** Appends one CSV line, quoting values that contain commas, quotes or line breaks. */
    private static StringBuilder row(StringBuilder sb, Object... values) {
        for (int i = 0; i < values.length; i++) {
            if (i > 0) sb.append(',');
            sb.append(escape(values[i]));
        }
        return sb.append("\r\n");
    }

    static String escape(Object value) {
        if (value == null) return "";
        String s = value.toString();
        // Stop spreadsheet apps from running a note like "=HYPERLINK(...)" as a formula.
        if (!s.isEmpty() && "=+-@".indexOf(s.charAt(0)) >= 0 && !(value instanceof Number)) {
            s = "'" + s;
        }
        if (s.contains(",") || s.contains("\"") || s.contains("\n") || s.contains("\r")) {
            s = "\"" + s.replace("\"", "\"\"") + "\"";
        }
        return s;
    }
}
