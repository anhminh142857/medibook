package com.medibook.backend.controller;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.medibook.backend.dto.AdminDashboardSummaryResponse;
import com.medibook.backend.service.AdminDashboardSummaryService;

@RestController
@RequestMapping("/api/admin/dashboard")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class AdminDashboardSummaryController {

    private static final ZoneId BUSINESS_ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");
    private static final long MAX_RANGE_DAYS = 366;
    private static final int DEFAULT_RANGE_DAYS = 30;

    private final AdminDashboardSummaryService summaryService;

    public AdminDashboardSummaryController(
            AdminDashboardSummaryService summaryService
    ) {
        this.summaryService = summaryService;
    }

    @GetMapping("/summary")
    public ResponseEntity<?> getSummary(
            @RequestParam(name = "from", required = false) String fromValue,
            @RequestParam(name = "to", required = false) String toValue
    ) {
        DateRange range;
        try {
            range = resolveRange(fromValue, toValue);
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(
                    new ErrorResponse(exception.getMessage())
            );
        }

        AdminDashboardSummaryResponse response =
                summaryService.getSummary(range.from(), range.to());
        return ResponseEntity.ok(response);
    }

    private DateRange resolveRange(
            String fromValue,
            String toValue
    ) {
        LocalDate today = LocalDate.now(BUSINESS_ZONE);
        LocalDate to = toValue == null
                ? today
                : parseDate(toValue, "to");
        LocalDate from = fromValue == null
                ? to.minusDays(DEFAULT_RANGE_DAYS - 1L)
                : parseDate(fromValue, "from");

        if (from.isAfter(to)) {
            throw new IllegalArgumentException(
                    "Tham số 'from' phải nhỏ hơn hoặc bằng 'to'."
            );
        }

        long rangeDays = ChronoUnit.DAYS.between(from, to) + 1;
        if (rangeDays > MAX_RANGE_DAYS) {
            throw new IllegalArgumentException(
                    "Khoảng ngày tối đa là 366 ngày."
            );
        }

        if (to.equals(LocalDate.MAX)) {
            throw new IllegalArgumentException(
                    "Tham số 'to' nằm ngoài khoảng ngày được hỗ trợ."
            );
        }

        return new DateRange(from, to);
    }

    private LocalDate parseDate(String value, String parameterName) {
        if (!value.matches("\\d{4}-\\d{2}-\\d{2}")) {
            throw new IllegalArgumentException(
                    "Tham số '" + parameterName
                            + "' phải có định dạng YYYY-MM-DD."
            );
        }

        try {
            return LocalDate.parse(value, DateTimeFormatter.ISO_LOCAL_DATE);
        } catch (DateTimeParseException exception) {
            throw new IllegalArgumentException(
                    "Tham số '" + parameterName
                            + "' phải có định dạng YYYY-MM-DD."
            );
        }
    }

    private record DateRange(
            LocalDate from,
            LocalDate to
    ) {
    }

    public record ErrorResponse(String message) {
    }
}
