import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { confirmAdminAppointment } from "../api/adminDashboardApi";
import { getAdminAppointments } from "../api/adminAppointmentsApi";

const PAGE_SIZE = 20;

const TABS = [
  {
    id: "needs-confirmation",
    label: "Cần xác nhận",
    filter: "NEEDS_CONFIRMATION",
  },
  {
    id: "payment-pending",
    label: "Chờ thanh toán",
    filter: "PAYMENT_PENDING",
  },
  { id: "confirmed", label: "Đã xác nhận", status: "CONFIRMED" },
  { id: "completed", label: "Hoàn thành", status: "COMPLETED" },
  { id: "cancelled", label: "Đã hủy", status: "CANCELLED" },
  { id: "all", label: "Tất cả", status: null },
];

const APPOINTMENT_STATUS_LABELS = {
  PENDING_PAYMENT: "Chờ thanh toán",
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

const PAYMENT_STATUS_LABELS = {
  NONE: "Chưa thanh toán",
  PENDING: "Đang chờ",
  EXPIRED: "Hết hạn",
  SUCCESS: "Đã đặt cọc",
  FAILED: "Thất bại",
  REQUIRES_REVIEW: "Cần kiểm tra",
};

function formatDate(value) {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

function formatTime(value) {
  return value ? value.slice(0, 5) : "—";
}

function formatVnd(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);
}

function appointmentStatusClass(status) {
  return {
    PENDING_PAYMENT: "bg-warning text-dark",
    PENDING: "bg-warning text-dark",
    CONFIRMED: "bg-primary",
    COMPLETED: "bg-success",
    CANCELLED: "bg-secondary",
  }[status] || "bg-secondary";
}

function paymentStatusClass(status) {
  return {
    SUCCESS: "bg-success",
    PENDING: "bg-warning text-dark",
    EXPIRED: "bg-secondary",
    FAILED: "bg-danger",
    REQUIRES_REVIEW: "bg-danger",
    NONE: "bg-secondary",
  }[status] || "bg-secondary";
}

function notConfirmableReason(appointment) {
  if (appointment.requiresReview) {
    return "Giao dịch cần kiểm tra.";
  }
  if (
    ["PENDING", "PENDING_PAYMENT"].includes(appointment.status) &&
    appointment.paymentStatus !== "SUCCESS"
  ) {
    return "Chờ bệnh nhân đặt cọc.";
  }
  if (appointment.status !== "PENDING") {
    return "Lịch không ở trạng thái chờ xác nhận.";
  }
  return "Lịch hoặc khung giờ chưa đủ điều kiện.";
}

export default function AdminAppointments() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const activeTab = TABS.some((tab) => tab.id === requestedTab)
    ? requestedTab
    : "needs-confirmation";

  const [page, setPage] = useState(0);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [confirmingId, setConfirmingId] = useState(null);

  useEffect(() => {
    if (!message) return undefined;
    const timer = window.setTimeout(() => setMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    const controller = new AbortController();
    const tab = TABS.find((item) => item.id === activeTab);

    async function loadAppointments() {
      setLoading(true);
      setError("");
      setData(null);
      try {
        const result = await getAdminAppointments(
          {
            page,
            size: PAGE_SIZE,
            status: tab?.status || undefined,
            filter: tab?.filter || undefined,
            fromDate: fromDate || undefined,
            toDate: toDate || undefined,
            keyword: keyword || undefined,
          },
          controller.signal
        );
        if (!controller.signal.aborted) setData(result);
      } catch (requestError) {
        if (
          !controller.signal.aborted &&
          requestError.name !== "AbortError"
        ) {
          setError(
            requestError.message || "Không tải được danh sách lịch hẹn."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadAppointments();
    return () => controller.abort();
  }, [activeTab, page, fromDate, toDate, keyword, reloadKey]);

  useEffect(() => {
    if (!data) return;
    if (data.totalPages === 0 && page !== 0) {
      setPage(0);
    } else if (data.totalPages > 0 && page >= data.totalPages) {
      setPage(data.totalPages - 1);
    }
  }, [data, page]);

  function selectTab(tabId) {
    setPage(0);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("tab", tabId);
      return next;
    }, { replace: true });
  }

  function handleSearch(event) {
    event.preventDefault();
    setPage(0);
    setKeyword(keywordInput.trim());
  }

  function clearFilters() {
    setFromDate("");
    setToDate("");
    setKeywordInput("");
    setKeyword("");
    setPage(0);
  }

  async function handleConfirm(appointment) {
    if (!appointment.canConfirm || confirmingId !== null) return;
    if (!window.confirm("Xác nhận lịch hẹn này thay bác sĩ?")) return;

    setConfirmingId(appointment.id);
    setMessage("");
    setError("");
    try {
      await confirmAdminAppointment(appointment.id);
      setMessage(`Đã xác nhận lịch hẹn #${appointment.id}.`);
      setReloadKey((value) => value + 1);
    } catch (requestError) {
      setError(
        requestError.message || "Không xác nhận được lịch hẹn."
      );
    } finally {
      setConfirmingId(null);
    }
  }

  const rows = data?.content || [];
  const totalPages = data?.totalPages || 0;
  const displayedPage = data ? data.page + 1 : page + 1;
  const activeTabLabel =
    TABS.find((tab) => tab.id === activeTab)?.label || "Cần xác nhận";

  return (
    <main className="container py-5 admin-appointments-page">
      <header className="page-heading mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Quản lý lịch hẹn</h1>
          <p className="text-muted mb-0">
            Xem trạng thái lịch và xác nhận lịch đã đủ điều kiện.
          </p>
        </div>
        <Link to="/admin" className="btn btn-outline-primary">
          Về Tổng quan
        </Link>
      </header>

      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}
      {error && (
        <div className="alert alert-danger" role="alert">
          <p className="mb-2">{error}</p>
          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            disabled={loading || confirmingId !== null}
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Thử tải lại
          </button>
        </div>
      )}

      <section className="card shadow-sm">
        <div className="card-body">
          <div
            className="appointment-status-tabs mb-4"
            aria-label="Lọc lịch hẹn theo trạng thái"
          >
            {TABS.map((tab) => (
              <button
                type="button"
                key={tab.id}
                className={`appointment-status-tab ${
                  activeTab === tab.id ? "active" : ""
                }`}
                aria-pressed={activeTab === tab.id}
                onClick={() => selectTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form
            className="row g-3 align-items-end mb-4"
            onSubmit={handleSearch}
          >
            <div className="col-12 col-md-3">
              <label htmlFor="admin-appointment-from" className="form-label">
                Từ ngày khám
              </label>
              <input
                id="admin-appointment-from"
                className="form-control"
                type="date"
                value={fromDate}
                onChange={(event) => {
                  setPage(0);
                  setFromDate(event.target.value);
                }}
              />
            </div>
            <div className="col-12 col-md-3">
              <label htmlFor="admin-appointment-to" className="form-label">
                Đến ngày khám
              </label>
              <input
                id="admin-appointment-to"
                className="form-control"
                type="date"
                value={toDate}
                onChange={(event) => {
                  setPage(0);
                  setToDate(event.target.value);
                }}
              />
            </div>
            <div className="col-12 col-md-4">
              <label htmlFor="admin-appointment-keyword" className="form-label">
                Tìm bệnh nhân hoặc bác sĩ
              </label>
              <input
                id="admin-appointment-keyword"
                className="form-control"
                type="search"
                value={keywordInput}
                onChange={(event) => setKeywordInput(event.target.value)}
                placeholder="Nhập tên"
              />
            </div>
            <div className="col-12 col-md-2 d-flex gap-2">
              <button type="submit" className="btn btn-primary flex-grow-1">
                Tìm
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={clearFilters}
              >
                Xóa
              </button>
            </div>
          </form>

          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h2 className="h5 mb-0">{activeTabLabel}</h2>
            <span className="small text-muted">
              {data
                ? `Tổng cộng ${data.totalElements} lịch`
                : "Đang tải danh sách..."}
            </span>
          </div>

          {loading ? (
            <p className="text-muted mb-0" role="status">
              Đang tải lịch hẹn...
            </p>
          ) : rows.length === 0 ? (
            <div className="alert alert-info mb-0">
              Không có lịch hẹn phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="table-responsive">
              <table
                className="table table-hover align-middle mb-0"
                style={{ minWidth: "1050px" }}
              >
                <thead className="table-light">
                  <tr>
                    <th>Mã</th>
                    <th>Bệnh nhân</th>
                    <th>Bác sĩ / Chuyên khoa</th>
                    <th>Ngày, giờ khám</th>
                    <th>Trạng thái lịch</th>
                    <th>Thanh toán</th>
                    <th>Rà soát</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((appointment) => (
                    <tr key={appointment.id}>
                      <td>#{appointment.id}</td>
                      <td>{appointment.patientName || "—"}</td>
                      <td>
                        <div>{appointment.doctorName || "—"}</div>
                        <small className="text-muted">
                          {appointment.specialtyName || "—"}
                        </small>
                      </td>
                      <td className="text-nowrap">
                        {formatDate(appointment.slotDate)}{" "}
                        {formatTime(appointment.startTime)}–{formatTime(appointment.endTime)}
                      </td>
                      <td>
                        <span
                          className={`badge status-badge ${appointmentStatusClass(
                            appointment.status
                          )}`}
                        >
                          {APPOINTMENT_STATUS_LABELS[appointment.status] ||
                            appointment.status}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge status-badge ${paymentStatusClass(
                            appointment.paymentStatus
                          )}`}
                        >
                          {PAYMENT_STATUS_LABELS[appointment.paymentStatus] ||
                            appointment.paymentStatus}
                        </span>
                        <div className="small text-muted">
                          {[appointment.paymentProvider, formatVnd(appointment.depositAmount)]
                            .filter(Boolean)
                            .join(" · ") || "—"}
                        </div>
                      </td>
                      <td>
                        {appointment.requiresReview ? (
                          <span className="badge bg-warning text-dark">
                            Cần rà soát
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-success text-nowrap"
                          disabled={
                            !appointment.canConfirm || confirmingId !== null
                          }
                          onClick={() => handleConfirm(appointment)}
                        >
                          {confirmingId === appointment.id
                            ? "Đang xác nhận..."
                            : "Xác nhận"}
                        </button>
                        {!appointment.canConfirm && (
                          <div className="small text-muted mt-1">
                            {notConfirmableReason(appointment)}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <nav
            className="d-flex justify-content-between align-items-center gap-3 mt-4"
            aria-label="Phân trang lịch hẹn"
          >
            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={loading || page <= 0}
              onClick={() => setPage((value) => Math.max(0, value - 1))}
            >
              Trang trước
            </button>
            <span className="small text-muted" aria-live="polite">
              Trang {displayedPage} / {Math.max(1, totalPages)}
            </span>
            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={
                loading ||
                totalPages === 0 ||
                page + 1 >= totalPages
              }
              onClick={() => setPage((value) => value + 1)}
            >
              Trang sau
            </button>
          </nav>
        </div>
      </section>
    </main>
  );
}
