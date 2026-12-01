package com.medibook.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import com.medibook.backend.dto.AdminAppointmentResponse;
import com.medibook.backend.entity.Appointment;
import com.medibook.backend.entity.AppointmentSlot;
import com.medibook.backend.entity.Doctor;
import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.entity.Specialty;
import com.medibook.backend.entity.User;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.PaymentTransactionRepository;
import com.medibook.backend.repository.PaymentTransactionRepository.AdminAppointmentPaymentProjection;

@ExtendWith(MockitoExtension.class)
class AdminAppointmentQueryServiceTest {

    @Mock
    private AppointmentRepository appointmentRepository;
    @Mock
    private PaymentTransactionRepository paymentRepository;

    private AdminAppointmentQueryService service;

    @BeforeEach
    void setUp() {
        service = new AdminAppointmentQueryService(
                appointmentRepository,
                paymentRepository
        );
    }

    @Test
    void forwardsFiltersAndReturnsRequestedPageMetadata() {
        Appointment appointment = appointment(41L, "PENDING", "BOOKED");
        var pageable = PageRequest.of(1, 10);
        LocalDate fromDate = LocalDate.of(2026, 12, 1);
        LocalDate toDate = LocalDate.of(2026, 12, 31);
        when(appointmentRepository.findAdminAppointments(
                "PENDING",
                null,
                fromDate,
                toDate,
                "nguyen",
                pageable
        )).thenReturn(new PageImpl<>(
                List.of(appointment),
                pageable,
                21
        ));
        when(paymentRepository.findAdminPaymentsForAppointments(List.of(41L)))
                .thenReturn(List.of());

        var response = service.getAppointments(
                1,
                10,
                " PENDING ",
                null,
                fromDate,
                toDate,
                " nguyen "
        );

        assertEquals(1, response.page());
        assertEquals(10, response.size());
        assertEquals(21, response.totalElements());
        assertEquals(3, response.totalPages());
        assertEquals(41L, response.content().get(0).id());
        verify(appointmentRepository).findAdminAppointments(
                "PENDING",
                null,
                fromDate,
                toDate,
                "nguyen",
                pageable
        );
        verify(paymentRepository)
                .findAdminPaymentsForAppointments(List.of(41L));
    }

    @Test
    void forwardsConfirmationAndPaymentPendingTabFilters() {
        var pageable = PageRequest.of(0, 20);
        when(appointmentRepository.findAdminAppointments(
                null,
                "NEEDS_CONFIRMATION",
                null,
                null,
                null,
                pageable
        )).thenReturn(new PageImpl<>(List.of(), pageable, 0));
        when(appointmentRepository.findAdminAppointments(
                null,
                "PAYMENT_PENDING",
                null,
                null,
                null,
                pageable
        )).thenReturn(new PageImpl<>(List.of(), pageable, 0));

        service.getAppointments(
                0,
                20,
                null,
                "NEEDS_CONFIRMATION",
                null,
                null,
                null
        );
        service.getAppointments(
                0,
                20,
                null,
                "PAYMENT_PENDING",
                null,
                null,
                null
        );

        verify(appointmentRepository).findAdminAppointments(
                null,
                "NEEDS_CONFIRMATION",
                null,
                null,
                null,
                pageable
        );
        verify(appointmentRepository).findAdminAppointments(
                null,
                "PAYMENT_PENDING",
                null,
                null,
                null,
                pageable
        );
    }

    @Test
    void canConfirmRequiresPendingBookedPaidAndNoReview() {
        Appointment eligible = appointment(1L, "PENDING", "BOOKED");
        Appointment review = appointment(2L, "PENDING", "BOOKED");
        Appointment unpaid = appointment(3L, "PENDING", "BOOKED");
        Appointment notPending = appointment(
                4L,
                "PENDING_PAYMENT",
                "BOOKED"
        );
        Appointment slotNotBooked = appointment(
                5L,
                "PENDING",
                "AVAILABLE"
        );
        var pageable = PageRequest.of(0, 20);
        when(appointmentRepository.findAdminAppointments(
                null,
                null,
                null,
                null,
                null,
                pageable
        )).thenReturn(new PageImpl<>(
                List.of(eligible, review, unpaid, notPending, slotNotBooked),
                pageable,
                5
        ));
        AdminAppointmentPaymentProjection eligiblePayment = payment(
                1L,
                PaymentStatus.SUCCESS,
                "SEPAY",
                250_000L,
                false
        );
        AdminAppointmentPaymentProjection reviewSuccessfulPayment = payment(
                2L,
                PaymentStatus.SUCCESS,
                "VNPAY",
                250_000L,
                false
        );
        AdminAppointmentPaymentProjection reviewPendingPayment = payment(
                2L,
                PaymentStatus.PENDING,
                "SEPAY",
                250_000L,
                true
        );
        AdminAppointmentPaymentProjection notPendingPayment = payment(
                4L,
                PaymentStatus.SUCCESS,
                "VNPAY",
                250_000L,
                false
        );
        AdminAppointmentPaymentProjection unbookedSlotPayment = payment(
                5L,
                PaymentStatus.SUCCESS,
                "SEPAY",
                250_000L,
                false
        );
        when(paymentRepository.findAdminPaymentsForAppointments(
                List.of(1L, 2L, 3L, 4L, 5L)
        )).thenReturn(List.of(
                eligiblePayment,
                reviewSuccessfulPayment,
                reviewPendingPayment,
                notPendingPayment,
                unbookedSlotPayment
        ));

        var response = service.getAppointments(
                0,
                20,
                null,
                null,
                null,
                null,
                null
        );

        List<AdminAppointmentResponse> rows = response.content();
        assertTrue(rows.get(0).canConfirm());
        assertFalse(rows.get(1).canConfirm());
        assertTrue(rows.get(1).requiresReview());
        assertFalse(rows.get(2).canConfirm());
        assertFalse(rows.get(3).canConfirm());
        assertFalse(rows.get(4).canConfirm());
    }

    private Appointment appointment(
            Long id,
            String status,
            String slotStatus
    ) {
        User patient = new User();
        patient.setFullName("Nguyen Van A");
        Doctor doctor = new Doctor();
        doctor.setFullName("Dr B");
        Specialty specialty = new Specialty();
        specialty.setName("Noi khoa");
        doctor.setSpecialty(specialty);
        AppointmentSlot slot = new AppointmentSlot();
        slot.setSlotDate(LocalDate.of(2026, 12, 15));
        slot.setStartTime(LocalTime.of(9, 0));
        slot.setEndTime(LocalTime.of(9, 30));
        slot.setStatus(slotStatus);

        Appointment appointment = new Appointment();
        appointment.setId(id);
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setSlot(slot);
        appointment.setStatus(status);
        return appointment;
    }

    private AdminAppointmentPaymentProjection payment(
            Long appointmentId,
            PaymentStatus status,
            String provider,
            Long amount,
            boolean requiresReview
    ) {
        return new TestPaymentProjection(
                appointmentId,
                status,
                provider,
                amount,
                requiresReview
        );
    }

    private record TestPaymentProjection(
            Long appointmentId,
            PaymentStatus status,
            String provider,
            Long amount,
            boolean requiresReview
    ) implements AdminAppointmentPaymentProjection {

        @Override
        public Long getAppointmentId() {
            return appointmentId;
        }

        @Override
        public PaymentStatus getStatus() {
            return status;
        }

        @Override
        public String getProvider() {
            return provider;
        }

        @Override
        public Long getAmount() {
            return amount;
        }

        @Override
        public LocalDateTime getExpiresAt() {
            return null;
        }

        @Override
        public boolean getRequiresReview() {
            return requiresReview;
        }
    }
}
