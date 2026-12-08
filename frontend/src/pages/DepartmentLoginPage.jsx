import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";

export default function DepartmentLoginPage({ onDepartmentSessionChange }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (!username.trim() || !password) {
      setErrorMsg("Enter your department staff ID and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.departmentLogin({
        username: username.trim(),
        password,
      });
      onDepartmentSessionChange(res.staff);
      navigate("/department-console");
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || err.message || "Department login failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white border border-slate-200/90 rounded-2xl p-7 shadow-xs space-y-5">
      <div>
        <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81] bg-[#0F4C81]/10 px-2.5 py-0.5 rounded-full">
          Department Staff Portal
        </span>
        <h1 className="text-xl font-bold text-slate-900 mt-2">Department Staff Sign In</h1>
        <p className="text-sm text-slate-600 mt-1">
          Sign in to manage and update complaints assigned to your municipal department.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="dept-user"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
          >
            Department Staff Username
          </label>
          <input
            id="dept-user"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. swm_staff or roads_staff"
            className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="dept-pass"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
          >
            Password
          </label>
          <input
            id="dept-pass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-lg bg-[#0F4C81] text-white text-sm font-semibold hover:bg-[#0B3A63] disabled:opacity-50 shadow-xs transition-colors cursor-pointer"
        >
          {submitting ? "Signing in..." : "Sign in to Department Dashboard"}
        </button>
      </form>

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-medium">
          {errorMsg}
        </div>
      )}
    </div>
  );
}