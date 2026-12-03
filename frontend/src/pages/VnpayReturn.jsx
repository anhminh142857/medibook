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
  const [retryKey, setRetryKey] = useState(0);
  const responseCode = new URLSearchParams(window.location.search).get(
    "vnp_ResponseCode"
  );
  const providerReference = new URLSearchParams(window.location.search).get(
    "vnp_TxnRef"
  );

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
  }, [retryKey]);

  let title = "Đang kiểm tra thanh toán";
  let message = "Đang tải trạng thái giao dịch từ MediBook...";
  let alertClass = "alert-info";

  if (phase === "waiting") {
    if (responseCode === "24") {
      title = "Bạn đã hủy thanh toán";
      message =
        "VNPay báo giao dịch đã bị hủy. MediBook đang xác minh trạng thái cuối cùng với máy chủ.";
      alertClass = "alert-warning";
    } else if (responseCode && responseCode !== "00") {
      title = "Thanh toán không thành công";
      message =
        "VNPay trả về mã phản hồi không thành công. MediBook đang xác minh trạng thái cuối cùng với máy chủ.";
      alertClass = "alert-warning";
    } else if (responseCode === "00") {
      title = "Đang chờ MediBook xác nhận";
      message =
        "VNPay báo thanh toán thành công; MediBook đang xác minh giao dịch với máy chủ.";
    } else {
      title = "Đang chờ VNPAY xác nhận";
      message = "MediBook đang kiểm tra trạng thái thanh toán với máy chủ.";
    }
  } else if (phase === "timeout") {
    if (responseCode === "24") {
      title = "VNPay báo bạn đã hủy thanh toán";
      message =
        "MediBook chưa nhận được xác nhận cuối cùng từ máy chủ. Hãy thử kiểm tra lại hoặc xem trạng thái trong Lịch hẹn của tôi.";
    } else if (responseCode && responseCode !== "00") {
      title = "VNPay báo thanh toán không thành công";
      message =
        "MediBook chưa nhận được xác nhận cuối cùng từ máy chủ. Hãy thử kiểm tra lại hoặc xem trạng thái trong Lịch hẹn của tôi.";
    } else if (responseCode === "00") {
      title = "VNPay báo thanh toán thành công";
      message =
        "MediBook chưa nhận được xác nhận cuối cùng từ máy chủ. Hãy thử kiểm tra lại hoặc xem trạng thái trong Lịch hẹn của tôi.";
    } else {
      title = "Chưa nhận được xác nhận";
      message =
        "Hệ thống chưa nhận được xác nhận thanh toán từ VNPay. Điều này không có nghĩa giao dịch đã thất bại. Hãy quay lại Lịch hẹn của tôi để xem lại trạng thái.";
    }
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
    title = responseCode === "24"
      ? "Bạn đã hủy thanh toán"
      : "Thanh toán không thành công";
    message = responseCode === "24"
      ? "Máy chủ xác nhận giao dịch không thành công sau khi VNPay báo đã hủy. Bạn có thể kiểm tra trạng thái lịch trong Lịch hẹn của tôi."
      : "Máy chủ xác nhận giao dịch không thành công. Bạn có thể kiểm tra trạng thái lịch và giao dịch trong Lịch hẹn của tôi.";
    alertClass = "alert-danger";
  } else if (phase === "missing") {
    title = "Không tìm thấy thông tin giao dịch";
    message =
      "Phiên trình duyệt không có thông tin giao dịch để kiểm tra. Hãy quay lại Lịch hẹn của tôi để xem trạng thái.";
    alertClass = "alert-warning";
  } else if (phase === "unavailable") {
    if (responseCode === "24") {
      title = "VNPay báo bạn đã hủy thanh toán";
      message =
        "MediBook chưa thể xác minh trạng thái cuối cùng với máy chủ. Hãy thử kiểm tra lại hoặc xem Lịch hẹn của tôi.";
    } else if (responseCode && responseCode !== "00") {
      title = "VNPay báo thanh toán không thành công";
      message =
        "MediBook chưa thể xác minh trạng thái cuối cùng với máy chủ. Hãy thử kiểm tra lại hoặc xem Lịch hẹn của tôi.";
    } else if (responseCode === "00") {
      title = "VNPay báo thanh toán thành công";
      message =
        "MediBook chưa thể xác minh trạng thái cuối cùng với máy chủ. Hãy thử kiểm tra lại hoặc xem Lịch hẹn của tôi.";
    } else {
      title = "Chưa thể kiểm tra kết quả";
      message =
        "MediBook chưa thể xác minh trạng thái giao dịch. Vui lòng quay lại Lịch hẹn của tôi để kiểm tra lại; không thể kết luận giao dịch thất bại.";
    }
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

          {(providerReference || payment?.txnRef) && (
            <p className="text-muted">
              Mã tham chiếu giao dịch:{" "}
              <strong>{providerReference || payment?.txnRef}</strong>
            </p>
          )}
          {payment?.txnRef &&
            providerReference &&
            payment.txnRef !== providerReference && (
              <p className="text-muted">
                Mã giao dịch MediBook: <strong>{payment.txnRef}</strong>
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
          {["timeout", "unavailable"].includes(phase) && (
            <button
              type="button"
              className="btn btn-outline-primary ms-2"
              onClick={() => {
                setError("");
                setPayment(null);
                setPhase("loading");
                setRetryKey((current) => current + 1);
              }}
            >
              Thử lại
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
