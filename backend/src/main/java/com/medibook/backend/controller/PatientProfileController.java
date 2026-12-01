package com.medibook.backend.controller;

import java.security.Principal;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.medibook.backend.dto.PatientProfileRequest;
import com.medibook.backend.dto.PatientProfileResponse;
import com.medibook.backend.service.PatientProfileService;

@RestController
@RequestMapping("/api/patients/me")
@PreAuthorize("hasAuthority('ROLE_PATIENT')")
public class PatientProfileController {

    private final PatientProfileService profileService;

    public PatientProfileController(PatientProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping
    public PatientProfileResponse getProfile(Principal principal) {
        return profileService.getProfile(principal.getName());
    }

    @PutMapping
    public ResponseEntity<?> updateProfile(
            Principal principal,
            @RequestBody PatientProfileRequest request
    ) {
        try {
            return ResponseEntity.ok(
                    profileService.updateProfile(
                            principal.getName(),
                            request
                    )
            );
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(
                    new ErrorResponse(exception.getMessage())
            );
        }
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleInvalidRequestBody() {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
                new ErrorResponse("Dữ liệu hồ sơ không hợp lệ.")
        );
    }

    public record ErrorResponse(String message) {
    }
}
