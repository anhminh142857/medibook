package com.medibook.backend.controller;

import java.security.Principal;
import java.time.LocalDate;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.medibook.backend.dto.AdminAppointmentPageResponse;
import com.medibook.backend.dto.AppointmentResponse;
import com.medibook.backend.service.AdminAppointmentQueryService;
import com.medibook.backend.service.DoctorAppointmentService;

@RestController
@RequestMapping("/api/admin/appointments")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
public class AdminAppointmentController {

    private final DoctorAppointmentService appointmentService;
    private final AdminAppointmentQueryService adminAppointmentQueryService;

    public AdminAppointmentController(
            DoctorAppointmentService appointmentService,
            AdminAppointmentQueryService adminAppointmentQueryService
    ) {
        this.appointmentService = appointmentService;
        this.adminAppointmentQueryService = adminAppointmentQueryService;
    }

    @GetMapping
    public ResponseEntity<AdminAppointmentPageResponse> getAppointments(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String filter,
            @RequestParam(required = false) LocalDate fromDate,
            @RequestParam(required = false) LocalDate toDate,
            @RequestParam(required = false) String keyword
    ) {
        return ResponseEntity.ok(
                adminAppointmentQueryService.getAppointments(
                        page,
                        size,
                        status,
                        filter,
                        fromDate,
                        toDate,
                        keyword
                )
        );
    }

    @PostMapping("/{appointmentId}/confirm")
    public ResponseEntity<AppointmentResponse> confirmAppointment(
            @PathVariable Long appointmentId,
            Principal principal
    ) {
        return ResponseEntity.ok(
                appointmentService.confirmAppointmentByAdmin(
                        principal.getName(),
                        appointmentId
                )
        );
    }
}
