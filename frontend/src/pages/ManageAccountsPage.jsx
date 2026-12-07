
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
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
    return detail.map((item) => item.msg).join(", ");
  }

  return error.message || "Something went wrong. Please try again.";
}

function AccountStatus({ account }) {
  if (!account.is_verified) {
    return (
      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
        Pending Verification
      </span>
    );
  }

  if (account.is_active) {
    return (
      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
        Active
      </span>
    );
  }

  return (
    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
      Verified – Awaiting Activation
    </span>
  );
}

export default function ManageAccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "department",
    department: DEPARTMENTS[0],
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleRoleChange = (event) => {
    const role = event.target.value;

    setForm((previous) => ({
      ...previous,
      role,
      department: role === "department" ? DEPARTMENTS[0] : "",
    }));
  };

  const handleCreateAccount = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    if (form.name.trim().length < 2) {
      setError("Please enter a name with at least 2 characters.");
      return;
    }

    if (!form.email.trim()) {
      setError("Please enter an email address.");
      return;
    }

    if (form.role === "department" && !form.department) {
      setError("Please select a department.");
      return;
    }

    setSubmitting(true);

    try {
      await apiClient.adminCreateStaffAccount({
        name: form.name,
        email: form.email,
        role: form.role,
        department: form.role === "department" ? form.department : null,
      });

      setMessage(
        "Account created. The staff member must verify their email before you can activate the account."
      );

      setForm({
        name: "",
        email: "",
        role: "department",
        department: DEPARTMENTS[0],
      });

      await loadAccounts();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (account) => {
    const nextStatus = !account.is_active;

    if (nextStatus && !account.is_verified) {
      setError(
        `${account.name} must verify their email before activation.`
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

    setError("");
    setMessage("");
    setUpdatingId(account.id);

    try {
      await apiClient.adminUpdateStaffAccountStatus(
        account.id,
        nextStatus
      );

      setMessage(
        `${account.name}'s account has been ${nextStatus ? "activated" : "deactivated"}.`
      );

      await loadAccounts();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const adminCount = accounts.filter(
    (account) => account.role === "admin"
  ).length;

  const departmentCount = accounts.filter(
    (account) => account.role === "department"
  ).length;

  const activeCount = accounts.filter(
    (account) => account.is_active
  ).length;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/staff-console"
            className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-[#0F4C81] hover:underline"
          >
            <span aria-hidden="true">←</span>
            Back to Dashboard
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Manage Accounts
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Create and manage administrator and department staff accounts.
          </p>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          <span className="font-semibold">Admin access only</span>
          <p className="mt-1 text-xs text-blue-700">
            Staff account management
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {message}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Staff Accounts", value: accounts.length },
          { label: "Administrators", value: adminCount },
          { label: "Department Accounts", value: departmentCount },
          { label: "Active Accounts", value: activeCount },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-500">
              {item.label}
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {loading ? "—" : item.value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-900">
            Create New Account
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Add an administrator or department staff member to NagarSetu.
          </p>
        </div>

        <form onSubmit={handleCreateAccount} className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="staff-name"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Full Name
              </label>
              <input
                id="staff-name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleFormChange}
                placeholder="Enter staff member's name"
                maxLength={100}
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-[#0F4C81] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="staff-email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email Address
              </label>
              <input
                id="staff-email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleFormChange}
                placeholder="example@email.com"
                maxLength={255}
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-[#0F4C81] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="staff-role"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Account Type
              </label>
              <select
                id="staff-role"
                name="role"
                value={form.role}
                onChange={handleRoleChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#0F4C81] focus:ring-2 focus:ring-blue-100"
              >
                <option value="admin">Administrator</option>
                <option value="department">Department Staff</option>
              </select>
            </div>

            {form.role === "department" && (
              <div>
                <label
                  htmlFor="staff-department"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Assign Department
                </label>
                <select
                  id="staff-department"
                  name="department"
                  value={form.department}
                  onChange={handleFormChange}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#0F4C81] focus:ring-2 focus:ring-blue-100"
                >
                  {DEPARTMENTS.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            New accounts are created inactive. The Activate action will be
            available once the staff member verifies their email.
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-lg bg-[#0F4C81] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0B3A63] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-5 sm:px-7">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Existing Staff Accounts
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View account details and manage activation status.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAccounts}
            disabled={loading}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading staff accounts...
          </div>
        ) : accounts.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-slate-700">
              No staff accounts found.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Create an administrator or department account using the form above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">Staff Member</th>
                  <th className="px-5 py-4 font-semibold">Email</th>
                  <th className="px-5 py-4 font-semibold">Role</th>
                  <th className="px-5 py-4 font-semibold">Department</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {accounts.map((account) => (
                  <tr key={account.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-800">
                        {account.name}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        ID: {account.id}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {account.email || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold capitalize text-blue-800">
                        {account.role}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {account.department || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <AccountStatus account={account} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-col items-start gap-1">
                        <button
                          type="button"
                          onClick={() => handleStatusChange(account)}
                          disabled={
                            updatingId === account.id ||
                            (!account.is_active && !account.is_verified)
                          }
                          title={
                            !account.is_verified && !account.is_active
                              ? "Waiting for the staff member to verify their email."
                              : ""
                          }
                          className={`rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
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

                        {!account.is_verified && !account.is_active && (
                          <span className="text-xs text-amber-700">
                            Waiting for email verification
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
