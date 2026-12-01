package com.medibook.backend.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record DoctorAppointmentResponse(
        Long id,
        Long patientId,
        String patientName,
        Long doctorId,
        String doctorName,
        Long slotId,
        LocalDate slotDate,
        LocalTime startTime,
        LocalTime endTime,
        String status,
        String paymentStatus,
        String paymentProvider,
        Long paidAmount
) {
}
