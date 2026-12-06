import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { apiClient } from "./api/client";
import PortalLayout from "./components/PortalLayout";
import LoginOtpPage from "./pages/LoginOtpPage";
import CitizenHomePage from "./pages/CitizenHomePage";
import SubmitComplaintPage from "./pages/SubmitComplaintPage";
import MyComplaintsPage from "./pages/MyComplaintsPage";
import AdminLoginPage from "./pages/AdminLoginPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import DepartmentLoginPage from "./pages/DepartmentLoginPage";
import DepartmentDashboardPage from "./pages/DepartmentDashboardPage";

export default function App() {
  const [session, setSession] = useState(() => apiClient.getSession());
  const [adminSession, setAdminSession] = useState(() => apiClient.getAdminSession());
  const [departmentSession, setDepartmentSession] = useState(() =>
    apiClient.getDepartmentSession()
  );

  return (
    <BrowserRouter>
      <PortalLayout
        session={session}
        onSessionChange={setSession}
        adminSession={adminSession}
        onAdminSessionChange={setAdminSession}
        departmentSession={departmentSession}
        onDepartmentSessionChange={setDepartmentSession}
      >
        <Routes>
          <Route path="/" element={<CitizenHomePage session={session} />} />
          <Route path="/login" element={<LoginOtpPage onSessionChange={setSession} />} />
          <Route path="/submit" element={<SubmitComplaintPage session={session} />} />
          <Route path="/complaints" element={<MyComplaintsPage session={session} />} />
          <Route path="/complaints/:id" element={<MyComplaintsPage session={session} />} />

          <Route
            path="/staff-console/login"
            element={
              departmentSession ? (
                <Navigate to="/department-console" replace />
              ) : (
                <AdminLoginPage onAdminSessionChange={setAdminSession} />
              )
            }
          />
          <Route
            path="/staff-console"
            element={
              adminSession ? (
                <AdminDashboardPage />
              ) : (
                <Navigate to="/staff-console/login" replace />
              )
            }
          />

          <Route
            path="/department-console/login"
            element={
              adminSession ? (
                <Navigate to="/staff-console" replace />
              ) : (
                <DepartmentLoginPage
                  onDepartmentSessionChange={setDepartmentSession}
                />
              )
            }
          />
          <Route
            path="/department-console"
            element={
              departmentSession ? (
                <DepartmentDashboardPage departmentSession={departmentSession} />
              ) : (
                <Navigate to="/department-console/login" replace />
              )
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PortalLayout>
    </BrowserRouter>
  );
}