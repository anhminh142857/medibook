import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminDashboardSummary } from "../api/adminDashboardApi";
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

function getDailyAppointmentDates(from, to) {
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);

  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    start > end
  ) {
    return [];
  }

  const latestStart = new Date(end);
  latestStart.setUTCDate(latestStart.getUTCDate() - 13);
  const cursor = start < latestStart ? latestStart : start;
  const dates = [];

  while (cursor <= end) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return dates;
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
  const now = today.getTime();
  const sevenDaysFromNow = now + 7 * 24 * 60 * 60 * 1000;
  const isInNextSevenDays = (slot) => {
    if (!slot.slotDate) return false;
    const startsAt = new Date(
      `${slot.slotDate}T${slot.startTime || "00:00"}`
    ).getTime();
    return (
      Number.isFinite(startsAt) &&
      startsAt >= now &&
      startsAt <= sevenDaysFromNow
    );
  };
  const availableSlotsInNextSevenDays = slots.filter(
    (slot) => slot.status === "AVAILABLE" && isInNextSevenDays(slot)
  );
  const bookedSlotsInNextSevenDays = slots.filter(
    (slot) => slot.status === "BOOKED" && isInNextSevenDays(slot)
  );
  const appointmentCounts = summary?.appointmentCounts;
  const paymentSummary = summary?.payment;
  const dailyRows = Array.isArray(summary?.dailyAppointments)
    ? summary.dailyAppointments.filter(
        (row) => row && typeof row === "object"
      )
    : null;
  const dailyCountsValid =
    dailyRows !== null &&
    dailyRows.every(
      (row) =>
        typeof row.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(row.date) &&
        typeof row.count === "number" &&
        Number.isFinite(row.count)
    );
  const dailyDateKeys = getDailyAppointmentDates(
    summaryRange.from,
    summaryRange.to
  );
  const dailyCountsByDate = new Map();
  if (dailyCountsValid) {
    dailyRows.forEach((row) => {
      dailyCountsByDate.set(
        row.date,
        (dailyCountsByDate.get(row.date) || 0) + row.count
      );
    });
  }
  const dailyChartRows = dailyDateKeys.map((date) => ({
    date,
    count: dailyCountsByDate.get(date) || 0,
  }));
  const maxDailyCount = Math.max(
    0,
    ...dailyChartRows.map((row) => row.count)
  );
  const hasDailyAppointments = dailyChartRows.some((row) => row.count > 0);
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

  return (
    <main className="container py-5 dashboard-page admin-dashboard">
      <header className="page-heading dashboard-heading">
        <div>
          <p className="dashboard-eyebrow mb-2">{formatToday(today)}</p>
          <h1 className="mb-2">Xin chào, {readAdminName()}</h1>
          <p className="text-muted mb-0">
            Tổng quan hoạt động của MediBook.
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
              <span className="stat-card-label">
                Khung giờ còn trống trong 7 ngày tới
              </span>
              <strong className="stat-card-value">
                {availableSlotsInNextSevenDays.length}
              </strong>
              <span className="stat-card-note">
                Đã đặt: {bookedSlotsInNextSevenDays.length}
              </span>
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
              </article>
              <Link
                to="/admin/appointments?tab=needs-confirmation"
                className="stat-card text-decoration-none text-reset"
                aria-label="Mở danh sách lịch chờ xác nhận"
              >
                <span className="stat-card-label">Chờ xác nhận</span>
                <strong className="stat-card-value">
                  {formatMetric(appointmentCounts?.pending)}
                </strong>
              </Link>
              <article className="stat-card">
                <span className="stat-card-label">Đã xác nhận</span>
                <strong className="stat-card-value">
                  {formatMetric(appointmentCounts?.confirmed)}
                </strong>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Đã hoàn thành</span>
                <strong className="stat-card-value">
                  {formatMetric(appointmentCounts?.completed)}
                </strong>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Đã hủy</span>
                <strong className="stat-card-value">
                  {formatMetric(appointmentCounts?.cancelled)}
                </strong>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Thanh toán đang chờ</span>
                <strong className="stat-card-value">
                  {formatMetric(paymentSummary?.pendingCount)}
                </strong>
              </article>
            </section>

            <div className="row g-4 mt-1">
              <div className="col-12">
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
                    {dailyRows === null ||
                    !dailyCountsValid ||
                    dailyDateKeys.length === 0 ? (
                      <EmptyState>
                        Chưa thể hiển thị dữ liệu lịch hẹn theo ngày.
                      </EmptyState>
                    ) : !hasDailyAppointments ? (
                      <EmptyState>
                        Chưa có lịch hẹn trong khoảng này
                      </EmptyState>
                    ) : (
                      <div
                        className="admin-daily-chart"
                        aria-label="Biểu đồ cột lịch hẹn theo ngày"
                      >
                        {dailyChartRows.map((row) => {
                          const barHeight = Math.max(
                            row.count > 0 ? 4 : 0,
                            (row.count / maxDailyCount) * 100
                          );

                          return (
                            <div
                              className="admin-daily-chart-column"
                              key={row.date}
                              title={`${formatDate(row.date)}: ${formatMetric(row.count)} lịch`}
                            >
                              <span className="admin-daily-chart-value">
                                {formatMetric(row.count)}
                              </span>
                              <div className="admin-daily-chart-track">
                                <span
                                  className="admin-daily-chart-bar"
                                  style={{ height: `${barHeight}%` }}
                                />
                              </div>
                              <span className="admin-daily-chart-label">
                                {`${row.date.slice(8, 10)}/${row.date.slice(5, 7)}`}
                              </span>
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
              <div className="col-12 col-xl-6">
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

              <div className="col-12 col-xl-6">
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
            </div>

            <div className="row g-4 mt-1">
              <div className="col-12">
                <section className="card dashboard-panel">
                  <div className="card-body">
                    <div className="dashboard-section-heading">
                      <div>
                        <h3 className="h5 mb-1">Lịch hẹn gần đây</h3>
                        <p className="text-muted mb-0">
                          Tối đa 8 lịch, mới nhất trước.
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
                      <div className="table-responsive admin-recent-table-wrap">
                        <table className="table table-hover align-middle mb-0 admin-recent-appointments">
                          <thead className="table-light">
                            <tr>
                              <th>Mã</th>
                              <th>Bệnh nhân</th>
                              <th>Bác sĩ</th>
                              <th>Ngày, giờ khám</th>
                              <th>Trạng thái</th>
                              <th>Thanh toán</th>
                            </tr>
                          </thead>
                          <tbody>
                            {recentAppointments
                              .slice(0, 8)
                              .map((appointment, index) => {
                                const appointmentStatus =
                                  appointment.status || "";
                                const paymentStatus =
                                  appointment.paymentStatus || "";

                                return (
                                  <tr key={appointment.id ?? index}>
                                    <td data-label="Mã">
                                      #{appointment.id ?? "—"}
                                    </td>
                                    <td data-label="Bệnh nhân">
                                      {appointment.patientName || "—"}
                                    </td>
                                    <td data-label="Bác sĩ">
                                      {appointment.doctorName || "—"}
                                    </td>
                                    <td
                                      data-label="Ngày giờ khám"
                                      className="text-nowrap"
                                    >
                                      {formatDate(appointment.slotDate)}{" "}
                                      {formatTime(appointment.startTime)}
                                    </td>
                                    <td data-label="Trạng thái">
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
                                      ) : (
                                        "—"
                                      )}
                                    </td>
                                    <td data-label="Thanh toán">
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
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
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
