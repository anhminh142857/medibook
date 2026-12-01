package com.medibook.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.StringJoiner;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.medibook.backend.config.VnpayProperties;
import com.medibook.backend.entity.Appointment;
import com.medibook.backend.entity.AppointmentSlot;
import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.entity.PaymentTransaction;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.PaymentTransactionRepository;

@ExtendWith(MockitoExtension.class)
class VnpayWebhookServiceTest {

    private static final long APPOINTMENT_ID = 9L;
    private static final String TXN_REF = "MB3";
    private static final String HASH_SECRET = "unit-test-secret";
    private static final ZoneId ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter PAY_DATE =
            DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private PaymentTransactionRepository paymentRepository;

    @Mock
    private AppointmentService appointmentService;

    private VnpayWebhookService service;
    private Appointment appointment;
    private PaymentTransaction payment;

    @BeforeEach
    void setUp() {
        VnpayProperties properties = new VnpayProperties(
                "ABCD1234",
                HASH_SECRET,
                "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
                "http://localhost:5173/payment/vnpay-return",
                15
        );
        service = new VnpayWebhookService(
                appointmentRepository,
                paymentRepository,
                new VnpayGateway(properties),
                properties,
                appointmentService
        );

        AppointmentSlot slot = new AppointmentSlot();
        slot.setSlotDate(LocalDate.now(ZONE).plusDays(2));
        slot.setStartTime(LocalTime.NOON);
        slot.setStatus("BOOKED");

        appointment = new Appointment();
        appointment.setId(APPOINTMENT_ID);
        appointment.setSlot(slot);
        appointment.setStatus("PENDING");

        LocalDateTime now = LocalDateTime.now(ZONE);
        payment = new PaymentTransaction();
        payment.setId(3L);
        payment.setAppointment(appointment);
        payment.setTxnRef(TXN_REF);
        payment.setAmount(100_000L);
        payment.setCurrency("VND");
        payment.setProvider("VNPAY");
        payment.setStatus(PaymentStatus.PENDING);
        payment.setCreatedAt(now.minusMinutes(1));
        payment.setExpiresAt(now.plusMinutes(10));
    }

    @Test
    void invalidSignatureReturns97BeforeDatabaseAccess() {
        String query = signedQuery("00", "00", "10000000")
                .replace("vnp_Amount=10000000", "vnp_Amount=10000001");

        var response = service.handleRawQuery(query);

        assertEquals("97", response.rspCode());
        verifyNoInteractions(appointmentRepository, paymentRepository);
    }

    @Test
    void missingTransactionReturns01() {
        when(paymentRepository.findAppointmentIdByTxnRef(TXN_REF))
                .thenReturn(Optional.empty());

        var response = service.handleRawQuery(
                signedQuery("00", "00", "10000000")
        );

        assertEquals("01", response.rspCode());
        verify(paymentRepository).findAppointmentIdByTxnRef(TXN_REF);
        verifyNoInteractions(appointmentRepository);
    }

    @Test
    void differentTmnCodeReturns01BeforeTransactionLookup() {
        var response = service.handleRawQuery(
                signedQuery("00", "00", "10000000", "ZZZZ9999")
        );

        assertEquals("01", response.rspCode());
        verifyNoInteractions(appointmentRepository, paymentRepository);
    }

    @Test
    void amountMismatchReturns04WithoutChangingPayment() {
        stubPaymentLookup();

        var response = service.handleRawQuery(
                signedQuery("00", "00", "9999999")
        );

        assertEquals("04", response.rspCode());
        assertEquals(PaymentStatus.PENDING, payment.getStatus());
        assertFalse(payment.isRequiresReview());
    }

    @Test
    void validSuccessUpdatesPaymentAndReturns00() {
        stubPaymentLookup();
        when(paymentRepository.existsByAppointment_IdAndStatus(
                APPOINTMENT_ID,
                PaymentStatus.SUCCESS
        )).thenReturn(false);

        var response = service.handleRawQuery(
                signedQuery("00", "00", "10000000")
        );

        assertEquals("00", response.rspCode());
        assertEquals(PaymentStatus.SUCCESS, payment.getStatus());
        assertEquals("00", payment.getResponseCode());
        assertEquals("00", payment.getGatewayTransactionStatus());
        assertEquals("123456789012345", payment.getGatewayTransactionNo());
        assertEquals("NCB", payment.getBankCode());
        assertFalse(payment.isRequiresReview());
        assertTrue(payment.getPaidAt() != null);
    }

    @Test
    void validFailureUpdatesPaymentAndReturns00() {
        stubPaymentLookup();

        var response = service.handleRawQuery(
                signedQuery("05", "05", "10000000")
        );

        assertEquals("00", response.rspCode());
        assertEquals(PaymentStatus.FAILED, payment.getStatus());
        assertEquals("05", payment.getResponseCode());
        assertEquals("05", payment.getGatewayTransactionStatus());
    }

    @Test
    void replayOfProcessedPaymentReturns02WithoutOverwriting() {
        stubPaymentLookup();
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setGatewayTransactionNo("ORIGINAL");

        var response = service.handleRawQuery(
                signedQuery("00", "00", "10000000")
        );

        assertEquals("02", response.rspCode());
        assertEquals("ORIGINAL", payment.getGatewayTransactionNo());
    }

    @Test
    void lateSuccessIsRecordedAsSuccessWithoutReview() {
        stubPaymentLookup();
        payment.setExpiresAt(LocalDateTime.now(ZONE).minusMinutes(1));

        var response = service.handleRawQuery(
                signedQuery("00", "00", "10000000")
        );

        assertEquals("00", response.rspCode());
        assertEquals(PaymentStatus.SUCCESS, payment.getStatus());
        assertFalse(payment.isRequiresReview());
        assertNull(payment.getReviewReason());
    }

    @Test
    void successForInvalidAppointmentIsRecordedForReview() {
        stubPaymentLookup();
        appointment.setStatus("CANCELLED");

        var response = service.handleRawQuery(
                signedQuery("00", "00", "10000000")
        );

        assertEquals("00", response.rspCode());
        assertEquals(PaymentStatus.SUCCESS, payment.getStatus());
        assertTrue(payment.isRequiresReview());
        assertEquals("APPOINTMENT_NOT_VALID", payment.getReviewReason());
    }

    @Test
    void successWhenAppointmentHasAnotherSuccessfulPaymentIsRecordedForReview() {
        stubPaymentLookup();
        when(paymentRepository.existsByAppointment_IdAndStatus(
                APPOINTMENT_ID,
                PaymentStatus.SUCCESS
        )).thenReturn(true);

        var response = service.handleRawQuery(
                signedQuery("00", "00", "10000000")
        );

        assertEquals("00", response.rspCode());
        assertEquals(PaymentStatus.SUCCESS, payment.getStatus());
        assertTrue(payment.isRequiresReview());
        assertEquals("APPOINTMENT_ALREADY_PAID", payment.getReviewReason());
    }

    @Test
    void responseCodeSuccessWithNonSuccessTransactionStatusIsFailure() {
        stubPaymentLookup();

        var response = service.handleRawQuery(
                signedQuery("00", "01", "10000000")
        );

        assertEquals("00", response.rspCode());
        assertEquals(PaymentStatus.FAILED, payment.getStatus());
        assertEquals("00", payment.getResponseCode());
        assertEquals("01", payment.getGatewayTransactionStatus());
    }

    private void stubPaymentLookup() {
        when(paymentRepository.findAppointmentIdByTxnRef(TXN_REF))
                .thenReturn(Optional.of(APPOINTMENT_ID));
        when(appointmentRepository.findByIdForUpdate(APPOINTMENT_ID))
                .thenReturn(Optional.of(appointment));
        when(paymentRepository.findByTxnRefForUpdate(TXN_REF))
                .thenReturn(Optional.of(payment));
    }

    private String signedQuery(
            String responseCode,
            String transactionStatus,
            String amount
    ) {
        return signedQuery(
                responseCode,
                transactionStatus,
                amount,
                "ABCD1234"
        );
    }

    private String signedQuery(
            String responseCode,
            String transactionStatus,
            String amount,
            String tmnCode
    ) {
        Map<String, String> parameters = new TreeMap<>();
        parameters.put("vnp_Amount", amount);
        parameters.put("vnp_BankCode", "NCB");
        parameters.put("vnp_OrderInfo", "Thanh toan lich kham MediBook");
        parameters.put(
                "vnp_PayDate",
                LocalDateTime.now(ZONE).format(PAY_DATE)
        );
        parameters.put("vnp_ResponseCode", responseCode);
        parameters.put("vnp_TmnCode", tmnCode);
        parameters.put("vnp_TransactionNo", "123456789012345");
        parameters.put("vnp_TransactionStatus", transactionStatus);
        parameters.put("vnp_TxnRef", TXN_REF);

        StringJoiner canonicalQuery = new StringJoiner("&");
        parameters.forEach((key, value) -> canonicalQuery.add(
                encode(key) + "=" + encode(value)
        ));

        String signature = hmacSha512(canonicalQuery.toString());
        StringJoiner rawQuery = new StringJoiner("&");
        parameters.forEach((key, value) -> rawQuery.add(
                encode(key) + "=" + encode(value)
        ));
        rawQuery.add("vnp_SecureHashType=HMAC-SHA512");
        rawQuery.add("vnp_SecureHash=" + signature);

        return rawQuery.toString();
    }

    private String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private String hmacSha512(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(
                    HASH_SECRET.getBytes(StandardCharsets.UTF_8),
                    "HmacSHA512"
            ));
            byte[] digest = mac.doFinal(
                    data.getBytes(StandardCharsets.UTF_8)
            );
            return java.util.HexFormat.of().formatHex(digest);
        } catch (Exception exception) {
            throw new IllegalStateException(exception);
        }
    }
}
