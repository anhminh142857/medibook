package com.medibook.backend.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.medibook.backend.entity.Appointment;

import jakarta.persistence.LockModeType;

public interface AppointmentRepository
        extends JpaRepository<Appointment, Long> {

    boolean existsByDoctor_Id(Long doctorId);

    boolean existsBySlot_Id(Long slotId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select appointment
            from Appointment appointment
            where appointment.id = :appointmentId
            """)
    Optional<Appointment> findByIdForUpdate(
            @Param("appointmentId") Long appointmentId
    );

    @Query("""
            select appointment
            from Appointment appointment
            join fetch appointment.patient
            join fetch appointment.doctor
            join fetch appointment.slot
            where appointment.status = 'PENDING_PAYMENT'
            """)
    List<Appointment> findPendingPaymentAppointments();

    @Query("""
            select appointment
            from Appointment appointment
            join fetch appointment.patient patient
            join fetch appointment.doctor
            join fetch appointment.slot
            where patient.email = :email
            order by appointment.createdAt desc, appointment.id desc
            """)
    List<Appointment> findAllForPatientEmail(
            @Param("email") String email
    );

    @Query("""
            select appointment
            from Appointment appointment
            join fetch appointment.patient
            join fetch appointment.doctor doctor
            join fetch appointment.slot slot
            where doctor.id = :doctorId
            order by slot.slotDate asc,
                     slot.startTime asc,
                     appointment.id desc
            """)
    List<Appointment> findAllForDoctorId(
            @Param("doctorId") Long doctorId
    );

    @Query(
            value = """
                    select appointment
                    from Appointment appointment
                    join fetch appointment.patient patient
                    join fetch appointment.doctor doctor
                    join fetch doctor.specialty
                    join fetch appointment.slot slot
                    where (:status is null or appointment.status = :status)
                      and (
                          :filter is null
                          or (
                              :filter = 'NEEDS_CONFIRMATION'
                              and appointment.status = 'PENDING'
                              and slot.status = 'BOOKED'
                              and exists (
                                  select payment.id
                                  from PaymentTransaction payment
                                  where payment.appointment = appointment
                                    and payment.status =
                                        com.medibook.backend.entity.PaymentStatus.SUCCESS
                                    and payment.provider in ('SEPAY', 'VNPAY')
                                    and payment.requiresReview = false
                              )
                              and not exists (
                                  select reviewPayment.id
                                  from PaymentTransaction reviewPayment
                                  where reviewPayment.appointment = appointment
                                    and reviewPayment.requiresReview = true
                              )
                          )
                          or (
                              :filter = 'PAYMENT_PENDING'
                              and (
                                  appointment.status = 'PENDING_PAYMENT'
                                  or (
                                      appointment.status = 'PENDING'
                                      and not exists (
                                          select successfulPayment.id
                                          from PaymentTransaction successfulPayment
                                          where successfulPayment.appointment =
                                              appointment
                                            and successfulPayment.status =
                                                com.medibook.backend.entity.PaymentStatus.SUCCESS
                                      )
                                  )
                              )
                          )
                      )
                      and (:fromDate is null or slot.slotDate >= :fromDate)
                      and (:toDate is null or slot.slotDate <= :toDate)
                      and (:keyword is null
                           or lower(patient.fullName) like
                              lower(concat('%', :keyword, '%'))
                           or lower(doctor.fullName) like
                              lower(concat('%', :keyword, '%')))
                    order by case
                        when appointment.status = 'PENDING'
                         and slot.status = 'BOOKED'
                         and exists (
                             select payment.id
                             from PaymentTransaction payment
                             where payment.appointment = appointment
                               and payment.status =
                                   com.medibook.backend.entity.PaymentStatus.SUCCESS
                               and payment.provider in ('SEPAY', 'VNPAY')
                               and payment.requiresReview = false
                         )
                         and not exists (
                             select reviewPayment.id
                             from PaymentTransaction reviewPayment
                             where reviewPayment.appointment = appointment
                               and reviewPayment.requiresReview = true
                         )
                        then 0
                        else 1
                    end,
                    slot.slotDate asc,
                    slot.startTime asc,
                    appointment.id desc
                    """,
            countQuery = """
                    select count(appointment)
                    from Appointment appointment
                    join appointment.patient patient
                    join appointment.doctor doctor
                    join appointment.slot slot
                    where (:status is null or appointment.status = :status)
                      and (
                          :filter is null
                          or (
                              :filter = 'NEEDS_CONFIRMATION'
                              and appointment.status = 'PENDING'
                              and slot.status = 'BOOKED'
                              and exists (
                                  select payment.id
                                  from PaymentTransaction payment
                                  where payment.appointment = appointment
                                    and payment.status =
                                        com.medibook.backend.entity.PaymentStatus.SUCCESS
                                    and payment.provider in ('SEPAY', 'VNPAY')
                                    and payment.requiresReview = false
                              )
                              and not exists (
                                  select reviewPayment.id
                                  from PaymentTransaction reviewPayment
                                  where reviewPayment.appointment = appointment
                                    and reviewPayment.requiresReview = true
                              )
                          )
                          or (
                              :filter = 'PAYMENT_PENDING'
                              and (
                                  appointment.status = 'PENDING_PAYMENT'
                                  or (
                                      appointment.status = 'PENDING'
                                      and not exists (
                                          select successfulPayment.id
                                          from PaymentTransaction successfulPayment
                                          where successfulPayment.appointment =
                                              appointment
                                            and successfulPayment.status =
                                                com.medibook.backend.entity.PaymentStatus.SUCCESS
                                      )
                                  )
                              )
                          )
                      )
                      and (:fromDate is null or slot.slotDate >= :fromDate)
                      and (:toDate is null or slot.slotDate <= :toDate)
                      and (:keyword is null
                           or lower(patient.fullName) like
                              lower(concat('%', :keyword, '%'))
                           or lower(doctor.fullName) like
                              lower(concat('%', :keyword, '%')))
                    """
    )
    Page<Appointment> findAdminAppointments(
            @Param("status") String status,
            @Param("filter") String filter,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate,
            @Param("keyword") String keyword,
            Pageable pageable
    );

    @Query("""
            select count(appointment.id) as total,
                   count(case when appointment.status = 'PENDING'
                              then appointment.id else null end) as pending,
                   count(case when appointment.status = 'CONFIRMED'
                              then appointment.id else null end) as confirmed,
                   count(case when appointment.status = 'COMPLETED'
                              then appointment.id else null end) as completed,
                   count(case when appointment.status = 'CANCELLED'
                              then appointment.id else null end) as cancelled
            from Appointment appointment
            join appointment.slot slot
            where slot.slotDate between :from and :to
            """)
    AppointmentStatusCountsProjection countStatusesBySlotDate(
            @Param("from") LocalDate from,
            @Param("to") LocalDate to
    );

    @Query("""
            select slot.slotDate as appointmentDate,
                   count(appointment.id) as appointmentCount
            from Appointment appointment
            join appointment.slot slot
            where slot.slotDate between :from and :to
            group by slot.slotDate
            order by slot.slotDate
            """)
    List<DailyAppointmentCountProjection> countBySlotDate(
            @Param("from") LocalDate from,
            @Param("to") LocalDate to
    );

    @Query("""
            select doctor.id as doctorId,
                   doctor.fullName as doctorName,
                   count(appointment.id) as appointmentCount
            from Appointment appointment
            join appointment.slot slot
            join appointment.doctor doctor
            where slot.slotDate between :from and :to
            group by doctor.id, doctor.fullName
            order by count(appointment.id) desc, doctor.id asc
            """)
    List<TopDoctorProjection> findTopDoctorsBySlotDate(
            @Param("from") LocalDate from,
            @Param("to") LocalDate to,
            Pageable pageable
    );

    @Query("""
            select appointment
            from Appointment appointment
            join fetch appointment.patient
            join fetch appointment.doctor
            join fetch appointment.slot slot
            where slot.slotDate between :from and :to
            order by appointment.createdAt desc, appointment.id desc
            """)
    List<Appointment> findRecentBySlotDate(
            @Param("from") LocalDate from,
            @Param("to") LocalDate to,
            Pageable pageable
    );

    interface AppointmentStatusCountsProjection {
        Long getTotal();

        Long getPending();

        Long getConfirmed();

        Long getCompleted();

        Long getCancelled();
    }

    interface DailyAppointmentCountProjection {
        LocalDate getAppointmentDate();

        Long getAppointmentCount();
    }

    interface TopDoctorProjection {
        Long getDoctorId();

        String getDoctorName();

        Long getAppointmentCount();
    }
}