import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyAppointments } from "../api/appointmentApi";
import { getDoctors } from "../api/doctorApi";
import { getSpecialties } from "../api/specialtyApi";
import { getRequestErrorMessage } from "../api/requestError";
import {
  DoctorCard,
  SpecialtyCard,
} from "../components/CatalogCards";

const APPOINTMENT_STATUS_LABELS = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
};

function readPatient() {
  const token = localStorage.getItem("token");

  if (
    !token ||
    token.trim() === "" ||
    token === "null" ||
    token === "undefined"
  ) {
    return null;
  }

  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    return Array.isArray(user?.roles) && user.roles.includes("ROLE_PATIENT")
      ? user
      : null;
  } catch {
    return null;
  }
}

function getAppointmentStart(appointment) {
  if (!appointment.slotDate) return Number.NaN;
  return new Date(
    `${appointment.slotDate}T${appointment.startTime || "00:00"}`
  ).getTime();
}

function formatDate(value) {
  if (!value) return "Chưa có ngày";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function formatTime(value) {
  return value ? value.slice(0, 5) : "Chưa có giờ";
}

export default function Home() {
  const [patient] = useState(readPatient);
  const [doctors, setDoctors] = useState([]);
  const [specialties, setSpecialties] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState("");
  const [appointmentsReloadKey, setAppointmentsReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const [doctorData, specialtyData] = await Promise.all([
          getDoctors(controller.signal),
          getSpecialties(controller.signal),
        ]);

        if (!controller.signal.aborted) {
          setDoctors(doctorData);
          setSpecialties(specialtyData);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            getRequestErrorMessage(err, "Không tải được dữ liệu.")
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    if (!patient) {
      setAppointmentsLoading(false);
      return undefined;
    }

    const controller = new AbortController();

    async function loadAppointments() {
      setAppointmentsLoading(true);
      setAppointmentsError("");

      try {
        const data = await getMyAppointments(controller.signal);
        if (!controller.signal.aborted) {
          setAppointments(data);
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setAppointmentsError(
            getRequestErrorMessage(
              requestError,
              "Không tải được lịch hẹn sắp tới."
            )
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setAppointmentsLoading(false);
        }
      }
    }

    loadAppointments();
    return () => controller.abort();
  }, [patient, appointmentsReloadKey]);

  const upcomingAppointments = appointments
    .filter((appointment) => {
      const start = getAppointmentStart(appointment);
      return (
        Number.isFinite(start) &&
        start > Date.now() &&
        !["CANCELLED", "COMPLETED"].includes(appointment.status)
      );
    })
    .sort(
      (first, second) =>
        getAppointmentStart(first) - getAppointmentStart(second)
    )
    .slice(0, 3);

  return (
    <main className="container py-4 py-lg-5 public-home">
      {patient ? (
        <section className="patient-home-welcome mb-4">
          <div>
            <p className="hero-eyebrow mb-2">MEDIBOOK · DÀNH CHO BẠN</p>
            <h1 className="mb-2">
              Xin chào, {patient.fullName || patient.email}
            </h1>
            <p className="text-muted mb-0">
              Đặt lịch và theo dõi các buổi khám của bạn tại đây.
            </p>
          </div>
          <Link to="/booking" className="btn btn-primary btn-lg">
            Đặt lịch khám
          </Link>
        </section>
      ) : (
        <section className="medibook-hero mb-5">
          <div className="row g-4 align-items-center">
            <div className="col-lg-7">
              <p className="hero-eyebrow">MEDIBOOK · ĐẶT LỊCH KHÁM</p>

              <h1 className="display-5 fw-bold mb-3">
                Đặt lịch khám nhanh chóng,
                <br />
                chọn bác sĩ phù hợp.
              </h1>

              <p className="lead text-muted mb-4">
                Chọn bác sĩ, chọn giờ khám và đặt lịch trực tuyến.
              </p>

              <div className="d-flex flex-wrap gap-3">
                <Link to="/booking" className="btn btn-primary btn-lg">
                  Đặt lịch khám
                </Link>

                <Link to="/doctors" className="btn btn-outline-primary btn-lg">
                  Tìm bác sĩ
                </Link>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="hero-booking-panel">
                <span className="catalog-symbol mb-3" aria-hidden="true">
                  +
                </span>

                <h2 className="h4 mb-3">Bắt đầu trong vài bước</h2>

                <ul className="hero-checklist">
                  <li>Tìm bác sĩ theo chuyên khoa</li>
                  <li>Chọn ngày và khung giờ còn trống</li>
                  <li>Theo dõi trạng thái lịch hẹn</li>
                </ul>

              </div>
            </div>
          </div>
        </section>
      )}

      {patient && (
        <section className="patient-upcoming-section mb-5">
          <div className="catalog-section-heading">
            <div>
              <h2 className="h3 mb-1">Lịch hẹn sắp tới</h2>
              <p className="text-muted mb-0">
                Ba lịch gần nhất còn hiệu lực.
              </p>
            </div>
            <Link to="/my-appointments" className="btn btn-outline-primary">
              Xem tất cả
            </Link>
          </div>

          {appointmentsError && (
            <div className="alert alert-danger" role="alert">
              <p className="mb-2">{appointmentsError}</p>
              <button
                type="button"
                className="btn btn-outline-danger"
                disabled={appointmentsLoading}
                onClick={() =>
                  setAppointmentsReloadKey((value) => value + 1)
                }
              >
                Thử lại
              </button>
            </div>
          )}

          {appointmentsLoading ? (
            <div className="loading-state" role="status">
              <span className="spinner-border text-primary" aria-hidden="true" />
              <span>Đang tải lịch hẹn...</span>
            </div>
          ) : !appointmentsError && upcomingAppointments.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-mark" aria-hidden="true">i</span>
              <div>
                <p className="mb-2">Bạn chưa có lịch hẹn sắp tới.</p>
                <Link to="/booking" className="btn btn-primary">
                  Đặt lịch khám
                </Link>
              </div>
            </div>
          ) : !appointmentsError ? (
            <div className="row g-3">
              {upcomingAppointments.map((appointment) => (
                <div className="col-12 col-md-6 col-xl-4" key={appointment.id}>
                  <article className="card patient-upcoming-card h-100">
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-start gap-3 mb-3">
                        <div>
                          <span className="text-muted small">
                            {formatDate(appointment.slotDate)}
                          </span>
                          <h3 className="h5 mb-0">
                            {formatTime(appointment.startTime)}
                          </h3>
                        </div>
                        <span
                          className={`badge status-badge ${
                            appointment.status === "CONFIRMED"
                              ? "bg-success"
                              : "bg-warning text-dark"
                          }`}
                        >
                          {APPOINTMENT_STATUS_LABELS[appointment.status] ||
                            appointment.status}
                        </span>
                      </div>
                      <p className="mb-1">
                        <strong>{appointment.doctorName || "Bác sĩ"}</strong>
                      </p>
                      <p className="text-muted mb-0">
                        Lịch hẹn #{appointment.id}
                      </p>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          <p className="mb-2">{error}</p>

          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            disabled={loading}
            onClick={() => setReloadKey((value) => value + 1)}
          >
            Thử lại
          </button>
        </div>
      )}

      <section className="mb-5">
        <div className="catalog-section-heading">
          <div>
            <h2 className="h3">
              {patient ? "Chuyên khoa nổi bật" : "Khám theo chuyên khoa"}
            </h2>
            <p className="text-muted mb-0">
              Chọn chuyên khoa để xem các bác sĩ tương ứng.
            </p>
          </div>

          <Link to="/specialties">Xem tất cả chuyên khoa</Link>
        </div>

        {loading ? (
          <p role="status">Đang tải chuyên khoa...</p>
        ) : !error && specialties.length === 0 ? (
          <div className="catalog-empty">
            Chưa có chuyên khoa được cập nhật.
          </div>
        ) : (
          <div className="row g-4">
            {specialties.slice(0, 4).map((specialty) => (
              <div className="col-md-6 col-xl-3" key={specialty.id}>
                <SpecialtyCard specialty={specialty} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mb-5">
        <div className="catalog-section-heading">
          <div>
            <h2 className="h3">
              {patient ? "Bác sĩ nổi bật" : "Bác sĩ trên MediBook"}
            </h2>
            <p className="text-muted mb-0">
              Xem thông tin và lựa chọn bác sĩ phù hợp.
            </p>
          </div>

          <Link to="/doctors">Xem tất cả bác sĩ</Link>
        </div>

        {loading ? (
          <p role="status">Đang tải bác sĩ...</p>
        ) : !error && doctors.length === 0 ? (
          <div className="catalog-empty">
            Chưa có hồ sơ bác sĩ được cập nhật.
          </div>
        ) : (
          <div className="row g-4">
            {doctors.slice(0, 3).map((doctor) => (
              <div className="col-md-6 col-xl-4" key={doctor.id}>
                <DoctorCard doctor={doctor} />
              </div>
            ))}
          </div>
        )}
      </section>

      {!patient && (
        <section className="mb-3">
          <h2 className="h3 mb-4">Đặt lịch qua ba bước</h2>

          <div className="row g-4">
            {[
              ["01", "Chọn bác sĩ", "Tìm bác sĩ theo chuyên khoa và thông tin giới thiệu."],
              ["02", "Chọn giờ khám", "Chọn ngày khám và khung giờ còn trống."],
              ["03", "Theo dõi lịch hẹn", "Đăng nhập để đặt lịch và xem trạng thái xử lý."],
            ].map(([step, title, description]) => (
              <div className="col-md-4" key={step}>
                <div className="card h-100">
                  <div className="card-body">
                    <span className="step-number">{step}</span>
                    <h3 className="h5 mt-3">{title}</h3>
                    <p className="text-muted mb-0">{description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}