
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiClient } from "../api/client";
import {
  COMPLAINT_STAGES,
  MUNICIPAL_CATEGORIES,
  PRIORITY_LEVELS,
} from "../api/MockService";
import StatusBadge from "../components/StatusBadge";

function getErrorMessage(err, fallback) {
  const detail = err.response?.data?.detail;

  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || "Invalid input").join(", ");
  }

  return err.response?.data?.message || err.message || fallback;
}

function toChartRows(value) {
  if (Array.isArray(value)) {
    return value.map((item) => ({
      name:
        item.name ??
        item.category ??
        item.status ??
        item.language ??
        item.department ??
        item.label ??
        "Other",
      count: Number(item.count ?? item.total ?? item.value ?? 0),
    }));
  }

  if (value && typeof value === "object") {
    return Object.entries(value).map(([name, count]) => ({
      name,
      count: Number(
        typeof count === "object"
          ? count.count ?? count.total ?? count.value ?? 0
          : count
      ),
    }));
  }

  return [];
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleString();
}

function formatLocation(item) {
  if (item.address) return item.address;

  if (item.latitude != null && item.longitude != null) {
    return `${item.latitude}, ${item.longitude}`;
  }

  return "Location not provided";
}

const COLORS = [
  "#174F83",
  "#3984B9",
  "#69A7CE",
  "#8C9FD1",
  "#43A58B",
  "#E5A34B",
  "#D87568",
  "#8B7BC3",
];

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#174F83]">
            {eyebrow}
          </p>
        )}
        <h2 className="mt-1 text-lg font-bold text-slate-900">{title}</h2>
        {description && (
          <p className="mt-1 text-xs text-slate-500">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function StatCard({ label, value, note, color, icon, loading }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {loading ? "—" : Number(value ?? 0).toLocaleString()}
          </p>
          {note && <p className="mt-1 text-[11px] text-slate-400">{note}</p>}
        </div>
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
          style={{ backgroundColor: `${color}15`, color }}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>
      <div
        className="mt-4 h-1 w-full rounded-full"
        style={{ backgroundColor: `${color}25` }}
      >
        <div
          className="h-1 w-1/2 rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function DistributionBars({ title, data, subtitle }) {
  const maximum = Math.max(...data.map((item) => item.count), 0);
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>

      {data.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-500">
          No analytics data available.
        </p>
      ) : (
        <div className="space-y-4">
          {data.map((item, index) => {
            const percentage = maximum > 0 ? (item.count / maximum) * 100 : 0;
            const color = COLORS[index % COLORS.length];

            return (
              <div key={item.name}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <span className="truncate text-xs font-medium text-slate-700">
                      {item.name}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-slate-900">
                    {item.count.toLocaleString()}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${percentage}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-400">
        {total.toLocaleString()} complaints represented
      </div>
    </section>
  );
}

function DonutChart({ title, data, subtitle }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);

  const segments = data.reduce((result, item, index) => {
    const percentage = total > 0 ? (item.count / total) * 100 : 0;
    const start = result.length
      ? result[result.length - 1].start +
        result[result.length - 1].percentage
      : 0;

    result.push({
      ...item,
      percentage,
      start,
      color: COLORS[index % COLORS.length],
    });

    return result;
  }, []);

  const gradient =
    total > 0
      ? `conic-gradient(${segments
          .map(
            (item) =>
              `${item.color} ${item.start}% ${item.start + item.percentage}%`
          )
          .join(", ")})`
      : "#e2e8f0";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>

      {data.length === 0 || total === 0 ? (
        <p className="py-8 text-center text-xs text-slate-500">
          No analytics data available.
        </p>
      ) : (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div
            className="relative h-36 w-36 shrink-0 rounded-full"
            style={{ background: gradient }}
            role="img"
            aria-label={`${title}: ${segments
              .map((item) => `${item.name} ${item.count}`)
              .join(", ")}`}
          >
            <div className="absolute inset-5 flex flex-col items-center justify-center rounded-full bg-white">
              <span className="text-2xl font-bold tabular-nums text-slate-900">
                {total.toLocaleString()}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Total
              </span>
            </div>
          </div>

          <div className="w-full min-w-0 space-y-3">
            {segments.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-sm"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate text-xs text-slate-600">
                    {item.name}
                  </span>
                </div>
                <div className="shrink-0 text-right">
                  <span className="text-xs font-bold text-slate-900">
                    {item.count.toLocaleString()}
                  </span>
                  <span className="ml-1 text-[10px] text-slate-400">
                    ({item.percentage.toFixed(1)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-400">
        Distribution based on available complaint records
      </div>
    </section>
  );
}

function FieldLabel({ children }) {
  return (
    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
      {children}
    </label>
  );
}

function DepartmentStatusCard({ label, count, color }) {
  return (
    <div className="rounded-xl bg-white p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
        {count}
      </p>
      <div
        className="mt-3 h-1 rounded-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

export default function AdminDashboardPage() {
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [manualReviewItems, setManualReviewItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  const [reviewId, setReviewId] = useState(null);
  const [reviewCategory, setReviewCategory] = useState(MUNICIPAL_CATEGORIES[0]);

  const [idQuery, setIdQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadDashboard = useCallback(async (filters = {}) => {
    setLoading(true);
    setErrorMsg("");

    try {
      const params = {};

      if (filters.search?.trim()) params.search = filters.search.trim();
      if (filters.category && filters.category !== "All") {
        params.category = filters.category;
      }
      if (filters.priority && filters.priority !== "All") {
        params.priority = filters.priority;
      }
      if (filters.status && filters.status !== "All") {
        params.status = filters.status;
      }
      if (filters.dateFrom) params.date_from = filters.dateFrom;
      if (filters.dateTo) params.date_to = filters.dateTo;

      const [complaintsData, statsData, analyticsData, reviewData] =
        await Promise.all([
          apiClient.adminGetComplaints(params),
          apiClient.adminGetStats(),
          apiClient.adminGetAnalytics(),
          apiClient.adminGetManualReview(),
        ]);

      setRows(Array.isArray(complaintsData) ? complaintsData : []);
      setStats(statsData || {});
      setAnalytics(analyticsData || {});
      setManualReviewItems(
        Array.isArray(reviewData)
          ? reviewData
          : Array.isArray(reviewData?.complaints)
            ? reviewData.complaints
            : []
      );
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Failed to load the admin dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const departmentChartData = useMemo(
    () =>
      toChartRows(
        stats?.department_wise ?? analytics?.department_distribution
      ),
    [stats, analytics]
  );

  const departmentOptions = useMemo(() => {
    const names = new Set([
      ...departmentChartData.map((item) => item.name),
      ...rows.map((item) => item.department).filter(Boolean),
    ]);

    return [...names].sort((a, b) => a.localeCompare(b));
  }, [departmentChartData, rows]);

  const filteredRows = useMemo(() => {
    if (deptFilter === "All") return rows;
    return rows.filter((item) => item.department === deptFilter);
  }, [rows, deptFilter]);

  const selectedDepartmentComplaints = useMemo(
    () =>
      selectedDepartment
        ? rows.filter((item) => item.department === selectedDepartment)
        : [],
    [rows, selectedDepartment]
  );

  const departmentStatusCounts = useMemo(() => {
    const counts = {
      total: selectedDepartmentComplaints.length,
      pending: 0,
      inProgress: 0,
      resolved: 0,
      rejected: 0,
      other: 0,
    };

    selectedDepartmentComplaints.forEach((item) => {
      const status = String(item.status || "").toLowerCase().replace(/[_-]/g, " ");

      if (status === "pending" || status === "submitted" || status === "assigned") {
        counts.pending += 1;
      } else if (status === "in progress") {
        counts.inProgress += 1;
      } else if (status === "resolved") {
        counts.resolved += 1;
      } else if (status === "rejected") {
        counts.rejected += 1;
      } else {
        counts.other += 1;
      }
    });

    return counts;
  }, [selectedDepartmentComplaints]);

  const categoryChartData = useMemo(
    () => toChartRows(analytics?.category_distribution),
    [analytics]
  );
  const statusChartData = useMemo(
    () => toChartRows(analytics?.status_distribution),
    [analytics]
  );
  const languageChartData = useMemo(
    () => toChartRows(analytics?.language_distribution),
    [analytics]
  );
  const priorityChartData = useMemo(
    () => toChartRows(analytics?.priority_distribution),
    [analytics]
  );

  const applyFilters = (event) => {
    event?.preventDefault();
    setSavedNotice("");
    loadDashboard({
      search: idQuery,
      category: categoryFilter,
      priority: priorityFilter,
      status: statusFilter,
      dateFrom,
      dateTo,
    });
  };

  const clearFilters = () => {
    setIdQuery("");
    setDeptFilter("All");
    setCategoryFilter("All");
    setPriorityFilter("All");
    setStatusFilter("All");
    setDateFrom("");
    setDateTo("");
    setSelectedDepartment(null);
    setSavedNotice("");
    loadDashboard();
  };

  const activeReviewItem =
    manualReviewItems.find((item) => item.complaint_id === reviewId) || null;

  const openManualReview = (item) => {
    setReviewId(item.complaint_id);
    setReviewCategory(
      MUNICIPAL_CATEGORIES.includes(item.predicted_category)
        ? item.predicted_category
        : MUNICIPAL_CATEGORIES[0]
    );
    setSavedNotice("");
    setErrorMsg("");
  };

  const handleConfirmAssignment = async (event) => {
    event.preventDefault();
    if (!activeReviewItem) return;

    setAssigning(true);
    setErrorMsg("");
    setSavedNotice("");

    try {
      await apiClient.adminConfirmAssignment(
        activeReviewItem.complaint_id,
        { category: reviewCategory }
      );

      const completedId = activeReviewItem.complaint_id;
      setReviewId(null);

      await loadDashboard({
        search: idQuery,
        category: categoryFilter,
        priority: priorityFilter,
        status: statusFilter,
        dateFrom,
        dateTo,
      });

      setSavedNotice(
        `Manual classification completed for ${completedId}. The backend has assigned the department.`
      );
    } catch (err) {
      setErrorMsg(
        getErrorMessage(err, "Failed to complete manual classification.")
      );
    } finally {
      setAssigning(false);
    }
  };

  const openComplaintDetails = async (complaintId) => {
    setSelectedComplaint(null);
    setDetailLoading(true);
    setErrorMsg("");

    try {
      const data = await apiClient.adminGetComplaintById(complaintId);
      setSelectedComplaint(data);
    } catch (err) {
      setErrorMsg(getErrorMessage(err, "Unable to load complaint details."));
    } finally {
      setDetailLoading(false);
    }
  };

  const selectDepartment = (department) => {
    setSelectedDepartment((current) =>
      current === department ? null : department
    );
    setDeptFilter(department);
  };

  const overviewCards = [
    {
      label: "Total Complaints",
      value: stats?.total ?? 0,
      note: "All registered complaints",
      color: "#174F83",
      icon: "▤",
    },
    {
      label: "Pending",
      value: stats?.pending ?? 0,
      note: "Awaiting action",
      color: "#D69A35",
      icon: "◷",
    },
    {
      label: "In Progress",
      value: stats?.in_progress ?? 0,
      note: "Currently being handled",
      color: "#3984B9",
      icon: "↗",
    },
    {
      label: "Resolved",
      value: stats?.resolved ?? 0,
      note: "Successfully completed",
      color: "#27966D",
      icon: "✓",
    },
    {
      label: "Rejected",
      value: stats?.rejected ?? 0,
      note: "Not accepted",
      color: "#D87568",
      icon: "×",
    },
    {
      label: "Manual Review",
      value: stats?.manual_review ?? manualReviewItems.length,
      note: "Needs classification",
      color: "#8B7BC3",
      icon: "!",
    },
  ];

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-700 outline-none transition focus:border-[#3984B9] focus:ring-2 focus:ring-[#3984B9]/15";

  return (
    <div className="min-w-0 space-y-8 pb-8">
      <header className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#103F6B] to-[#1C6093] p-6 text-white shadow-sm sm:flex-row sm:items-center sm:p-7">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-100">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            Administrator Console
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Municipal Operations
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-5 text-blue-100 sm:text-sm">
            Monitor grievances, review classifications and track complaint
            distribution across municipal departments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadDashboard()}
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span aria-hidden="true">↻</span>
          {loading ? "Refreshing..." : "Refresh Dashboard"}
        </button>
      </header>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <span className="font-bold">!</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <span className="font-bold">✓</span>
          <span>{savedNotice}</span>
        </div>
      )}

      <section id="overview" className="space-y-4">
        <SectionHeading
          eyebrow="At a glance"
          title="Complaint Overview"
          description="A snapshot of the current municipal grievance workload."
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
          {overviewCards.map((card) => (
            <StatCard key={card.label} {...card} loading={loading} />
          ))}
        </div>
      </section>

      <section id="manual-review" className="space-y-4">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 sm:p-6">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Requires attention
              </div>
              <h2 className="mt-2 text-lg font-bold text-slate-900">
                Manual Classification Queue
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
                Review complaints that require manual classification. The
                backend determines the department and priority after
                classification.
              </p>
            </div>

            <div className="flex h-12 min-w-12 items-center justify-center rounded-xl border border-amber-200 bg-white px-4 text-lg font-bold text-amber-800">
              {manualReviewItems.length}
            </div>
          </div>

          {manualReviewItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-amber-200 bg-white/70 p-8 text-center">
              <div className="text-2xl text-emerald-600">✓</div>
              <p className="mt-2 text-sm font-semibold text-slate-800">
                No complaints waiting for manual review
              </p>
              <p className="mt-1 text-xs text-slate-500">
                The review queue is currently clear.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <div className="space-y-3 xl:col-span-7">
                {manualReviewItems.map((item) => (
                  <article
                    key={item.complaint_id}
                    className={`rounded-xl border bg-white p-4 transition ${
                      reviewId === item.complaint_id
                        ? "border-[#174F83] ring-2 ring-[#174F83]/10"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#174F83]">
                        {item.complaint_id}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-medium text-slate-600">
                        {item.language || "Language unavailable"}
                      </span>
                    </div>

                    <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                      {item.complaint_text}
                    </p>

                    <div className="mt-3 flex flex-col justify-between gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
                      <div className="min-w-0 text-xs text-slate-500">
                        <p>
                          Predicted:{" "}
                          <span className="font-semibold text-slate-700">
                            {item.predicted_category || "Unassigned"}
                          </span>
                        </p>
                        <p className="mt-1 truncate">{formatLocation(item)}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => openManualReview(item)}
                        className="shrink-0 rounded-lg bg-[#174F83] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#103F6B]"
                      >
                        Inspect & Classify
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <div className="xl:col-span-5">
                {activeReviewItem ? (
                  <form
                    onSubmit={handleConfirmAssignment}
                    className="h-full space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#174F83]">
                          Classification review
                        </p>
                        <p className="mt-1 font-mono text-xs font-bold text-slate-900">
                          {activeReviewItem.complaint_id}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReviewId(null)}
                        className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      >
                        Close
                      </button>
                    </div>

                    <div>
                      <FieldLabel>Original Complaint</FieldLabel>
                      <div className="max-h-48 overflow-y-auto rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-700">
                        {activeReviewItem.complaint_text}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                      <div>
                        <p className="text-slate-400">Language</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {activeReviewItem.language || "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Predicted category</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {activeReviewItem.predicted_category || "Unassigned"}
                        </p>
                      </div>
                    </div>

                    <div>
                      <FieldLabel>Complaint Location</FieldLabel>
                      <p className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                        {formatLocation(activeReviewItem)}
                      </p>
                    </div>

                    <div>
                      <FieldLabel>Confirm Complaint Category</FieldLabel>
                      <select
                        value={reviewCategory}
                        onChange={(event) => setReviewCategory(event.target.value)}
                        className={inputClass}
                      >
                        {MUNICIPAL_CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="submit"
                      disabled={assigning}
                      className="w-full rounded-lg bg-[#174F83] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#103F6B] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {assigning ? "Saving classification..." : "Confirm Classification"}
                    </button>
                  </form>
                ) : (
                  <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/70 p-6 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#174F83]/10 text-xl text-[#174F83]">
                      ☷
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-800">
                      Select a complaint to review
                    </p>
                    <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                      Choose Inspect & Classify on a complaint to confirm its
                      category.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Interactive department distribution */}
      <section className="space-y-4">
        <SectionHeading
          eyebrow="Workload allocation"
          title="Department Distribution"
          description="Select a department to view its complaints and status-wise workload."
          action={
            selectedDepartment ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedDepartment(null);
                  setDeptFilter("All");
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Clear selection
              </button>
            ) : null
          }
        />

        {departmentChartData.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            No department distribution data available.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {departmentChartData.map((item, index) => {
              const isSelected = selectedDepartment === item.name;

              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => selectDepartment(item.name)}
                  aria-pressed={isSelected}
                  className={`rounded-2xl border p-5 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
                    isSelected
                      ? "border-[#174F83] bg-[#174F83]/5 ring-2 ring-[#174F83]/10"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      />
                      <span className="text-sm font-semibold text-slate-800">
                        {item.name}
                      </span>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">
                      {isSelected ? "Selected" : "View"}
                    </span>
                  </div>
                  <p className="mt-5 text-3xl font-bold tabular-nums text-slate-900">
                    {item.count.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Total assigned complaints
                  </p>
                  <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#174F83]">
                    <span>View department workload</span>
                    <span aria-hidden="true">→</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {selectedDepartment && (
          <div className="space-y-4 rounded-2xl border border-[#174F83]/15 bg-[#F7FAFD] p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#174F83]">
                  Department overview
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {selectedDepartment}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Status breakdown based on the currently loaded complaint records.
                </p>
              </div>
              <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                {departmentStatusCounts.total} complaints
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <DepartmentStatusCard
                label="Total"
                count={departmentStatusCounts.total}
                color="#174F83"
              />
              <DepartmentStatusCard
                label="Pending"
                count={departmentStatusCounts.pending}
                color="#D69A35"
              />
              <DepartmentStatusCard
                label="In Progress"
                count={departmentStatusCounts.inProgress}
                color="#3984B9"
              />
              <DepartmentStatusCard
                label="Resolved"
                count={departmentStatusCounts.resolved}
                color="#27966D"
              />
              <DepartmentStatusCard
                label="Rejected"
                count={departmentStatusCounts.rejected}
                color="#D87568"
              />
            </div>

            {departmentStatusCounts.other > 0 && (
              <p className="text-xs text-slate-500">
                Other or unrecognised statuses: {departmentStatusCounts.other}
              </p>
            )}

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="border-b border-slate-100 px-4 py-3">
                <h4 className="text-sm font-bold text-slate-800">
                  Department Complaints
                </h4>
              </div>

              {selectedDepartmentComplaints.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500">
                  No complaint records for this department are available in the
                  currently loaded records.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Complaint ID</th>
                        <th className="px-4 py-3 font-semibold">Category</th>
                        <th className="px-4 py-3 font-semibold">Priority</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Submitted</th>
                        <th className="px-4 py-3 text-right font-semibold">
                          Details
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedDepartmentComplaints.map((item) => (
                        <tr key={item.complaint_id} className="hover:bg-slate-50">
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-[#174F83]">
                            {item.complaint_id}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            {item.predicted_category || "Unassigned"}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge value={item.priority || "Normal"} />
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge value={item.status} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                            {formatDate(item.created_at)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                openComplaintDetails(item.complaint_id)
                              }
                              className="rounded-lg border border-[#174F83]/20 px-3 py-1.5 text-xs font-semibold text-[#174F83] hover:bg-[#174F83] hover:text-white"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      <section id="analytics" className="space-y-4">
        <SectionHeading
          eyebrow="Insights & reports"
          title="Complaint Analytics"
          description="Explore complaint patterns by category, priority, status, language and department."
        />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <DistributionBars
            title="Category Distribution"
            subtitle="Complaints grouped by predicted category"
            data={categoryChartData}
          />
          <DonutChart
            title="Priority Distribution"
            subtitle="High and Normal priority complaints"
            data={priorityChartData}
          />
          <DistributionBars
            title="Status Distribution"
            subtitle="Current progress of submitted complaints"
            data={statusChartData}
          />
          <DonutChart
            title="Language Distribution"
            subtitle="Language used when submitting complaints"
            data={languageChartData}
          />
          <div className="xl:col-span-2">
            <DistributionBars
              title="Department-wise Distribution"
              subtitle="Complaint allocation across municipal departments"
              data={departmentChartData}
            />
          </div>
        </div>
      </section>

      <section id="complaints" className="space-y-4">
        <SectionHeading
          eyebrow="Complaint records"
          title="All Complaints"
          description="Search, filter and inspect complaints registered across departments."
        />

        <form
          onSubmit={applyFilters}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-800">
              Filter complaint records
            </h3>
            <span className="text-[10px] text-slate-400">
              Filters apply when you select Apply
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <FieldLabel>Search</FieldLabel>
              <input
                type="text"
                value={idQuery}
                onChange={(event) => setIdQuery(event.target.value)}
                placeholder="Complaint ID or text"
                className={inputClass}
              />
            </div>

            <div>
              <FieldLabel>Department</FieldLabel>
              <select
                value={deptFilter}
                onChange={(event) => {
                  setDeptFilter(event.target.value);
                  setSelectedDepartment(
                    event.target.value === "All" ? null : event.target.value
                  );
                }}
                className={inputClass}
              >
                <option value="All">All departments</option>
                {departmentOptions.map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel>Category</FieldLabel>
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className={inputClass}
              >
                <option value="All">All categories</option>
                {MUNICIPAL_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel>Priority</FieldLabel>
              <select
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}
                className={inputClass}
              >
                <option value="All">All priorities</option>
                {PRIORITY_LEVELS.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel>Status</FieldLabel>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className={inputClass}
              >
                <option value="All">All statuses</option>
                {COMPLAINT_STAGES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel>From date</FieldLabel>
              <input
                type="date"
                value={dateFrom}
                onChange={(event) => setDateFrom(event.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <FieldLabel>To date</FieldLabel>
              <input
                type="date"
                value={dateTo}
                onChange={(event) => setDateTo(event.target.value)}
                className={inputClass}
              />
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 rounded-lg bg-[#174F83] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#103F6B] disabled:opacity-50"
              >
                Apply Filters
              </button>
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Clear
              </button>
            </div>
          </div>
        </form>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Complaint Register
              </h3>
              <p className="mt-1 text-[11px] text-slate-500">
                {loading
                  ? "Loading records..."
                  : `${filteredRows.length} records displayed`}
              </p>
            </div>
            <span className="rounded-full bg-[#174F83]/10 px-3 py-1 text-[10px] font-semibold text-[#174F83]">
              Administrator view
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">Complaint ID</th>
                  <th className="px-4 py-3.5 font-semibold">Category</th>
                  <th className="px-4 py-3.5 font-semibold">Department</th>
                  <th className="px-4 py-3.5 font-semibold">Priority</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-4 py-3.5 font-semibold">Submitted</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Details</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-xs text-slate-500">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-[#174F83]" />
                        Loading complaints...
                      </span>
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center">
                      <p className="text-sm font-semibold text-slate-700">
                        No complaints found
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Try changing or clearing your filters.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((item) => (
                    <tr
                      key={item.complaint_id}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="whitespace-nowrap px-4 py-4 font-mono text-xs font-semibold text-[#174F83]">
                        {item.complaint_id}
                      </td>
                      <td className="max-w-48 px-4 py-4 text-xs font-medium text-slate-800">
                        {item.predicted_category || "Unassigned"}
                      </td>
                      <td className="max-w-48 px-4 py-4 text-xs text-slate-600">
                        {item.department || "Unassigned"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <StatusBadge value={item.priority || "Normal"} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <StatusBadge value={item.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                        {formatDate(item.created_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openComplaintDetails(item.complaint_id)}
                          className="rounded-lg border border-[#174F83]/20 px-3 py-1.5 text-xs font-semibold text-[#174F83] transition hover:bg-[#174F83] hover:text-white"
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {(selectedComplaint || detailLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-[2px] sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedComplaint(null);
              setDetailLoading(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="complaint-detail-title"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#174F83]">
                  Complaint record
                </p>
                <h2
                  id="complaint-detail-title"
                  className="mt-1 text-lg font-bold text-slate-900"
                >
                  Complaint Details
                </h2>
                {selectedComplaint && (
                  <p className="mt-1 font-mono text-xs text-slate-500">
                    {selectedComplaint.complaint_id}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedComplaint(null);
                  setDetailLoading(false);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="p-5 sm:p-6">
              {detailLoading ? (
                <div className="flex items-center justify-center gap-3 py-12 text-sm text-slate-500">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-[#174F83]" />
                  Loading complaint details...
                </div>
              ) : selectedComplaint ? (
                <div className="space-y-5">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Original complaint
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-800">
                      {selectedComplaint.complaint_text}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Language
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {selectedComplaint.language || "—"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Status
                      </p>
                      <div className="mt-1">
                        <StatusBadge value={selectedComplaint.status} />
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Predicted category
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {selectedComplaint.predicted_category || "Unassigned"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Assigned department
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {selectedComplaint.department || "Unassigned"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Priority
                      </p>
                      <div className="mt-1">
                        <StatusBadge value={selectedComplaint.priority || "Normal"} />
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Model score
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {selectedComplaint.model_score == null
                          ? "—"
                          : Number(selectedComplaint.model_score).toFixed(3)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Manual review
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {selectedComplaint.review_required ? "Required" : "No"}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Submitted
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {formatDate(selectedComplaint.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Complaint location
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {formatLocation(selectedComplaint)}
                    </p>
                    {selectedComplaint.latitude != null &&
                      selectedComplaint.longitude != null && (
                        <p className="mt-1 text-xs text-slate-400">
                          Coordinates: {selectedComplaint.latitude},{" "}
                          {selectedComplaint.longitude}
                        </p>
                      )}
                  </div>

                  {selectedComplaint.rejection_reason && (
                    <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                        Rejection reason
                      </p>
                      <p className="mt-1 text-sm leading-5 text-rose-900">
                        {selectedComplaint.rejection_reason}
                      </p>
                    </div>
                  )}

                  {selectedComplaint.resolution_remarks && (
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        Resolution remarks
                      </p>
                      <p className="mt-1 text-sm leading-5 text-emerald-900">
                        {selectedComplaint.resolution_remarks}
                      </p>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
