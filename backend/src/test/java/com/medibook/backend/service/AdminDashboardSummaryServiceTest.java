package com.medibook.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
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
import org.springframework.data.domain.Pageable;

import com.medibook.backend.entity.Appointment;
import com.medibook.backend.entity.AppointmentSlot;
import com.medibook.backend.entity.Doctor;
import com.medibook.backend.entity.PaymentStatus;
import com.medibook.backend.entity.User;
import com.medibook.backend.repository.AppointmentRepository;
import com.medibook.backend.repository.PaymentTransactionRepository;

@ExtendWith(MockitoExtension.class)
class AdminDashboardSummaryServiceTest {

    @Mock
    private AppointmentRepository appointmentRepository;

    @Mock
    private PaymentTransactionRepository paymentRepository;

    private AdminDashboardSummaryService service;

    @BeforeEach
    void setUp() {
        service = new AdminDashboardSummaryService(
                appointmentRepository,
                paymentRepository
        );
    }

    @Test
    void summarizesAppointmentAndPaymentAggregates() {
        LocalDate from = LocalDate.of(2026, 11, 30);
        LocalDate to = LocalDate.of(2026, 12, 1);
        var counts = org.mockito.Mockito.mock(
                AppointmentRepository.AppointmentStatusCountsProjection.class
        );
        when(counts.getTotal()).thenReturn(4L);
        when(counts.getPending()).thenReturn(1L);
        when(counts.getConfirmed()).thenReturn(1L);
        when(counts.getCompleted()).thenReturn(1L);
        when(counts.getCancelled()).thenReturn(1L);
        when(appointmentRepository.countStatusesBySlotDate(from, to))
                .thenReturn(counts);

        var firstDay = org.mockito.Mockito.mock(
                AppointmentRepository.DailyAppointmentCountProjection.class
        );
        when(firstDay.getAppointmentDate()).thenReturn(from);
        when(firstDay.getAppointmentCount()).thenReturn(2L);
        when(appointmentRepository.countBySlotDate(from, to))
                .thenReturn(List.of(firstDay));

        var topDoctor = org.mockito.Mockito.mock(
                AppointmentRepository.TopDoctorProjection.class
        );
        when(topDoctor.getDoctorId()).thenReturn(42L);
        when(topDoctor.getDoctorName()).thenReturn("Bác sĩ mẫu");
        when(topDoctor.getAppointmentCount()).thenReturn(4L);
        when(appointmentRepository.findTopDoctorsBySlotDate(
                org.mockito.ArgumentMatchers.eq(from),
                org.mockito.ArgumentMatchers.eq(to),
                any(Pageable.class)
        )).thenReturn(List.of(topDoctor));

        Appointment appointment = appointment(81L, from);
        when(appointmentRepository.findRecentBySlotDate(
                org.mockito.ArgumentMatchers.eq(from),
                org.mockito.ArgumentMatchers.eq(to),
                any(Pageable.class)
        )).thenReturn(List.of(appointment));

        var provider = org.mockito.Mockito.mock(
                PaymentTransactionRepository
                        .ProviderPaymentSummaryProjection.class
        );
        when(provider.getProvider()).thenReturn("VNPAY");
        when(provider.getPaidCount()).thenReturn(1L);
        when(provider.getPaidAmount()).thenReturn(250_000L);
        when(paymentRepository.summarizePaidByProvider(
                org.mockito.ArgumentMatchers.eq(PaymentStatus.SUCCESS),
                any(LocalDateTime.class),
                any(LocalDateTime.class)
        )).thenReturn(List.of(provider));

        var paymentCounts = org.mockito.Mockito.mock(
                PaymentTransactionRepository
                        .PendingPaymentCountsProjection.class
        );
        when(paymentCounts.getPendingCount()).thenReturn(3L);
        when(paymentCounts.getExpiredCount()).thenReturn(2L);
        when(paymentRepository.countPendingAndExpired(
                org.mockito.ArgumentMatchers.eq(PaymentStatus.PENDING),
                any(LocalDateTime.class),
                any(LocalDateTime.class),
                any(LocalDateTime.class)
        )).thenReturn(paymentCounts);

        var recentPayment = org.mockito.Mockito.mock(
                PaymentTransactionRepository.RecentPaymentProjection.class
        );
        when(recentPayment.getAppointmentId()).thenReturn(81L);
        when(recentPayment.getProvider()).thenReturn("VNPAY");
        when(recentPayment.getStatus()).thenReturn(PaymentStatus.SUCCESS);
        when(paymentRepository
                .findRecentPaymentsForAppointments(
                        List.of(81L)
                ))
                .thenReturn(List.of(recentPayment));

        var response = service.getSummary(from, to);

        assertEquals(from, response.range().from());
        assertEquals(to, response.range().to());
        assertEquals(4, response.appointmentCounts().total());
        assertEquals(1, response.appointmentCounts().pending());
        assertEquals(1, response.appointmentCounts().confirmed());
        assertEquals(1, response.appointmentCounts().completed());
        assertEquals(1, response.appointmentCounts().cancelled());
        assertEquals(2, response.dailyAppointments().size());
        assertEquals(2, response.dailyAppointments().get(0).count());
        assertEquals(0, response.dailyAppointments().get(1).count());
        assertEquals(3, response.payment().pendingCount());
        assertEquals(2, response.payment().expiredCount());
        assertEquals(1, response.payment().paidCount());
        assertEquals(250_000, response.payment().paidAmount());
        assertEquals("VND", response.payment().currency());
        assertEquals("Bác sĩ mẫu", response.topDoctors().get(0).doctorName());
        assertEquals("SUCCESS", response.recentAppointments()
                .get(0).paymentStatus());
        assertEquals("VNPAY", response.recentAppointments()
                .get(0).paymentProvider());
    }

    private Appointment appointment(Long id, LocalDate date) {
        User patient = new User();
        patient.setFullName("Bệnh nhân mẫu");

        Doctor doctor = new Doctor();
        doctor.setId(42L);
        doctor.setFullName("Bác sĩ mẫu");

        AppointmentSlot slot = new AppointmentSlot();
        slot.setSlotDate(date);
        slot.setStartTime(LocalTime.of(9, 0));
        slot.setEndTime(LocalTime.of(9, 30));

        Appointment appointment = new Appointment();
        appointment.setId(id);
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setSlot(slot);
        appointment.setStatus("CONFIRMED");
        return appointment;
    }
}
