
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";

function Brand({ badge, subtitle, homeTarget, light = false }) {
  return (
    <Link to={homeTarget} className="flex min-w-0 items-center gap-3">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          light
            ? "border border-white/15 bg-white/10 text-white"
            : "bg-[#0F4C81] text-white"
        }`}
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9v.01M9 12v.01M9 15v.01M9 18v.01"
          />
        </svg>
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`font-bold tracking-tight ${
              light ? "text-white" : "text-slate-900"
            }`}
          >
            NagarSetu
          </span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
              light
                ? "bg-white/10 text-blue-100"
                : "border border-slate-200 bg-slate-100 text-slate-600"
            }`}
          >
            {badge}
          </span>
        </div>

        <p
          className={`mt-0.5 truncate text-[11px] ${
            light ? "text-blue-200" : "text-slate-500"
          }`}
        >
          {subtitle}
        </p>
      </div>
    </Link>
  );
}

function LogoutButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
    >
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5M21 12H9" />
      </svg>
      Sign out
    </button>
  );
}

function PublicPortalLinks({ pathname }) {
  const links = [
    { label: "Home", to: "/" },
    { label: "Citizen", to: "/login" },
    { label: "Department", to: "/department-console/login" },
    { label: "Admin", to: "/staff-console/login" },
  ];

  return (
    <nav className="flex flex-wrap items-center gap-1 text-sm">
      {links.map((link) => {
        const active =
          link.to === "/"
            ? pathname === "/"
            : pathname === link.to;

        return (
          <Link
            key={link.label}
            to={link.to}
            className={`rounded-lg px-3 py-2 font-medium transition ${
              active
                ? "bg-[#EAF2FA] text-[#0F4C81]"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function PortalLayout({
  session,
  onSessionChange,
  children,
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const isAdmin =
    pathname.startsWith("/staff-console") ||
    pathname.startsWith("/admin");

  const isDepartment = pathname.startsWith("/department-console");

  const isStaffLogin =
    pathname === "/staff-console/login" ||
    pathname === "/department-console/login";

  const isStaff = (isAdmin || isDepartment) && !isStaffLogin;

  const portalBadge = isAdmin
    ? "Admin"
    : isDepartment
      ? "Department"
      : "Citizen";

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

  const handleLogout = () => {
    apiClient.logout();
    onSessionChange(null);
    navigate("/login");
  };

  if (isStaffLogin) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F3F6FA] text-slate-900">
        <div className="h-1 bg-gradient-to-r from-[#0B3A63] via-[#0F4C81] to-[#3984B9]" />

        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex min-h-[68px] max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
            <Brand
              badge={portalBadge}
              subtitle="Civic Grievance Platform"
              homeTarget="/"
            />
            <PublicPortalLinks pathname={pathname} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
          NagarSetu Civic Platform · Multilingual Grievance Redressal
        </footer>
      </div>
    );
  }

  if (isStaff) {
    const title = isAdmin ? "Administration" : "Department Workspace";

    return (
      <div className="flex min-h-screen flex-col bg-[#F3F6FA] text-slate-900">
        <div className="h-1 bg-gradient-to-r from-[#0B3A63] via-[#0F4C81] to-[#3984B9]" />

        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex min-h-[72px] w-full max-w-[1500px] items-center justify-between gap-4 px-4 py-3 sm:px-7 lg:px-9">
            <div className="min-w-0">
              <Brand
                badge={portalBadge}
                subtitle={portalSubtitle}
                homeTarget={homeTarget}
              />
              <p className="mt-2 hidden text-xs font-medium text-slate-500 sm:block">
                {title}
                {isDepartment && session?.department
                  ? ` · ${session.department}`
                  : ""}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-slate-800">
                  {session?.name || "Staff member"}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {isAdmin
                    ? "Administrator account"
                    : session?.department || "Department account"}
                </p>
              </div>

              <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-[#E7F0F8] text-sm font-bold text-[#0F4C81] sm:flex">
                {(session?.name || "N").charAt(0).toUpperCase()}
              </div>

              {isAdmin && (
                <Link
                  to="/admin/accounts"
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition ${
                    pathname === "/admin/accounts"
                      ? "border-[#0F4C81] bg-[#EAF2FA] text-[#0F4C81]"
                      : "border-slate-200 bg-white text-slate-700 hover:border-[#0F4C81] hover:bg-[#F1F6FB] hover:text-[#0F4C81]"
                  }`}
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="10" cy="7" r="4" />
                    <path d="M20 8v6M23 11h-6" />
                  </svg>
                  <span className="hidden sm:inline">Manage Accounts</span>
                  <span className="sm:hidden">Accounts</span>
                </Link>
              )}

              <LogoutButton onClick={handleLogout} />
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

          <div className="flex flex-wrap items-center gap-2">
            {session ? (
              <>
                <Link
                  to="/submit"
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                    pathname === "/submit"
                      ? "bg-[#EAF2FA] text-[#0F4C81]"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Submit Complaint
                </Link>

                <Link
                  to="/complaints"
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                    pathname.startsWith("/complaints")
                      ? "bg-[#EAF2FA] text-[#0F4C81]"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  My Complaints
                </Link>

                <LogoutButton onClick={handleLogout} />
              </>
            ) : (
              <PublicPortalLinks pathname={pathname} />
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        <span className="font-medium text-slate-700">
          NagarSetu Civic Platform
        </span>
        <span className="mx-2 text-slate-300">·</span>
        Multilingual Grievance Redressal
      </footer>
    </div>
  );
}
