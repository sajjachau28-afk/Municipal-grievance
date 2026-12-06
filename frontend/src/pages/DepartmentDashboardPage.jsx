import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { apiClient } from "../api/client";
import StatusBadge from "../components/StatusBadge";

function ComplaintLocationMap({ lat, lng, address }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || lat == null || lng == null) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }
    try {
      const map = L.map(containerRef.current).setView([lat, lng], 15);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);
      L.marker([lat, lng]).addTo(map).bindPopup(address || `${lat}, ${lng}`);
      mapRef.current = map;
    } catch {
      // fallback handled below
    }
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [lat, lng, address]);

  if (lat == null || lng == null) {
    return (
      <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
        Coordinates not available for this complaint.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-48 w-full rounded-xl border border-slate-300 bg-slate-100"
    />
  );
}

export default function DepartmentDashboardPage({ departmentSession }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [noticeMsg, setNoticeMsg] = useState("");

  const [idQuery, setIdQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");

  const [selectedId, setSelectedId] = useState(null);
  const [nextStatus, setNextStatus] = useState("In Progress");
  const [resolutionRemarks, setResolutionRemarks] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [saving, setSaving] = useState(false);

  const loadAssigned = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const data = await apiClient.departmentGetComplaints();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message ||
          err.message ||
          "Could not load assigned complaints."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssigned();
  }, [departmentSession?.department]);

  const selectedItem = rows.find((r) => r.id === selectedId) || null;

  const selectComplaint = (item) => {
    setSelectedId(item.id);
    setNoticeMsg("");
    setErrorMsg("");
    const allowedInitial = ["In Progress", "Resolved", "Rejected"].includes(item.status)
      ? item.status
      : "In Progress";
    setNextStatus(allowedInitial);
    setResolutionRemarks(item.internal?.resolutionRemarks || "");
    setRejectionReason(item.internal?.rejectionReason || "");
  };

  const counts = useMemo(() => {
    return {
      total: rows.length,
      pending: rows.filter((r) => r.status === "Submitted" || r.status === "Assigned").length,
      inProgress: rows.filter((r) => r.status === "In Progress").length,
      resolved: rows.filter((r) => r.status === "Resolved").length,
      rejected: rows.filter((r) => r.status === "Rejected").length,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (
        idQuery.trim() &&
        !r.id.toLowerCase().includes(idQuery.trim().toLowerCase())
      ) {
        return false;
      }
      if (statusFilter !== "All" && r.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== "All" && r.internal?.priority !== priorityFilter) {
        return false;
      }
      if (dateFilter && !String(r.createdAt || "").includes(dateFilter)) {
        return false;
      }
      return true;
    });
  }, [rows, idQuery, statusFilter, priorityFilter, dateFilter]);

  const handleStatusSave = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    setSaving(true);
    setErrorMsg("");
    setNoticeMsg("");
    try {
      const updated = await apiClient.departmentUpdateStatus(selectedItem.id, {
        status: nextStatus,
        resolutionRemarks,
        rejectionReason,
      });
      setRows((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setNoticeMsg(`Complaint ${updated.id} updated to ${updated.status}.`);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || err.message || "Failed to update complaint status."
      );
    } finally {
      setSaving(false);
    }
  };

  const formatAddress = (loc) =>
    loc?.fallbackAddress || loc?.address || `${loc?.lat ?? ""}, ${loc?.lng ?? ""}`;

  return (
    <div className="space-y-8">
      <div>
        <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81] bg-[#0F4C81]/10 px-2.5 py-0.5 rounded-full">
          Department Console
        </span>
        <h1 className="text-2xl font-bold text-slate-900 mt-1.5">
          {departmentSession?.department || "Department Dashboard"}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          View assigned complaints, inspect locations, track status history, and update progress.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800 font-medium">
          {errorMsg}
        </div>
      )}

      {noticeMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-medium">
          {noticeMsg}
        </div>
      )}

      {/* 1. Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        {[
          { label: "Total Assigned", value: counts.total },
          { label: "Pending", value: counts.pending },
          { label: "In Progress", value: counts.inProgress },
          { label: "Resolved", value: counts.resolved },
          { label: "Rejected", value: counts.rejected },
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

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
        <input
          type="text"
          value={idQuery}
          onChange={(e) => setIdQuery(e.target.value)}
          placeholder="Search by Complaint ID"
          className="font-mono border border-slate-300 rounded-lg px-3 py-2 text-xs"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
        >
          <option value="All">Status: All</option>
          <option value="Submitted">Submitted</option>
          <option value="Assigned">Assigned</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
          <option value="Rejected">Rejected</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white"
        >
          <option value="All">Priority: All</option>
          <option value="High">High</option>
          <option value="Normal">Normal</option>
        </select>
        <input
          type="text"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          placeholder="Filter by date (e.g. 2026-12-01)"
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
        />
      </div>

      {/* 2. Assigned Complaints + 3/4/5. Details, Status Update & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl overflow-x-auto shadow-2xs">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-3.5">ID</th>
                <th className="py-3 px-3.5">Complaint & Category</th>
                <th className="py-3 px-3.5">Lang / Priority</th>
                <th className="py-3 px-3.5">Location & Date</th>
                <th className="py-3 px-3.5">Status</th>
                <th className="py-3 px-3.5 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-6 px-3.5 text-center text-slate-500">
                    Loading assigned complaints...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 px-3.5 text-center text-slate-500">
                    No assigned complaints match your filters.
                  </td>
                </tr>
              ) : (
                filteredRows.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3.5 font-mono text-xs font-semibold whitespace-nowrap">
                      {item.id}
                    </td>
                    <td className="py-3 px-3.5 max-w-xs">
                      <div className="font-medium text-slate-900 line-clamp-1">
                        {item.text}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.internal?.predictedCategory}
                      </div>
                    </td>
                    <td className="py-3 px-3.5 text-xs whitespace-nowrap">
                      <div className="text-slate-700 font-medium">{item.language}</div>
                      <div className="mt-1">
                        <StatusBadge value={item.internal?.priority || "Normal"} />
                      </div>
                    </td>
                    <td className="py-3 px-3.5 text-xs">
                      <div className="text-slate-800 max-w-[160px] truncate">
                        {formatAddress(item.location)}
                      </div>
                      <div className="text-slate-500">{item.createdAt}</div>
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <StatusBadge value={item.status} />
                    </td>
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => selectComplaint(item)}
                        className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5">
          {selectedItem ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5 text-sm">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <span className="font-mono font-bold text-slate-900">{selectedItem.id}</span>
                  <p className="text-xs text-slate-500">Submitted: {selectedItem.createdAt}</p>
                </div>
                <StatusBadge value={selectedItem.status} />
              </div>

              {/* Complaint Details */}
              <div className="space-y-2 text-xs bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
                <div className="font-semibold text-slate-900">Full Description</div>
                <p className="text-slate-800 leading-relaxed">{selectedItem.text}</p>
                {selectedItem.internal?.translatedText &&
                  selectedItem.language !== "English" && (
                    <div className="pt-2 border-t border-slate-200/80">
                      <span className="font-semibold text-[#0F4C81]">English Translation: </span>
                      <span className="text-slate-800">
                        {selectedItem.internal.translatedText}
                      </span>
                    </div>
                  )}
                <div className="pt-2 border-t border-slate-200/80 grid grid-cols-2 gap-2 text-slate-700">
                  <div>
                    <span className="text-slate-500">Category: </span>
                    <strong>{selectedItem.internal?.predictedCategory}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Priority: </span>
                    <strong>{selectedItem.internal?.priority}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500">Address: </span>
                    <span>{formatAddress(selectedItem.location)}</span>
                  </div>
                  <div className="col-span-2 font-mono text-slate-500">
                    Lat: {selectedItem.location?.lat}, Lng: {selectedItem.location?.lng}
                  </div>
                </div>
              </div>

              <ComplaintLocationMap
                lat={selectedItem.location?.lat}
                lng={selectedItem.location?.lng}
                address={formatAddress(selectedItem.location)}
              />

              {/* Update Status Form (Category & Department cannot be altered by dept staff) */}
              <form onSubmit={handleStatusSave} className="space-y-3.5 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Update Complaint Status
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white text-sm"
                  >
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                {nextStatus === "Resolved" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Resolution Remarks
                    </label>
                    <textarea
                      rows={2}
                      value={resolutionRemarks}
                      onChange={(e) => setResolutionRemarks(e.target.value)}
                      placeholder="Describe the action taken to resolve this complaint..."
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                )}

                {nextStatus === "Rejected" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Rejection Reason
                    </label>
                    <textarea
                      rows={2}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Explain why this complaint is being rejected..."
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0F4C81] text-white text-sm font-semibold hover:bg-[#0B3A63] disabled:opacity-50 shadow-xs transition-colors cursor-pointer"
                >
                  {saving ? "Saving Update..." : "Save Status Update"}
                </button>
              </form>

              {/* Status History */}
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Status History
                </h2>
                <ul className="space-y-2 text-xs">
                  {(selectedItem.history || []).map((entry, idx) => (
                    <li
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{entry.stage}</span>
                        <span className="text-slate-500">{entry.timestamp}</span>
                      </div>
                      {entry.note && <p className="text-slate-600 mt-0.5">{entry.note}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200/90 rounded-xl p-6 text-sm text-slate-600 shadow-2xs">
              Select <strong>Inspect</strong> on an assigned complaint to view details, map location, status history, and update status.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}