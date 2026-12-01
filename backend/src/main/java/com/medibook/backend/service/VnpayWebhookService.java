package com.medibook.backend.service;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.medibook.backend.config.VnpayProperties;
import com.medibook.backend.dto.VnpayIpnResponse;
import com.medibook.backend.entity.Appointment;
import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.entity.PaymentTransaction;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.PaymentTransactionRepository;

@Service
public class VnpayWebhookService {

    private static final Logger log =
            LoggerFactory.getLogger(VnpayWebhookService.class);

    private static final ZoneId ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");

    private static final DateTimeFormatter PAY_DATE =
            DateTimeFormatter.ofPattern("uuuuMMddHHmmss");

    private final AppointmentRepository appointmentRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final VnpayGateway gateway;
    private final VnpayProperties properties;
    private final AppointmentService appointmentService;

    public VnpayWebhookService(
            AppointmentRepository appointmentRepository,
            PaymentTransactionRepository paymentRepository,
            VnpayGateway gateway,
            VnpayProperties properties,
            AppointmentService appointmentService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.paymentRepository = paymentRepository;
        this.gateway = gateway;
        this.properties = properties;
        this.appointmentService = appointmentService;
    }

    @Transactional
    public VnpayIpnResponse handleRawQuery(String rawQuery) {
        Map<String, String> parameters;

        try {
            parameters = gateway.parseRawQuery(rawQuery);
        } catch (IllegalArgumentException exception) {
            return reply("97", "Invalid signature", "INVALID_SIGNATURE",
                    null, null);
        }

        if (!gateway.hasValidSignature(parameters)) {
            return reply(
                    "97",
                    "Invalid signature",
                    "INVALID_SIGNATURE",
                    parameters.get("vnp_TxnRef"),
                    parameters.get("vnp_ResponseCode")
            );
        }

        String txnRef = parameters.get("vnp_TxnRef");
        String responseCode = parameters.get("vnp_ResponseCode");
        String safeTxnRef = safeTxnRef(txnRef);
        String safeResponseCode = safeResponseCode(responseCode);

        try {
            return processVerified(parameters, txnRef, responseCode);
        } catch (RuntimeException exception) {
            log.error(
                    "VNPAY_IPN txnRef={} responseCode={} result=ERROR",
                    safeTxnRef,
                    safeResponseCode
            );
            throw exception;
        }
    }

    private VnpayIpnResponse processVerified(
            Map<String, String> parameters,
            String txnRef,
            String responseCode
    ) {
        if (!properties.getTmnCode().equals(
                parameters.get("vnp_TmnCode")
        ) || txnRef == null || txnRef.isBlank()) {
            return reply(
                    "01",
                    "Order not found",
                    "ORDER_NOT_FOUND",
                    txnRef,
                    responseCode
            );
        }

        Long appointmentId = paymentRepository
                .findAppointmentIdByTxnRef(txnRef)
                .orElse(null);

        if (appointmentId == null) {
            return reply(
                    "01",
                    "Order not found",
                    "ORDER_NOT_FOUND",
                    txnRef,
                    responseCode
            );
        }

        Appointment appointment = appointmentRepository
                .findByIdForUpdate(appointmentId)
                .orElse(null);

        if (appointment == null) {
            return reply(
                    "01",
                    "Order not found",
                    "ORDER_NOT_FOUND",
                    txnRef,
                    responseCode
            );
        }

        PaymentTransaction payment = paymentRepository
                .findByTxnRefForUpdate(txnRef)
                .orElse(null);

        if (payment == null
                || !"VNPAY".equals(payment.getProvider())
                || !"VND".equals(payment.getCurrency())) {
            return reply(
                    "01",
                    "Order not found",
                    "ORDER_NOT_FOUND",
                    txnRef,
                    responseCode
            );
        }

        if (!hasMatchingAmount(parameters.get("vnp_Amount"), payment)) {
            return reply(
                    "04",
                    "Invalid amount",
                    "AMOUNT_MISMATCH",
                    txnRef,
                    responseCode
            );
        }

        if (payment.getStatus() != PaymentStatus.PENDING) {
            return reply(
                    "02",
                    "Order already confirmed",
                    "ALREADY_PROCESSED",
                    txnRef,
                    responseCode
            );
        }

        String transactionStatus =
                parameters.get("vnp_TransactionStatus");

        if (responseCode == null
                || !responseCode.matches("[0-9]{2}")
                || transactionStatus == null
                || !transactionStatus.matches("[0-9]{2}")) {
            throw new IllegalArgumentException(
                    "Signed VNPAY response is missing status fields."
            );
        }

        payment.setResponseCode(responseCode);
        payment.setGatewayTransactionStatus(transactionStatus);

        String transactionNo = parameters.get("vnp_TransactionNo");

        if (transactionNo != null
                && !transactionNo.matches("[0-9]{1,15}")) {
            throw new IllegalArgumentException(
                    "Signed VNPAY transaction number is invalid."
            );
        }

        if (!"00".equals(responseCode)
                || !"00".equals(transactionStatus)) {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setGatewayTransactionNo(transactionNo);
            payment.setBankCode(parameters.get("vnp_BankCode"));

            return reply(
                    "00",
                    "Confirm Success",
                    "FAILED",
                    txnRef,
                    responseCode
            );
        }

        if (transactionNo == null) {
            throw new IllegalArgumentException(
                    "Signed VNPAY success response is missing transaction number."
            );
        }

        LocalDateTime receivedAt = LocalDateTime.now(ZONE);
        LocalDateTime paidAt = parsePayDate(
                parameters.get("vnp_PayDate"),
                receivedAt
        );
        String reviewReason = reviewReason(
                appointment,
                payment,
                receivedAt,
                paidAt
        );

        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setPaidAt(paidAt);
        payment.setGatewayTransactionNo(transactionNo);
        payment.setBankCode(parameters.get("vnp_BankCode"));

        if (reviewReason != null) {
            payment.setRequiresReview(true);
            payment.setReviewReason(reviewReason);

            return reply(
                    "00",
                    "Confirm Success",
                    "SUCCESS_REVIEW",
                    txnRef,
                    responseCode
            );
        }

        payment.setRequiresReview(false);
        payment.setReviewReason(null);

        if (appointmentService != null) {
            appointmentService.confirmPaymentSuccess(appointment);
        } else if ("PENDING_PAYMENT".equals(appointment.getStatus())) {
            appointment.setStatus("PENDING");
        }

        return reply(
                "00",
                "Confirm Success",
                "SUCCESS",
                txnRef,
                responseCode
        );
    }

    private boolean hasMatchingAmount(
            String gatewayAmount,
            PaymentTransaction payment
    ) {
        if (gatewayAmount == null
                || !gatewayAmount.matches("[0-9]{1,12}")
                || payment.getAmount() == null
                || payment.getAmount() <= 0) {
            return false;
        }

        try {
            long expectedAmount = Math.multiplyExact(
                    payment.getAmount(),
                    100L
            );

            return expectedAmount == Long.parseLong(gatewayAmount);
        } catch (ArithmeticException | NumberFormatException exception) {
            return false;
        }
    }

    private LocalDateTime parsePayDate(
            String value,
            LocalDateTime receivedAt
    ) {
        if (value == null || value.isBlank()) {
            return receivedAt;
        }

        try {
            return LocalDateTime.parse(value, PAY_DATE);
        } catch (DateTimeParseException exception) {
            throw new IllegalArgumentException(
                    "Signed VNPAY payment date is invalid."
            );
        }
    }

    private String reviewReason(
            Appointment appointment,
            PaymentTransaction payment,
            LocalDateTime receivedAt,
            LocalDateTime paidAt
    ) {
        if (payment.isRequiresReview()) {
            return "PAYMENT_ALREADY_REQUIRES_REVIEW";
        }

        if (!"PENDING".equals(appointment.getStatus())
                && !"PENDING_PAYMENT".equals(appointment.getStatus())
                || appointment.getSlot() == null
                || !"BOOKED".equals(appointment.getSlot().getStatus())) {
            return "APPOINTMENT_NOT_VALID";
        }

        LocalDateTime appointmentStart = LocalDateTime.of(
                appointment.getSlot().getSlotDate(),
                appointment.getSlot().getStartTime()
        );

        if (!appointmentStart.isAfter(receivedAt)) {
            return "APPOINTMENT_ALREADY_STARTED";
        }

        if (paymentRepository.existsByAppointment_IdAndStatus(
                appointment.getId(),
                PaymentStatus.SUCCESS
        )) {
            return "APPOINTMENT_ALREADY_PAID";
        }

        return null;
    }

    private VnpayIpnResponse reply(
            String code,
            String message,
            String result,
            String txnRef,
            String responseCode
    ) {
        log.info(
                "VNPAY_IPN txnRef={} responseCode={} result={}",
                safeTxnRef(txnRef),
                safeResponseCode(responseCode),
                result
        );
        return new VnpayIpnResponse(code, message);
    }

    private String safeTxnRef(String txnRef) {
        return txnRef != null && txnRef.matches("[A-Za-z0-9]{1,100}")
                ? txnRef
                : "INVALID";
    }

    private String safeResponseCode(String responseCode) {
        return responseCode != null
                && responseCode.matches("[0-9]{2}")
                ? responseCode
                : "INVALID";
    }
}
