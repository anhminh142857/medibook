package com.medibook.backend.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record AdminAppointmentResponse(
        Long id,
        String patientName,
        String doctorName,
        String specialtyName,
        LocalDate slotDate,
        LocalTime startTime,
        LocalTime endTime,
        String status,
        String paymentStatus,
        String paymentProvider,
        Long depositAmount,
        boolean requiresReview,
        boolean canConfirm
) {
}
