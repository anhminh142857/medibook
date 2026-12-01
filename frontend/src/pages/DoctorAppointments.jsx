import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import {
  completeDoctorAppointment,
  confirmDoctorAppointment,
  getDoctorAppointments,
} from "../api/doctorAppointmentApi";

const STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
};

const STATUS_COLORS = {
  PENDING: "bg-warning text-dark",
  CONFIRMED: "bg-primary",
  COMPLETED: "bg-success",
  CANCELLED: "bg-danger",
};

const PAYMENT_LABELS = {
  SUCCESS: "Đã đặt cọc",
  PENDING: "Đang chờ",
  FAILED: "Chưa thanh toán",
  NONE: "Chưa thanh toán",
  REQUIRES_REVIEW: "Cần kiểm tra",
  NOT_ELIGIBLE: "Cần kiểm tra",
};

const PAYMENT_COLORS = {
  SUCCESS: "bg-success",
  PENDING: "bg-warning text-dark",
  FAILED: "bg-secondary",
  NONE: "bg-secondary",
  REQUIRES_REVIEW: "bg-danger",
  NOT_ELIGIBLE: "bg-danger",
};

const APPOINTMENT_STATUSES = new Set(Object.keys(STATUS_LABELS));

function getSelectedStatus(searchParams) {
  if (searchParams.has("tab")) {
    const tab = searchParams.get("tab");
    if (tab === "ALL") return "";
    return APPOINTMENT_STATUSES.has(tab) ? tab : "PENDING";
  }

  const status = searchParams.get("status");
  return APPOINTMENT_STATUSES.has(status) ? status : "PENDING";
}

function normalizeAppointment(appointment) {
  return {
    ...appointment,
    slotDate:
      appointment.slotDate ?? appointment.appointmentDate ?? "",
    startTime:
      appointment.startTime ?? appointment.appointmentTime ?? "",
    endTime: appointment.endTime ?? "",
  };
}

function formatDate(value) {
  if (!value) {
    return "Chưa có ngày";
  }

  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function formatTime(value) {
  return value ? value.slice(0, 5) : "—";
}

function hasEnded(appointment, now) {
  if (!appointment.slotDate || !appointment.endTime) {
    return false;
  }

  const end = new Date(
    `${appointment.slotDate}T${appointment.endTime}`
  ).getTime();

  return Number.isFinite(end) && now >= end;
}

function getLocalDateValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function compareAppointmentOrder(first, second, today) {
  const firstDate = first.slotDate || "";
  const secondDate = second.slotDate || "";

  if (!firstDate || !secondDate) {
    if (!firstDate && secondDate) return 1;
    if (firstDate && !secondDate) return -1;
    return Number(second.id || 0) - Number(first.id || 0);
  }

  const firstCurrentOrFuture = firstDate >= today;
  const secondCurrentOrFuture = secondDate >= today;
  if (firstCurrentOrFuture !== secondCurrentOrFuture) {
    return firstCurrentOrFuture ? -1 : 1;
  }

  const firstDateTime = `${firstDate}T${first.startTime || "00:00"}`;
  const secondDateTime = `${secondDate}T${second.startTime || "00:00"}`;
  const chronologicalOrder = firstDateTime.localeCompare(secondDateTime);
  const ordered = firstCurrentOrFuture
    ? chronologicalOrder
    : -chronologicalOrder;

  return ordered || Number(second.id || 0) - Number(first.id || 0);
}

function formatVnd(value) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

function getProviderLabel(provider) {
  if (provider === "SEPAY") return "SePay";
  if (provider === "VNPAY") return "VNPay";
  return provider || "";
}

function PaymentBadge({ appointment }) {
  const status = appointment.paymentStatus || "NONE";
  const isCancelledPending =
    appointment.status === "CANCELLED" && status === "PENDING";
  const details = [];

  if (appointment.paymentProvider) {
    details.push(getProviderLabel(appointment.paymentProvider));
  }
  if (
    typeof appointment.paidAmount === "number" &&
    Number.isFinite(appointment.paidAmount)
  ) {
    details.push(`Tiền cọc: ${formatVnd(appointment.paidAmount)}`);
  }

  return (
    <div className="doctor-payment-display">
      <span
        className={`badge status-badge ${
          isCancelledPending
            ? "bg-secondary"
            : PAYMENT_COLORS[status] || "bg-secondary"
        }`}
      >
        {isCancelledPending
          ? "Chưa thanh toán"
          : PAYMENT_LABELS[status] || "Chưa thanh toán"}
      </span>
      {details.length > 0 && (
        <small className="text-muted">{details.join(" · ")}</small>
      )}
    </div>
  );
}

export default function DoctorAppointments() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filterStatus = getSelectedStatus(searchParams);
  const [appointments, setAppointments] = useState([]);
  const [filterDate, setFilterDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [reloadKey, setReloadKey] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => {
      setSuccess("");
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 10000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointments() {
      setLoading(true);
      setError("");

      try {
        const data = await getDoctorAppointments(controller.signal);

        if (!controller.signal.aborted) {
          setAppointments(data.map(normalizeAppointment));
          setNow(Date.now());
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || "Không tải được lịch khám.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAppointments();

    return () => controller.abort();
  }, [reloadKey]);

  async function handleAction(appointment, action) {
    if (busyId !== null) {
      return;
    }

    const isConfirm = action === "confirm";

    const confirmed = window.confirm(
      `${isConfirm ? "Xác nhận" : "Hoàn thành"} lịch hẹn #${
        appointment.id
      } của bệnh nhân ${appointment.patientName || "được chọn"}?`
    );

    if (!confirmed) {
      return;
    }

    setBusyId(appointment.id);
    setError("");
    setSuccess("");

    try {
      const response = isConfirm
        ? await confirmDoctorAppointment(appointment.id)
        : await completeDoctorAppointment(appointment.id);

      const updated = normalizeAppointment(response);

      setAppointments((previous) =>
        previous.map((item) =>
          item.id === updated.id ? { ...item, ...updated } : item
        )
      );

      setSuccess(
        isConfirm
          ? `Đã xác nhận lịch hẹn #${appointment.id}.`
          : `Đã hoàn thành lịch hẹn #${appointment.id}.`
      );
    } catch (err) {
      setError(err.message || "Không cập nhật được lịch hẹn.");
    } finally {
      setBusyId(null);
    }
  }

  const todayValue = getLocalDateValue(new Date(now));
  const filteredAppointments = appointments
    .filter((appointment) => {
      return (
        (!filterDate || appointment.slotDate === filterDate) &&
        (!filterStatus || appointment.status === filterStatus)
      );
    })
    .sort((first, second) =>
      compareAppointmentOrder(first, second, todayValue)
    );

  const pendingCount = appointments.filter(
    (appointment) => appointment.status === "PENDING"
  ).length;

  const confirmedCount = appointments.filter(
    (appointment) => appointment.status === "CONFIRMED"
  ).length;
  const completedCount = appointments.filter(
    (appointment) => appointment.status === "COMPLETED"
  ).length;
  const cancelledCount = appointments.filter(
    (appointment) => appointment.status === "CANCELLED"
  ).length;

  const missingScheduleData = appointments.some(
    (appointment) =>
      !appointment.slotDate ||
      !appointment.startTime ||
      !appointment.endTime
  );

  const busy = busyId !== null;

  function updateStatusFilter(status) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", status || "ALL");
    nextParams.delete("status");

    setSearchParams(nextParams, { replace: true });
  }

  return (
    <main className="container py-5 doctor-appointments-page">
      <div className="page-heading mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">
            Lịch khám của tôi
          </h1>

          <p className="text-muted mb-0">
            Xem, xác nhận và hoàn thành các lịch hẹn thuộc hồ sơ bác sĩ của bạn.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-primary"
          disabled={loading || busy}
          onClick={() => {
            setSuccess("");
            setReloadKey((value) => value + 1);
          }}
        >
          Tải lại
        </button>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      {!loading && missingScheduleData && (
        <div className="alert alert-warning" role="alert">
          Một số lịch hẹn thiếu trường ngày hoặc giờ trong response.
          Chưa thể xác định thời điểm hoàn thành. Cần kiểm tra
          AppointmentResponse.java trước khi sửa tiếp.
        </div>
      )}

      <div className="card shadow-sm">
        <div className="card-body">
          <div className="appointment-status-tabs mb-4" aria-label="Lọc nhanh theo trạng thái">
            {[
              ["PENDING", STATUS_LABELS.PENDING, pendingCount],
              ["CONFIRMED", STATUS_LABELS.CONFIRMED, confirmedCount],
              ["COMPLETED", STATUS_LABELS.COMPLETED, completedCount],
              ["CANCELLED", STATUS_LABELS.CANCELLED, cancelledCount],
              ["", "Tất cả", appointments.length],
            ].map(([status, label, count]) => (
              <button
                type="button"
                key={status || "all"}
                className={`appointment-status-tab ${
                  filterStatus === status ? "active" : ""
                }`}
                aria-pressed={filterStatus === status}
                onClick={() => updateStatusFilter(status)}
              >
                {label}
                <span>{count}</span>
              </button>
            ))}
          </div>

          <div className="row g-3 align-items-end mb-4">
            <div className="col-12 col-md-4">
              <label htmlFor="doctor-filter-date" className="form-label">
                Ngày khám
              </label>

              <input
                id="doctor-filter-date"
                type="date"
                className="form-control"
                value={filterDate}
                onChange={(event) => setFilterDate(event.target.value)}
              />
            </div>

            <div className="col-12 col-md-4">
              <label
                htmlFor="doctor-filter-status"
                className="form-label"
              >
                Trạng thái
              </label>

              <select
                id="doctor-filter-status"
                className="form-select"
                value={filterStatus}
                onChange={(event) => updateStatusFilter(event.target.value)}
              >
                <option value="">Tất cả trạng thái</option>

                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-12 col-md-4">
              <button
                type="button"
                className="btn btn-outline-secondary w-100"
                onClick={() => {
                  setFilterDate("");
                  updateStatusFilter("");
                }}
              >
                Xóa bộ lọc
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary mb-3" role="status">
                <span className="visually-hidden">Đang tải...</span>
              </div>

              <p className="text-muted mb-0">Đang tải lịch khám...</p>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="text-center py-5">
              {filterStatus === "PENDING" ? (
                <>
                  <p className="text-muted mb-3">
                    Không có lịch chờ xác nhận.
                  </p>
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={() => updateStatusFilter("CONFIRMED")}
                  >
                    Xem lịch đã xác nhận
                  </button>
                </>
              ) : (
                <p className="text-muted mb-0">
                  {appointments.length === 0
                    ? "Chưa có lịch hẹn nào."
                    : "Không có lịch hẹn phù hợp với bộ lọc hiện tại."}
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="d-flex flex-wrap gap-2 mb-3">
                <span className="badge bg-primary-subtle text-primary-emphasis">
                  Tổng cộng: {appointments.length} lịch
                </span>

                <span className="badge bg-warning-subtle text-warning-emphasis">
                  Chờ xác nhận: {pendingCount}
                </span>

                <span className="badge bg-primary-subtle text-primary-emphasis">
                  Đã xác nhận: {confirmedCount}
                </span>
              </div>

              <p className="small text-muted">
                Hiển thị {filteredAppointments.length}/
                {appointments.length} lịch hẹn
              </p>

              <p className="small text-muted mb-2">
                Bác sĩ chỉ hoàn thành lịch sau khi đến giờ kết thúc.
              </p>
              <div className="table-responsive">
                <table className="table table-hover align-middle doctor-appointment-table">
                    <thead>
                      <tr>
                        <th scope="col">Mã lịch</th>
                        <th scope="col">Bệnh nhân</th>
                        <th scope="col">Ngày khám</th>
                        <th scope="col">Giờ khám</th>
                        <th scope="col">Trạng thái</th>
                        <th scope="col">Thanh toán</th>
                        <th scope="col">Thao tác</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredAppointments.map((appointment) => {
                        const canComplete = hasEnded(appointment, now);
                        const paymentIsSuccessful =
                          appointment.paymentStatus === "SUCCESS";
                        const isProcessing = busyId === appointment.id;

                        return (
                          <tr key={appointment.id} className="doctor-appointment-record">
                            <td data-label="Mã lịch">#{appointment.id}</td>

                            <td data-label="Bệnh nhân" className="fw-semibold">
                              {appointment.patientName ||
                                `Bệnh nhân #${appointment.patientId}`}
                            </td>

                            <td data-label="Ngày khám" className="text-nowrap">
                              {formatDate(appointment.slotDate)}
                            </td>

                            <td data-label="Giờ khám" className="text-nowrap">
                              {formatTime(appointment.startTime)}
                              {" – "}
                              {formatTime(appointment.endTime)}
                            </td>

                            <td data-label="Trạng thái">
                              <span
                                className={`badge status-badge ${
                                  STATUS_COLORS[appointment.status] ||
                                  "bg-secondary"
                                }`}
                              >
                                {STATUS_LABELS[appointment.status] ||
                                  appointment.status}
                              </span>
                            </td>

                            <td data-label="Thanh toán">
                              <PaymentBadge appointment={appointment} />
                            </td>

                            <td data-label="Thao tác">
                              {appointment.status === "PENDING" && (
                                <div>
                                  <button
                                    type="button"
                                    className="btn btn-primary appointment-action-button"
                                    disabled={busy || !paymentIsSuccessful}
                                    onClick={() =>
                                      handleAction(appointment, "confirm")
                                    }
                                  >
                                    {isProcessing
                                      ? "Đang xử lý..."
                                      : "Xác nhận"}
                                  </button>
                                  {!paymentIsSuccessful && (
                                    <div className="small text-muted mt-1">
                                      {[
                                        "REQUIRES_REVIEW",
                                        "NOT_ELIGIBLE",
                                      ].includes(appointment.paymentStatus)
                                        ? "Giao dịch cần phòng khám kiểm tra."
                                        : "Chờ bệnh nhân đặt cọc."}
                                    </div>
                                  )}
                                </div>
                              )}

                              {appointment.status === "CONFIRMED" && (
                                <div>
                                  <button
                                    type="button"
                                    className="btn btn-success appointment-action-button"
                                    disabled={busy || !canComplete}
                                    title={
                                      !canComplete
                                        ? "Bác sĩ chỉ hoàn thành lịch sau khi đến giờ kết thúc."
                                        : undefined
                                    }
                                    onClick={() =>
                                      handleAction(appointment, "complete")
                                    }
                                  >
                                    {isProcessing
                                      ? "Đang xử lý..."
                                      : "Hoàn thành"}
                                  </button>
                                </div>
                              )}

                              {!["PENDING", "CONFIRMED"].includes(
                                appointment.status
                              ) && (
                                <span className="text-muted">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}