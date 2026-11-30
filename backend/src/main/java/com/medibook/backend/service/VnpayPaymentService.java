package com.medibook.backend.service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.medibook.backend.config.VnpayProperties;
import com.medibook.backend.dto.VnpayPaymentResponse;
import com.medibook.backend.entity.Appointment;
import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.entity.PaymentTransaction;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.PaymentTransactionRepository;

@Service
public class VnpayPaymentService {

    private static final ZoneId ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");

    private final AppointmentRepository appointmentRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final VnpayGateway gateway;
    private final VnpayProperties properties;
    private final long paymentAmount;

    public VnpayPaymentService(
            AppointmentRepository appointmentRepository,
            PaymentTransactionRepository paymentRepository,
            VnpayGateway gateway,
            VnpayProperties properties,
            @Value("${app.sepay.payment-amount:0}") long paymentAmount
    ) {
        this.appointmentRepository = appointmentRepository;
        this.paymentRepository = paymentRepository;
        this.gateway = gateway;
        this.properties = properties;
        this.paymentAmount = paymentAmount;
    }

    @Transactional
    public VnpayPaymentResponse createPayment(
            String patientEmail,
            Long appointmentId,
            String clientIp
    ) {
        if (appointmentId == null || appointmentId <= 0) {
            throw error(
                    HttpStatus.BAD_REQUEST,
                    "Ma lich hen khong hop le."
            );
        }

        Appointment appointment = appointmentRepository
                .findByIdForUpdate(appointmentId)
                .orElseThrow(() -> error(
                        HttpStatus.NOT_FOUND,
                        "Lich hen khong ton tai."
                ));

        requireOwner(appointment, patientEmail);
        requireConfigured();

        if (!"ACTIVE".equals(appointment.getPatient().getStatus())) {
            throw error(
                    HttpStatus.FORBIDDEN,
                    "Tai khoan khong hoat dong."
            );
        }

        if (!"PENDING".equals(appointment.getStatus())) {
            throw error(
                    HttpStatus.CONFLICT,
                    "Chi tao thanh toan cho lich dang cho xac nhan."
            );
        }

        LocalDateTime now = LocalDateTime.now(ZONE);
        LocalDateTime appointmentStart = LocalDateTime.of(
                appointment.getSlot().getSlotDate(),
                appointment.getSlot().getStartTime()
        );

        if (!appointmentStart.isAfter(now)) {
            throw error(
                    HttpStatus.CONFLICT,
                    "Lich hen da den gio kham."
            );
        }

        if (paymentRepository.existsByAppointment_IdAndStatus(
                appointmentId,
                PaymentStatus.SUCCESS
        )) {
            throw error(
                    HttpStatus.CONFLICT,
                    "Lich hen da duoc thanh toan."
            );
        }

        List<PaymentTransaction> previousPayments = paymentRepository
                .findAllByAppointment_IdOrderByCreatedAtDescIdDesc(
                        appointmentId
                );

        if (previousPayments.stream()
                .anyMatch(PaymentTransaction::isRequiresReview)) {
            throw error(
                    HttpStatus.CONFLICT,
                    "Lich hen co giao dich can kiem tra."
            );
        }

        List<PaymentTransaction> activePayments = previousPayments.stream()
                .filter(payment ->
                        payment.getStatus() == PaymentStatus.PENDING
                                && payment.getExpiresAt().isAfter(now)
                )
                .toList();

        if (activePayments.size() > 1) {
            throw error(
                    HttpStatus.CONFLICT,
                    "Co nhieu giao dich dang cho. Can kiem tra truoc khi tiep tuc."
            );
        }

        if (!activePayments.isEmpty()) {
            PaymentTransaction existing = activePayments.get(0);

            if (!"VNPAY".equals(existing.getProvider())) {
                throw error(
                        HttpStatus.CONFLICT,
                        "Lich hen dang co giao dich cua cong thanh toan khac."
                );
            }

            if (existing.getPaymentUrl() == null
                    || existing.getPaymentUrl().isBlank()) {
                LocalDateTime createdAt = existing.getCreatedAt() == null
                        ? now
                        : existing.getCreatedAt();
                existing.setPaymentUrl(gateway.createPaymentUrl(
                        existing.getTxnRef(),
                        existing.getAmount(),
                        createdAt,
                        existing.getExpiresAt(),
                        clientIp
                ));
            }

            return toResponse(existing);
        }

        LocalDateTime expiresAt =
                now.plusMinutes(properties.getExpireMinutes());

        if (expiresAt.isAfter(appointmentStart)) {
            expiresAt = appointmentStart;
        }

        PaymentTransaction payment = new PaymentTransaction();
        payment.setAppointment(appointment);
        payment.setProvider("VNPAY");
        payment.setCurrency("VND");
        payment.setAmount(paymentAmount);
        payment.setStatus(PaymentStatus.PENDING);
        payment.setCreatedAt(now);
        payment.setExpiresAt(expiresAt);
        payment.setTxnRef("TMP" + UUID.randomUUID()
                .toString()
                .replace("-", ""));

        paymentRepository.saveAndFlush(payment);

        Long paymentId = payment.getId();

        if (paymentId == null || paymentId <= 0) {
            throw error(
                    HttpStatus.CONFLICT,
                    "Khong the tao ma tham chieu VNPay."
            );
        }

        String txnRef = "MB" + Long.toString(paymentId, 36)
                .toUpperCase(Locale.ROOT);

        if (!txnRef.matches("[A-Za-z0-9]{1,100}")
                || paymentRepository.findByTxnRef(txnRef).isPresent()) {
            throw error(
                    HttpStatus.CONFLICT,
                    "Ma tham chieu VNPay da ton tai hoac khong hop le."
            );
        }

        payment.setTxnRef(txnRef);
        payment.setPaymentUrl(gateway.createPaymentUrl(
                txnRef,
                payment.getAmount(),
                now,
                expiresAt,
                clientIp
        ));
        paymentRepository.saveAndFlush(payment);

        return toResponse(payment);
    }

    private void requireConfigured() {
        try {
            properties.requireConfigured();
        } catch (IllegalStateException exception) {
            throw error(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    exception.getMessage()
            );
        }

        if (paymentAmount <= 0
                || paymentAmount > 9_999_999_999L) {
            throw error(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "So tien thanh toan VNPay chua duoc cau hinh hop le."
            );
        }
    }

    private void requireOwner(
            Appointment appointment,
            String patientEmail
    ) {
        if (patientEmail == null
                || appointment.getPatient() == null
                || !patientEmail.equals(
                        appointment.getPatient().getEmail()
                )) {
            throw error(
                    HttpStatus.FORBIDDEN,
                    "Ban khong duoc truy cap thanh toan cua nguoi khac."
            );
        }
    }

    private VnpayPaymentResponse toResponse(PaymentTransaction payment) {
        return new VnpayPaymentResponse(
                payment.getPaymentUrl(),
                payment.getId(),
                payment.getTxnRef(),
                payment.getAmount(),
                payment.getExpiresAt(),
                payment.getStatus().name()
        );
    }

    private ResponseStatusException error(
            HttpStatus status,
            String message
    ) {
        return new ResponseStatusException(status, message);
    }
}
