
import { useCallback, useEffect, useState } from "react";
import { apiClient } from "../api/client";

const DEPARTMENTS = [
  "Waste Management Department",
  "Roads and Infrastructure Department",
  "Water Supply Department",
  "Drainage and Sewerage Department",
  "Electrical / Streetlight Department",
  "Parks and Public Spaces Department",
  "Public Health Department",
  "Municipal Administration Department",
];

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || "Invalid input").join(", ");
  }

  return error.message || "Something went wrong.";
}

function AccountStatus({ active, verified }) {
  return (
    <div className="flex flex-wrap gap-2">
      <span
        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
          active
            ? "bg-emerald-50 text-emerald-700"
            : "bg-slate-100 text-slate-600"
        }`}
      >
        {active ? "Active" : "Inactive"}
      </span>

      <span
        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
          verified
            ? "bg-blue-50 text-blue-700"
            : "bg-amber-50 text-amber-700"
        }`}
      >
        {verified ? "Verified" : "Unverified"}
      </span>
    </div>
  );
}

export default function AdminAccountsSection() {
  const [accounts, setAccounts] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("department");
  const [department, setDepartment] = useState(DEPARTMENTS[0]);

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#3984B9] focus:ring-2 focus:ring-[#3984B9]/15";

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiClient.adminGetStaffAccounts();
      setAccounts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (name.trim().length < 2) {
      setError("Enter a name with at least 2 characters.");
      return;
    }

    if (!email.trim()) {
      setError("Enter the staff member's email address.");
      return;
    }

    setCreating(true);

    try {
      const created = await apiClient.adminCreateStaffAccount({
        name,
        email,
        role,
        department: role === "department" ? department : null,
      });

      setName("");
      setEmail("");
      setRole("department");
      setDepartment(DEPARTMENTS[0]);

      setNotice(
        `Account created for ${created.name}. They must verify their email and wait for admin activation before accessing the dashboard.`
      );

      await loadAccounts();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (account) => {
    const nextStatus = !account.is_active;

    if (nextStatus && !account.is_verified) {
      setError(
        "This staff member must verify their email before you can activate the account."
      );
      return;
    }

    const action = nextStatus ? "activate" : "deactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${account.name}'s account?`
      )
    ) {
      return;
    }

    setUpdatingId(account.id);
    setError("");
    setNotice("");

    try {
      await apiClient.adminUpdateStaffAccountStatus(
        account.id,
        nextStatus
      );

      setNotice(
        `${account.name}'s account has been ${nextStatus ? "activated" : "deactivated"}.`
      );

      await loadAccounts();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section id="manage-accounts" className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#174F83]">
          Administration
        </p>
        <h2 className="mt-1 text-lg font-bold text-slate-900">
          Manage Accounts
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Create administrator and department accounts, and control staff access.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
        >
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2"
        >
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Create Staff Account
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              New accounts start inactive and unverified. The staff member
              must verify their email before you can activate access.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Full name
            </label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
              placeholder="Enter staff member's name"
              maxLength={100}
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
              placeholder="name@example.com"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Account type
            </label>
            <select
              value={role}
              onChange={(event) => setRole(event.target.value)}
              className={inputClass}
            >
              <option value="department">Department Account</option>
              <option value="admin">Admin Account</option>
            </select>
          </div>

          {role === "department" && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Department
              </label>
              <select
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                className={inputClass}
              >
                {DEPARTMENTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-lg bg-[#174F83] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#103F6B] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {creating ? "Creating account..." : "Create Account"}
          </button>

          <p className="text-[11px] leading-5 text-slate-400">
            The staff member will verify their email using the backend OTP
            process. Account activation is a separate admin action.
          </p>
        </form>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Existing Staff Accounts
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {accounts.length} staff accounts
              </p>
            </div>

            <button
              type="button"
              onClick={loadAccounts}
              disabled={loading}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Loading staff accounts...
            </div>
          ) : accounts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No staff accounts found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Create an admin or department account using the form.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {accounts.map((account) => (
                <article
                  key={account.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <h4 className="break-words text-sm font-bold text-slate-900">
                        {account.name}
                      </h4>

                      <p className="mt-1 break-all text-xs text-slate-500">
                        {account.email}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className="rounded-full bg-[#174F83]/10 px-2.5 py-1 text-[10px] font-semibold capitalize text-[#174F83]">
                          {account.role}
                        </span>

                        <AccountStatus
                          active={account.is_active}
                          verified={account.is_verified}
                        />
                      </div>

                      {account.department && (
                        <p className="mt-2 text-xs text-slate-600">
                          {account.department}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleStatusChange(account)}
                      disabled={
                        updatingId === account.id ||
                        (!account.is_active && !account.is_verified)
                      }
                      title={
                        !account.is_active && !account.is_verified
                          ? "Email verification is required before activation"
                          : ""
                      }
                      className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        account.is_active
                          ? "border border-rose-200 text-rose-700 hover:bg-rose-50"
                          : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      {updatingId === account.id
                        ? "Updating..."
                        : account.is_active
                          ? "Deactivate"
                          : "Activate"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
