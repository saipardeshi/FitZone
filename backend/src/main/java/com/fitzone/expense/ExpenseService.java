package com.fitzone.expense;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.stereotype.Service;

import com.fitzone.common.ApiException;
import com.fitzone.common.DateRange;

/**
 * Expense CRUD and the totals behind the donut chart.
 */
@Service
public class ExpenseService {

    /** Day + month totals and the month split by category. */
    public record Totals(LocalDate date, BigDecimal dayTotal, YearMonth month, BigDecimal monthTotal,
                         Map<Expense.Category, BigDecimal> monthByCategory) {}

    private final ExpenseRepository repo;
    private final Clock clock;

    public ExpenseService(ExpenseRepository repo, Clock clock) {
        this.repo = repo;
        this.clock = clock;
    }

    public List<Expense> list(DateRange range) {
        return repo.findInRange(range.from(), range.to());
    }

    public Expense get(String id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Expense"));
    }

    public Expense create(Expense e) {
        return repo.save(e.withServerFields(null, clock.instant()));
    }

    public Expense update(String id, Expense e) {
        Expense existing = get(id);
        return repo.save(e.withServerFields(id, existing.createdAt()));
    }

    public void delete(String id) {
        if (!repo.existsById(id)) {
            throw ApiException.notFound("Expense");
        }
        repo.deleteById(id);
    }

    public Totals totals(LocalDate date) {
        YearMonth month = YearMonth.from(date);
        List<Expense> monthExpenses = list(DateRange.month(month));
        BigDecimal day = sum(monthExpenses.stream().filter(e -> e.date().equals(date)).toList());
        return new Totals(date, day, month, sum(monthExpenses), byCategory(monthExpenses));
    }

    public static BigDecimal sum(List<Expense> expenses) {
        return expenses.stream().map(Expense::amount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /** Every category present (zero when unused) so the chart legend is stable. */
    public static Map<Expense.Category, BigDecimal> byCategory(List<Expense> expenses) {
        Map<Expense.Category, BigDecimal> map = new EnumMap<>(Expense.Category.class);
        for (Expense.Category c : Expense.Category.values()) {
            map.put(c, BigDecimal.ZERO);
        }
        expenses.forEach(e -> map.merge(e.category(), e.amount(), BigDecimal::add));
        return map;
    }

    public static Map<LocalDate, BigDecimal> byDay(List<Expense> expenses) {
        Map<LocalDate, BigDecimal> map = new TreeMap<>();
        expenses.forEach(e -> map.merge(e.date(), e.amount(), BigDecimal::add));
        return map;
    }
}
