const BASE_URL = "http://localhost:8080/api/admin";

function clearLoginState() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.dispatchEvent(new Event("auth-changed"));
}

export async function getAdminDashboardSummary(from, to, signal) {
  const token = localStorage.getItem("token");

  if (
    !token ||
    token.trim() === "" ||
    token === "null" ||
    token === "undefined"
  ) {
    throw new Error("Vui lòng đăng nhập bằng tài khoản admin.");
  }

  const query = new URLSearchParams({ from, to });
  const response = await fetch(
    `${BASE_URL}/dashboard/summary?${query.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      signal,
    }
  );

  if (response.status === 401) {
    clearLoginState();
    throw new Error(
      "Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại."
    );
  }

  const text = await response.text();
  let data = null;

  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        `Backend trả dữ liệu không phải JSON (HTTP ${response.status}).`
      );
    }
  }

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error("Bạn không có quyền xem thống kê quản trị.");
    }

    throw new Error(
      data?.message ||
        data?.detail ||
        `Không tải được thống kê quản trị (HTTP ${response.status}).`
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("API thống kê quản trị không trả về dữ liệu hợp lệ.");
  }

  return data;
}

export async function confirmAdminAppointment(appointmentId) {
  const token = localStorage.getItem("token");

  if (
    !token ||
    token.trim() === "" ||
    token === "null" ||
    token === "undefined"
  ) {
    clearLoginState();
    throw new Error("Vui lòng đăng nhập bằng tài khoản admin.");
  }

  const response = await fetch(
    `${BASE_URL}/appointments/${appointmentId}/confirm`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (response.status === 401) {
    clearLoginState();
    throw new Error(
      "Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại."
    );
  }

  const text = await response.text();
  let data = null;
  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        `Backend trả dữ liệu không phải JSON (HTTP ${response.status}).`
      );
    }
  }

  if (!response.ok) {
    if (response.status === 403) {
      throw new Error("Bạn không có quyền xác nhận lịch hẹn.");
    }

    throw new Error(
      data?.detail ||
        data?.message ||
        `Không xác nhận được lịch hẹn (HTTP ${response.status}).`
    );
  }

  return data;
}
