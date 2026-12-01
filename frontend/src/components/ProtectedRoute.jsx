import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";

function readCurrentUser() {
  const token = localStorage.getItem("token");
  const savedUser = localStorage.getItem("user");

  if (
    !token ||
    token.trim() === "" ||
    token === "null" ||
    token === "undefined" ||
    !savedUser
  ) {
    return null;
  }

  try {
    const user = JSON.parse(savedUser);

    if (
      !user ||
      typeof user !== "object" ||
      Array.isArray(user) ||
      !user.email
    ) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

function getDefaultPath(roles) {
  if (roles.includes("ROLE_ADMIN")) {
    return "/admin";
  }

  if (roles.includes("ROLE_DOCTOR")) {
    return "/doctor";
  }

  if (roles.includes("ROLE_PATIENT")) {
    return "/my-appointments";
  }

  return "/";
}

export default function ProtectedRoute({
  children,
  allowedRoles = [],
  patientOnly = false,
  allowAnonymous = false,
  blockedRoles = [],
}) {
  const location = useLocation();
  const [user, setUser] = useState(readCurrentUser);

  useEffect(() => {
    function synchronizeUser() {
      setUser(readCurrentUser());
    }

    function handleStorage(event) {
      if (
        event.key === "token" ||
        event.key === "user" ||
        event.key === null
      ) {
        synchronizeUser();
      }
    }

    window.addEventListener("auth-changed", synchronizeUser);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("auth-changed", synchronizeUser);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  if (!user) {
    if (allowAnonymous) {
      return children;
    }

    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname + location.search,
        }}
      />
    );
  }

  const roles = Array.isArray(user.roles) ? user.roles : [];
  const isAdmin = roles.includes("ROLE_ADMIN");
  const isDoctor = roles.includes("ROLE_DOCTOR");
  const isPatient = roles.includes("ROLE_PATIENT");
  const defaultPath = getDefaultPath(roles);

  if (roles.some((role) => blockedRoles.includes(role))) {
    return <Navigate to={defaultPath} replace />;
  }

  if (patientOnly && (!isPatient || isAdmin || isDoctor)) {
    return <Navigate to={defaultPath} replace />;
  }

  const hasAllowedRole =
    allowedRoles.length === 0 ||
    roles.some((role) => allowedRoles.includes(role));

  if (!hasAllowedRole) {
    return <Navigate to={defaultPath} replace />;
  }

  return children;
}