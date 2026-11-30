import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getSepayPaymentsForAppointment } from "../api/sepayPaymentApi";

const POLL_INTERVAL_MS = 3000;
const MAX_WAIT_MS = 30000;
const PAYMENT_ID_KEY = "medibook.vnpay.return.paymentId";
const APPOINTMENT_ID_KEY = "medibook.vnpay.return.appointmentId";

function isPositiveInteger(value) {
  return /^[1-9]\d*$/.test(value || "") && Number.isSafeInteger(Number(value));
}

export default function VnpayReturn() {
  const [phase, setPhase] = useState("loading");
  const [payment, setPayment] = useState(null);
  const [error, setError] = useState("");
  const [storageWarning, setStorageWarning] = useState("");

  useEffect(() => {
    let paymentId;
    let appointmentId;

    try {
      paymentId = sessionStorage.getItem(PAYMENT_ID_KEY);
      appointmentId = sessionStorage.getItem(APPOINTMENT_ID_KEY);
    } catch {
      setPhase("unavailable");
      setError("Không thể đọc thông tin giao dịch trong phiên trình duyệt.");
      return undefined;
    }

    if (
      !isPositiveInteger(paymentId) ||
      !isPositiveInteger(appointmentId)
    ) {
      setPhase("missing");
      return undefined;
    }

    const controller = new AbortController();
    const startedAt = Date.now();
    let active = true;
    let timer;
    let deadlineTimer;
    let lastCheckFailed = false;

    function stopPolling() {
      window.clearTimeout(timer);
      window.clearTimeout(deadlineTimer);
    }

    function clearStoredPayment() {
      try {
        sessionStorage.removeItem(PAYMENT_ID_KEY);
        sessionStorage.removeItem(APPOINTMENT_ID_KEY);
      } catch {
        setStorageWarning(
          "Không thể tự xóa thông tin phiên thanh toán khỏi trình duyệt."
        );
      }
    }

    function scheduleNextCheck() {
      timer = window.setTimeout(checkPayment, POLL_INTERVAL_MS);
    }

    async function checkPayment() {
      try {
        const payments = await getSepayPaymentsForAppointment(
          Number(appointmentId),
          controller.signal
        );

        if (!active) return;

        const currentPayment = payments.find(
          (item) =>
            String(item.paymentId) === paymentId &&
            String(item.appointmentId) === appointmentId
        );

        if (!currentPayment) {
          lastCheckFailed = false;
          setPhase("waiting");

          if (Date.now() - startedAt >= MAX_WAIT_MS) {
            stopPolling();
            setPhase("timeout");
            return;
          }

          scheduleNextCheck();
          return;
        }

        if (currentPayment.provider !== "VNPAY") {
          stopPolling();
          setError("Không tìm thấy giao dịch VNPay tương ứng.");
          setPhase("unavailable");
          return;
        }

        lastCheckFailed = false;
        setPayment(currentPayment);
        setError("");

        if (currentPayment.status === "SUCCESS") {
          stopPolling();
          clearStoredPayment();
          setPhase("success");
          return;
        }

        if (currentPayment.status === "FAILED") {
          stopPolling();
          clearStoredPayment();
          setPhase("failed");
          return;
        }

        if (currentPayment.status === "PENDING") {
          setPhase("waiting");

          if (Date.now() - startedAt >= MAX_WAIT_MS) {
            stopPolling();
            setPhase("timeout");
            return;
          }

          scheduleNextCheck();
          return;
        }

        stopPolling();
        setError("Trạng thái giao dịch chưa được hỗ trợ.");
        setPhase("unavailable");
      } catch (requestError) {
        if (
          !active ||
          controller.signal.aborted ||
          requestError.name === "AbortError"
        ) {
          return;
        }

        lastCheckFailed = true;
        setError(requestError.message || "Không kiểm tra được giao dịch.");

        if (Date.now() - startedAt >= MAX_WAIT_MS) {
          stopPolling();
          setPhase("unavailable");
          return;
        }

        setPhase("waiting");
        scheduleNextCheck();
      }
    }

    deadlineTimer = window.setTimeout(() => {
      if (!active) return;

      window.clearTimeout(timer);
      controller.abort();

      if (lastCheckFailed) {
        setPhase("unavailable");
      } else {
        setPhase("timeout");
      }
    }, MAX_WAIT_MS);

    checkPayment();

    return () => {
      active = false;
      controller.abort();
      stopPolling();
    };
  }, []);

  let title = "Đang kiểm tra thanh toán";
  let message = "Đang tải trạng thái giao dịch từ MediBook...";
  let alertClass = "alert-info";

  if (phase === "waiting") {
    title = "Đang chờ VNPAY xác nhận";
    message = "MediBook đang kiểm tra trạng thái thanh toán với máy chủ.";
  } else if (phase === "timeout") {
    title = "Chưa nhận được xác nhận";
    message =
      "Hệ thống chưa nhận được xác nhận thanh toán từ VNPAY. Điều này không có nghĩa giao dịch đã thất bại. Hãy quay lại Lịch hẹn của tôi để xem lại trạng thái.";
    alertClass = "alert-warning";
  } else if (phase === "success" && payment?.requiresReview) {
    title = "Đã thanh toán · Cần phòng khám kiểm tra";
    message =
      "VNPay đã xác nhận thanh toán, nhưng giao dịch cần phòng khám kiểm tra. MediBook không tự xác nhận lịch hoặc hoàn tiền.";
    alertClass = "alert-warning";
  } else if (phase === "success") {
    title = "Thanh toán VNPay thành công";
    message =
      "MediBook đã nhận xác nhận thanh toán. Nếu lịch vẫn đang chờ, bác sĩ cần xác nhận lịch hẹn.";
    alertClass = "alert-success";
  } else if (phase === "failed") {
    title = "Thanh toán VNPay không thành công";
    message =
      "Giao dịch được máy chủ ghi nhận là thất bại. Bạn có thể xem trạng thái lịch và giao dịch trong Lịch hẹn của tôi.";
    alertClass = "alert-danger";
  } else if (phase === "missing") {
    title = "Không tìm thấy thông tin giao dịch";
    message =
      "Phiên trình duyệt không có thông tin giao dịch để kiểm tra. Hãy quay lại Lịch hẹn của tôi để xem trạng thái.";
    alertClass = "alert-warning";
  } else if (phase === "unavailable") {
    title = "Chưa thể kiểm tra kết quả";
    message =
      "MediBook chưa thể xác minh trạng thái giao dịch. Vui lòng quay lại Lịch hẹn của tôi để kiểm tra lại; không thể kết luận giao dịch thất bại.";
    alertClass = "alert-warning";
  }

  return (
    <main className="container py-5">
      <div className="card shadow-sm mx-auto" style={{ maxWidth: "680px" }}>
        <div className="card-body">
          <h1 className="h3 mb-3">{title}</h1>

          <div className={`alert ${alertClass}`} role="status">
            {message}
          </div>

          {payment && (
            <p className="text-muted">
              Mã giao dịch: <strong>{payment.txnRef}</strong>
            </p>
          )}

          {error && phase === "waiting" && (
            <p className="small text-muted" role="status">
              Chưa kiểm tra được trạng thái lần này; hệ thống sẽ thử lại.
            </p>
          )}

          {storageWarning && (
            <p className="small text-muted" role="status">
              {storageWarning}
            </p>
          )}

          <Link to="/my-appointments" className="btn btn-primary">
            Quay về Lịch hẹn của tôi
          </Link>
        </div>
      </div>
    </main>
  );
}
