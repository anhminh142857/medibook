import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  cancelAppointment,
  getMyAppointments,
} from "../api/appointmentApi";
import { getSepayPaymentsForAppointment } from "../api/sepayPaymentApi";
import SepayPaymentPanel from "../components/SepayPaymentPanel";

const STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  PENDING_PAYMENT: "Chờ thanh toán",
  CANCELLED: "Đã hủy",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Đã hoàn thành",
};

const STATUS_CLASSES = {
  PENDING: "bg-warning text-dark",
  PENDING_PAYMENT: "bg-warning text-dark",
  CANCELLED: "bg-danger",
  CONFIRMED: "bg-primary",
  COMPLETED: "bg-success",
};

function formatDate(value) {
  if (!value) return "—";

  const parts = value.split("-");

  if (parts.length !== 3) return value;

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatTime(value) {
  return value ? value.slice(0, 5) : "—";
}

function canCancel(appointment, payments) {
  if (!["PENDING", "PENDING_PAYMENT"].includes(appointment.status)) {
    return false;
  }
  if (!Array.isArray(payments)) return false;
  if (payments.some((payment) => payment.requiresReview)) return false;
  if (
    payments.some((payment) =>
      ["PENDING", "SUCCESS"].includes(payment.status)
    )
  ) {
    return false;
  }

  if (!appointment.slotDate || !appointment.startTime) return false;

  const start = new Date(
    `${appointment.slotDate}T${appointment.startTime}`
  );

  return Number.isFinite(start.getTime()) && start.getTime() > Date.now();
}

function isUpcomingAppointment(appointment, now) {
  if (["CANCELLED", "COMPLETED"].includes(appointment.status)) {
    return false;
  }

  if (!appointment.slotDate || !appointment.startTime) {
    return false;
  }

  const start = new Date(
    `${appointment.slotDate}T${appointment.startTime}`
  ).getTime();

  return Number.isFinite(start) && start > now;
}

function getPaymentDisplay(summary) {
  const [firstPart, ...remainingParts] = summary.split(" · ");
  const remaining = remainingParts.join(" · ");

  if (summary.includes("Cần phòng khám kiểm tra")) {
    return {
      label: "Cần kiểm tra",
      detail: "Cần phòng khám kiểm tra giao dịch.",
    };
  }

  if (firstPart === "Cần liên hệ phòng khám") {
    return {
      label: "Cần hỗ trợ",
      detail: "Vui lòng liên hệ phòng khám.",
    };
  }

  if (firstPart.startsWith("Đã thanh toán")) {
    const provider = firstPart.replace("Đã thanh toán", "").trim();
    return {
      label: "Đã thanh toán",
      detail: [provider, remaining].filter(Boolean).join(" · "),
    };
  }

  if (firstPart.startsWith("Chờ thanh toán")) {
    return {
      label: "Chờ thanh toán",
      detail: firstPart.replace("Chờ thanh toán", "").trim(),
    };
  }

  if (firstPart === "Giao dịch đã hết hạn") {
    return { label: "Hết hạn", detail: "" };
  }

  if (firstPart === "Giao dịch thất bại") {
    return {
      label: "Thất bại",
      detail: "Không tiếp tục chuyển khoản cho giao dịch này.",
    };
  }

  if (firstPart === "Lịch đã hủy") {
    return { label: "Đã hủy", detail: remaining };
  }

  return { label: "Chưa thanh toán", detail: "" };
}

function paymentStatusClass(appointment, payments, now) {
  if (payments.some((payment) => payment.requiresReview)) {
    return "bg-danger";
  }

  if (payments.some((payment) => payment.status === "SUCCESS")) {
    return "bg-success";
  }

  if (appointment.status === "CANCELLED") {
    return "bg-secondary";
  }

  if (
    payments.some((payment) => {
      const expiry = Date.parse(payment.expiresAt);
      return (
        payment.status === "PENDING" &&
        Number.isFinite(expiry) &&
        expiry > now
      );
    })
  ) {
    return "bg-warning text-dark";
  }

  if (payments.some((payment) => payment.status === "FAILED")) {
    return "bg-danger";
  }

  return "bg-secondary";
}

export default function MyAppointments() {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("UPCOMING");
  const [appointments, setAppointments] = useState([]);
  const [paymentsByAppointment, setPaymentsByAppointment] = useState({});
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [paymentAppointmentId, setPaymentAppointmentId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [now, setNow] = useState(0);
  const loadControllerRef = useRef(null);
  const knownSuccessfulPaymentsRef = useRef(new Set());
  const refreshedAppointmentsForPaymentRef = useRef(new Set());

  const requestAppointmentRefreshAfterPayment = useCallback(
    (appointmentId) => {
      const key = String(appointmentId);
      if (refreshedAppointmentsForPaymentRef.current.has(key)) return;

      refreshedAppointmentsForPaymentRef.current.add(key);
      setReloadKey((current) => current + 1);
    },
    []
  );

  useEffect(() => {
    const updateTime = () => setNow(Date.now());
    updateTime();
    const timer = window.setInterval(updateTime, 15000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!message) return;

    const timer = window.setTimeout(() => {
      setMessage("");
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    loadControllerRef.current = controller;

    async function loadAppointments() {
      setLoading(true);
      setError("");
      setAppointments([]);
      setPaymentsByAppointment({});

      try {
        const data = await getMyAppointments(controller.signal);
        const paymentEntries = await Promise.all(
          data.map(async (appointment) => {
            const payments = await getSepayPaymentsForAppointment(
              appointment.id,
              controller.signal
            );
            return [String(appointment.id), payments];
          })
        );

        if (active) {
          setAppointments(data);
          setPaymentsByAppointment(Object.fromEntries(paymentEntries));
          knownSuccessfulPaymentsRef.current = new Set(
            paymentEntries
              .filter(([, payments]) =>
                payments.some((payment) => payment.status === "SUCCESS")
              )
              .map(([appointmentId]) => appointmentId)
          );
          const appointmentsById = new Map(
            data.map((appointment) => [String(appointment.id), appointment])
          );
          paymentEntries.forEach(([appointmentId, payments]) => {
            if (
              appointmentsById.get(appointmentId)?.status ===
                "PENDING_PAYMENT" &&
              payments.some((payment) => payment.status === "SUCCESS")
            ) {
              requestAppointmentRefreshAfterPayment(appointmentId);
            }
          });
          const requestedPayment = searchParams.get("payment");
          if (/^[1-9]\d*$/.test(requestedPayment || "")) {
            setPaymentAppointmentId(Number(requestedPayment));
          }
        }
      } catch (err) {
        if (active && err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAppointments();

    return () => {
      active = false;
      controller.abort();
      if (loadControllerRef.current === controller) {
        loadControllerRef.current = null;
      }
    };
  }, [reloadKey, requestAppointmentRefreshAfterPayment]);

  useEffect(() => {
    function handleAuthChange() {
      loadControllerRef.current?.abort();
      loadControllerRef.current = null;
      setAppointments([]);
      setPaymentsByAppointment({});
      setPaymentAppointmentId(null);
      setMessage("");
      setError("");

      const token = localStorage.getItem("token");

      if (
        token &&
        token.trim() !== "" &&
        token !== "null" &&
        token !== "undefined"
      ) {
        setLoading(true);
        setReloadKey((current) => current + 1);
      } else {
        setLoading(false);
        setError("Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.");
      }
    }

    function handleStorage(event) {
      if (
        event.key === "token" ||
        event.key === "user" ||
        event.key === null
      ) {
        handleAuthChange();
      }
    }

    window.addEventListener("auth-changed", handleAuthChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("auth-changed", handleAuthChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const updateAppointmentPayments = useCallback(
    (appointmentId, payments) => {
      const key = String(appointmentId);
      const hasSuccessfulPayment =
        Array.isArray(payments) &&
        payments.some((payment) => payment.status === "SUCCESS");

      setPaymentsByAppointment((current) => ({
        ...current,
        [key]: payments,
      }));

      if (
        hasSuccessfulPayment &&
        !knownSuccessfulPaymentsRef.current.has(key)
      ) {
        knownSuccessfulPaymentsRef.current.add(key);
        requestAppointmentRefreshAfterPayment(key);
      }
    },
    [requestAppointmentRefreshAfterPayment]
  );

  async function handleCancel(appointment) {
    const isPaymentHold = appointment.status === "PENDING_PAYMENT";
    const actionLabel = isPaymentHold ? "hủy giữ chỗ" : "hủy lịch hẹn";
    const confirmed = window.confirm(
      `Bạn có chắc muốn ${actionLabel} #${appointment.id} với bác sĩ ${appointment.doctorName}?`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setCancellingId(appointment.id);

    try {
      const updated = await cancelAppointment(appointment.id);

      setAppointments((current) =>
        current.map((item) =>
          item.id === updated.id ? updated : item
        )
      );
      setPaymentAppointmentId(null);

      setMessage(
        `Đã hủy ${isPaymentHold ? "giữ chỗ" : "lịch hẹn"} #${updated.id}. Khung giờ đã được mở lại.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  }

  const upcomingAppointments = appointments.filter((appointment) =>
    isUpcomingAppointment(appointment, now)
  );
  const completedAppointments = appointments.filter(
    (appointment) => appointment.status === "COMPLETED"
  );
  const cancelledAppointments = appointments.filter(
    (appointment) => appointment.status === "CANCELLED"
  );
  const tabAppointments = {
    UPCOMING: upcomingAppointments,
    COMPLETED: completedAppointments,
    CANCELLED: cancelledAppointments,
    ALL: appointments,
  }[activeTab];

  function paymentSummary(appointment, payments) {
    if (payments.some((payment) => payment.requiresReview)) {
      if (payments.some((payment) => payment.status === "SUCCESS")) {
        return "Đã thanh toán · Cần phòng khám kiểm tra";
      }
      return "Cần liên hệ phòng khám";
    }

    if (
      payments.some(
        (payment) =>
          payment.status === "SUCCESS" && payment.provider === "SEPAY"
      )
    ) {
      return appointment.status === "PENDING"
        ? "Đã thanh toán SePay · Chờ bác sĩ xác nhận"
        : "Đã thanh toán SePay";
    }

    if (
      payments.some(
        (payment) =>
          payment.status === "SUCCESS" && payment.provider === "VNPAY"
      )
    ) {
      return appointment.status === "PENDING"
        ? "Đã thanh toán VNPay · Chờ bác sĩ xác nhận"
        : "Đã thanh toán VNPay";
    }

    if (payments.some((payment) => payment.status === "SUCCESS")) {
      return "Đã thanh toán qua cổng khác · Liên hệ phòng khám";
    }

    if (appointment.status === "CANCELLED") {
      return "Lịch đã hủy · Không tiếp tục chuyển khoản";
    }

    const activePendingPayment = payments.find((payment) => {
      const expiry = Date.parse(payment.expiresAt);
      return (
        payment.status === "PENDING" &&
        Number.isFinite(expiry) &&
        expiry > now
      );
    });

    if (activePendingPayment) {
      const providerLabel =
        activePendingPayment.provider === "SEPAY"
          ? "SePay"
          : activePendingPayment.provider === "VNPAY"
            ? "VNPay"
            : activePendingPayment.provider;

      return `Chờ thanh toán ${providerLabel}`;
    }

    if (
      payments.some(
        (payment) =>
          payment.status === "PENDING" &&
          Number.isFinite(Date.parse(payment.expiresAt)) &&
          Date.parse(payment.expiresAt) <= now
      )
    ) {
      return "Giao dịch đã hết hạn";
    }

    if (payments.some((payment) => payment.status === "FAILED")) {
      return "Giao dịch thất bại";
    }

    return "Chưa thanh toán";
  }

  return (
    <main className="container py-4 patient-ui patient-appointments">
      <div className="page-heading mb-4">
        <div>
          <h1 className="h2 mb-1">Lịch hẹn của tôi</h1>

          <p className="text-muted mb-0">
            Theo dõi và quản lý các lịch khám bạn đã đặt.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Link to="/booking" className="btn btn-primary">
            Đặt lịch mới
          </Link>

          <button
            type="button"
            className="btn btn-outline-primary"
            disabled={loading || cancellingId !== null}
            onClick={() => {
              setMessage("");
              setReloadKey((current) => current + 1);
            }}
          >
            Tải lại
          </button>
        </div>
      </div>

      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          <p className="mb-2">{error}</p>
          <p className="mb-2">
            Thử tải lại lịch hẹn. Nếu phiên đăng nhập đã hết hạn, hãy đăng
            nhập lại.
          </p>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <button
              type="button"
              className="btn btn-sm btn-outline-danger"
              disabled={loading || cancellingId !== null}
              onClick={() => setReloadKey((current) => current + 1)}
            >
              Thử tải lại
            </button>
            <Link to="/login" className="alert-link">
              Đăng nhập lại
            </Link>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card shadow-sm">
          <div className="card-body text-center py-5">
            <div className="spinner-border text-primary mb-3" role="status">
              <span className="visually-hidden">Đang tải...</span>
            </div>

            <p className="text-muted mb-0">Đang tải lịch hẹn...</p>
          </div>
        </div>
      ) : error ? null : appointments.length === 0 ? (
        <div className="card shadow-sm">
          <div className="card-body text-center py-5">
            <h3 className="h5 mb-2">Bạn chưa có lịch hẹn nào</h3>

            <p className="text-muted mb-4">
              Hãy chọn chuyên khoa và bác sĩ phù hợp để đặt lịch khám.
            </p>

            <Link to="/booking" className="btn btn-primary">
              Đặt lịch ngay
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="d-flex flex-wrap gap-2 mb-3">
            <span className="badge bg-primary-subtle text-primary-emphasis">
              Tổng cộng: {appointments.length} lịch
            </span>

            <span className="badge bg-success-subtle text-success-emphasis">
              Sắp tới: {upcomingAppointments.length} lịch
            </span>
          </div>

          <div className="appointment-status-tabs mb-3" aria-label="Lọc lịch hẹn">
            {[
              ["UPCOMING", "Sắp tới", upcomingAppointments.length],
              ["COMPLETED", "Đã hoàn thành", completedAppointments.length],
              ["CANCELLED", "Đã hủy", cancelledAppointments.length],
              ["ALL", "Tất cả", appointments.length],
            ].map(([tab, label, count]) => (
              <button
                type="button"
                key={tab}
                className={`appointment-status-tab ${
                  activeTab === tab ? "active" : ""
                }`}
                aria-pressed={activeTab === tab}
                onClick={() => setActiveTab(tab)}
              >
                {label}
                <span>{count}</span>
              </button>
            ))}
          </div>

          <div className="card shadow-sm">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0 appointment-table">
                <thead className="table-light">
                  <tr>
                    <th>Mã lịch</th>
                    <th>Bác sĩ</th>
                    <th>Ngày khám</th>
                    <th>Khung giờ</th>
                    <th>Trạng thái lịch</th>
                    <th>Thanh toán</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>

                <tbody>
                  {tabAppointments.length === 0 ? (
                    <tr className="appointment-empty-record">
                      <td colSpan={7}>
                        <div className="empty-state">
                          <span className="empty-state-mark" aria-hidden="true">i</span>
                          <div>
                            <p className="mb-2">
                              {activeTab === "UPCOMING"
                                ? "Bạn chưa có lịch hẹn sắp tới."
                                : activeTab === "COMPLETED"
                                  ? "Chưa có lịch hẹn nào hoàn thành."
                                  : activeTab === "CANCELLED"
                                    ? "Chưa có lịch hẹn nào đã hủy."
                                    : "Bạn chưa có lịch hẹn nào."}
                            </p>
                            {activeTab === "UPCOMING" && (
                              <Link to="/booking" className="btn btn-primary">
                                Đặt lịch khám
                              </Link>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : tabAppointments.map((appointment) => {
                    const payments =
                      paymentsByAppointment[String(appointment.id)] || [];
                    const paymentSummaryText = paymentSummary(
                      appointment,
                      payments
                    );
                    const hasSuccessfulPayment = payments.some(
                      (payment) => payment.status === "SUCCESS"
                    );
                    const requiresReview = payments.some(
                      (payment) => payment.requiresReview
                    );
                    const paymentDisplay =
                      appointment.status === "CANCELLED" &&
                      payments.some((payment) => payment.status === "PENDING") &&
                      !hasSuccessfulPayment &&
                      !requiresReview
                        ? { label: "Chưa thanh toán", detail: "" }
                        : getPaymentDisplay(paymentSummaryText);
                    const needsPayment =
                      appointment.status === "PENDING_PAYMENT" &&
                      !hasSuccessfulPayment &&
                      !requiresReview;

                    return (
                    <Fragment key={appointment.id}>
                      <tr className="appointment-record">
                        <td data-label="Mã lịch">#{appointment.id}</td>

                        <td data-label="Bác sĩ">{appointment.doctorName}</td>

                        <td className="text-nowrap" data-label="Ngày khám">
                          {formatDate(appointment.slotDate)}
                        </td>

                        <td className="text-nowrap" data-label="Khung giờ">
                          {formatTime(appointment.startTime)}
                          {" – "}
                          {formatTime(appointment.endTime)}
                        </td>

                        <td data-label="Trạng thái lịch">
                          <span
                            className={`badge status-badge ${
                              STATUS_CLASSES[appointment.status] ||
                              "bg-secondary"
                            }`}
                          >
                            {STATUS_LABELS[appointment.status] ||
                              appointment.status}
                          </span>
                        </td>

                        <td data-label="Thanh toán">
                          <div className="payment-status-cell">
                            <span
                              className={`badge status-badge ${paymentStatusClass(
                                appointment,
                                payments,
                                now
                              )}`}
                            >
                              {paymentDisplay.label}
                            </span>
                            {paymentDisplay.detail && (
                              <small className="payment-status-detail">
                                {paymentDisplay.detail}
                              </small>
                            )}
                          </div>
                        </td>

                        <td data-label="Thao tác">
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-outline-primary"
                              disabled={cancellingId !== null}
                              aria-expanded={
                                paymentAppointmentId === appointment.id
                              }
                              onClick={() =>
                                setPaymentAppointmentId((current) =>
                                  current === appointment.id
                                    ? null
                                    : appointment.id
                                )
                              }
                            >
                              {paymentAppointmentId === appointment.id
                                ? needsPayment
                                  ? "Đóng thanh toán"
                                  : "Đóng chi tiết"
                                : needsPayment
                                  ? "Thanh toán"
                                  : "Chi tiết"}
                            </button>

                            {canCancel(
                              appointment,
                              paymentsByAppointment[String(appointment.id)]
                            ) ? (
                              <button
                                type="button"
                                className="btn btn-outline-danger"
                                disabled={cancellingId !== null}
                                onClick={() => handleCancel(appointment)}
                              >
                                {cancellingId === appointment.id
                                  ? "Đang hủy..."
                                  : appointment.status === "PENDING_PAYMENT"
                                    ? "Hủy giữ chỗ"
                                    : "Hủy lịch"}
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                      {paymentAppointmentId === appointment.id && (
                        <tr className="appointment-payment-details">
                          <td colSpan={7}>
                            <SepayPaymentPanel
                              appointment={appointment}
                              initialPayments={
                                paymentsByAppointment[
                                  String(appointment.id)
                                ]
                              }
                              onPaymentsChange={updateAppointmentPayments}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </main>
  );
}