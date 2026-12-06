
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";

function Brand({ badge, subtitle, homeTarget, light = false }) {
  return (
    <Link to={homeTarget} className="flex min-w-0 items-center gap-3">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
        light ? "bg-white/10 text-white border border-white/15" : "bg-[#0F4C81] text-white"
      }`}>
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01M9 18v.01" />
        </svg>
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className={`font-bold tracking-tight ${light ? "text-white" : "text-slate-900"}`}>
            NagarSetu
          </span>
          <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
            light ? "bg-white/10 text-blue-100" : "border border-slate-200 bg-slate-100 text-slate-600"
          }`}>
            {badge}
          </span>
        </div>
        <p className={`mt-0.5 truncate text-[11px] ${light ? "text-blue-200" : "text-slate-500"}`}>
          {subtitle}
        </p>
      </div>
    </Link>
  );
}

function SidebarLink({ to, icon, children, active }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        active
          ? "bg-white/12 text-white shadow-sm"
          : "text-slate-300 hover:bg-white/8 hover:text-white"
      }`}
    >
      <span className="flex h-5 w-5 items-center justify-center">{icon}</span>
      {children}
    </Link>
  );
}

function PortalIcon({ name }) {
  const paths = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
    building: <><path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4" /><path d="M9 9v.01M9 12v.01M9 15v.01M9 18v.01" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>,
  };

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      {paths[name]}
    </svg>
  );
}

export default function PortalLayout({ session, onSessionChange, children }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isAdmin = pathname.startsWith("/staff-console");
const isDepartment = pathname.startsWith("/department-console");

const isStaffLogin =
  pathname === "/staff-console/login" ||
  pathname === "/department-console/login";

const isStaff = (isAdmin || isDepartment) && !isStaffLogin;
  const portalBadge = isAdmin ? "Admin" : isDepartment ? "Department" : "Citizen";

  const portalSubtitle = isAdmin
    ? "Municipal Operations Console"
    : isDepartment
      ? "Department Resolution Workspace"
      : "Unified Civic Grievance Portal";

  const homeTarget = isAdmin
    ? "/staff-console"
    : isDepartment
      ? "/department-console"
      : "/";

  const contact = session?.email || session?.mobile || session?.name;

  const handleLogout = () => {
    apiClient.logout();
    onSessionChange(null);
    navigate("/login");
  };

  if (isStaff) {
    const title = isAdmin ? "Administration" : "Department Workspace";
    const description = isAdmin
      ? "Manage and monitor municipal grievances."
      : "Review and resolve assigned municipal complaints.";

    return (
      <div className="min-h-screen bg-[#F3F6FA] text-slate-900 lg:flex">
        <aside className="flex w-full shrink-0 flex-col bg-[#102F4D] text-white lg:sticky lg:top-0 lg:h-screen lg:w-[250px]">
          <div className="border-b border-white/10 px-5 py-5">
            <Brand
              badge={portalBadge}
              subtitle="Civic Grievance Platform"
              homeTarget={homeTarget}
              light
            />
          </div>

          <div className="px-5 py-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-300">
              Workspace
            </p>
            <p className="mt-2 text-sm font-semibold text-white">{title}</p>
            <p className="mt-1 text-xs leading-5 text-blue-200">{description}</p>
          </div>

         

          <div className="mt-auto hidden border-t border-white/10 p-4 lg:block">
            <div className="mb-3 rounded-xl bg-white/8 p-3">
              <p className="truncate text-sm font-semibold">{session?.name || "Staff member"}</p>
              <p className="mt-1 truncate text-[11px] text-blue-200">
                {isDepartment
                  ? session?.department || "Department staff"
                  : "System administrator"}
              </p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-rose-500/15 hover:text-white"
            >
              <PortalIcon name="logout" />
              Sign out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="flex min-h-[68px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-7 lg:px-9">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F4C81]">
                  NagarSetu / {portalBadge}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {isAdmin ? "Municipal Administration" : session?.department || "Department Dashboard"}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden text-right sm:block">
                  <p className="text-xs font-semibold text-slate-800">{session?.name || "Staff member"}</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">{portalBadge} account</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E7F0F8] text-sm font-bold text-[#0F4C81]">
                  {(session?.name || "N").charAt(0).toUpperCase()}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 lg:hidden"
                >
                  Sign out
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
            {children}
          </main>

          <footer className="border-t border-slate-200 bg-white px-5 py-4 text-center text-[11px] text-slate-500">
            NagarSetu Civic Platform · Multilingual Grievance Redressal
          </footer>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F3F6FA] text-slate-900">
      <div className="h-1 bg-gradient-to-r from-[#0B3A63] via-[#0F4C81] to-[#3984B9]" />

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex min-h-[68px] max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <Brand
            badge="Citizen"
            subtitle={portalSubtitle}
            homeTarget={homeTarget}
          />

          
<nav className="flex flex-wrap items-center gap-2 text-sm">
  <Link
    to="/"
    className={`rounded-lg px-3 py-2 font-medium transition ${
      pathname === "/"
        ? "bg-[#EAF2FA] text-[#0F4C81]"
        : "text-slate-600 hover:bg-slate-100"
    }`}
  >
    Home
  </Link>

  <Link
    to="/login"
    className={`rounded-lg px-3 py-2 font-medium transition ${
      pathname === "/login"
        ? "bg-[#EAF2FA] text-[#0F4C81]"
        : "text-slate-600 hover:bg-slate-100"
    }`}
  >
    Citizen
  </Link>

  <Link
    to="/department-console/login"
    className={`rounded-lg px-3 py-2 font-medium transition ${
      pathname === "/department-console/login"
        ? "bg-[#EAF2FA] text-[#0F4C81]"
        : "text-slate-600 hover:bg-slate-100"
    }`}
  >
    Department
  </Link>

  <Link
    to="/staff-console/login"
    className={`rounded-lg px-3 py-2 font-medium transition ${
      pathname === "/staff-console/login"
        ? "bg-[#EAF2FA] text-[#0F4C81]"
        : "text-slate-600 hover:bg-slate-100"
    }`}
  >
    Admin
  </Link>
</nav>

        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
          <span className="font-medium text-slate-700">
            NagarSetu Civic Platform
            <span className="mx-2 text-slate-300">·</span>
            <span className="font-normal text-slate-500">
              Multilingual Grievance Redressal
            </span>
          </span>

          <div className="flex flex-wrap items-center gap-4">
            <Link to="/department-console/login" className="hover:text-slate-900">
              Department Login
            </Link>
            <Link to="/staff-console/login" className="font-medium text-[#0F4C81] hover:text-[#0B3A63]">
              Admin Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
