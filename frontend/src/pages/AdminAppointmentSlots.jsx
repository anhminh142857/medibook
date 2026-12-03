import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDoctors } from "../api/doctorApi";
import {
  createAppointmentSlot,
  deleteAppointmentSlot,
  getAppointmentSlots,
  updateAppointmentSlot,
} from "../api/adminAppointmentSlotApi";

const EMPTY_FORM = {
  doctorId: "",
  slotDate: "",
  startTime: "",
  endTime: "",
};

function getLocalDateValue() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function formatTime(value) {
  return value ? value.slice(0, 5) : "—";
}

function getSlotStatusLabel(status) {
  const labels = {
    AVAILABLE: "Còn trống",
    BOOKED: "Đã đặt",
    CANCELLED: "Đã hủy",
  };

  return labels[status] || status || "Không xác định";
}

function sortSlots(slots) {
  return [...slots].sort((a, b) => {
    const first = `${a.slotDate}T${a.startTime}`;
    const second = `${b.slotDate}T${b.startTime}`;

    return (
      first.localeCompare(second) ||
      a.doctorName.localeCompare(b.doctorName) ||
      a.id - b.id
    );
  });
}

function StatusBadge({ status }) {
  const classes = {
    AVAILABLE: "bg-success",
    BOOKED: "bg-primary",
    CANCELLED: "bg-danger",
  };

  return (
    <span className={`badge status-badge ${classes[status] || "bg-secondary"}`}>
      {getSlotStatusLabel(status)}
    </span>
  );
}

export default function AdminAppointmentSlots() {
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [editingId, setEditingId] = useState(null);

  const [filterDoctorId, setFilterDoctorId] = useState("");
  const [filterFromDate, setFilterFromDate] = useState(getLocalDateValue);
  const [filterStatus, setFilterStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [success, setSuccess] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const loadData = useCallback(async (signal) => {
    setLoading(true);
    setLoadError("");

    try {
      const [doctorData, slotData] = await Promise.all([
        getDoctors(signal),
        getAppointmentSlots(signal),
      ]);

      if (!signal.aborted) {
        setDoctors(doctorData);
        setSlots(sortSlots(slotData));
      }
    } catch (err) {
      if (!signal.aborted) {
        setLoadError(
          err.message || "Không tải được dữ liệu khung giờ."
        );
      }
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadData(controller.signal);
    return () => controller.abort();
  }, [loadData, reloadKey]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterDoctorId, filterFromDate, filterStatus]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function resetForm() {
    setForm({ ...EMPTY_FORM });
    setEditingId(null);
  }

  function handleEdit(slot) {
    setEditingId(slot.id);
    setForm({
      doctorId: String(slot.doctorId),
      slotDate: slot.slotDate || "",
      startTime: slot.startTime || "",
      endTime: slot.endTime || "",
    });
    setError("");
    setSuccess("");
  }

  function handleCancelEdit() {
    resetForm();
    setError("");
    setSuccess("");
  }

  async function handleDelete(slot) {
    if (saving || deletingId !== null) {
      return;
    }

    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa khung giờ của ${slot.doctorName}, ngày ` +
        `${formatDate(slot.slotDate)}, ${formatTime(slot.startTime)}–` +
        `${formatTime(slot.endTime)}?`
    );

    if (!confirmed) {
      return;
    }

    setError("");
    setSuccess("");
    setDeletingId(slot.id);

    try {
      await deleteAppointmentSlot(slot.id);

      if (editingId === slot.id) {
        resetForm();
      }

      setSuccess(
        `Đã xóa khung giờ ${formatTime(slot.startTime)}–${formatTime(
          slot.endTime
        )}, ngày ${formatDate(slot.slotDate)} của ${slot.doctorName}.`
      );
      setReloadKey((value) => value + 1);
    } catch (err) {
      setError(err.message || "Không xóa được khung giờ.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving || deletingId !== null) {
      return;
    }

    setError("");
    setSuccess("");

    const doctorId = Number(form.doctorId);

    if (!Number.isSafeInteger(doctorId) || doctorId <= 0) {
      setError("Vui lòng chọn bác sĩ.");
      return;
    }

    if (!form.slotDate || !form.startTime || !form.endTime) {
      setError("Vui lòng nhập đầy đủ ngày và giờ khám.");
      return;
    }

    if (form.endTime <= form.startTime) {
      setError("Giờ kết thúc phải sau giờ bắt đầu.");
      return;
    }

    const startDateTime = new Date(
      `${form.slotDate}T${form.startTime}`
    );

    if (
      Number.isNaN(startDateTime.getTime()) ||
      startDateTime.getTime() <= Date.now()
    ) {
      setError("Thời điểm bắt đầu khám phải ở tương lai.");
      return;
    }

    setSaving(true);

    try {
      if (editingId !== null) {
        const updatedSlot = await updateAppointmentSlot(editingId, {
          slotDate: form.slotDate,
          startTime: form.startTime,
          endTime: form.endTime,
        });

        resetForm();
        setSuccess(
          `Đã cập nhật khung giờ ${formatTime(
            updatedSlot.startTime
          )}–${formatTime(updatedSlot.endTime)}, ngày ${formatDate(
            updatedSlot.slotDate
          )} của ${updatedSlot.doctorName}.`
        );
        setReloadKey((value) => value + 1);
      } else {
        const savedSlot = await createAppointmentSlot({
          doctorId,
          slotDate: form.slotDate,
          startTime: form.startTime,
          endTime: form.endTime,
        });

        setSlots((previous) =>
          sortSlots([...previous, savedSlot])
        );

        // Giữ bác sĩ và ngày để thuận tiện nhập khung giờ kế tiếp.
        setForm((previous) => ({
          ...previous,
          startTime: "",
          endTime: "",
        }));

        // Hiện khung giờ vừa tạo trong danh sách bên phải.
        setFilterDoctorId(String(doctorId));
        setFilterFromDate(savedSlot.slotDate);
        setFilterStatus("");

        setSuccess(
          `Đã tạo khung giờ ${formatTime(savedSlot.startTime)}–${formatTime(
            savedSlot.endTime
          )}, ngày ${formatDate(savedSlot.slotDate)} cho ${
            savedSlot.doctorName
          }.`
        );
      }
    } catch (err) {
      setError(
        err.message ||
          (editingId !== null
            ? "Không cập nhật được khung giờ."
            : "Không tạo được khung giờ.")
      );
    } finally {
      setSaving(false);
    }
  }

  function clearFilters() {
    setFilterDoctorId("");
    setFilterFromDate("");
    setFilterStatus("");
  }

  const statuses = [
    ...new Set(slots.map((slot) => slot.status).filter(Boolean)),
  ].sort();

  const filteredSlots = slots.filter((slot) => {
    return (
      (!filterDoctorId ||
        String(slot.doctorId) === filterDoctorId) &&
      (!filterFromDate || slot.slotDate >= filterFromDate) &&
      (!filterStatus || slot.status === filterStatus)
    );
  });
  const pageSize = 20;
  const pageCount = Math.max(1, Math.ceil(filteredSlots.length / pageSize));
  const visibleSlots = filteredSlots.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const firstVisibleSlot = filteredSlots.length
    ? (currentPage - 1) * pageSize + 1
    : 0;
  const lastVisibleSlot = Math.min(
    currentPage * pageSize,
    filteredSlots.length
  );

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, pageCount));
  }, [pageCount]);

  return (
    <main className="container py-5 admin-management-page">
      <div className="mb-4 admin-page-heading">
        <div>
          <h1 className="h3 fw-bold mb-1">
            Quản lý khung giờ
          </h1>

          <p className="text-muted mb-0">
            Tạo khung giờ khám và theo dõi lịch của từng bác sĩ.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {loadError && (
        <div className="alert alert-danger" role="alert">
          <p className="mb-2">{loadError}</p>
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

      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      {loading ? (
        <p className="text-muted" role="status">Đang tải dữ liệu...</p>
      ) : loadError ? null : (
        <div className="row g-4">
          <div className="col-12 col-lg-4">
            <div className="card shadow-sm">
              <div className="card-body">
                <h2 className="h5 fw-bold mb-3">
                  {editingId !== null
                    ? "Sửa khung giờ"
                    : "Tạo khung giờ khám"}
                </h2>

                {doctors.length === 0 && (
                  <div className="alert alert-warning">
                    Chưa có bác sĩ.{" "}
                    <Link to="/admin/doctors">
                      Thêm bác sĩ trước
                    </Link>
                    , sau đó quay lại trang này.
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <fieldset
                    disabled={
                      saving || deletingId !== null || doctors.length === 0
                    }
                  >
                    <div className="mb-3">
                      <label
                        htmlFor="slot-doctor"
                        className="form-label"
                      >
                        Bác sĩ
                      </label>

                      <select
                        id="slot-doctor"
                        name="doctorId"
                        className="form-select"
                        value={form.doctorId}
                        onChange={handleChange}
                        disabled={editingId !== null}
                        required
                      >
                        <option value="">
                          -- Chọn bác sĩ --
                        </option>

                        {doctors.map((doctor) => (
                          <option
                            key={doctor.id}
                            value={doctor.id}
                          >
                            {doctor.fullName} — {doctor.specialtyName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="mb-3">
                      <label
                        htmlFor="slot-date"
                        className="form-label"
                      >
                        Từ ngày
                      </label>

                      <input
                        id="slot-date"
                        name="slotDate"
                        type="date"
                        className="form-control"
                        min={getLocalDateValue()}
                        value={form.slotDate}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className="row g-3 mb-3">
                      <div className="col-6">
                        <label
                          htmlFor="slot-start"
                          className="form-label"
                        >
                          Giờ bắt đầu
                        </label>

                        <input
                          id="slot-start"
                          name="startTime"
                          type="time"
                          step="60"
                          className="form-control"
                          value={form.startTime}
                          onChange={handleChange}
                          required
                        />
                      </div>

                      <div className="col-6">
                        <label
                          htmlFor="slot-end"
                          className="form-label"
                        >
                          Giờ kết thúc
                        </label>

                        <input
                          id="slot-end"
                          name="endTime"
                          type="time"
                          step="60"
                          className="form-control"
                          value={form.endTime}
                          onChange={handleChange}
                          required
                        />
                      </div>
                    </div>

                    <p className="small text-muted">
                      Khung giờ phải ở tương lai và không chồng lấn
                      với khung giờ của cùng bác sĩ trong ngày.
                    </p>

                    <button
                      type="submit"
                      className="btn btn-primary"
                    >
                      {saving
                        ? editingId !== null
                          ? "Đang cập nhật..."
                          : "Đang tạo..."
                        : editingId !== null
                          ? "Cập nhật"
                          : "Tạo khung giờ"}
                    </button>
                    {editingId !== null && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary ms-2"
                        onClick={handleCancelEdit}
                      >
                        Hủy sửa
                      </button>
                    )}
                  </fieldset>
                </form>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-8">
            <div className="card shadow-sm">
              <div className="card-body">
                <h2 className="h5 fw-bold mb-3">
                  Danh sách khung giờ
                </h2>

                <div className="row g-3 mb-3">
                  <div className="col-12 col-md-4">
                    <label
                      htmlFor="filter-doctor"
                      className="form-label"
                    >
                      Bác sĩ
                    </label>

                    <select
                      id="filter-doctor"
                      className="form-select"
                      value={filterDoctorId}
                      onChange={(event) =>
                        setFilterDoctorId(event.target.value)
                      }
                    >
                      <option value="">Tất cả bác sĩ</option>

                      {doctors.map((doctor) => (
                        <option
                          key={doctor.id}
                          value={doctor.id}
                        >
                          {doctor.fullName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12 col-md-4">
                    <label
                      htmlFor="filter-date"
                      className="form-label"
                    >
                      Từ ngày
                    </label>

                    <input
                      id="filter-date"
                      type="date"
                      className="form-control"
                      value={filterFromDate}
                      onChange={(event) =>
                        setFilterFromDate(event.target.value)
                      }
                    />
                  </div>

                  <div className="col-12 col-md-4">
                    <label
                      htmlFor="filter-status"
                      className="form-label"
                    >
                      Trạng thái
                    </label>

                    <select
                      id="filter-status"
                      className="form-select"
                      value={filterStatus}
                      onChange={(event) =>
                        setFilterStatus(event.target.value)
                      }
                    >
                      <option value="">Tất cả trạng thái</option>

                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {getSlotStatusLabel(status)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="small text-muted">
                    Hiển thị {firstVisibleSlot}–{lastVisibleSlot} / {filteredSlots.length}
                    {" "}khung giờ (tổng {slots.length})
                  </span>

                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={clearFilters}
                  >
                    Xem tất cả
                  </button>
                </div>

                {slots.length === 0 ? (
                  <p className="text-muted mb-0">
                    Chưa có khung giờ nào. Hãy tạo khung giờ bằng biểu mẫu
                    bên trái.
                  </p>
                ) : filteredSlots.length === 0 ? (
                  <p className="text-muted mb-0">
                    Không có khung giờ phù hợp với bộ lọc. Hãy đổi hoặc xóa
                    bộ lọc.
                  </p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                      <thead>
                        <tr>
                          <th scope="col">ID</th>
                          <th scope="col">Bác sĩ</th>
                          <th scope="col">Ngày khám</th>
                          <th scope="col">Giờ khám</th>
                          <th scope="col">Trạng thái</th>
                          <th scope="col">Thao tác</th>
                        </tr>
                      </thead>

                      <tbody>
                        {visibleSlots.map((slot) => (
                          <tr key={slot.id}>
                            <td>{slot.id}</td>
                            <td className="fw-semibold">
                              {slot.doctorName}
                            </td>
                            <td className="text-nowrap">
                              {formatDate(slot.slotDate)}
                            </td>
                            <td className="text-nowrap">
                              {formatTime(slot.startTime)}
                              {" – "}
                              {formatTime(slot.endTime)}
                            </td>
                            <td>
                              <StatusBadge status={slot.status} />
                            </td>
                            <td>
                              {slot.status === "AVAILABLE" ? (
                                <div className="d-flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-primary"
                                    disabled={
                                      saving || deletingId !== null
                                    }
                                    onClick={() => handleEdit(slot)}
                                  >
                                    Sửa
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-outline-danger"
                                    disabled={
                                      saving || deletingId !== null
                                    }
                                    onClick={() => handleDelete(slot)}
                                  >
                                    {deletingId === slot.id
                                      ? "Đang xóa..."
                                      : "Xóa"}
                                  </button>
                                </div>
                              ) : slot.status === "BOOKED" ? (
                                <span className="small text-muted">
                                  Khung giờ đã có lịch hẹn
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {filteredSlots.length > 0 && (
                  <nav
                    className="d-flex justify-content-between align-items-center gap-3 mt-3"
                    aria-label="Phân trang khung giờ"
                  >
                    <button
                      type="button"
                      className="btn btn-outline-primary slot-pagination-button"
                      disabled={currentPage === 1}
                      onClick={() =>
                        setCurrentPage((page) => Math.max(1, page - 1))
                      }
                    >
                      Trang trước
                    </button>
                    <span className="small text-muted" aria-live="polite">
                      Trang {currentPage} / {pageCount}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline-primary slot-pagination-button"
                      disabled={currentPage === pageCount}
                      onClick={() =>
                        setCurrentPage((page) => Math.min(pageCount, page + 1))
                      }
                    >
                      Trang sau
                    </button>
                  </nav>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}