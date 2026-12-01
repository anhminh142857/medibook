package com.medibook.backend.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

public record AdminDashboardSummaryResponse(
        Range range,
        AppointmentCounts appointmentCounts,
        PaymentSummary payment,
        List<DailyAppointment> dailyAppointments,
        List<TopDoctor> topDoctors,
        List<RecentAppointment> recentAppointments
) {

    public record Range(
            LocalDate from,
            LocalDate to
    ) {
    }

    public record AppointmentCounts(
            long total,
            long pending,
            long confirmed,
            long completed,
            long cancelled
    ) {
    }

    public record PaymentSummary(
            long paidCount,
            long pendingCount,
            long expiredCount,
            long paidAmount,
            String currency,
            List<ProviderPayment> byProvider
    ) {
    }

    public record ProviderPayment(
            String provider,
            long paidCount,
            long paidAmount
    ) {
    }

    public record DailyAppointment(
            LocalDate date,
            long count
    ) {
    }

    public record TopDoctor(
            Long doctorId,
            String doctorName,
            long appointmentCount
    ) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record RecentAppointment(
            Long id,
            String patientName,
            String doctorName,
            LocalDate slotDate,
            LocalTime startTime,
            LocalTime endTime,
            String status,
            String paymentStatus,
            String paymentProvider
    ) {
    }
}
