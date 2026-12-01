import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  confirmAdminAppointment,
  getAdminDashboardSummary,
} from "../api/adminDashboardApi";
import { getDoctors } from "../api/doctorApi";
import { getSpecialties } from "../api/specialtyApi";
import { getAppointmentSlots } from "../api/adminAppointmentSlotApi";

const BUSINESS_TIME_ZONE = "Asia/Ho_Chi_Minh";

function formatToday(date = new Date()) {
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getDateKey(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value])
  );
  return `${values.year}-${values.month}-${values.day}`;
}

function getDateRange(dayCount) {
  const to = getDateKey(new Date());
  const fromDate = new Date(`${to}T00:00:00Z`);
  fromDate.setUTCDate(fromDate.getUTCDate() - dayCount + 1);
  return { from: getDateKey(fromDate), to };
}

function formatMetric(value) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString("vi-VN")
    : "—";
}

function formatVnd(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value) {
  if (typeof value !== "string") return "—";
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

function formatTime(value) {
  return typeof value === "string" ? value.slice(0, 5) : "—";
}

const APPOINTMENT_STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  PENDING_PAYMENT: "Chờ thanh toán",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
};

const APPOINTMENT_STATUS_CLASSES = {
  PENDING: "bg-warning text-dark",
  PENDING_PAYMENT: "bg-warning text-dark",
  CONFIRMED: "bg-primary",
  COMPLETED: "bg-success",
  CANCELLED: "bg-danger",
};

const PAYMENT_STATUS_LABELS = {
  SUCCESS: "Đã đặt cọc",
  REQUIRES_REVIEW: "Cần kiểm tra",
  PENDING: "Đang chờ",
  EXPIRED: "Hết hạn",
  FAILED: "Thất bại",
};

const PAYMENT_STATUS_CLASSES = {
  SUCCESS: "bg-success",
  REQUIRES_REVIEW: "bg-danger",
  PENDING: "bg-warning text-dark",
  EXPIRED: "bg-secondary",
  FAILED: "bg-danger",
};

function getAppointmentStatusLabel(status) {
  if (typeof status !== "string") return "—";
  return Object.prototype.hasOwnProperty.call(
    APPOINTMENT_STATUS_LABELS,
    status
  )
    ? APPOINTMENT_STATUS_LABELS[status]
    : status;
}

function getAppointmentStatusClass(status) {
  return typeof status === "string" &&
    Object.prototype.hasOwnProperty.call(
      APPOINTMENT_STATUS_CLASSES,
      status
    )
    ? APPOINTMENT_STATUS_CLASSES[status]
    : "bg-secondary";
}

function getPaymentStatusLabel(status) {
  if (typeof status !== "string") return "—";
  return Object.prototype.hasOwnProperty.call(
    PAYMENT_STATUS_LABELS,
    status
  )
    ? PAYMENT_STATUS_LABELS[status]
    : status;
}

function getPaymentStatusClass(status) {
  return typeof status === "string" &&
    Object.prototype.hasOwnProperty.call(PAYMENT_STATUS_CLASSES, status)
    ? PAYMENT_STATUS_CLASSES[status]
    : "bg-secondary";
}

function readAdminName() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    return user?.fullName || user?.email || "quản trị viên";
  } catch {
    return "quản trị viên";
  }
}

function getSlotTime(slot) {
  if (!slot.slotDate) return Number.NaN;
  return new Date(
    `${slot.slotDate}T${slot.startTime || "00:00"}`
  ).getTime();
}

function EmptyState({ children }) {
  return (
    <div className="empty-state">
      <span className="empty-state-mark" aria-hidden="true">i</span>
      <p className="mb-0">{children}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [summaryRangeDays, setSummaryRangeDays] = useState(30);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");
  const [summaryReloadKey, setSummaryReloadKey] = useState(0);
  const [confirmingAppointmentId, setConfirmingAppointmentId] = useState(null);
  const [appointmentActionMessage, setAppointmentActionMessage] = useState("");
  const [appointmentActionError, setAppointmentActionError] = useState("");
  const today = new Date();
  const summaryRange = getDateRange(summaryRangeDays);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const [doctors, specialties, slots] = await Promise.all([
          getDoctors(controller.signal),
          getSpecialties(controller.signal),
          getAppointmentSlots(controller.signal),
        ]);

        if (!controller.signal.aborted) {
          setData({ doctors, specialties, slots });
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(
            requestError.message || "Không tải được dữ liệu tổng quan."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSummary() {
      setSummaryLoading(true);
      setSummaryError("");
      setSummary(null);

      try {
        const result = await getAdminDashboardSummary(
          summaryRange.from,
          summaryRange.to,
          controller.signal
        );
        if (!controller.signal.aborted) {
          setSummary(result);
        }
      } catch (requestError) {
        if (
          !controller.signal.aborted &&
          requestError.name !== "AbortError"
        ) {
          setSummaryError(
            requestError.message ||
              "Không tải được thống kê lịch hẹn và thanh toán."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setSummaryLoading(false);
        }
      }
    }

    loadSummary();
    return () => controller.abort();
  }, [
    summaryRange.from,
    summaryRange.to,
    summaryReloadKey,
  ]);

  const doctors = data?.doctors || [];
  const specialties = data?.specialties || [];
  const slots = data?.slots || [];
  const availableSlots = slots.filter((slot) => slot.status === "AVAILABLE");
  const bookedSlots = slots.filter((slot) => slot.status === "BOOKED");
  const now = today.getTime();
  const sevenDaysFromNow = now + 7 * 24 * 60 * 60 * 1000;
  const availableSlotsInNextSevenDays = slots.filter((slot) => {
    const startsAt = getSlotTime(slot);
    return (
      slot.status === "AVAILABLE" &&
      Number.isFinite(startsAt) &&
      startsAt >= now &&
      startsAt <= sevenDaysFromNow
    );
  });
  const availablePercent = slots.length
    ? Math.round((availableSlots.length / slots.length) * 100)
    : 0;
  const bookedPercent = slots.length
    ? Math.round((bookedSlots.length / slots.length) * 100)
    : 0;

  const specialtyCounts = new Map();
  doctors.forEach((doctor) => {
    const specialty = doctor.specialtyName || "Chưa phân chuyên khoa";
    specialtyCounts.set(
      specialty,
      (specialtyCounts.get(specialty) || 0) + 1
    );
  });
  const doctorsBySpecialty = [...specialtyCounts.entries()].sort(
    (first, second) => second[1] - first[1] || first[0].localeCompare(second[0], "vi")
  );
  const maxSpecialtyCount = Math.max(
    1,
    ...doctorsBySpecialty.map(([, count]) => count)
  );
  const appointmentCounts = summary?.appointmentCounts;
  const paymentSummary = summary?.payment;
  const dailyRows = Array.isArray(summary?.dailyAppointments)
    ? summary.dailyAppointments.filter(
        (row) => row && typeof row === "object"
      )
    : null;
  const maxDailyCount = dailyRows
    ? Math.max(
        0,
        ...dailyRows.map((row) =>
          typeof row.count === "number" && Number.isFinite(row.count)
            ? row.count
            : 0
        )
      )
    : 0;
  const dailyCountsValid =
    dailyRows !== null &&
    dailyRows.every(
      (row) =>
        typeof row.count === "number" &&
        Number.isFinite(row.count)
    );
  const hasDailyAppointments =
    dailyCountsValid &&
    dailyRows.some((row) => row.count > 0);
  const providerRows = Array.isArray(paymentSummary?.byProvider)
    ? paymentSummary.byProvider.filter(
        (row) => row && typeof row === "object"
      )
    : null;
  const providerPaidTotal =
    providerRows &&
    providerRows.every(
      (row) =>
        typeof row.paidAmount === "number" &&
        Number.isFinite(row.paidAmount)
    )
      ? providerRows.reduce((total, row) => total + row.paidAmount, 0)
      : null;
  const providerMetricsValid =
    providerRows !== null &&
    providerRows.every(
      (row) =>
        typeof row.paidCount === "number" &&
        Number.isFinite(row.paidCount) &&
        typeof row.paidAmount === "number" &&
        Number.isFinite(row.paidAmount)
    );
  const hasProviderPayments =
    providerMetricsValid &&
    providerRows.some(
      (row) => row.paidCount > 0 || row.paidAmount > 0
    );
  const topDoctors = Array.isArray(summary?.topDoctors)
    ? summary.topDoctors.filter(
        (doctor) => doctor && typeof doctor === "object"
      )
    : null;
  const recentAppointments = Array.isArray(summary?.recentAppointments)
    ? summary.recentAppointments.filter(
        (appointment) =>
          appointment && typeof appointment === "object"
      )
    : null;

  async function handleAdminConfirm(appointment) {
    const paid = appointment.paymentStatus === "SUCCESS"
      && ["SEPAY", "VNPAY"].includes(appointment.paymentProvider);
    if (
      confirmingAppointmentId !== null ||
      appointment.status !== "PENDING" ||
      !paid
    ) {
      return;
    }

    if (!window.confirm("Xác nhận lịch hẹn này thay bác sĩ?")) return;

    setConfirmingAppointmentId(appointment.id);
    setAppointmentActionMessage("");
    setAppointmentActionError("");

    try {
      const updated = await confirmAdminAppointment(appointment.id);
      setSummary((current) => {
        if (!current || !Array.isArray(current.recentAppointments)) {
          return current;
        }

        return {
          ...current,
          recentAppointments: current.recentAppointments.map((item) =>
            item.id === updated.id
              ? { ...item, status: updated.status }
              : item
          ),
        };
      });
      setAppointmentActionMessage(
        `Lịch hẹn #${appointment.id} đã được tiếp nhận.`
      );
    } catch (requestError) {
      setAppointmentActionError(
        requestError.message || "Không xác nhận được lịch hẹn."
      );
    } finally {
      setConfirmingAppointmentId(null);
    }
  }

  return (
    <main className="container py-5 dashboard-page admin-dashboard">
      <header className="page-heading dashboard-heading">
        <div>
          <p className="dashboard-eyebrow mb-2">{formatToday(today)}</p>
          <h1 className="mb-2">Xin chào, {readAdminName()}</h1>
          <p className="text-muted mb-0">
            Tổng quan hoạt động và lối tắt quản lý MediBook.
          </p>
        </div>
        <Link className="btn btn-primary btn-lg" to="/admin/doctors">
          Thêm bác sĩ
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

      {loading ? (
        <div className="loading-state" role="status">
          <span className="spinner-border text-primary" aria-hidden="true" />
          <span>Đang tải số liệu tổng quan...</span>
        </div>
      ) : !error && (
        <>
          <section className="dashboard-stats" aria-label="Số liệu tổng quan">
            <article className="stat-card">
              <span className="stat-card-label">Tổng bác sĩ</span>
              <strong className="stat-card-value">{doctors.length}</strong>
              <span className="stat-card-note">Hồ sơ bác sĩ trên hệ thống</span>
            </article>
            <article className="stat-card">
              <span className="stat-card-label">Chuyên khoa</span>
              <strong className="stat-card-value">{specialties.length}</strong>
              <span className="stat-card-note">Danh mục chuyên môn</span>
            </article>
            <article className="stat-card">
              <span className="stat-card-label">Tổng khung giờ</span>
              <strong className="stat-card-value">{slots.length}</strong>
              <span className="stat-card-note">Tất cả khung giờ đã tạo</span>
            </article>
            <article className="stat-card stat-card-wide">
              <span className="stat-card-label">Tình trạng khung giờ</span>
              <div className="slot-stat-counts">
                <span><strong>{availableSlots.length}</strong> Còn trống</span>
                <span><strong>{bookedSlots.length}</strong> Đã đặt</span>
              </div>
              <div
                className="capacity-track"
                role="img"
                aria-label={`${availablePercent}% khung giờ còn trống, ${bookedPercent}% đã đặt`}
              >
                <span
                  className="capacity-segment capacity-available"
                  style={{ width: `${availablePercent}%` }}
                />
                <span
                  className="capacity-segment capacity-booked"
                  style={{ width: `${bookedPercent}%` }}
                />
              </div>
              <span className="stat-card-note">
                Trống {availablePercent}% · Đã đặt {bookedPercent}%
              </span>
            </article>
            <article className="stat-card">
              <span className="stat-card-label">
                Khung giờ còn trống trong 7 ngày tới
              </span>
              <strong className="stat-card-value">
                {availableSlotsInNextSevenDays.length}
              </strong>
              <span className="stat-card-note">
                Bắt đầu từ hiện tại đến hết 7 ngày
              </span>
            </article>
          </section>

          <div className="row g-4 mt-1">
            <div className="col-12 col-xl-7">
              <section className="card dashboard-panel h-100">
                <div className="card-body">
                  <div className="dashboard-section-heading">
                    <div>
                      <h2 className="h5 mb-1">Bác sĩ theo chuyên khoa</h2>
                      <p className="text-muted mb-0">
                        Phân bố từ hồ sơ bác sĩ hiện có.
                      </p>
                    </div>
                    <span className="dashboard-section-count">{doctors.length}</span>
                  </div>

                  {doctorsBySpecialty.length === 0 ? (
                    <EmptyState>
                      Chưa có dữ liệu bác sĩ. Hãy thêm bác sĩ để xem phân bố theo chuyên khoa.
                    </EmptyState>
                  ) : (
                    <div className="specialty-bars">
                      {doctorsBySpecialty.map(([name, count]) => (
                        <div className="specialty-bar-row" key={name}>
                          <div className="specialty-bar-caption">
                            <span>{name}</span>
                            <strong>{count}</strong>
                          </div>
                          <div className="specialty-bar-track" aria-hidden="true">
                            <span
                              className="specialty-bar-fill"
                              style={{
                                width: `${(count / maxSpecialtyCount) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>

            <div className="col-12 col-xl-5">
              <section className="card dashboard-panel h-100">
                <div className="card-body">
                  <div className="dashboard-section-heading">
                    <div>
                      <h2 className="h5 mb-1">Lối tắt quản lý</h2>
                      <p className="text-muted mb-0">
                        Mở nhanh các thao tác thường dùng.
                      </p>
                    </div>
                  </div>
                  <div className="quick-links">
                    <Link to="/admin/specialties" className="quick-link-card">
                      <span className="quick-link-icon" aria-hidden="true">CK</span>
                      <span><strong>Thêm chuyên khoa</strong><small>Cập nhật danh mục khám</small></span>
                      <span className="quick-link-arrow" aria-hidden="true">›</span>
                    </Link>
                    <Link to="/admin/doctors" className="quick-link-card">
                      <span className="quick-link-icon" aria-hidden="true">BS</span>
                      <span><strong>Thêm bác sĩ</strong><small>Quản lý hồ sơ bác sĩ</small></span>
                      <span className="quick-link-arrow" aria-hidden="true">›</span>
                    </Link>
                    <Link to="/admin/appointment-slots" className="quick-link-card">
                      <span className="quick-link-icon" aria-hidden="true">＋</span>
                      <span><strong>Tạo khung giờ</strong><small>Mở lịch khám mới</small></span>
                      <span className="quick-link-arrow" aria-hidden="true">›</span>
                    </Link>
                  </div>
                </div>
              </section>
            </div>
          </div>

          <p className="dashboard-data-note mt-4 mb-0">
            Số bác sĩ, chuyên khoa và khung giờ được lấy từ các danh sách quản trị hiện có.
          </p>
        </>
      )}

      <section
        className="admin-summary-section mt-5"
        aria-labelledby="admin-summary-title"
      >
        <div className="page-heading admin-summary-heading">
          <div>
            <h2 id="admin-summary-title" className="h3 mb-2">
              Lịch hẹn và thanh toán
            </h2>
            <p className="text-muted mb-0">
              {summary?.range?.from && summary?.range?.to
                ? `${formatDate(summary.range.from)} – ${formatDate(summary.range.to)}`
                : "Thống kê theo khoảng ngày đã chọn."}
            </p>
          </div>
          <label className="admin-summary-range">
            <span>Khoảng thời gian</span>
            <select
              className="form-select"
              value={summaryRangeDays}
              onChange={(event) =>
                setSummaryRangeDays(Number(event.target.value))
              }
            >
              <option value={7}>7 ngày</option>
              <option value={30}>30 ngày</option>
              <option value={90}>90 ngày</option>
            </select>
          </label>
        </div>

        {summaryError && (
          <div
            className="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3"
            role="alert"
          >
            <span>{summaryError}</span>
            <button
              type="button"
              className="btn btn-outline-danger"
              disabled={summaryLoading}
              onClick={() =>
                setSummaryReloadKey((value) => value + 1)
              }
            >
              Thử lại
            </button>
          </div>
        )}

        {summaryLoading ? (
          <div className="loading-state" role="status">
            <span className="spinner-border text-primary" aria-hidden="true" />
            <span>Đang tải thống kê lịch hẹn và thanh toán...</span>
          </div>
        ) : summary && (
          <>
            <section
              className="dashboard-stats admin-summary-stats"
              aria-label="Thống kê lịch hẹn và thanh toán"
            >
              <article className="stat-card">
                <span className="stat-card-label">Tổng lịch hẹn</span>
                <strong className="stat-card-value">
                  {formatMetric(appointmentCounts?.total)}
                </strong>
                <span className="stat-card-note">Theo ngày khám</span>
              </article>
              <Link
                to="/admin/appointments?tab=needs-confirmation"
                className="stat-card d-block text-decoration-none text-reset"
                aria-label="Mở danh sách lịch chờ xác nhận"
              >
                <span className="stat-card-label">Chờ xác nhận</span>
                <strong className="stat-card-value">
                  {formatMetric(appointmentCounts?.pending)}
                </strong>
                <span className="stat-card-note">Lịch có trạng thái PENDING</span>
              </Link>
              <article className="stat-card">
                <span className="stat-card-label">Đã xác nhận</span>
                <strong className="stat-card-value">
                  {formatMetric(appointmentCounts?.confirmed)}
                </strong>
                <span className="stat-card-note">Lịch có trạng thái CONFIRMED</span>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Đã hoàn thành</span>
                <strong className="stat-card-value">
                  {formatMetric(appointmentCounts?.completed)}
                </strong>
                <span className="stat-card-note">Lịch có trạng thái COMPLETED</span>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Đã hủy</span>
                <strong className="stat-card-value">
                  {formatMetric(appointmentCounts?.cancelled)}
                </strong>
                <span className="stat-card-note">Lịch có trạng thái CANCELLED</span>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Đã đặt cọc</span>
                <strong className="stat-card-value">
                  {formatMetric(paymentSummary?.paidCount)}
                </strong>
                <span className="stat-card-note">
                  Giao dịch đặt cọc thành công
                </span>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Thanh toán đang chờ</span>
                <strong className="stat-card-value">
                  {formatMetric(paymentSummary?.pendingCount)}
                </strong>
                <span className="stat-card-note">Chưa đến hạn hết hiệu lực</span>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Thanh toán hết hạn</span>
                <strong className="stat-card-value">
                  {formatMetric(paymentSummary?.expiredCount)}
                </strong>
                <span className="stat-card-note">PENDING quá thời hạn</span>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Tiền cọc đã thu</span>
                <strong className="stat-card-value admin-summary-money">
                  {formatVnd(paymentSummary?.paidAmount)}
                </strong>
                <span className="stat-card-note">
                  {paymentSummary?.currency || "VND"}
                </span>
              </article>
            </section>

            <div className="row g-4 mt-1">
              <div className="col-12 col-xl-7">
                <section className="card dashboard-panel h-100">
                  <div className="card-body">
                    <div className="dashboard-section-heading">
                      <div>
                        <h3 className="h5 mb-1">Lịch hẹn theo ngày</h3>
                        <p className="text-muted mb-0">
                          Số lịch theo ngày khám trong khoảng đã chọn.
                        </p>
                      </div>
                    </div>
                    {dailyRows === null ? (
                      <EmptyState>
                        API chưa cung cấp dữ liệu lịch hẹn theo ngày.
                      </EmptyState>
                    ) : dailyRows.length === 0 ? (
                      <EmptyState>
                        Không có dữ liệu lịch hẹn trong khoảng này.
                      </EmptyState>
                    ) : !dailyCountsValid ? (
                      <EmptyState>
                        API chưa cung cấp đủ số liệu lịch hẹn theo ngày.
                      </EmptyState>
                    ) : !hasDailyAppointments ? (
                      <EmptyState>
                        Chưa có lịch hẹn trong khoảng thời gian này.
                      </EmptyState>
                    ) : (
                      <div
                        className="admin-daily-chart"
                        aria-label="Biểu đồ cột lịch hẹn theo ngày"
                      >
                        {dailyRows.map((row, index) => {
                          const validCount =
                            typeof row.count === "number" &&
                            Number.isFinite(row.count);
                          const count = validCount ? row.count : null;
                          const barHeight =
                            count !== null && maxDailyCount > 0
                              ? Math.max(
                                  count > 0 ? 4 : 0,
                                  (count / maxDailyCount) * 100
                                )
                              : 0;

                          return (
                            <div
                              className="admin-daily-chart-column"
                              key={row.date || index}
                              title={`${formatDate(row.date)}: ${formatMetric(count)} lịch`}
                            >
                              <span className="admin-daily-chart-value">
                                {formatMetric(count)}
                              </span>
                              <div className="admin-daily-chart-track">
                                <span
                                  className="admin-daily-chart-bar"
                                  style={{ height: `${barHeight}%` }}
                                />
                              </div>
                              <span className="admin-daily-chart-label">
                                {typeof row.date === "string"
                                  ? row.date.slice(8)
                                  : "—"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              </div>

              <div className="col-12 col-xl-5">
                <section className="card dashboard-panel h-100">
                  <div className="card-body">
                    <div className="dashboard-section-heading">
                      <div>
                        <h3 className="h5 mb-1">Tiền cọc theo cổng</h3>
                        <p className="text-muted mb-0">
                          Tiền cọc thu được theo ngày ghi nhận giao dịch thành công.
                        </p>
                      </div>
                    </div>
                    {providerRows === null ? (
                      <EmptyState>
                        API chưa cung cấp thống kê theo cổng thanh toán.
                      </EmptyState>
                    ) : providerRows.length === 0 ? (
                      <EmptyState>
                        Chưa có giao dịch đặt cọc thành công trong khoảng này.
                      </EmptyState>
                    ) : !providerMetricsValid ? (
                      <EmptyState>
                        API chưa cung cấp đủ số liệu theo cổng thanh toán.
                      </EmptyState>
                    ) : !hasProviderPayments ? (
                      <EmptyState>
                        Chưa có giao dịch đặt cọc thành công trong khoảng này.
                      </EmptyState>
                    ) : (
                      <div className="admin-provider-list">
                        {providerRows.map((row, index) => {
                          const amount =
                            typeof row.paidAmount === "number" &&
                            Number.isFinite(row.paidAmount)
                              ? row.paidAmount
                              : null;
                          const share =
                            amount !== null &&
                            providerPaidTotal !== null &&
                            providerPaidTotal > 0
                              ? (amount / providerPaidTotal) * 100
                              : 0;
                          const providerLabel =
                            row.provider === "SEPAY"
                              ? "SePay"
                              : row.provider === "VNPAY"
                                ? "VNPay"
                                : row.provider || "Cổng khác";

                          return (
                            <div
                              className="admin-provider-row"
                              key={row.provider || index}
                            >
                              <div className="admin-provider-caption">
                                <strong>{providerLabel}</strong>
                                <span>
                                  {formatMetric(row.paidCount)} giao dịch · Tiền cọc:{" "}
                                  {formatVnd(amount)}
                                </span>
                              </div>
                              <div className="admin-provider-track">
                                <span
                                  className="admin-provider-fill"
                                  style={{ width: `${share}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </div>

            <div className="row g-4 mt-1">
              <div className="col-12 col-xl-5">
                <section className="card dashboard-panel h-100">
                  <div className="card-body">
                    <div className="dashboard-section-heading">
                      <div>
                        <h3 className="h5 mb-1">Bác sĩ có nhiều lịch nhất</h3>
                        <p className="text-muted mb-0">Tối đa 5 bác sĩ.</p>
                      </div>
                    </div>
                    {topDoctors === null ? (
                      <EmptyState>
                        API chưa cung cấp thống kê bác sĩ.
                      </EmptyState>
                    ) : topDoctors.length === 0 ? (
                      <EmptyState>
                        Chưa có lịch hẹn trong khoảng thời gian này.
                      </EmptyState>
                    ) : (
                      <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                          <thead className="table-light">
                            <tr>
                              <th>Bác sĩ</th>
                              <th className="text-end">Lịch hẹn</th>
                            </tr>
                          </thead>
                          <tbody>
                            {topDoctors.map((doctor, index) => (
                              <tr key={doctor.doctorId ?? index}>
                                <td>{doctor.doctorName || "—"}</td>
                                <td className="text-end">
                                  {formatMetric(doctor.appointmentCount)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              <div className="col-12 col-xl-7">
                <section className="card dashboard-panel h-100">
                  <div className="card-body">
                    <div className="dashboard-section-heading">
                      <div>
                        <h3 className="h5 mb-1">Lịch hẹn gần đây</h3>
                        <p className="text-muted mb-0">
                          Tối đa 10 lịch, mới nhất trước.
                        </p>
                      </div>
                      <Link to="/admin/appointments">Xem tất cả</Link>
                    </div>
                    {recentAppointments === null ? (
                      <EmptyState>
                        API chưa cung cấp danh sách lịch hẹn gần đây.
                      </EmptyState>
                    ) : recentAppointments.length === 0 ? (
                      <EmptyState>
                        Không có lịch hẹn trong khoảng thời gian này.
                      </EmptyState>
                    ) : (
                      <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0 admin-recent-appointments">
                          <thead className="table-light">
                            <tr>
                              <th>Mã</th>
                              <th>Bệnh nhân</th>
                              <th>Bác sĩ</th>
                              <th>Ngày, giờ khám</th>
                              <th>Trạng thái</th>
                              <th>Thanh toán</th>
                              <th>Thao tác</th>
                            </tr>
                          </thead>
                          <tbody>
                            {recentAppointments.map((appointment, index) => {
                              const appointmentStatus =
                                appointment.status || "";
                              const paymentStatus =
                                appointment.paymentStatus || "";

                              return (
                                <tr key={appointment.id ?? index}>
                                  <td>#{appointment.id ?? "—"}</td>
                                  <td>{appointment.patientName || "—"}</td>
                                  <td>{appointment.doctorName || "—"}</td>
                                  <td className="text-nowrap">
                                    {formatDate(appointment.slotDate)}{" "}
                                    {formatTime(appointment.startTime)}
                                  </td>
                                  <td>
                                    {appointmentStatus ? (
                                      <span
                                        className={`badge status-badge ${getAppointmentStatusClass(
                                          appointmentStatus
                                        )}`}
                                      >
                                        {getAppointmentStatusLabel(
                                          appointmentStatus
                                        )}
                                      </span>
                                    ) : "—"}
                                  </td>
                                  <td>
                                    {paymentStatus ? (
                                      <span
                                        className={`badge status-badge ${getPaymentStatusClass(
                                          paymentStatus
                                        )}`}
                                      >
                                        {getPaymentStatusLabel(paymentStatus)}
                                      </span>
                                    ) : (
                                      "—"
                                    )}
                                    {appointment.paymentProvider && (
                                      <span className="admin-payment-provider">
                                        {appointment.paymentProvider}
                                      </span>
                                    )}
                                  </td>
                                  <td>
                                    {appointmentStatus === "CONFIRMED" ? (
                                      <span className="badge bg-primary">
                                        Đã tiếp nhận
                                      </span>
                                    ) : appointmentStatus === "PENDING" &&
                                      paymentStatus === "SUCCESS" &&
                                      ["SEPAY", "VNPAY"].includes(
                                        appointment.paymentProvider
                                      ) ? (
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-success"
                                        disabled={
                                          confirmingAppointmentId !== null
                                        }
                                        onClick={() =>
                                          handleAdminConfirm(appointment)
                                        }
                                      >
                                        {confirmingAppointmentId ===
                                        appointment.id
                                          ? "Đang xác nhận..."
                                          : "Xác nhận"}
                                      </button>
                                    ) : ["PENDING", "PENDING_PAYMENT"].includes(
                                        appointmentStatus
                                      ) ? (
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-outline-secondary"
                                        disabled
                                      >
                                        {paymentStatus === "REQUIRES_REVIEW"
                                          ? "Cần kiểm tra giao dịch"
                                          : "Chờ bệnh nhân đặt cọc"}
                                      </button>
                                    ) : null}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {appointmentActionMessage && (
                      <div className="alert alert-success mt-3 mb-0" role="status">
                        {appointmentActionMessage}
                      </div>
                    )}
                    {appointmentActionError && (
                      <div className="alert alert-danger mt-3 mb-0" role="alert">
                        {appointmentActionError}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
