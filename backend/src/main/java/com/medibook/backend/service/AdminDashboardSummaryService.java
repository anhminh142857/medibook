package com.medibook.backend.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.medibook.backend.dto.AdminDashboardSummaryResponse;
import com.medibook.backend.entity.Appointment;
import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.PaymentTransactionRepository;

@Service
public class AdminDashboardSummaryService {

    private static final ZoneId BUSINESS_ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");

    private final AppointmentRepository appointmentRepository;
    private final PaymentTransactionRepository paymentRepository;

    public AdminDashboardSummaryService(
            AppointmentRepository appointmentRepository,
            PaymentTransactionRepository paymentRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional(readOnly = true)
    public AdminDashboardSummaryResponse getSummary(
            LocalDate from,
            LocalDate to
    ) {
        var counts = appointmentRepository.countStatusesBySlotDate(from, to);
        var paymentCounts = paymentRepository.countPendingAndExpired(
                PaymentStatus.PENDING,
                from.atStartOfDay(),
                to.plusDays(1).atStartOfDay(),
                LocalDateTime.now(BUSINESS_ZONE)
        );

        LocalDateTime paymentRangeStart = from.atStartOfDay();
        LocalDateTime paymentRangeEnd = to.plusDays(1).atStartOfDay();

        List<PaymentTransactionRepository.ProviderPaymentSummaryProjection>
                providerRows = paymentRepository.summarizePaidByProvider(
                        PaymentStatus.SUCCESS,
                        paymentRangeStart,
                        paymentRangeEnd
                );

        Map<String, AdminDashboardSummaryResponse.ProviderPayment>
                providerTotals = new LinkedHashMap<>();
        providerTotals.put(
                "SEPAY",
                new AdminDashboardSummaryResponse.ProviderPayment(
                        "SEPAY",
                        0,
                        0
                )
        );
        providerTotals.put(
                "VNPAY",
                new AdminDashboardSummaryResponse.ProviderPayment(
                        "VNPAY",
                        0,
                        0
                )
        );

        long paidCount = 0;
        long paidAmount = 0;
        for (var row : providerRows) {
            long rowPaidCount = valueOrZero(row.getPaidCount());
            long rowPaidAmount = valueOrZero(row.getPaidAmount());
            paidCount += rowPaidCount;
            paidAmount += rowPaidAmount;
            providerTotals.put(
                    row.getProvider(),
                    new AdminDashboardSummaryResponse.ProviderPayment(
                            row.getProvider(),
                            rowPaidCount,
                            rowPaidAmount
                    )
            );
        }

        List<AppointmentRepository.DailyAppointmentCountProjection> dailyRows =
                appointmentRepository.countBySlotDate(from, to);
        Map<LocalDate, Long> countsByDate = new HashMap<>();
        for (var row : dailyRows) {
            countsByDate.put(
                    row.getAppointmentDate(),
                    valueOrZero(row.getAppointmentCount())
            );
        }

        List<AdminDashboardSummaryResponse.DailyAppointment> daily =
                new ArrayList<>();
        for (LocalDate date = from; !date.isAfter(to); date = date.plusDays(1)) {
            daily.add(
                    new AdminDashboardSummaryResponse.DailyAppointment(
                            date,
                            countsByDate.getOrDefault(date, 0L)
                    )
            );
        }

        List<AdminDashboardSummaryResponse.TopDoctor> topDoctors =
                appointmentRepository.findTopDoctorsBySlotDate(
                                from,
                                to,
                                PageRequest.of(0, 5)
                        )
                        .stream()
                        .map(row ->
                                new AdminDashboardSummaryResponse.TopDoctor(
                                        row.getDoctorId(),
                                        row.getDoctorName(),
                                        valueOrZero(row.getAppointmentCount())
                                )
                        )
                        .toList();

        List<Appointment> recentEntities =
                appointmentRepository.findRecentBySlotDate(
                        from,
                        to,
                        PageRequest.of(0, 10)
                );
        Map<Long, PaymentTransactionRepository.RecentPaymentProjection>
                latestPaymentByAppointment =
                getLatestPayments(recentEntities);

        LocalDateTime now = LocalDateTime.now(BUSINESS_ZONE);
        List<AdminDashboardSummaryResponse.RecentAppointment> recent =
                recentEntities.stream()
                        .map(appointment -> toRecentAppointment(
                                appointment,
                                latestPaymentByAppointment.get(
                                        appointment.getId()
                                ),
                                now
                        ))
                        .toList();

        return new AdminDashboardSummaryResponse(
                new AdminDashboardSummaryResponse.Range(from, to),
                new AdminDashboardSummaryResponse.AppointmentCounts(
                        valueOrZero(counts.getTotal()),
                        valueOrZero(counts.getPending()),
                        valueOrZero(counts.getConfirmed()),
                        valueOrZero(counts.getCompleted()),
                        valueOrZero(counts.getCancelled())
                ),
                new AdminDashboardSummaryResponse.PaymentSummary(
                        paidCount,
                        valueOrZero(paymentCounts.getPendingCount()),
                        valueOrZero(paymentCounts.getExpiredCount()),
                        paidAmount,
                        "VND",
                        List.copyOf(providerTotals.values())
                ),
                daily,
                topDoctors,
                recent
        );
    }

    private Map<Long, PaymentTransactionRepository.RecentPaymentProjection>
            getLatestPayments(
            List<Appointment> appointments
    ) {
        if (appointments.isEmpty()) {
            return Map.of();
        }

        List<Long> appointmentIds = appointments.stream()
                .map(Appointment::getId)
                .toList();
        List<PaymentTransactionRepository.RecentPaymentProjection>
                transactions =
                paymentRepository
                        .findRecentPaymentsForAppointments(
                                appointmentIds
                        );

        Map<Long, PaymentTransactionRepository.RecentPaymentProjection>
                latestByAppointment =
                new HashMap<>();
        for (var transaction : transactions) {
            latestByAppointment.putIfAbsent(
                    transaction.getAppointmentId(),
                    transaction
            );
        }
        return latestByAppointment;
    }

    private AdminDashboardSummaryResponse.RecentAppointment
            toRecentAppointment(
                    Appointment appointment,
                    PaymentTransactionRepository.RecentPaymentProjection
                            payment,
                    LocalDateTime now
            ) {
        String paymentStatus = null;
        String paymentProvider = null;
        if (payment != null) {
            paymentStatus = payment.getRequiresReview()
                    ? "REQUIRES_REVIEW"
                    : payment.getStatus().name();
            if (!payment.getRequiresReview()
                    && payment.getStatus() == PaymentStatus.PENDING
                            && !payment.getExpiresAt().isAfter(now)
            ) {
                paymentStatus = "EXPIRED";
            }
            paymentProvider = payment.getProvider();
        }

        return new AdminDashboardSummaryResponse.RecentAppointment(
                appointment.getId(),
                appointment.getPatient().getFullName(),
                appointment.getDoctor().getFullName(),
                appointment.getSlot().getSlotDate(),
                appointment.getSlot().getStartTime(),
                appointment.getSlot().getEndTime(),
                appointment.getStatus(),
                paymentStatus,
                paymentProvider
        );
    }

    private long valueOrZero(Long value) {
        return value == null ? 0 : value;
    }
}
