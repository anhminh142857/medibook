package com.medibook.backend.dto;

public record PatientProfileRequest(
        String fullName,
        String phone,
        String dateOfBirth,
        String gender,
        String address
) {
}
