const BASE_URL = "http://localhost:8080/api/admin/appointments";

function clearLoginState() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.dispatchEvent(new Event("auth-changed"));
}

export async function getAdminAppointments(
  { page = 0, size = 20, status, filter, fromDate, toDate, keyword },
  signal
) {
  const token = localStorage.getItem("token");
  if (
    !token ||
    token.trim() === "" ||
    token === "null" ||
    token === "undefined"
  ) {
    throw new Error("Vui lòng đăng nhập bằng tài khoản admin.");
  }

  const query = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  if (status) query.set("status", status);
  if (filter) query.set("filter", filter);
  if (fromDate) query.set("fromDate", fromDate);
  if (toDate) query.set("toDate", toDate);
  if (keyword) query.set("keyword", keyword);

  const response = await fetch(`${BASE_URL}?${query.toString()}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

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
      throw new Error("Bạn không có quyền xem danh sách lịch hẹn.");
    }
    throw new Error(
      data?.detail ||
        data?.message ||
        `Không tải được lịch hẹn (HTTP ${response.status}).`
    );
  }

  if (!data || !Array.isArray(data.content)) {
    throw new Error("API danh sách lịch hẹn không trả về dữ liệu hợp lệ.");
  }

  return data;
}
