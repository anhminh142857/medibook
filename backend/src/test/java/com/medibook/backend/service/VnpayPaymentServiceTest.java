package com.medibook.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.Mockito;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.medibook.backend.config.VnpayProperties;
import com.medibook.backend.entity.Appointment;
import com.medibook.backend.entity.AppointmentSlot;
import com.medibook.backend.entity.Doctor;
import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.entity.PaymentTransaction;
import com.medibook.backend.entity.User;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.PaymentTransactionRepository;

@ExtendWith(MockitoExtension.class)
class VnpayPaymentServiceTest {

    private static final String PATIENT_EMAIL = "patient@example.com";
    private static final long APPOINTMENT_ID = 9L;
    private static final String PAYMENT_URL =
            "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?signed";
    private static final ZoneId ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private PaymentTransactionRepository paymentRepository;

    @Mock
    private VnpayGateway gateway;

    private VnpayPaymentService service;
    private Appointment appointment;

    @BeforeEach
    void setUp() {
        service = new VnpayPaymentService(
                appointmentRepository,
                paymentRepository,
                gateway,
                properties(),
                100_000L
        );

        User patient = new User();
        patient.setId(17L);
        patient.setEmail(PATIENT_EMAIL);
        patient.setStatus("ACTIVE");

        AppointmentSlot slot = new AppointmentSlot();
        slot.setSlotDate(LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"))
                .plusDays(2));
        slot.setStartTime(LocalTime.NOON);

        appointment = new Appointment();
        appointment.setId(APPOINTMENT_ID);
        appointment.setPatient(patient);
        appointment.setDoctor(new Doctor());
        appointment.setSlot(slot);
        appointment.setStatus("PENDING_PAYMENT");
    }

    @Test
    void createsVnpayPaymentWithExplicitProviderAndSePayAmountSource() {
        stubCreatePayment(List.of());
        stubGeneratedPaymentResult();
        Mockito.doAnswer(invocation -> {
            PaymentTransaction saved = invocation.getArgument(0);
            if (saved.getId() == null) {
                saved.setId(3L);
            }
            return saved;
        }).when(paymentRepository).saveAndFlush(any(PaymentTransaction.class));

        var result = service.createPayment(
                PATIENT_EMAIL,
                APPOINTMENT_ID,
                "127.0.0.1"
        );

        assertEquals(PaymentStatus.PENDING.name(), result.status());
        assertEquals(100_000L, result.amount());
        assertEquals("MB3", result.txnRef());
        assertEquals(PAYMENT_URL, result.paymentUrl());
        ArgumentCaptor<PaymentTransaction> paymentCaptor =
                ArgumentCaptor.forClass(PaymentTransaction.class);
        verify(paymentRepository, times(2))
                .saveAndFlush(paymentCaptor.capture());
        assertEquals("VNPAY", paymentCaptor.getValue().getProvider());
        verify(gateway).createPaymentUrl(
                eq("MB3"),
                eq(100_000L),
                any(LocalDateTime.class),
                any(LocalDateTime.class),
                eq("127.0.0.1")
        );
    }

    @Test
    void createPaymentRejectsAppointmentNotWaitingForPayment() {
        appointment.setStatus("PENDING");
        when(appointmentRepository.findByIdForUpdate(APPOINTMENT_ID))
                .thenReturn(Optional.of(appointment));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.createPayment(
                        PATIENT_EMAIL,
                        APPOINTMENT_ID,
                        "127.0.0.1"
                )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verifyNoInteractions(paymentRepository, gateway);
    }

    @Test
    void rejectsAnotherPatientsAppointmentBeforeReadingPayments() {
        when(appointmentRepository.findByIdForUpdate(APPOINTMENT_ID))
                .thenReturn(Optional.of(appointment));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.createPayment(
                        "other@example.com",
                        APPOINTMENT_ID,
                        "127.0.0.1"
                )
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verifyNoInteractions(paymentRepository, gateway);
    }

    @Test
    void reusesActiveVnpayPayment() {
        PaymentTransaction existing = payment(
                7L,
                "VNPAY",
                LocalDateTime.now(ZONE).plusMinutes(5)
        );
        existing.setPaymentUrl(PAYMENT_URL);
        stubCreatePayment(List.of(existing));

        var result = service.createPayment(
                PATIENT_EMAIL,
                APPOINTMENT_ID,
                "127.0.0.1"
        );

        assertEquals(7L, result.paymentId());
        assertEquals(PAYMENT_URL, result.paymentUrl());
        verify(paymentRepository, never()).saveAndFlush(
                any(PaymentTransaction.class)
        );
        verifyNoInteractions(gateway);
    }

    @Test
    void rejectsActivePaymentFromAnotherProvider() {
        PaymentTransaction existing = payment(
                8L,
                "SEPAY",
                LocalDateTime.now(ZONE).plusMinutes(5)
        );
        stubCreatePayment(List.of(existing));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.createPayment(
                        PATIENT_EMAIL,
                        APPOINTMENT_ID,
                        "127.0.0.1"
                )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(paymentRepository, never()).saveAndFlush(
                any(PaymentTransaction.class)
        );
        verifyNoInteractions(gateway);
    }

    @Test
    void expiredPendingPaymentDoesNotBlockNewPayment() {
        PaymentTransaction expired = payment(
                8L,
                "SEPAY",
                LocalDateTime.now(ZONE).minusMinutes(1)
        );
        stubCreatePayment(List.of(expired));
        stubGeneratedPaymentResult();
        Mockito.doAnswer(invocation -> {
            PaymentTransaction saved = invocation.getArgument(0);
            if (saved.getId() == null) {
                saved.setId(9L);
            }
            return saved;
        }).when(paymentRepository).saveAndFlush(any(PaymentTransaction.class));

        var result = service.createPayment(
                PATIENT_EMAIL,
                APPOINTMENT_ID,
                "127.0.0.1"
        );

        assertEquals("MB9", result.txnRef());
        assertEquals(PaymentStatus.PENDING.name(), result.status());
        verify(gateway).createPaymentUrl(
                eq("MB9"),
                eq(100_000L),
                any(LocalDateTime.class),
                any(LocalDateTime.class),
                eq("127.0.0.1")
        );
    }

    @Test
    void missingCredentialsReturnServiceUnavailable() {
        VnpayPaymentService unconfigured = new VnpayPaymentService(
                appointmentRepository,
                paymentRepository,
                gateway,
                new VnpayProperties(
                        "",
                        "",
                        "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
                        "http://localhost:5173/payment/vnpay-return",
                        15
                ),
                100_000L
        );
        when(appointmentRepository.findByIdForUpdate(APPOINTMENT_ID))
                .thenReturn(Optional.of(appointment));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> unconfigured.createPayment(
                        PATIENT_EMAIL,
                        APPOINTMENT_ID,
                        "127.0.0.1"
                )
        );

        assertEquals(
                HttpStatus.SERVICE_UNAVAILABLE,
                exception.getStatusCode()
        );
        verifyNoInteractions(paymentRepository, gateway);
    }

    private void stubCreatePayment(List<PaymentTransaction> previousPayments) {
        when(appointmentRepository.findByIdForUpdate(APPOINTMENT_ID))
                .thenReturn(Optional.of(appointment));
        when(paymentRepository.existsByAppointment_IdAndStatus(
                APPOINTMENT_ID,
                PaymentStatus.SUCCESS
        )).thenReturn(false);
        when(paymentRepository
                .findAllByAppointment_IdOrderByCreatedAtDescIdDesc(
                        APPOINTMENT_ID
                ))
                .thenReturn(previousPayments);
    }

    private void stubGeneratedPaymentResult() {
        when(paymentRepository.findByTxnRef(anyString()))
                .thenReturn(Optional.empty());
        when(gateway.createPaymentUrl(
                anyString(),
                eq(100_000L),
                any(LocalDateTime.class),
                any(LocalDateTime.class),
                anyString()
        )).thenReturn(PAYMENT_URL);
    }

    private PaymentTransaction payment(
            Long id,
            String provider,
            LocalDateTime expiresAt
    ) {
        PaymentTransaction payment = new PaymentTransaction();
        payment.setId(id);
        payment.setAppointment(appointment);
        payment.setTxnRef("OLD" + id);
        payment.setAmount(100_000L);
        payment.setProvider(provider);
        payment.setStatus(PaymentStatus.PENDING);
        payment.setExpiresAt(expiresAt);
        return payment;
    }

    private VnpayProperties properties() {
        return new VnpayProperties(
                "ABCD1234",
                "unit-test-secret",
                "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
                "http://localhost:5173/payment/vnpay-return",
                15
        );
    }
}
