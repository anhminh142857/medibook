import { useEffect, useMemo, useState } from "react";
import {
  createSepayPayment,
  getSepayPaymentsForAppointment,
} from "../api/sepayPaymentApi";
import { createVnpayPayment } from "../api/vnpayPaymentApi";

const POLL_DELAY_MS = 8000;
const VNPAY_PAYMENT_ID_KEY = "medibook.vnpay.return.paymentId";
const VNPAY_APPOINTMENT_ID_KEY = "medibook.vnpay.return.appointmentId";

const APPOINTMENT_STATUS_LABELS = {
  PENDING: "Chờ bác sĩ xác nhận",
  PENDING_PAYMENT: "Chờ thanh toán - giữ slot trong 15 phút",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Đã khám",
  CANCELLED: "Đã hủy",
};

function isExpired(payment, now) {
  const expiry = Date.parse(payment.expiresAt);
  return Number.isFinite(expiry) && expiry <= now;
}

function formatAmount(amount) {
  return new Intl.NumberFormat("vi-VN").format(amount || 0);
}

function getProviderLabel(provider) {
  if (provider === "SEPAY") return "SePay";
  if (provider === "VNPAY") return "VNPay";
  return provider || "cổng thanh toán";
}

function getRemainingTime(payment, now) {
  const expiry = Date.parse(payment.expiresAt);

  if (!Number.isFinite(expiry)) {
    return "";
  }

  const seconds = Math.max(0, Math.floor((expiry - now) / 1000));
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function isActivePending(payment, now) {
  return (
    payment.status === "PENDING" &&
    !payment.requiresReview &&
    !isExpired(payment, now)
  );
}

function getSepayQrUrl(payment, now) {
  const expiry = Date.parse(payment.expiresAt);
  const amount = Number(payment.amount);
  const account = payment.receiverAccount?.trim();
  const bank = payment.receiverGateway?.trim();
  const description = payment.transferContent?.trim();

  if (
    payment.provider !== "SEPAY" ||
    payment.status !== "PENDING" ||
    payment.requiresReview ||
    !Number.isFinite(expiry) ||
    expiry <= now ||
    !account ||
    !bank ||
    !description ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return null;
  }

  const params = new URLSearchParams({
    acc: account,
    bank,
    amount: String(payment.amount),
    des: description,
  });

  return `https://qr.sepay.vn/img?${params.toString()}`;
}

function PaymentStatus({ payment, now }) {
  if (payment.requiresReview) {
    return (
      <span className="badge bg-danger">
        Cần phòng khám kiểm tra
      </span>
    );
  }

  if (payment.status === "SUCCESS") {
    return <span className="badge bg-success">Đã thanh toán</span>;
  }

  if (
    payment.status === "PENDING" &&
    isExpired(payment, now)
  ) {
    return <span className="badge bg-secondary">Đã hết hạn</span>;
  }

  if (payment.status === "PENDING") {
    return <span className="badge bg-warning text-dark">Chờ thanh toán</span>;
  }

  return (
    <span className="badge bg-secondary">
      {payment.status || "Không xác định"}
    </span>
  );
}

function PaymentInstructions({ payment, now, onCopy }) {
  const [qrFailed, setQrFailed] = useState(false);
  const qrUrl = getSepayQrUrl(payment, now);

  return (
    <div className="border rounded p-3 mt-3">
      <h4 className="h6">Hướng dẫn chuyển khoản · SePay Sandbox</h4>

      <dl className="row mb-2">
        <dt className="col-sm-4">Ngân hàng</dt>
        <dd className="col-sm-8">{payment.receiverGateway || "—"}</dd>

        <dt className="col-sm-4">Tài khoản nhận</dt>
        <dd className="col-sm-8">
          <span className="me-2">{payment.receiverAccount || "—"}</span>
          {payment.receiverAccount && (
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => onCopy(payment.receiverAccount, "Số tài khoản")}
            >
              Sao chép
            </button>
          )}
        </dd>

        <dt className="col-sm-4">Số tiền</dt>
        <dd className="col-sm-8">{formatAmount(payment.amount)} VND</dd>

        <dt className="col-sm-4">Nội dung</dt>
        <dd className="col-sm-8">
          <code className="me-2">{payment.transferContent}</code>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() =>
              onCopy(payment.transferContent, "Nội dung chuyển khoản")
            }
          >
            Sao chép
          </button>
        </dd>

        <dt className="col-sm-4">Hạn giao dịch</dt>
        <dd className="col-sm-8">
          {payment.expiresAt
            ? new Date(payment.expiresAt).toLocaleString("vi-VN")
            : "—"}
          {isActivePending(payment, now) && (
            <span className="ms-2 text-muted">
              Còn khoảng {getRemainingTime(payment, now)}
            </span>
          )}
        </dd>
      </dl>

      {qrUrl &&
        (qrFailed ? (
          <p className="small text-danger mb-3" role="status">
            Không tải được ảnh QR. Vui lòng dùng thông tin chuyển khoản bên
            trên.
          </p>
        ) : (
          <img
            src={qrUrl}
            alt="Mã QR thanh toán SePay cho lịch hẹn này"
            width={220}
            height={220}
            className="img-fluid border rounded mb-3"
            onError={() => setQrFailed(true)}
          />
        ))}

      <p className="small text-muted mb-0">
        Thời gian đếm ngược chỉ để tham khảo; trạng thái hợp lệ do backend
        xác định.
      </p>
    </div>
  );
}

export default function SepayPaymentPanel({
  appointment,
  initialPayments,
  onPaymentsChange,
}) {
  const [payments, setPayments] = useState(initialPayments);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [creatingVnpay, setCreatingVnpay] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [pollingEnabled, setPollingEnabled] = useState(true);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadPayments() {
      setLoading(true);
      setError("");

      try {
        const data = await getSepayPaymentsForAppointment(
          appointment.id,
          controller.signal
        );

        if (active) {
          setPayments(data);
          onPaymentsChange(appointment.id, data);
        }
      } catch (requestError) {
        if (active && requestError.name !== "AbortError") {
          setError(requestError.message || "Không tải được thanh toán.");
          setPollingEnabled(false);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPayments();

    return () => {
      active = false;
      controller.abort();
    };
  }, [appointment.id, onPaymentsChange, refreshKey]);

  const activePayments = useMemo(
    () =>
      (Array.isArray(payments) ? payments : []).filter((payment) =>
        isActivePending(payment, now)
      ),
    [payments, now]
  );
  const hasActivePayments = activePayments.length > 0;

  useEffect(() => {
    if (!hasActivePayments || !pollingEnabled || loading) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setRefreshKey((current) => current + 1);
    }, POLL_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [hasActivePayments, loading, pollingEnabled, refreshKey]);

  useEffect(() => {
    if (!hasActivePayments) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, [hasActivePayments]);

  async function handleCopy(value, label) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(`${label} đã được sao chép.`);
      setError("");
    } catch {
      setError(
        "Trình duyệt không cho phép sao chép. Vui lòng chọn và sao chép thủ công."
      );
    }
  }

  async function handleCreatePayment() {
    if (creating || loading) {
      return;
    }

    setCreating(true);
    setError("");
    setNotice("");

    try {
      const created = await createSepayPayment(appointment.id);
      const current = Array.isArray(payments) ? payments : [];
      const withoutDuplicate = current.filter(
        (payment) => payment.paymentId !== created.paymentId
      );
      const updated = [created, ...withoutDuplicate];

      setPayments(updated);
      onPaymentsChange(appointment.id, updated);
      setPollingEnabled(true);
      setRefreshKey((value) => value + 1);
      setNotice("Đã tải thông tin thanh toán SePay Sandbox.");
    } catch (requestError) {
      setError(
        requestError.message ||
          "Không thể tạo thanh toán. Hãy tải lại trạng thái giao dịch."
      );
      setPollingEnabled(false);
    } finally {
      setCreating(false);
    }
  }

  async function handleCreateVnpayPayment() {
    if (creatingVnpay || loading) {
      return;
    }

    setCreatingVnpay(true);
    setError("");
    setNotice("");

    try {
      const created = await createVnpayPayment(appointment.id);

      if (
        !created?.paymentId ||
        !created?.paymentUrl ||
        !Number.isSafeInteger(Number(created.paymentId)) ||
        Number(created.paymentId) <= 0
      ) {
        throw new Error(
          "Backend không trả về đủ thông tin thanh toán VNPay."
        );
      }

      sessionStorage.setItem(
        VNPAY_PAYMENT_ID_KEY,
        String(created.paymentId)
      );
      sessionStorage.setItem(
        VNPAY_APPOINTMENT_ID_KEY,
        String(appointment.id)
      );
      window.location.assign(created.paymentUrl);
    } catch (requestError) {
      let cleanupFailed = false;

      try {
        sessionStorage.removeItem(VNPAY_PAYMENT_ID_KEY);
        sessionStorage.removeItem(VNPAY_APPOINTMENT_ID_KEY);
      } catch {
        cleanupFailed = true;
      }

      setError(
        cleanupFailed
          ? "Không thể lưu trạng thái quay về trong phiên trình duyệt."
          : requestError.message ||
              "Không thể chuyển đến VNPay. Hãy tải lại trạng thái giao dịch."
      );
      setPollingEnabled(false);
    } finally {
      setCreatingVnpay(false);
    }
  }

  function handleRefresh() {
    setError("");
    setNotice("");
    setPollingEnabled(true);
    setRefreshKey((value) => value + 1);
  }

  if (loading && payments === null) {
    return <p role="status">Đang tải trạng thái thanh toán...</p>;
  }

  const list = Array.isArray(payments) ? payments : [];
  const hasReview = list.some((payment) => payment.requiresReview);
  const successfulPayments = list.filter(
    (payment) => payment.status === "SUCCESS"
  );
  const hasSuccessfulSepayPayment = successfulPayments.some(
    (payment) => payment.provider === "SEPAY"
  );
  const hasSuccessfulVnpayPayment = successfulPayments.some(
    (payment) => payment.provider === "VNPAY"
  );
  const activePaymentList = list.filter((payment) =>
    isActivePending(payment, now)
  );
  const activeSepayPayments = activePaymentList.filter(
    (payment) => payment.provider === "SEPAY"
  );
  const activeVnpayPayments = activePaymentList.filter(
    (payment) => payment.provider === "VNPAY"
  );
  const activeUnsupportedPayments = activePaymentList.filter(
    (payment) =>
      payment.provider !== "SEPAY" && payment.provider !== "VNPAY"
  );
  const activeOtherProviderPayments = list.filter(
    (payment) =>
      payment.provider !== "SEPAY" && isActivePending(payment, now)
  );
  const hasSuccessfulPayment = successfulPayments.length > 0;
  const appointmentStatusLabel =
    hasSuccessfulPayment && appointment.status === "PENDING_PAYMENT"
      ? "Chờ bác sĩ xác nhận"
      : APPOINTMENT_STATUS_LABELS[appointment.status] ||
        appointment.status;
  const canCreateSepay =
    appointment.status === "PENDING_PAYMENT" &&
    !hasReview &&
    !hasSuccessfulPayment &&
    activePaymentList.length === 0;
  const canCreateVnpay =
    appointment.status === "PENDING_PAYMENT" &&
    !hasReview &&
    !hasSuccessfulPayment &&
    activeSepayPayments.length === 0 &&
    activeUnsupportedPayments.length === 0 &&
    activeVnpayPayments.length <= 1;
  const isCancelled = appointment.status === "CANCELLED";

  return (
    <section
      className="border rounded bg-light p-3 mt-3"
      aria-label={`Thanh toán lịch hẹn ${appointment.id}`}
    >
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
        <div>
          <h3 className="h6 mb-1">
            {appointment.status === "PENDING_PAYMENT" &&
            !hasSuccessfulPayment
              ? "Chọn phương thức đặt cọc"
              : "Thanh toán lịch hẹn"}
          </h3>
          {!(hasSuccessfulPayment &&
            appointment.status === "PENDING_PAYMENT") && (
            <p className="small mb-0">
              Trạng thái lịch:{" "}
              <strong>{appointmentStatusLabel}</strong>
            </p>
          )}
        </div>

        <button
          type="button"
          className="btn btn-sm btn-outline-primary"
          disabled={loading || creating || creatingVnpay}
          onClick={handleRefresh}
        >
          {loading ? "Đang tải..." : "Tải lại thanh toán"}
        </button>
      </div>

      {notice && (
        <div className="alert alert-success py-2 mt-3 mb-0" role="status">
          {notice}
        </div>
      )}

      {error && (
        <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">
          {error}
        </div>
      )}

      {loading && (
        <p className="small text-muted mt-3 mb-0" role="status">
          Đang cập nhật trạng thái từ máy chủ...
        </p>
      )}

      {!loading && hasReview && (
        <div className="alert alert-warning mt-3 mb-0" role="alert">
          Có giao dịch cần phòng khám kiểm tra. MediBook không tự xóa trạng
          thái review hoặc hoàn tiền; vui lòng liên hệ phòng khám.
        </div>
      )}

      {!loading && hasSuccessfulPayment && (
        <div className="alert alert-success mt-3 mb-0" role="status">
          {hasSuccessfulSepayPayment
            ? `Đã thanh toán SePay thành công.${
                appointment.status === "PENDING"
                  ? " Lịch vẫn đang chờ bác sĩ xác nhận."
                  : ` Trạng thái lịch hiện tại: ${
                        appointmentStatusLabel
                    }.`
              }`
            : hasSuccessfulVnpayPayment
              ? `Đã thanh toán VNPay thành công.${
                  appointment.status === "PENDING"
                    ? " Lịch vẫn đang chờ bác sĩ xác nhận."
                    : ` Trạng thái lịch hiện tại: ${
                          appointmentStatusLabel
                      }.`
                }`
              : "Đã thanh toán qua cổng khác. Lịch không thể tiếp tục thanh toán; vui lòng liên hệ phòng khám."}
        </div>
      )}

      {!loading && isCancelled && (
        <div className="alert alert-secondary mt-3 mb-0" role="status">
          Lịch đã hủy; không tiếp tục chuyển khoản. Nếu đã chuyển tiền, vui
          lòng liên hệ phòng khám để được kiểm tra.
        </div>
      )}

      {!loading && activeOtherProviderPayments.length > 0 && !isCancelled && (
        <div className="alert alert-warning mt-3 mb-0" role="alert">
          Lịch có giao dịch đang chờ từ cổng thanh toán khác. Không tạo thêm
          giao dịch SePay; vui lòng liên hệ phòng khám nếu cần hỗ trợ.
        </div>
      )}

      {!loading &&
        activeSepayPayments.length > 0 &&
        !isCancelled &&
        !hasReview &&
        !hasSuccessfulPayment && (
          <div className="alert alert-warning mt-3 mb-0" role="alert">
            Lịch có giao dịch SePay đang chờ; không thể tạo thêm giao dịch
            VNPay cho đến khi giao dịch này hết hạn hoặc được xử lý.
          </div>
        )}

      {!loading &&
        !isCancelled &&
        !hasReview &&
        !hasSuccessfulPayment &&
        activeSepayPayments.map((payment) => (
          <div key={payment.paymentId}>
            <div className="mt-3">
              <PaymentStatus payment={payment} now={now} />
            </div>
            <PaymentInstructions
              payment={payment}
              now={now}
              onCopy={handleCopy}
            />
          </div>
        ))}

      {!loading &&
        list.map((payment) => {
          const expired =
            payment.status === "PENDING" && isExpired(payment, now);
          const needsSeparateStatus =
            payment.status === "FAILED" ||
            expired ||
            payment.requiresReview ||
            payment.status === "SUCCESS" ||
            payment.provider !== "SEPAY";

          if (!needsSeparateStatus) {
            return null;
          }

          return (
            <div
              className="d-flex flex-wrap align-items-center gap-2 mt-3"
              key={`status-${payment.paymentId}`}
            >
              <span className="small">
                Giao dịch {getProviderLabel(payment.provider)} #
                {payment.paymentId}:
              </span>
              <PaymentStatus payment={payment} now={now} />
              {payment.status === "SUCCESS" && payment.paidAt && (
                <span className="small text-muted">
                  {new Date(payment.paidAt).toLocaleString("vi-VN")}
                </span>
              )}
            </div>
          );
        })}

      {!loading && canCreateSepay && (
        <div className="mt-3">
          {list.length === 0 ? (
            <p className="small text-muted">
              Slot được giữ tối đa 15 phút kể từ khi đặt lịch. Chọn cổng
              thanh toán để tiếp tục.
            </p>
          ) : (
            <p className="small text-muted">
              Giao dịch trước không còn hiệu lực. Chọn cổng thanh toán để
              tiếp tục trong thời gian slot còn được giữ.
            </p>
          )}

          <fieldset className="mb-3">
            <legend className="form-label">Phương thức đặt cọc</legend>
            <div className="payment-provider-options">
              <label
                className={`payment-provider-option ${
                  selectedProvider === "VNPAY" ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name={`payment-provider-${appointment.id}`}
                  value="VNPAY"
                  checked={selectedProvider === "VNPAY"}
                  onChange={() => setSelectedProvider("VNPAY")}
                  disabled={creating || creatingVnpay}
                />
                <span className="payment-provider-option-content">
                  <strong>VNPay</strong>
                  <small>Thanh toán trực tuyến qua VNPay</small>
                  {selectedProvider === "VNPAY" && (
                    <span className="payment-provider-selected">
                      Đã chọn
                    </span>
                  )}
                </span>
              </label>
              <label
                className={`payment-provider-option ${
                  selectedProvider === "SEPAY" ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name={`payment-provider-${appointment.id}`}
                  value="SEPAY"
                  checked={selectedProvider === "SEPAY"}
                  onChange={() => setSelectedProvider("SEPAY")}
                  disabled={creating || creatingVnpay}
                />
                <span className="payment-provider-option-content">
                  <strong>SePay</strong>
                  <small>Chuyển khoản ngân hàng bằng SePay</small>
                  {selectedProvider === "SEPAY" && (
                    <span className="payment-provider-selected">
                      Đã chọn
                    </span>
                  )}
                </span>
              </label>
            </div>
          </fieldset>

          <button
            type="button"
            className="btn btn-primary"
            disabled={
              !selectedProvider ||
              creating ||
              creatingVnpay ||
              loading
            }
            onClick={() => {
              if (selectedProvider === "VNPAY") {
                handleCreateVnpayPayment();
              } else if (selectedProvider === "SEPAY") {
                handleCreatePayment();
              }
            }}
          >
            {creating || creatingVnpay ? "Đang xử lý..." : "Thanh toán"}
          </button>
        </div>
      )}

      {!loading && !canCreateSepay && canCreateVnpay && (
        <div className="mt-3">
          <button
            type="button"
            className="btn btn-outline-success"
            disabled={creating || creatingVnpay}
            onClick={handleCreateVnpayPayment}
          >
            {creatingVnpay
              ? "Đang chuyển đến VNPay..."
              : "Tiếp tục thanh toán VNPay"}
          </button>
        </div>
      )}
    </section>
  );
}
