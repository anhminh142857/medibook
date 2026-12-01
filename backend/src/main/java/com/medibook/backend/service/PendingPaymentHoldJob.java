package com.medibook.backend.service;

import java.time.LocalDateTime;
import java.time.ZoneId;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.medibook.backend.entity.Appointment;
import com.medibook.backend.entity.AppointmentSlot;
import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.entity.PaymentTransaction;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.AppointmentSlotRepository;
import com.medibook.backend.repository.PaymentTransactionRepository;

@Service
public class PendingPaymentHoldJob {

    private static final Logger log =
            LoggerFactory.getLogger(PendingPaymentHoldJob.class);
    private static final ZoneId ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");
    private static final long HOLD_MINUTES = 15;

    private final AppointmentRepository appointmentRepository;
    private final AppointmentSlotRepository slotRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final EmailNotificationService emailNotificationService;

    public PendingPaymentHoldJob(
            AppointmentRepository appointmentRepository,
            AppointmentSlotRepository slotRepository,
            PaymentTransactionRepository paymentRepository,
            EmailNotificationService emailNotificationService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.slotRepository = slotRepository;
        this.paymentRepository = paymentRepository;
        this.emailNotificationService = emailNotificationService;
    }

    @Scheduled(fixedRate = 60_000)
    @Transactional
    public void cancelExpiredPaymentHolds() {
        LocalDateTime now = LocalDateTime.now(ZONE);
        LocalDateTime cutoff = now.minusMinutes(HOLD_MINUTES);

        for (Appointment candidate : appointmentRepository
                .findPendingPaymentAppointments()) {
            cancelIfExpired(candidate.getId(), cutoff);
        }
    }

    @Transactional
    public void cancelIfExpired(Long appointmentId, LocalDateTime cutoff) {
        Appointment appointment = appointmentRepository
                .findByIdForUpdate(appointmentId)
                .orElse(null);

        if (appointment == null
                || !"PENDING_PAYMENT".equals(appointment.getStatus())
                || appointment.getCreatedAt() == null
                || appointment.getCreatedAt().isAfter(cutoff)) {
            return;
        }

        var payments = paymentRepository
                .findAllByAppointment_IdForUpdate(appointmentId);
        LocalDateTime now = LocalDateTime.now(ZONE);

        boolean protectedPayment = payments.stream().anyMatch(payment ->
                payment.getStatus() == PaymentStatus.SUCCESS
                        || (payment.getStatus() == PaymentStatus.PENDING
                                && payment.getExpiresAt() != null
                                && payment.getExpiresAt().isAfter(now))
                        || payment.isRequiresReview()
        );

        if (protectedPayment) {
            return;
        }

        AppointmentSlot slot = slotRepository
                .findByIdForUpdate(appointment.getSlot().getId())
                .orElse(null);

        if (slot == null || !"BOOKED".equals(slot.getStatus())) {
            return;
        }

        appointment.setStatus("CANCELLED");
        slot.setStatus("AVAILABLE");
        appointmentRepository.save(appointment);
        slotRepository.save(slot);

        log.info(
                "Da tu dong huy lich hen het han thanh toan id={}, mo lai slot id={}",
                appointment.getId(),
                slot.getId()
        );

        sendExpiryEmail(appointment);
    }

    private void sendExpiryEmail(Appointment appointment) {
        try {
            emailNotificationService.sendAfterCommit(
                    appointment.getPatient().getEmail(),
                    "MediBook - Lịch đặt đã hết hạn thanh toán",
                    "<p>Lịch hẹn #" + appointment.getId()
                            + " đã hết hạn thanh toán. Vui lòng đặt lại khung giờ khám.</p>"
            );
        } catch (RuntimeException exception) {
            log.error(
                    "Khong the gui email het han cho lich hen id={}. "
                            + "Trang thai lich da duoc cap nhat.",
                    appointment.getId()
            );
        }
    }
}
