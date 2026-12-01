package com.medibook.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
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
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.medibook.backend.entity.Appointment;
import com.medibook.backend.entity.AppointmentSlot;
import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.entity.PaymentTransaction;
import com.medibook.backend.entity.User;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.AppointmentSlotRepository;
import com.medibook.backend.repository.PaymentTransactionRepository;

@ExtendWith(MockitoExtension.class)
class PendingPaymentHoldJobTest {

    private static final ZoneId ZONE =
            ZoneId.of("Asia/Ho_Chi_Minh");

    @Mock
    private AppointmentRepository appointmentRepository;
    @Mock
    private AppointmentSlotRepository slotRepository;
    @Mock
    private PaymentTransactionRepository paymentRepository;
    @Mock
    private EmailNotificationService emailNotificationService;

    private PendingPaymentHoldJob job;
    private Appointment appointment;
    private AppointmentSlot slot;

    @BeforeEach
    void setUp() {
        job = new PendingPaymentHoldJob(
                appointmentRepository,
                slotRepository,
                paymentRepository,
                emailNotificationService
        );

        User patient = new User();
        patient.setEmail("patient@example.com");

        slot = new AppointmentSlot();
        slot.setId(33L);
        slot.setSlotDate(LocalDate.now().plusDays(1));
        slot.setStartTime(LocalTime.NOON);
        slot.setStatus("BOOKED");

        appointment = new Appointment();
        appointment.setId(9L);
        appointment.setPatient(patient);
        appointment.setSlot(slot);
        appointment.setStatus("PENDING_PAYMENT");
        appointment.setCreatedAt(
                LocalDateTime.now(ZONE).minusMinutes(16)
        );
    }

    @Test
    void expiredUnpaidHoldIsCancelledAndSlotReturned() {
        when(appointmentRepository.findByIdForUpdate(9L))
                .thenReturn(Optional.of(appointment));
        when(paymentRepository.findAllByAppointment_IdForUpdate(9L))
                .thenReturn(List.of());
        when(slotRepository.findByIdForUpdate(33L))
                .thenReturn(Optional.of(slot));

        job.cancelIfExpired(
                9L,
                LocalDateTime.now(ZONE).minusMinutes(15)
        );

        assertEquals("CANCELLED", appointment.getStatus());
        assertEquals("AVAILABLE", slot.getStatus());
        verify(appointmentRepository).save(appointment);
        verify(slotRepository).save(slot);
    }

    @Test
    void successfulPaymentPreventsCancellation() {
        when(appointmentRepository.findByIdForUpdate(9L))
                .thenReturn(Optional.of(appointment));
        PaymentTransaction payment = new PaymentTransaction();
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setExpiresAt(LocalDateTime.now(ZONE).minusMinutes(1));
        when(paymentRepository.findAllByAppointment_IdForUpdate(9L))
                .thenReturn(List.of(payment));

        job.cancelIfExpired(
                9L,
                LocalDateTime.now(ZONE).minusMinutes(15)
        );

        assertEquals("PENDING_PAYMENT", appointment.getStatus());
        assertEquals("BOOKED", slot.getStatus());
        verify(appointmentRepository, never()).save(appointment);
        verify(slotRepository, never()).save(slot);
    }

    @Test
    void unexpiredPendingPaymentPreventsCancellationAndSlotRelease() {
        when(appointmentRepository.findByIdForUpdate(9L))
                .thenReturn(Optional.of(appointment));
        PaymentTransaction payment = new PaymentTransaction();
        payment.setStatus(PaymentStatus.PENDING);
        payment.setExpiresAt(LocalDateTime.now(ZONE).plusMinutes(5));
        when(paymentRepository.findAllByAppointment_IdForUpdate(9L))
                .thenReturn(List.of(payment));

        job.cancelIfExpired(
                9L,
                LocalDateTime.now(ZONE).minusMinutes(15)
        );

        assertEquals("PENDING_PAYMENT", appointment.getStatus());
        assertEquals("BOOKED", slot.getStatus());
        verify(slotRepository, never()).findByIdForUpdate(33L);
    }

    @Test
    void expiredPendingPaymentsAllowCancellationAndSlotRelease() {
        when(appointmentRepository.findByIdForUpdate(9L))
                .thenReturn(Optional.of(appointment));
        PaymentTransaction firstPayment = new PaymentTransaction();
        firstPayment.setStatus(PaymentStatus.PENDING);
        firstPayment.setExpiresAt(LocalDateTime.now(ZONE).minusMinutes(2));
        PaymentTransaction secondPayment = new PaymentTransaction();
        secondPayment.setStatus(PaymentStatus.PENDING);
        secondPayment.setExpiresAt(LocalDateTime.now(ZONE).minusMinutes(1));
        when(paymentRepository.findAllByAppointment_IdForUpdate(9L))
                .thenReturn(List.of(firstPayment, secondPayment));
        when(slotRepository.findByIdForUpdate(33L))
                .thenReturn(Optional.of(slot));

        job.cancelIfExpired(
                9L,
                LocalDateTime.now(ZONE).minusMinutes(15)
        );

        assertEquals("CANCELLED", appointment.getStatus());
        assertEquals("AVAILABLE", slot.getStatus());
        verify(appointmentRepository).save(appointment);
        verify(slotRepository).save(slot);
    }

    @Test
    void reviewPaymentPreventsCancellationAndSlotRelease() {
        when(appointmentRepository.findByIdForUpdate(9L))
                .thenReturn(Optional.of(appointment));
        PaymentTransaction payment = new PaymentTransaction();
        payment.setStatus(PaymentStatus.PENDING);
        payment.setExpiresAt(LocalDateTime.now(ZONE).minusMinutes(1));
        payment.setRequiresReview(true);
        when(paymentRepository.findAllByAppointment_IdForUpdate(9L))
                .thenReturn(List.of(payment));

        job.cancelIfExpired(
                9L,
                LocalDateTime.now(ZONE).minusMinutes(15)
        );

        assertEquals("PENDING_PAYMENT", appointment.getStatus());
        assertEquals("BOOKED", slot.getStatus());
        verify(slotRepository, never()).findByIdForUpdate(33L);
    }
}
