package com.medibook.backend.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.medibook.backend.dto.AdminAppointmentPageResponse;
import com.medibook.backend.dto.AdminAppointmentResponse;
import com.medibook.backend.entity.Appointment;
import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.PaymentTransactionRepository;
import com.medibook.backend.repository.PaymentTransactionRepository.AdminAppointmentPaymentProjection;

@Service
public class AdminAppointmentQueryService {

    private static final ZoneId BUSINESS_ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int MAX_PAGE_SIZE = 50;
    private static final Set<String> APPOINTMENT_STATUSES = Set.of(
            "PENDING_PAYMENT",
            "PENDING",
            "CONFIRMED",
            "COMPLETED",
            "CANCELLED"
    );
    private static final Set<String> APPOINTMENT_FILTERS = Set.of(
            "NEEDS_CONFIRMATION",
            "PAYMENT_PENDING"
    );

    private final AppointmentRepository appointmentRepository;
    private final PaymentTransactionRepository paymentRepository;

    public AdminAppointmentQueryService(
            AppointmentRepository appointmentRepository,
            PaymentTransactionRepository paymentRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional(readOnly = true)
    public AdminAppointmentPageResponse getAppointments(
            int page,
            int size,
            String status,
            String filter,
            LocalDate fromDate,
            LocalDate toDate,
            String keyword
    ) {
        validateFilters(page, size, status, filter, fromDate, toDate);

        String normalizedStatus = normalizeOptional(status);
        String normalizedFilter = normalizeOptional(filter);
        String normalizedKeyword = normalizeOptional(keyword);

        Page<Appointment> appointmentPage =
                appointmentRepository.findAdminAppointments(
                        normalizedStatus,
                        normalizedFilter,
                        fromDate,
                        toDate,
                        normalizedKeyword,
                        PageRequest.of(page, size)
                );

        List<Appointment> appointments = appointmentPage.getContent();
        if (appointments.isEmpty()) {
            return new AdminAppointmentPageResponse(
                    List.of(),
                    appointmentPage.getNumber(),
                    appointmentPage.getSize(),
                    appointmentPage.getTotalElements(),
                    appointmentPage.getTotalPages()
            );
        }

        List<Long> appointmentIds = appointments.stream()
                .map(Appointment::getId)
                .toList();
        Map<Long, List<AdminAppointmentPaymentProjection>> paymentsByAppointment =
                groupPayments(
                        paymentRepository.findAdminPaymentsForAppointments(
                                appointmentIds
                        )
                );
        LocalDateTime now = LocalDateTime.now(BUSINESS_ZONE);

        List<AdminAppointmentResponse> rows = appointments.stream()
                .map(appointment -> toResponse(
                        appointment,
                        paymentsByAppointment.getOrDefault(
                                appointment.getId(),
                                List.of()
                        ),
                        now
                ))
                .toList();

        return new AdminAppointmentPageResponse(
                rows,
                appointmentPage.getNumber(),
                appointmentPage.getSize(),
                appointmentPage.getTotalElements(),
                appointmentPage.getTotalPages()
        );
    }

    private void validateFilters(
            int page,
            int size,
            String status,
            String filter,
            LocalDate fromDate,
            LocalDate toDate
    ) {
        if (page < 0) {
            throw badRequest("Số trang không được âm.");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw badRequest("Kích thước trang phải từ 1 đến 50.");
        }

        String normalizedStatus = normalizeOptional(status);
        if (normalizedStatus != null
                && !APPOINTMENT_STATUSES.contains(normalizedStatus)) {
            throw badRequest("Trạng thái lịch hẹn không hợp lệ.");
        }
        String normalizedFilter = normalizeOptional(filter);
        if (normalizedFilter != null
                && !APPOINTMENT_FILTERS.contains(normalizedFilter)) {
            throw badRequest("Bộ lọc lịch hẹn không hợp lệ.");
        }
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw badRequest("fromDate phải nhỏ hơn hoặc bằng toDate.");
        }
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private String normalizeOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private Map<Long, List<AdminAppointmentPaymentProjection>> groupPayments(
            List<AdminAppointmentPaymentProjection> payments
    ) {
        Map<Long, List<AdminAppointmentPaymentProjection>> grouped =
                new HashMap<>();
        for (AdminAppointmentPaymentProjection payment : payments) {
            grouped.computeIfAbsent(
                    payment.getAppointmentId(),
                    ignored -> new ArrayList<>()
            ).add(payment);
        }
        return grouped;
    }

    private AdminAppointmentResponse toResponse(
            Appointment appointment,
            List<AdminAppointmentPaymentProjection> payments,
            LocalDateTime now
    ) {
        boolean requiresReview = payments.stream()
                .anyMatch(
                        AdminAppointmentPaymentProjection::getRequiresReview
                );
        AdminAppointmentPaymentProjection successfulPayment =
                payments.stream()
                        .filter(payment ->
                                (("SEPAY".equals(payment.getProvider())
                                        || "VNPAY".equals(
                                                payment.getProvider()
                                        ))
                                        && payment.getStatus()
                                                == PaymentStatus.SUCCESS
                                        && !payment.getRequiresReview())
                        )
                        .findFirst()
                        .orElse(null);
        AdminAppointmentPaymentProjection reviewPayment = payments.stream()
                .filter(
                        AdminAppointmentPaymentProjection::getRequiresReview
                )
                .findFirst()
                .orElse(null);
        AdminAppointmentPaymentProjection displayedPayment =
                reviewPayment != null
                        ? reviewPayment
                        : successfulPayment != null
                                ? successfulPayment
                                : payments.isEmpty() ? null : payments.get(0);

        String paymentStatus = paymentStatus(displayedPayment, requiresReview, now);
        boolean canConfirm =
                "PENDING".equals(appointment.getStatus())
                        && "BOOKED".equals(
                                appointment.getSlot().getStatus()
                        )
                        && !requiresReview
                        && successfulPayment != null;

        return new AdminAppointmentResponse(
                appointment.getId(),
                appointment.getPatient().getFullName(),
                appointment.getDoctor().getFullName(),
                appointment.getDoctor().getSpecialty().getName(),
                appointment.getSlot().getSlotDate(),
                appointment.getSlot().getStartTime(),
                appointment.getSlot().getEndTime(),
                appointment.getStatus(),
                paymentStatus,
                displayedPayment == null
                        ? null
                        : displayedPayment.getProvider(),
                displayedPayment == null
                        ? null
                        : displayedPayment.getAmount(),
                requiresReview,
                canConfirm
        );
    }

    private String paymentStatus(
            AdminAppointmentPaymentProjection payment,
            boolean requiresReview,
            LocalDateTime now
    ) {
        if (requiresReview) {
            return "REQUIRES_REVIEW";
        }
        if (payment == null) {
            return "NONE";
        }
        if (payment.getStatus() == PaymentStatus.PENDING
                && payment.getExpiresAt() != null
                && !payment.getExpiresAt().isAfter(now)) {
            return "EXPIRED";
        }
        return payment.getStatus().name();
    }
}
