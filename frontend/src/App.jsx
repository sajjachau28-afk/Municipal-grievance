
import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { apiClient } from "./api/client";

import PortalLayout from "./components/PortalLayout";
import LoginOtpPage from "./pages/LoginOtpPage";
import CitizenHomePage from "./pages/CitizenHomePage";
import SubmitComplaintPage from "./pages/SubmitComplaintPage";
import MyComplaintsPage from "./pages/MyComplaintsPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import DepartmentDashboardPage from "./pages/DepartmentDashboardPage";
import ManageAccountsPage from "./pages/ManageAccountsPage";

function LoginRoute({ setSession }) {
  return <LoginOtpPage onSessionChange={setSession} />;
}

function ProtectedRoute({ session, allowedRoles, children }) {
  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(session.role)) {
    return (
      <Navigate
        to={
          session.role === "admin"
            ? "/staff-console"
            : session.role === "department"
              ? "/department-console"
              : "/"
        }
        replace
      />
    );
  }

  return children;
}

export default function App() {
  const [session, setSession] = useState(() => apiClient.getSession());
  const [loading, setLoading] = useState(
    !import.meta.env.VITE_USE_MOCK_API ||
    import.meta.env.VITE_USE_MOCK_API === "false"
  );

  useEffect(() => {
    let active = true;

    apiClient.refreshSession()
      .then((user) => {
        if (active) {
          setSession(user);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setSession(null);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-600">
        Checking your session...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <PortalLayout session={session} onSessionChange={setSession}>
        <Routes>
          <Route path="/" element={<CitizenHomePage session={session} />} />

          <Route path="/login" element={<LoginRoute setSession={setSession} />} />
          <Route
            path="/staff-console/login"
            element={<LoginRoute setSession={setSession} />}
          />
          <Route
            path="/department-console/login"
            element={<LoginRoute setSession={setSession} />}
          />

          <Route
            path="/submit"
            element={
              <ProtectedRoute session={session} allowedRoles={["citizen"]}>
                <SubmitComplaintPage session={session} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/complaints"
            element={
              <ProtectedRoute session={session} allowedRoles={["citizen"]}>
                <MyComplaintsPage session={session} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/complaints/:id"
            element={
              <ProtectedRoute session={session} allowedRoles={["citizen"]}>
                <MyComplaintsPage session={session} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/staff-console"
            element={
              <ProtectedRoute session={session} allowedRoles={["admin"]}>
                <AdminDashboardPage session={session} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/accounts"
            element={
              <ProtectedRoute session={session} allowedRoles={["admin"]}>
                <ManageAccountsPage session={session} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/department-console"
            element={
              <ProtectedRoute session={session} allowedRoles={["department"]}>
                <DepartmentDashboardPage session={session} />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PortalLayout>
    </BrowserRouter>
  );
}
