import {
  BrowserRouter,
  Routes,
  Route,
  Link,
} from "react-router-dom";
import { useEffect, useState } from "react";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import AiAssistant from "./components/AiAssistant";

import Home from "./pages/Home";
import Specialties from "./pages/Specialties";
import Doctors from "./pages/Doctors";
import Login from "./pages/Login";
import Register from "./pages/Register";
import MyAppointments from "./pages/MyAppointments";
import Profile from "./pages/Profile";
import VnpayReturn from "./pages/VnpayReturn";
import Booking from "./pages/Booking";
import AdminSpecialties from "./pages/AdminSpecialties";
import AdminDoctors from "./pages/AdminDoctors";
import AdminAppointmentSlots from "./pages/AdminAppointmentSlots";
import AdminDashboard from "./pages/AdminDashboard";
import AdminAppointments from "./pages/AdminAppointments";
import DoctorDashboard from "./pages/DoctorDashboard";
import DoctorAppointments from "./pages/DoctorAppointments";

import "./index.css";
import "./App.css";

function NotFound() {
  return (
    <div className="container py-5">
      <div className="card shadow-sm">
        <div className="card-body text-center py-5">
          <h2>Không tìm thấy trang</h2>

          <p className="text-muted">
            Đường dẫn bạn truy cập không tồn tại.
          </p>

          <Link to="/" className="btn btn-primary">
            Về trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
}

function readThemeRole() {
  const token = localStorage.getItem("token");
  const savedUser = localStorage.getItem("user");

  if (
    !token ||
    token.trim() === "" ||
    token === "null" ||
    token === "undefined" ||
    !savedUser
  ) {
    return "public";
  }

  try {
    const user = JSON.parse(savedUser);
    const roles = Array.isArray(user?.roles) ? user.roles : [];

    if (roles.includes("ROLE_ADMIN")) return "admin";
    if (roles.includes("ROLE_DOCTOR")) return "doctor";
    if (roles.includes("ROLE_PATIENT")) return "patient";
  } catch {
    return "public";
  }

  return "public";
}

function AppLayout() {
  const [themeRole, setThemeRole] = useState(readThemeRole);

  useEffect(() => {
    function synchronizeTheme() {
      setThemeRole(readThemeRole());
    }

    window.addEventListener("auth-changed", synchronizeTheme);
    window.addEventListener("storage", synchronizeTheme);
    window.addEventListener("focus", synchronizeTheme);

    return () => {
      window.removeEventListener("auth-changed", synchronizeTheme);
      window.removeEventListener("storage", synchronizeTheme);
      window.removeEventListener("focus", synchronizeTheme);
    };
  }, []);

  return (
    <div className={`app-layout app-theme-${themeRole}`}>
      <Navbar />

      <div className="app-content">
        <Routes>
            <Route
              path="/"
              element={
                <ProtectedRoute
                  allowAnonymous
                  blockedRoles={["ROLE_ADMIN", "ROLE_DOCTOR"]}
                >
                  <Home />
                </ProtectedRoute>
              }
            />

            <Route
              path="/specialties"
              element={
                <ProtectedRoute
                  allowAnonymous
                  blockedRoles={["ROLE_ADMIN", "ROLE_DOCTOR"]}
                >
                  <Specialties />
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctors"
              element={
                <ProtectedRoute
                  allowAnonymous
                  blockedRoles={["ROLE_ADMIN", "ROLE_DOCTOR"]}
                >
                  <Doctors />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["ROLE_ADMIN"]}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctor"
              element={
                <ProtectedRoute allowedRoles={["ROLE_DOCTOR"]}>
                  <DoctorDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/login"
              element={<Login />}
            />

            <Route
              path="/register"
              element={<Register />}
            />

            <Route
              path="/booking"
              element={
                <ProtectedRoute
                  allowedRoles={["ROLE_PATIENT"]}
                  patientOnly
                >
                  <Booking />
                </ProtectedRoute>
              }
            />

            <Route
              path="/my-appointments"
              element={
                <ProtectedRoute
                  allowedRoles={["ROLE_PATIENT"]}
                  patientOnly
                >
                  <MyAppointments />
                </ProtectedRoute>
              }
            />

            <Route
              path="/profile"
              element={
                <ProtectedRoute
                  allowedRoles={["ROLE_PATIENT"]}
                  patientOnly
                >
                  <Profile />
                </ProtectedRoute>
              }
            />

            <Route
              path="/payment/vnpay-return"
              element={
                <ProtectedRoute
                  allowedRoles={["ROLE_PATIENT"]}
                  patientOnly
                >
                  <VnpayReturn />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/specialties"
              element={
                <ProtectedRoute allowedRoles={["ROLE_ADMIN"]}>
                  <AdminSpecialties />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/doctors"
              element={
                <ProtectedRoute allowedRoles={["ROLE_ADMIN"]}>
                  <AdminDoctors />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/appointment-slots"
              element={
                <ProtectedRoute allowedRoles={["ROLE_ADMIN"]}>
                  <AdminAppointmentSlots />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/appointments"
              element={
                <ProtectedRoute allowedRoles={["ROLE_ADMIN"]}>
                  <AdminAppointments />
                </ProtectedRoute>
              }
            />

            <Route
              path="/doctor/appointments"
              element={
                <ProtectedRoute allowedRoles={["ROLE_DOCTOR"]}>
                  <DoctorAppointments />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
        </Routes>
      </div>

      <footer className="app-footer">
        MediBook — Hệ thống đặt lịch khám bệnh
      </footer>

      <AiAssistant />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;