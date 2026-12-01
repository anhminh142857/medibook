import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDoctorAppointments } from "../api/doctorAppointmentApi";

const STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
};

const STATUS_CLASSES = {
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

const PAYMENT_CLASSES = {
  SUCCESS: "bg-success",
  PENDING: "bg-warning text-dark",
  FAILED: "bg-secondary",
  NONE: "bg-secondary",
  REQUIRES_REVIEW: "bg-danger",
  NOT_ELIGIBLE: "bg-danger",
};

function getLocalDateValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatToday(date = new Date()) {
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function readDoctorName() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    return user?.fullName || user?.email || "bác sĩ";
  } catch {
    return "bác sĩ";
  }
}

function normalizeAppointment(appointment) {
  return {
    ...appointment,
    slotDate: appointment.slotDate ?? appointment.appointmentDate ?? "",
    startTime: appointment.startTime ?? appointment.appointmentTime ?? "",
    endTime: appointment.endTime ?? "",
  };
}

function getStartTime(appointment) {
  if (!appointment.slotDate) return Number.NaN;
  return new Date(
    `${appointment.slotDate}T${appointment.startTime || "00:00"}`
  ).getTime();
}

function formatTime(value) {
  return value ? value.slice(0, 5) : "Chưa có giờ";
}

function formatDate(value) {
  if (!value) return "Chưa có ngày";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function StatusBadge({ status }) {
  return (
    <span className={`badge status-badge ${STATUS_CLASSES[status] || "bg-secondary"}`}>
      {STATUS_LABELS[status] || status || "Chưa xác định"}
    </span>
  );
}

function formatVnd(value) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

function providerLabel(provider) {
  if (provider === "SEPAY") return "SePay";
  if (provider === "VNPAY") return "VNPay";
  return provider || "";
}

function PaymentBadge({ appointment }) {
  const status = appointment.paymentStatus || "NONE";
  const details = [];

  if (appointment.paymentProvider) {
    details.push(providerLabel(appointment.paymentProvider));
  }
  if (
    typeof appointment.paidAmount === "number" &&
    Number.isFinite(appointment.paidAmount)
  ) {
    details.push(`Tiền cọc: ${formatVnd(appointment.paidAmount)}`);
  }

  return (
    <div className="doctor-payment-display">
      <span className={`badge status-badge ${PAYMENT_CLASSES[status] || "bg-secondary"}`}>
        {PAYMENT_LABELS[status] || "Chưa thanh toán"}
      </span>
      {details.length > 0 && (
        <small className="text-muted">{details.join(" · ")}</small>
      )}
    </div>
  );
}

function EmptyState({ children }) {
  return (
    <div className="empty-state">
      <span className="empty-state-mark" aria-hidden="true">i</span>
      <p className="mb-0">{children}</p>
    </div>
  );
}

export default function DoctorDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const today = new Date();
  const todayValue = getLocalDateValue(today);
  const now = today.getTime();

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointments() {
      setLoading(true);
      setError("");

      try {
        const data = await getDoctorAppointments(controller.signal);
        if (!controller.signal.aborted) {
          setAppointments(data.map(normalizeAppointment));
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(
            requestError.message || "Không tải được lịch khám của bạn."
          );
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

  const todayAppointments = appointments
    .filter((appointment) => appointment.slotDate === todayValue)
    .sort((first, second) =>
      (first.startTime || "").localeCompare(second.startTime || "")
    );
  const missingScheduleData = appointments.some(
    (appointment) =>
      !appointment.slotDate ||
      !appointment.startTime ||
      !appointment.endTime
  );
  const upcomingAppointments = appointments
    .filter((appointment) => {
      const start = getStartTime(appointment);
      return (
        Number.isFinite(start) &&
        start > now &&
        ["PENDING", "CONFIRMED"].includes(appointment.status)
      );
    })
    .sort((first, second) => getStartTime(first) - getStartTime(second))
    .slice(0, 5);

  const counts = {
    today: todayAppointments.length,
    PENDING: appointments.filter((item) => item.status === "PENDING").length,
    CONFIRMED: appointments.filter((item) => item.status === "CONFIRMED").length,
    COMPLETED: appointments.filter((item) => item.status === "COMPLETED").length,
    CANCELLED: appointments.filter((item) => item.status === "CANCELLED").length,
  };

  return (
    <main className="container py-5 dashboard-page doctor-dashboard">
      <header className="page-heading dashboard-heading">
        <div>
          <p className="dashboard-eyebrow mb-2">{formatToday(today)}</p>
          <h1 className="mb-2">Xin chào, {readDoctorName()}</h1>
          <p className="text-muted mb-0">
            Lịch khám và các việc cần ưu tiên hôm nay.
          </p>
        </div>
        <Link className="btn btn-primary btn-lg" to="/doctor/appointments">
          Xem tất cả lịch khám
        </Link>
      </header>

      {error && (
        <div className="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-outline-danger"
            disabled={loading}
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Thử lại
          </button>
        </div>
      )}

      {!loading && !error && missingScheduleData && (
        <div className="alert alert-warning" role="alert">
          Một số lịch hẹn thiếu ngày hoặc giờ trong dữ liệu hiện có nên có thể chưa được xếp đúng vào lịch hôm nay hoặc lịch sắp tới.
        </div>
      )}

      {loading ? (
        <div className="loading-state" role="status">
          <span className="spinner-border text-primary" aria-hidden="true" />
          <span>Đang tải lịch khám...</span>
        </div>
      ) : !error && (
        <>
          <section className="dashboard-stats doctor-stats" aria-label="Thống kê lịch khám">
            <article className="stat-card">
              <span className="stat-card-label">Lịch hôm nay</span>
              <strong className="stat-card-value">{counts.today}</strong>
              <span className="stat-card-note">Theo ngày khám địa phương</span>
            </article>
            <article className="stat-card">
              <span className="stat-card-label">Chờ xác nhận</span>
              <strong className="stat-card-value">{counts.PENDING}</strong>
              <span className="stat-card-note">Cần xem xét và phản hồi</span>
            </article>
            <article className="stat-card">
              <span className="stat-card-label">Đã xác nhận</span>
              <strong className="stat-card-value">{counts.CONFIRMED}</strong>
              <span className="stat-card-note">Lịch đã được xác nhận</span>
            </article>
            <article className="stat-card">
              <span className="stat-card-label">Đã hoàn thành</span>
              <strong className="stat-card-value">{counts.COMPLETED}</strong>
              <span className="stat-card-note">Lịch đã khám xong</span>
            </article>
            <article className="stat-card">
              <span className="stat-card-label">Đã hủy</span>
              <strong className="stat-card-value">{counts.CANCELLED}</strong>
              <span className="stat-card-note">Lịch không còn hiệu lực</span>
            </article>
          </section>

          <div className="row g-4 mt-1">
            <div className="col-12 col-xl-7">
              <section className="card dashboard-panel h-100">
                <div className="card-body">
                  <div className="dashboard-section-heading">
                    <div>
                      <h2 className="h5 mb-1">Lịch hôm nay</h2>
                      <p className="text-muted mb-0">{formatToday(today)}</p>
                    </div>
                    <span className="dashboard-section-count">{todayAppointments.length}</span>
                  </div>

                  {todayAppointments.length === 0 ? (
                    <EmptyState>
                      Hôm nay chưa có lịch khám. Các lịch mới sẽ xuất hiện tại đây.
                    </EmptyState>
                  ) : (
                    <ol className="appointment-timeline">
                      {todayAppointments.map((appointment) => (
                        <li className="timeline-item" key={appointment.id}>
                          <time className="timeline-time">
                            {formatTime(appointment.startTime)}
                          </time>
                          <span className="timeline-dot" aria-hidden="true" />
                          <div className="timeline-content">
                            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                              <strong>{appointment.patientName || "Bệnh nhân"}</strong>
                              <div className="d-flex flex-wrap align-items-center gap-2">
                                <StatusBadge status={appointment.status} />
                                <PaymentBadge appointment={appointment} />
                              </div>
                            </div>
                            <span className="text-muted">
                              Lịch hẹn #{appointment.id}
                              {appointment.endTime
                                ? ` · đến ${formatTime(appointment.endTime)}`
                                : ""}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </section>
            </div>

            <div className="col-12 col-xl-5">
              <section className="card dashboard-panel h-100">
                <div className="card-body">
                  <div className="dashboard-section-heading">
                    <div>
                      <h2 className="h5 mb-1">Lịch sắp tới</h2>
                      <p className="text-muted mb-0">5 lịch gần nhất cần theo dõi.</p>
                    </div>
                    <Link to="/doctor/appointments" className="dashboard-text-link">
                      Xem tất cả
                    </Link>
                  </div>

                  {upcomingAppointments.length === 0 ? (
                    <EmptyState>
                      Chưa có lịch sắp tới cần xác nhận hoặc đã xác nhận.
                    </EmptyState>
                  ) : (
                    <div className="upcoming-list">
                      {upcomingAppointments.map((appointment) => (
                        <article className="upcoming-item" key={appointment.id}>
                          <div className="upcoming-date">
                            <strong>{formatTime(appointment.startTime)}</strong>
                            <span>{formatDate(appointment.slotDate)}</span>
                          </div>
                          <div className="upcoming-detail">
                            <strong>{appointment.patientName || "Bệnh nhân"}</strong>
                            <span>Lịch hẹn #{appointment.id}</span>
                          </div>
                          <StatusBadge status={appointment.status} />
                          <div className="upcoming-item-payment">
                            <PaymentBadge appointment={appointment} />
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>

          <section className="dashboard-shortcuts mt-4">
            <div>
              <h2 className="h5 mb-1">Lối tắt</h2>
              <p className="text-muted mb-0">Mở nhanh danh sách cần xử lý.</p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/doctor/appointments" className="btn btn-outline-primary">
                Xem tất cả lịch khám
              </Link>
              <Link
                to="/doctor/appointments?status=PENDING"
                className="btn btn-primary"
              >
                Lịch cần xác nhận ({counts.PENDING})
              </Link>
            </div>
          </section>

        </>
      )}
    </main>
  );
}
