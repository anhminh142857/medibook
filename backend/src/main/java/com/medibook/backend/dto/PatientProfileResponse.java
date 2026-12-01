package com.medibook.backend.dto;

import java.time.LocalDate;

public record PatientProfileResponse(
        String fullName,
        String email,
        String phone,
        LocalDate dateOfBirth,
        String gender,
        String address
) {
}
