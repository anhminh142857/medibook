import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyAppointments } from "../api/appointmentApi";
import {
  getPatientProfile,
  updatePatientProfile,
} from "../api/patientProfileApi";

function readProfile() {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    const roles = Array.isArray(user?.roles) ? user.roles : [];

    return {
      fullName: user?.fullName || "",
      email: user?.email || "",
      phone: user?.phone || "",
      dateOfBirth: user?.dateOfBirth || "",
      gender: user?.gender || "",
      address: user?.address || "",
      role: roles.includes("ROLE_PATIENT") ? "Bệnh nhân" : "Không xác định",
    };
  } catch {
    return {
      fullName: "",
      email: "",
      phone: "",
      dateOfBirth: "",
      gender: "",
      address: "",
      role: "Không xác định",
    };
  }
}

function toProfileForm(profile) {
  return {
    fullName: profile.fullName || "",
    phone: profile.phone || "",
    dateOfBirth: profile.dateOfBirth || "",
    gender: profile.gender || "",
    address: profile.address || "",
  };
}

function getInitials(name) {
  return (name || "BN")
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part.charAt(0))
    .join("")
    .toLocaleUpperCase("vi");
}

function getAppointmentStart(appointment) {
  if (!appointment.slotDate) return Number.NaN;
  return new Date(
    `${appointment.slotDate}T${appointment.startTime || "00:00"}`
  ).getTime();
}

function getTodayInVietnam() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );
  return `${values.year}-${values.month}-${values.day}`;
}

function validateProfileForm(form) {
  const fullName = form.fullName.trim();
  const phone = form.phone.trim();
  const dateOfBirth = form.dateOfBirth.trim();
  const gender = form.gender.trim();
  const address = form.address.trim();

  if (!fullName) return "Họ tên không được để trống.";
  if (fullName.length > 100) {
    return "Họ tên không được vượt quá 100 ký tự.";
  }
  if (phone && !/^0\d{9}$/.test(phone)) {
    return "Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.";
  }
  if (
    dateOfBirth &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) ||
      Number.isNaN(Date.parse(`${dateOfBirth}T00:00:00Z`)) ||
      new Date(`${dateOfBirth}T00:00:00Z`)
        .toISOString()
        .slice(0, 10) !== dateOfBirth)
  ) {
    return "Ngày sinh không hợp lệ.";
  }
  if (dateOfBirth && dateOfBirth > getTodayInVietnam()) {
    return "Ngày sinh không được ở trong tương lai.";
  }
  if (gender && !["MALE", "FEMALE", "OTHER"].includes(gender)) {
    return "Vui lòng chọn giới tính hợp lệ.";
  }
  if (address.length > 255) {
    return "Địa chỉ không được vượt quá 255 ký tự.";
  }
  return "";
}

function displayGender(gender) {
  return {
    MALE: "Nam",
    FEMALE: "Nữ",
    OTHER: "Khác",
  }[gender] || "Chưa cập nhật";
}

function syncSavedUser(profile) {
  let user;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  if (!user || typeof user !== "object" || Array.isArray(user)) {
    throw new Error(
      "Hồ sơ đã lưu nhưng không thể đồng bộ phiên đăng nhập. Vui lòng đăng nhập lại."
    );
  }

  localStorage.setItem("user", JSON.stringify({
    ...user,
    fullName: profile.fullName,
    phone: profile.phone,
    dateOfBirth: profile.dateOfBirth,
    gender: profile.gender,
    address: profile.address,
  }));
  window.dispatchEvent(new Event("auth-changed"));
}

export default function Profile() {
  const [profile, setProfile] = useState(readProfile);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [profileReloadKey, setProfileReloadKey] = useState(0);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => toProfileForm(readProfile()));
  const [formError, setFormError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      setProfileLoading(true);
      setProfileError("");

      try {
        const data = await getPatientProfile(controller.signal);
        if (!controller.signal.aborted) {
          setProfile((current) => ({
            ...current,
            ...data,
            role: current.role,
          }));
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setProfileError(
            requestError.message || "Không tải được hồ sơ của bạn."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setProfileLoading(false);
        }
      }
    }

    loadProfile();
    return () => controller.abort();
  }, [profileReloadKey]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAppointments() {
      setLoading(true);
      setError("");

      try {
        const data = await getMyAppointments(controller.signal);
        if (!controller.signal.aborted) {
          setAppointments(data);
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(
            requestError.message || "Không tải được thống kê lịch hẹn."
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

  function startEditing() {
    setForm(toProfileForm(profile));
    setFormError("");
    setSaveError("");
    setSaveSuccess("");
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setFormError("");
    setSaveError("");
    setForm(toProfileForm(profile));
  }

  function handleFormChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFormError("");
    setSaveError("");
    setSaveSuccess("");
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaveError("");
    setSaveSuccess("");

    const validationMessage = validateProfileForm(form);
    if (validationMessage) {
      setFormError(validationMessage);
      return;
    }

    setFormError("");
    setSaving(true);
    try {
      const updatedProfile = await updatePatientProfile({
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        dateOfBirth: form.dateOfBirth,
        gender: form.gender,
        address: form.address.trim(),
      });

      setProfile((current) => ({
        ...current,
        ...updatedProfile,
        role: current.role,
      }));
      setForm(toProfileForm(updatedProfile));
      setEditing(false);
      setSaveSuccess("Thông tin hồ sơ đã được cập nhật.");

      try {
        syncSavedUser(updatedProfile);
      } catch (syncError) {
        setSaveError(syncError.message);
      }
    } catch (requestError) {
      setSaveError(
        requestError.message || "Không lưu được hồ sơ. Vui lòng thử lại."
      );
    } finally {
      setSaving(false);
    }
  }

  const now = Date.now();
  const completedCount = appointments.filter(
    (appointment) => appointment.status === "COMPLETED"
  ).length;
  const upcomingCount = appointments.filter((appointment) => {
    const start = getAppointmentStart(appointment);
    return (
      Number.isFinite(start) &&
      start > now &&
      !["CANCELLED", "COMPLETED"].includes(appointment.status)
    );
  }).length;

  return (
    <main className="container py-5 patient-ui profile-page">
      <header className="page-heading mb-4">
        <div>
          <h1 className="mb-2">Hồ sơ của tôi</h1>
          <p className="text-muted mb-0">
            Thông tin tài khoản và tóm tắt lịch khám của bạn.
          </p>
        </div>
        <Link to="/my-appointments" className="btn btn-outline-primary">
          Lịch hẹn của tôi
        </Link>
      </header>

      <section className="card profile-card mb-4" aria-label="Thông tin tài khoản">
        <div className="card-body">
          <div className="profile-identity">
            <div className="profile-avatar" aria-hidden="true">
              {getInitials(profile.fullName || profile.email)}
            </div>
            <div className="profile-identity-text">
              <span className="profile-eyebrow">Tài khoản MediBook</span>
              <h2>{profile.fullName || "Chưa cập nhật họ tên"}</h2>
              <span className="badge status-badge bg-primary-subtle text-primary-emphasis">
                {profile.role}
              </span>
            </div>
          </div>

          {profileLoading && (
            <div className="loading-state mt-3" role="status">
              <span className="spinner-border text-primary" aria-hidden="true" />
              <span>Đang tải hồ sơ...</span>
            </div>
          )}

          {profileError && (
            <div className="alert alert-danger mt-3 mb-0" role="alert">
              <div>{profileError}</div>
              <button
                type="button"
                className="btn btn-outline-danger mt-2"
                disabled={profileLoading}
                onClick={() => setProfileReloadKey((value) => value + 1)}
              >
                Thử lại
              </button>
            </div>
          )}

          {saveError && (
            <div className="alert alert-danger mt-3" role="alert">
              {saveError}
            </div>
          )}
          {saveSuccess && (
            <div className="alert alert-success mt-3" role="status">
              {saveSuccess}
            </div>
          )}

          {editing ? (
            <form className="profile-edit-form mt-4" onSubmit={handleSave}>
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label htmlFor="profileFullName" className="form-label">
                    Họ và tên
                  </label>
                  <input
                    id="profileFullName"
                    name="fullName"
                    className="form-control"
                    value={form.fullName}
                    onChange={handleFormChange}
                    maxLength={100}
                    autoComplete="name"
                    disabled={saving}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label htmlFor="profileEmail" className="form-label">
                    Email (chỉ xem)
                  </label>
                  <input
                    id="profileEmail"
                    className="form-control"
                    value={profile.email || ""}
                    readOnly
                    aria-readonly="true"
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label htmlFor="profilePhone" className="form-label">
                    Số điện thoại
                  </label>
                  <input
                    id="profilePhone"
                    name="phone"
                    type="tel"
                    className="form-control"
                    value={form.phone}
                    onChange={handleFormChange}
                    maxLength={10}
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="Ví dụ: 0912345678"
                    disabled={saving}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label htmlFor="profileDateOfBirth" className="form-label">
                    Ngày sinh
                  </label>
                  <input
                    id="profileDateOfBirth"
                    name="dateOfBirth"
                    type="date"
                    className="form-control"
                    value={form.dateOfBirth}
                    onChange={handleFormChange}
                    max={getTodayInVietnam()}
                    disabled={saving}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label htmlFor="profileGender" className="form-label">
                    Giới tính
                  </label>
                  <select
                    id="profileGender"
                    name="gender"
                    className="form-select"
                    value={form.gender}
                    onChange={handleFormChange}
                    disabled={saving}
                  >
                    <option value="">Chưa chọn</option>
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>
                <div className="col-12">
                  <label htmlFor="profileAddress" className="form-label">
                    Địa chỉ
                  </label>
                  <textarea
                    id="profileAddress"
                    name="address"
                    className="form-control"
                    value={form.address}
                    onChange={handleFormChange}
                    maxLength={255}
                    rows={3}
                    autoComplete="street-address"
                    disabled={saving}
                  />
                </div>
              </div>

              {formError && (
                <div className="alert alert-danger mt-3 mb-0" role="alert">
                  {formError}
                </div>
              )}

              <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={cancelEditing}
                  disabled={saving}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? "Đang lưu..." : "Lưu thay đổi"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <dl className="profile-details">
                <div>
                  <dt>Email</dt>
                  <dd>{profile.email || "Chưa có thông tin"}</dd>
                </div>
                <div>
                  <dt>Số điện thoại</dt>
                  <dd>{profile.phone || "Chưa cập nhật"}</dd>
                </div>
                <div>
                  <dt>Ngày sinh</dt>
                  <dd>{profile.dateOfBirth || "Chưa cập nhật"}</dd>
                </div>
                <div>
                  <dt>Giới tính</dt>
                  <dd>{displayGender(profile.gender)}</dd>
                </div>
                <div>
                  <dt>Địa chỉ</dt>
                  <dd>{profile.address || "Chưa cập nhật"}</dd>
                </div>
              </dl>

              <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                <p className="profile-readonly-note mb-0">
                  Email là thông tin chỉ xem và không thể thay đổi tại đây.
                </p>
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={startEditing}
                  disabled={profileLoading}
                >
                  Chỉnh sửa
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="profile-appointment-stats">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
          <div>
            <h2 id="profile-appointment-stats" className="h4 mb-1">
              Thống kê lịch hẹn
            </h2>
            <p className="text-muted mb-0">
              Tổng hợp từ lịch hẹn trong tài khoản của bạn.
            </p>
          </div>
          {error && (
            <button
              type="button"
              className="btn btn-outline-primary"
              disabled={loading}
              onClick={() => setReloadKey((value) => value + 1)}
            >
              Thử lại
            </button>
          )}
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="loading-state" role="status">
            <span className="spinner-border text-primary" aria-hidden="true" />
            <span>Đang tải thống kê lịch hẹn...</span>
          </div>
        ) : !error ? (
          <>
            <div className="profile-stat-grid">
              <article className="stat-card">
                <span className="stat-card-label">Tổng số lịch</span>
                <strong className="stat-card-value">{appointments.length}</strong>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Đã hoàn thành</span>
                <strong className="stat-card-value">{completedCount}</strong>
              </article>
              <article className="stat-card">
                <span className="stat-card-label">Lịch sắp tới</span>
                <strong className="stat-card-value">{upcomingCount}</strong>
              </article>
            </div>
            {appointments.length === 0 && (
              <div className="empty-state mt-3">
                <span className="empty-state-mark" aria-hidden="true">i</span>
                <div>
                  <p className="mb-2">Bạn chưa có lịch hẹn nào.</p>
                  <Link to="/booking" className="btn btn-primary">
                    Đặt lịch khám
                  </Link>
                </div>
              </div>
            )}
          </>
        ) : null}
      </section>
    </main>
  );
}
