
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { apiClient } from "../api/client";
import StatusBadge from "../components/StatusBadge";

function ComplaintLocationMap({ lat, lng, address }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const latitude = Number(lat);
    const longitude = Number(lng);

    if (
      !containerRef.current ||
      lat == null ||
      lng == null ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      return;
    }

    const map = L.map(containerRef.current).setView(
      [latitude, longitude],
      15
    );

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    L.marker([latitude, longitude])
      .addTo(map)
      .bindPopup(address || `${latitude}, ${longitude}`);

    const timer = window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
    };
  }, [lat, lng, address]);

  if (
    lat == null ||
    lng == null ||
    !Number.isFinite(Number(lat)) ||
    !Number.isFinite(Number(lng))
  ) {
    return (
      <div className="flex min-h-28 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
        Location coordinates are not available for this complaint.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-52 w-full rounded-xl border border-slate-200 bg-slate-100"
    />
  );
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function getError(err, fallback) {
  const detail = err.response?.data?.detail;

  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || "Invalid input").join(", ");
  }

  return err.response?.data?.message || err.message || fallback;
}

function SectionHeading({ eyebrow, title, description }) {
  return (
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
          <p className="mt-1 text-[11px] text-slate-400">{note}</p>
        </div>
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
          style={{ backgroundColor: `${color}15`, color }}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function FieldLabel({ children }) {
  return (
    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
      {children}
    </label>
  );
}

export default function DepartmentDashboardPage({ departmentSession }) {
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [noticeMsg, setNoticeMsg] = useState("");

  const [idQuery, setIdQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");

  const [selectedId, setSelectedId] = useState(null);
  const [nextStatus, setNextStatus] = useState("In Progress");
  const [remarks, setRemarks] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    try {
      const [complaintsData, statsData] = await Promise.all([
        apiClient.departmentGetComplaints(),
        apiClient.departmentGetStats(),
      ]);

      setRows(Array.isArray(complaintsData) ? complaintsData : []);
      setStats(statsData || null);
    } catch (err) {
      setErrorMsg(getError(err, "Could not load department dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const selectedItem =
    rows.find((item) => item.complaint_id === selectedId) || null;

  const loadHistory = async (complaintId) => {
    setHistoryLoading(true);
    setHistory([]);

    try {
      const data = await apiClient.departmentGetComplaintHistory(complaintId);
      setHistory(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(getError(err, "Could not load complaint history."));
    } finally {
      setHistoryLoading(false);
    }
  };

  const selectComplaint = (item) => {
    setSelectedId(item.complaint_id);
    setNoticeMsg("");
    setErrorMsg("");
    setRemarks("");

    if (item.status === "Submitted" || item.status === "Assigned") {
      setNextStatus("In Progress");
    } else if (item.status === "In Progress") {
      setNextStatus("Resolved");
    } else {
      setNextStatus(item.status);
    }

    loadHistory(item.complaint_id);
  };

  const closeDetails = () => {
    setSelectedId(null);
    setHistory([]);
    setRemarks("");
    setErrorMsg("");
    setNoticeMsg("");
  };

  useEffect(() => {
    if (!selectedId) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeDetails();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedId]);

  const counts = useMemo(
    () => ({
      total: stats?.total ?? rows.length,
      pending:
        stats?.pending ??
        rows.filter((r) => ["Submitted", "Assigned"].includes(r.status)).length,
      inProgress:
        stats?.in_progress ??
        rows.filter((r) => r.status === "In Progress").length,
      resolved:
        stats?.resolved ??
        rows.filter((r) => r.status === "Resolved").length,
      rejected:
        stats?.rejected ??
        rows.filter((r) => r.status === "Rejected").length,
    }),
    [stats, rows]
  );

  const filteredRows = useMemo(() => {
    return rows.filter((item) => {
      const id = item.complaint_id || "";

      if (
        idQuery.trim() &&
        !id.toLowerCase().includes(idQuery.trim().toLowerCase())
      ) {
        return false;
      }

      if (statusFilter !== "All" && item.status !== statusFilter) {
        return false;
      }

      if (priorityFilter !== "All" && item.priority !== priorityFilter) {
        return false;
      }

      if (
        dateFilter &&
        !String(item.created_at || "").startsWith(dateFilter)
      ) {
        return false;
      }

      return true;
    });
  }, [rows, idQuery, statusFilter, priorityFilter, dateFilter]);

  const handleStatusSave = async (event) => {
    event.preventDefault();
    if (!selectedItem) return;

    if (
      ["Resolved", "Rejected"].includes(nextStatus) &&
      !remarks.trim()
    ) {
      setErrorMsg(
        nextStatus === "Resolved"
          ? "Please enter resolution remarks."
          : "Please enter a rejection reason."
      );
      return;
    }

    setSaving(true);
    setErrorMsg("");
    setNoticeMsg("");

    try {
      await apiClient.departmentUpdateStatus(selectedItem.complaint_id, {
        status: nextStatus,
        remarks: remarks.trim() || undefined,
      });

      setNoticeMsg(
        `Complaint ${selectedItem.complaint_id} updated to ${nextStatus}.`
      );

      await loadDashboard();
      await loadHistory(selectedItem.complaint_id);
      setRemarks("");
    } catch (err) {
      setErrorMsg(getError(err, "Failed to update complaint status."));
    } finally {
      setSaving(false);
    }
  };

  const departmentName =
    departmentSession?.department ||
    selectedItem?.department ||
    "Department Dashboard";

  const overviewCards = [
    {
      label: "Total Assigned",
      value: counts.total,
      note: "Complaints allocated",
      color: "#174F83",
      icon: "▤",
    },
    {
      label: "Pending",
      value: counts.pending,
      note: "Awaiting action",
      color: "#D69A35",
      icon: "◷",
    },
    {
      label: "In Progress",
      value: counts.inProgress,
      note: "Currently being handled",
      color: "#3984B9",
      icon: "↗",
    },
    {
      label: "Resolved",
      value: counts.resolved,
      note: "Successfully completed",
      color: "#27966D",
      icon: "✓",
    },
    {
      label: "Rejected",
      value: counts.rejected,
      note: "Not accepted",
      color: "#D87568",
      icon: "×",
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
            Department Console
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {departmentName}
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-5 text-blue-100 sm:text-sm">
            Manage assigned grievances, inspect complaint locations, review
            status history and update complaint progress.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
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

      {noticeMsg && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <span className="font-bold">✓</span>
          <span>{noticeMsg}</span>
        </div>
      )}

      <section className="space-y-4">
        <SectionHeading
          eyebrow="At a glance"
          title="Department Overview"
          description="A snapshot of complaints assigned to your department."
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {overviewCards.map((card) => (
            <StatCard key={card.label} {...card} loading={loading} />
          ))}
        </div>
      </section>

      <section id="complaints" className="space-y-4">
        <SectionHeading
          eyebrow="Assigned complaint records"
          title="Complaint Register"
          description="Search and filter complaints assigned to your department."
        />

        <form
          onSubmit={(event) => event.preventDefault()}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-800">
              Search and filters
            </h3>
            <button
              type="button"
              onClick={() => {
                setIdQuery("");
                setStatusFilter("All");
                setPriorityFilter("All");
                setDateFilter("");
              }}
              className="text-xs font-semibold text-[#174F83] hover:underline"
            >
              Clear filters
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <FieldLabel>Complaint ID</FieldLabel>
              <input
                type="text"
                value={idQuery}
                onChange={(event) => setIdQuery(event.target.value)}
                placeholder="Search complaint ID"
                className={inputClass}
              />
            </div>

            <div>
              <FieldLabel>Status</FieldLabel>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className={inputClass}
              >
                <option value="All">All statuses</option>
                <option value="Submitted">Submitted</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
                <option value="Rejected">Rejected</option>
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
                <option value="High">High</option>
                <option value="Normal">Normal</option>
              </select>
            </div>

            <div>
              <FieldLabel>Submission date</FieldLabel>
              <input
                type="date"
                value={dateFilter}
                onChange={(event) => setDateFilter(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </form>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Assigned Complaints
              </h3>
              <p className="mt-1 text-[11px] text-slate-500">
                {loading
                  ? "Loading records..."
                  : `${filteredRows.length} records displayed`}
              </p>
            </div>
            <span className="rounded-full bg-[#174F83]/10 px-3 py-1 text-[10px] font-semibold text-[#174F83]">
              Department view
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">Complaint ID</th>
                  <th className="px-4 py-3.5 font-semibold">Category</th>
                  <th className="px-4 py-3.5 font-semibold">Priority</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-4 py-3.5 text-right font-semibold">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-12 text-center text-xs text-slate-500"
                    >
                      <span className="inline-flex items-center gap-2">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-[#174F83]" />
                        Loading assigned complaints...
                      </span>
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center">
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
                      className={`transition hover:bg-slate-50 ${
                        selectedId === item.complaint_id ? "bg-blue-50/60" : ""
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-4 font-mono text-xs font-semibold text-[#174F83]">
                        {item.complaint_id}
                      </td>
                      <td className="max-w-48 px-4 py-4 text-xs font-medium text-slate-800">
                        {item.predicted_category || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <StatusBadge value={item.priority || "Normal"} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <StatusBadge value={item.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => selectComplaint(item)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            selectedId === item.complaint_id
                              ? "border-[#174F83] bg-[#174F83] text-white"
                              : "border-[#174F83]/20 text-[#174F83] hover:bg-[#174F83] hover:text-white"
                          }`}
                        >
                          {selectedId === item.complaint_id
                            ? "Selected"
                            : "Inspect"}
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

      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDetails();
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="department-complaint-title"
            className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-slate-50 shadow-2xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#174F83]">
                  Complaint workspace
                </p>
                <h2
                  id="department-complaint-title"
                  className="mt-1 text-lg font-bold text-slate-900"
                >
                  Complaint Details & Action
                </h2>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  {selectedItem.complaint_id}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDetails}
                aria-label="Close complaint details"
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Close ✕
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
                >
                  {errorMsg}
                </div>
              )}

              {noticeMsg && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"
                >
                  {noticeMsg}
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#174F83]">
                      Complaint record
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Submitted: {formatDate(selectedItem.created_at)}
                    </p>
                  </div>
                  <StatusBadge value={selectedItem.status} />
                </div>

                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Original complaint
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {selectedItem.complaint_text}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Language
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-800">
                      {selectedItem.language || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Priority
                    </p>
                    <div className="mt-1">
                      <StatusBadge value={selectedItem.priority || "Normal"} />
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Category
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-800">
                      {selectedItem.predicted_category || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Department
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-800">
                      {selectedItem.department || "—"}
                    </p>
                  </div>

                  {selectedItem.model_score != null && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Model score
                      </p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {(Number(selectedItem.model_score) * 100).toFixed(1)}%
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-900">
                    Complaint Location
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Location provided with the complaint.
                  </p>
                </div>

                <p className="mb-3 text-xs leading-5 text-slate-600">
                  {selectedItem.address || "Address not provided"}
                </p>

                <ComplaintLocationMap
                  lat={selectedItem.latitude}
                  lng={selectedItem.longitude}
                  address={selectedItem.address}
                />

                {selectedItem.latitude != null &&
                  selectedItem.longitude != null && (
                    <p className="mt-3 font-mono text-[10px] text-slate-400">
                      Latitude: {selectedItem.latitude} · Longitude:{" "}
                      {selectedItem.longitude}
                    </p>
                  )}
              </div>

              <form
                onSubmit={handleStatusSave}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="mb-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#174F83]">
                    Department action
                  </p>
                  <h3 className="mt-1 text-base font-bold text-slate-900">
                    Update Complaint Status
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Record the progress or final outcome of this complaint.
                  </p>
                </div>

                {["Resolved", "Rejected"].includes(selectedItem.status) ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-800">
                      This complaint has reached a final status.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      No further status updates are available from this
                      department panel.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <FieldLabel>New status</FieldLabel>
                      <select
                        value={nextStatus}
                        onChange={(event) => setNextStatus(event.target.value)}
                        className={inputClass}
                      >
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>

                    {["Resolved", "Rejected"].includes(nextStatus) && (
                      <div>
                        <FieldLabel>
                          {nextStatus === "Resolved"
                            ? "Resolution Remarks"
                            : "Rejection Reason"}
                        </FieldLabel>
                        <textarea
                          rows={4}
                          value={remarks}
                          onChange={(event) => setRemarks(event.target.value)}
                          required
                          placeholder={
                            nextStatus === "Resolved"
                              ? "Describe the action taken to resolve the complaint..."
                              : "Explain why this complaint is being rejected..."
                          }
                          className={`${inputClass} resize-y`}
                        />
                        <p className="mt-1.5 text-[10px] text-slate-400">
                          Required when setting a final status.
                        </p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full rounded-lg bg-[#174F83] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#103F6B] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving ? "Saving update..." : "Save Status Update"}
                    </button>
                  </div>
                )}
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#174F83]">
                    Complaint activity
                  </p>
                  <h3 className="mt-1 text-base font-bold text-slate-900">
                    Status History
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Recorded changes to this complaint.
                  </p>
                </div>

                {historyLoading ? (
                  <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-[#174F83]" />
                    Loading status history...
                  </div>
                ) : history.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                    <p className="text-xs font-medium text-slate-600">
                      No status history available.
                    </p>
                  </div>
                ) : (
                  <ol className="relative space-y-4 border-l border-slate-200 pl-4">
                    {history.map((entry, index) => (
                      <li
                        key={`${entry.created_at}-${index}`}
                        className="relative"
                      >
                        <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#3984B9] ring-1 ring-[#3984B9]/30" />
                        <div className="rounded-xl bg-slate-50 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {entry.previous_status || "Created"} →{" "}
                              {entry.new_status}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {formatDate(entry.created_at)}
                            </span>
                          </div>
                          {entry.remarks && (
                            <p className="mt-2 text-xs leading-5 text-slate-600">
                              {entry.remarks}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
