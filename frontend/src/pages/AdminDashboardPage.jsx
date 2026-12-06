import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { apiClient } from "../api/client";
import {
  CATEGORY_DEPT_MAP,
  COMPLAINT_STAGES,
  MUNICIPAL_CATEGORIES,
  PRIORITY_LEVELS,
} from "../api/MockService";
import StatusBadge from "../components/StatusBadge";

const ALL_DEPARTMENTS = Object.values(CATEGORY_DEPT_MAP);

export default function AdminDashboardPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  // Manual review selection state
  const [reviewId, setReviewId] = useState(null);
  const [reviewCategory, setReviewCategory] = useState(MUNICIPAL_CATEGORIES[0]);
  const [reviewPriority, setReviewPriority] = useState("Normal");
  const [assigning, setAssigning] = useState(false);

  // All complaints search & filters
  const [idQuery, setIdQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");

  const loadComplaints = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const data = await apiClient.adminGetComplaints();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || err.message || "Failed to load complaints."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComplaints();
  }, []);

  const manualReviewItems = useMemo(
    () => rows.filter((r) => Boolean(r.internal?.manualReviewRequired)),
    [rows]
  );

  const activeReviewItem =
    manualReviewItems.find((r) => r.id === reviewId) || null;

  const openManualReview = (item) => {
    setReviewId(item.id);
    setSavedNotice("");
    setErrorMsg("");
    setReviewCategory(item.internal?.predictedCategory || MUNICIPAL_CATEGORIES[0]);
    setReviewPriority(item.internal?.priority || "Normal");
  };

  const handleConfirmAssignment = async (e) => {
    e.preventDefault();
    if (!activeReviewItem) return;
    setAssigning(true);
    setErrorMsg("");
    setSavedNotice("");
    try {
      const updated = await apiClient.adminConfirmAssignment(activeReviewItem.id, {
        category: reviewCategory,
        priority: reviewPriority,
      });
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setReviewId(null);
      setSavedNotice(
        `Manual review completed for ${updated.id}: assigned to ${updated.internal.assignedDepartment}.`
      );
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || err.message || "Failed to confirm assignment."
      );
    } finally {
      setAssigning(false);
    }
  };

  // 1. Overview counts
  const overview = useMemo(() => {
    return {
      total: rows.length,
      pending: rows.filter((r) => r.status === "Submitted" || r.status === "Assigned").length,
      inProgress: rows.filter((r) => r.status === "In Progress").length,
      resolved: rows.filter((r) => r.status === "Resolved").length,
      rejected: rows.filter((r) => r.status === "Rejected").length,
      manualReview: manualReviewItems.length,
    };
  }, [rows, manualReviewItems]);

  // 2. Department-wise summary across all 8 departments
  const departmentSummary = useMemo(() => {
    return ALL_DEPARTMENTS.map((dept) => {
      const deptRows = rows.filter(
        (r) =>
          !r.internal?.manualReviewRequired &&
          r.internal?.assignedDepartment === dept
      );
      return {
        department: dept,
        total: deptRows.length,
        pending: deptRows.filter((r) => r.status === "Submitted" || r.status === "Assigned")
          .length,
        inProgress: deptRows.filter((r) => r.status === "In Progress").length,
        resolved: deptRows.filter((r) => r.status === "Resolved").length,
        rejected: deptRows.filter((r) => r.status === "Rejected").length,
      };
    });
  }, [rows]);

  // Analytics charts
  const categoryChartData = useMemo(
    () =>
      MUNICIPAL_CATEGORIES.map((cat) => ({
        name: cat.split(" ")[0],
        count: rows.filter((r) => r.internal?.predictedCategory === cat).length,
      })),
    [rows]
  );

  const statusChartData = useMemo(
    () =>
      COMPLAINT_STAGES.map((st) => ({
        name: st,
        count: rows.filter((r) => r.status === st).length,
      })),
    [rows]
  );

  // 5. All complaints filtered list
  const filteredAllComplaints = useMemo(() => {
    return rows.filter((r) => {
      const internal = r.internal || {};
      if (
        idQuery.trim() &&
        !r.id.toLowerCase().includes(idQuery.trim().toLowerCase())
      ) {
        return false;
      }
      if (deptFilter !== "All" && internal.assignedDepartment !== deptFilter) {
        return false;
      }
      if (categoryFilter !== "All" && internal.predictedCategory !== categoryFilter) {
        return false;
      }
      if (priorityFilter !== "All" && internal.priority !== priorityFilter) {
        return false;
      }
      if (statusFilter !== "All" && r.status !== statusFilter) {
        return false;
      }
      if (dateFilter && !String(r.createdAt || "").includes(dateFilter)) {
        return false;
      }
      return true;
    });
  }, [rows, idQuery, deptFilter, categoryFilter, priorityFilter, statusFilter, dateFilter]);

  const formatLoc = (loc) =>
    loc?.fallbackAddress || loc?.address || `${loc?.lat ?? ""}, ${loc?.lng ?? ""}`;

  return (
    <div className="space-y-8">
      <div>
        <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81] bg-[#0F4C81]/10 px-2.5 py-0.5 rounded-full">
          Admin Console
        </span>
        <h1 className="text-2xl font-bold text-slate-900 mt-1.5">
          Municipal Operations & Manual Classification
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Cross-department complaint overview, manual review queue, and all-department records.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800 font-medium">
          {errorMsg}
        </div>
      )}

      {savedNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-medium">
          {savedNotice}
        </div>
      )}

      {/* 1. Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {[
          { label: "Total Complaints", value: overview.total },
          { label: "Pending", value: overview.pending },
          { label: "In Progress", value: overview.inProgress },
          { label: "Resolved", value: overview.resolved },
          { label: "Rejected", value: overview.rejected },
          { label: "Manual Review", value: overview.manualReview },
        ].map((card) => (
          <div
            key={card.label}
            className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs"
          >
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{card.value}</p>
          </div>
        ))}
      </div>

      {/* 3. Manual Review Complaints */}
      <section className="bg-white border border-amber-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-amber-900 bg-amber-100 px-2.5 py-0.5 rounded-full">
              Manual Review Required
            </span>
            <h2 className="text-lg font-bold text-slate-900 mt-1">
              Complaints Pending Manual Classification ({manualReviewItems.length})
            </h2>
          </div>
        </div>

        {manualReviewItems.length === 0 ? (
          <p className="text-sm text-slate-600">
            No complaints are currently waiting for manual review.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-3">
              {manualReviewItems.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border transition-all ${
                    activeReviewItem?.id === item.id
                      ? "border-[#0F4C81] bg-slate-50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {item.id}
                    </span>
                    <span className="text-xs font-medium text-slate-600">
                      {item.language} &bull; Predicted:{" "}
                      <strong className="text-slate-900">
                        {item.internal?.predictedCategory || "None"}
                      </strong>
                    </span>
                  </div>
                  <p className="text-sm text-slate-800 mt-2">{item.text}</p>
                  {item.internal?.translatedText && item.language !== "English" && (
                    <p className="text-xs text-[#0F4C81] mt-1">
                      Translation: {item.internal.translatedText}
                    </p>
                  )}
                  <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="truncate">{formatLoc(item.location)}</span>
                    <button
                      type="button"
                      onClick={() => openManualReview(item)}
                      className="px-3 py-1.5 rounded-lg bg-[#0F4C81] text-white font-semibold hover:bg-[#0B3A63] cursor-pointer shrink-0"
                    >
                      Inspect & Assign
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-5">
              {activeReviewItem ? (
                <form
                  onSubmit={handleConfirmAssignment}
                  className="p-5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-4 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-900">
                      {activeReviewItem.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReviewId(null)}
                      className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-semibold text-slate-900">Complaint Text</div>
                    <p className="text-slate-700">{activeReviewItem.text}</p>
                    <div className="font-mono text-slate-500 pt-1">
                      {formatLoc(activeReviewItem.location)} ({activeReviewItem.location?.lat},{" "}
                      {activeReviewItem.location?.lng})
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Select Department Category
                    </label>
                    <select
                      value={reviewCategory}
                      onChange={(e) => setReviewCategory(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white text-sm"
                    >
                      {MUNICIPAL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c} ({CATEGORY_DEPT_MAP[c]})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Priority Level
                    </label>
                    <select
                      value={reviewPriority}
                      onChange={(e) => setReviewPriority(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white text-sm"
                    >
                      {PRIORITY_LEVELS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={assigning}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#0F4C81] text-white text-sm font-semibold hover:bg-[#0B3A63] disabled:opacity-50 cursor-pointer"
                  >
                    {assigning ? "Assigning..." : "Confirm Assignment"}
                  </button>
                </form>
              ) : (
                <div className="p-5 rounded-xl border border-dashed border-slate-300 text-xs text-slate-600 h-full flex items-center justify-center text-center">
                  Select <strong>Inspect & Assign</strong> on a manual-review complaint to assign its department.
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 2. Department-wise Summary (All 8 Departments) */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Department-wise Summary (All 8 Departments)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-3.5">Department</th>
                <th className="py-3 px-3.5">Total Assigned</th>
                <th className="py-3 px-3.5">Pending</th>
                <th className="py-3 px-3.5">In Progress</th>
                <th className="py-3 px-3.5">Resolved</th>
                <th className="py-3 px-3.5">Rejected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {departmentSummary.map((d) => (
                <tr key={d.department} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3.5 font-medium text-slate-900">{d.department}</td>
                  <td className="py-3 px-3.5 font-mono font-semibold">{d.total}</td>
                  <td className="py-3 px-3.5 font-mono">{d.pending}</td>
                  <td className="py-3 px-3.5 font-mono">{d.inProgress}</td>
                  <td className="py-3 px-3.5 font-mono">{d.resolved}</td>
                  <td className="py-3 px-3.5 font-mono">{d.rejected}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Category Distribution</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F4C81" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-2xs">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">Status Distribution</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0F4C81" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 5. All Complaints */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">All Complaints Across Departments</h2>

        <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-sm">
          <input
            type="text"
            value={idQuery}
            onChange={(e) => setIdQuery(e.target.value)}
            placeholder="Search Complaint ID"
            className="font-mono border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
          >
            <option value="All">Department: All</option>
            {ALL_DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
          >
            <option value="All">Category: All</option>
            {MUNICIPAL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
          >
            <option value="All">Priority: All</option>
            {PRIORITY_LEVELS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
          >
            <option value="All">Status: All</option>
            {COMPLAINT_STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            placeholder="Date (e.g. 2026-12-01)"
            className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
        </div>

        <div className="bg-white border border-slate-200/90 rounded-xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-3.5">Complaint ID</th>
                <th className="py-3 px-3.5">Category</th>
                <th className="py-3 px-3.5">Department</th>
                <th className="py-3 px-3.5">Priority</th>
                <th className="py-3 px-3.5">Status</th>
                <th className="py-3 px-3.5">Submission Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-6 px-3.5 text-center text-slate-500">
                    Loading complaints...
                  </td>
                </tr>
              ) : filteredAllComplaints.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-3.5 text-center text-slate-500">
                    No complaints match the current filters.
                  </td>
                </tr>
              ) : (
                filteredAllComplaints.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3.5 font-mono text-xs font-semibold whitespace-nowrap">
                      {item.id}
                    </td>
                    <td className="py-3 px-3.5 text-slate-900 font-medium">
                      {item.internal?.predictedCategory || "Unassigned"}
                    </td>
                    <td className="py-3 px-3.5 text-slate-700">
                      {item.internal?.assignedDepartment || "Unassigned"}
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <StatusBadge value={item.internal?.priority || "Normal"} />
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <StatusBadge value={item.status} />
                    </td>
                    <td className="py-3 px-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {item.createdAt}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}