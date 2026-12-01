const BASE_URL = "http://localhost:8080/api/patients/me";

function clearLoginState() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.dispatchEvent(new Event("auth-changed"));
}

async function sendRequest(method, profile, signal) {
  const token = localStorage.getItem("token");

  if (
    !token ||
    token.trim() === "" ||
    token === "null" ||
    token === "undefined"
  ) {
    clearLoginState();
    throw new Error("Vui lòng đăng nhập để xem hồ sơ.");
  }

  const response = await fetch(BASE_URL, {
    method,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(profile ? { "Content-Type": "application/json" } : {}),
    },
    ...(profile ? { body: JSON.stringify(profile) } : {}),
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
      throw new Error("Chỉ tài khoản bệnh nhân mới được xem hoặc cập nhật hồ sơ.");
    }
    const action = method === "GET" ? "tải" : "lưu";
    throw new Error(
      data?.message || `Không thể ${action} hồ sơ (HTTP ${response.status}).`
    );
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("API hồ sơ không trả về dữ liệu hợp lệ.");
  }

  return data;
}

export function getPatientProfile(signal) {
  return sendRequest("GET", null, signal);
}

export function updatePatientProfile(profile) {
  return sendRequest("PUT", profile);
}
