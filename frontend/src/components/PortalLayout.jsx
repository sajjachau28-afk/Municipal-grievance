import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";

export default function PortalLayout({
  session,
  onSessionChange,
  adminSession,
  onAdminSessionChange,
  departmentSession,
  onDepartmentSessionChange,
  children,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isAdmin = pathname.startsWith("/staff-console");
  const isDepartment = pathname.startsWith("/department-console");

  const handleCitizenLogout = () => {
    apiClient.logout();
    onSessionChange(null);
    navigate("/login");
  };

  const handleAdminLogout = () => {
    apiClient.adminLogout();
    onAdminSessionChange(null);
    navigate("/staff-console/login");
  };

  const handleDepartmentLogout = () => {
    apiClient.departmentLogout();
    onDepartmentSessionChange(null);
    navigate("/department-console/login");
  };

  const portalBadge = isAdmin
    ? "Admin"
    : isDepartment
      ? "Department"
      : "Citizen";

  const portalSubtitle = isAdmin
    ? "Municipal Operations & Manual Classification Console"
    : isDepartment
      ? "Departmental Grievance Resolution Workspace"
      : "Unified Civic Grievance Redressal Portal";

  const homeTarget = isAdmin
    ? "/staff-console"
    : isDepartment
      ? "/department-console"
      : "/";

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-[#0F172A] flex flex-col">
      <div className="h-1 bg-gradient-to-r from-[#0B3A63] via-[#0F4C81] to-[#1D6FA5]" />

      <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <Link to={homeTarget} className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-lg bg-[#0F4C81] text-white flex items-center justify-center shadow-xs group-hover:bg-[#0B3A63] transition-colors">
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01M9 18v.01"
                />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 tracking-tight text-base">
                  NagarSetu
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                  {portalBadge}
                </span>
              </div>
              <p className="text-xs text-slate-500">{portalSubtitle}</p>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-sm">
            {!isAdmin && !isDepartment && (
              <>
                <Link
                  to="/"
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                    pathname === "/"
                      ? "bg-[#0F4C81]/10 text-[#0F4C81]"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  Home
                </Link>
                <Link
                  to="/submit"
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                    pathname === "/submit"
                      ? "bg-[#0F4C81]/10 text-[#0F4C81]"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  Submit Grievance
                </Link>
                <Link
                  to="/complaints"
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                    pathname.startsWith("/complaints")
                      ? "bg-[#0F4C81]/10 text-[#0F4C81]"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  My Complaints
                </Link>

                {session ? (
                  <div className="flex items-center gap-2 pl-1">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs bg-emerald-50 text-emerald-900 px-2.5 py-1 rounded-full border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {session.contact}
                    </span>
                    <button
                      type="button"
                      onClick={handleCitizenLogout}
                      className="text-xs font-medium text-slate-500 hover:text-rose-700 px-2 py-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/login"
                    className="px-3.5 py-1.5 rounded-lg bg-[#0F4C81] text-white text-xs font-semibold hover:bg-[#0B3A63] shadow-xs transition-colors"
                  >
                    Citizen Login
                  </Link>
                )}

                <span className="hidden sm:inline text-slate-300 mx-0.5">|</span>

                <Link
                  to={departmentSession ? "/department-console" : "/department-console/login"}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
                >
                  Department Portal
                </Link>

                <Link
                  to={adminSession ? "/staff-console" : "/staff-console/login"}
                  className="px-3 py-1.5 rounded-lg border border-[#0F4C81]/30 bg-[#0F4C81]/5 text-[#0F4C81] text-xs font-semibold hover:bg-[#0F4C81]/10 transition-colors"
                >
                  Admin Login
                </Link>
              </>
            )}

            {isAdmin && (
              <div className="flex items-center gap-2">
                <Link
                  to="/"
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
                >
                  Citizen Portal
                </Link>
                <Link
                  to={departmentSession ? "/department-console" : "/department-console/login"}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
                >
                  Department Portal
                </Link>
                {adminSession && (
                  <>
                    <span className="font-mono text-xs bg-slate-100 text-slate-800 px-2.5 py-1 rounded-full border border-slate-200">
                      {adminSession.username}
                    </span>
                    <button
                      type="button"
                      onClick={handleAdminLogout}
                      className="text-xs font-medium text-slate-600 hover:text-rose-700 px-2.5 py-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      Admin Sign Out
                    </button>
                  </>
                )}
              </div>
            )}

            {isDepartment && (
              <div className="flex items-center gap-2">
                <Link
                  to="/"
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
                >
                  Citizen Portal
                </Link>
                <Link
                  to={adminSession ? "/staff-console" : "/staff-console/login"}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
                >
                  Admin Console
                </Link>
                {departmentSession && (
                  <>
                    <span className="text-xs font-medium bg-blue-50 text-blue-900 px-2.5 py-1 rounded-full border border-blue-200">
                      {departmentSession.department}
                    </span>
                    <button
                      type="button"
                      onClick={handleDepartmentLogout}
                      className="text-xs font-medium text-slate-600 hover:text-rose-700 px-2.5 py-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </>
                )}
              </div>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>

      <footer className="bg-white border-t border-slate-200 py-5 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-medium text-slate-700">
            <span>NagarSetu Civic Platform</span>
            <span className="text-slate-300">&bull;</span>
            <span className="font-normal text-slate-500">Multilingual Grievance Redressal</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" className="hover:text-slate-900">
              Citizen Portal
            </Link>
            <Link to="/department-console/login" className="hover:text-slate-900">
              Department Login
            </Link>
            <Link to="/staff-console/login" className="hover:text-slate-900 font-medium text-[#0F4C81]">
              Admin Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}