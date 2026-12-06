
import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { apiClient } from "../api/client";
import StatusBadge from "../components/StatusBadge";

const COMPLAINT_STAGES = [
  "Submitted",
  "Assigned",
  "In Progress",
  "Resolved",
  "Rejected",
];

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString();
}

function StageTimeline({ currentStatus }) {
  // Rejected is a separate outcome, not a stage before resolution.
  const reachedStages =
    currentStatus === "Rejected"
      ? ["Submitted", "Rejected"]
      : COMPLAINT_STAGES.slice(
          0,
          Math.max(1, COMPLAINT_STAGES.indexOf(currentStatus) + 1)
        );

  return (
    <ol className="border-l-2 border-slate-200 ml-2.5 space-y-4">
      {reachedStages.map((stage, index) => {
        const isCurrent = index === reachedStages.length - 1;

        return (
          <li key={stage} className="ml-4 relative">
            <span
              className={`w-2.5 h-2.5 rounded-full -left-[22px] top-1.5 absolute border-2 border-white ${
                isCurrent ? "bg-[#0F4C81]" : "bg-slate-400"
              }`}
            />
            <span
              className={`text-sm font-semibold ${
                isCurrent ? "text-[#0F4C81]" : "text-slate-900"
              }`}
            >
              {stage}
            </span>
            {stage === "Submitted" && (
              <p className="text-xs text-slate-500 mt-0.5">
                Your complaint was registered.
              </p>
            )}
            {isCurrent && stage !== "Submitted" && (
              <p className="text-xs text-slate-500 mt-0.5">
                Current complaint status.
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function MyComplaintsPage({ session }) {
  const { id } = useParams();

  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!session) return;

    let active = true;

    const loadComplaints = async () => {
      setLoading(true);
      setErrorMsg("");

      try {
        const list = await apiClient.getMyComplaints();

        if (!active) return;

        const safeList = Array.isArray(list) ? list : [];
        setItems(safeList);

        if (id) {
          const detail = await apiClient.getMyComplaintById(id);
          if (active) setSelected(detail);
        } else {
          setSelected(safeList[0] || null);
        }
      } catch (err) {
        if (active) {
          setSelected(null);
          setErrorMsg(
            err.response?.data?.detail ||
              err.response?.data?.message ||
              err.message ||
              "Unable to load complaints."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadComplaints();

    return () => {
      active = false;
    };
  }, [session, id]);

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  const formatLocation = (complaint) => {
    if (!complaint) return "Location unavailable";

    return complaint.address || "Location unavailable";
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81] bg-[#0F4C81]/10 px-2.5 py-0.5 rounded-full">
          Citizen Tracking
        </span>

        <h1 className="text-2xl font-bold text-slate-900 mt-1.5">
          My Complaints
        </h1>

        <p className="text-sm text-slate-600 mt-1">
          Showing complaints linked to{" "}
          <span className="font-medium text-slate-900">
            {session.email || session.mobile || session.name}
          </span>
          .
        </p>
      </div>

      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
          Loading your complaints...
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-800 font-medium">
          {errorMsg}
        </div>
      )}

      {!loading && !errorMsg && items.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
          No complaints have been submitted under this verified account yet.{" "}
          <Link
            to="/submit"
            className="text-[#0F4C81] font-semibold hover:underline"
          >
            Submit a complaint
          </Link>
          .
        </div>
      )}

      {!loading && !errorMsg && items.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            {items.map((complaint) => {
              const complaintId = complaint.complaint_id;
              const activeCard =
                selected?.complaint_id === complaintId;

              return (
                <Link
                  key={complaintId}
                  to={`/complaints/${complaintId}`}
                  className={`block bg-white border rounded-xl p-4 shadow-2xs transition-all ${
                    activeCard
                      ? "border-[#0F4C81] ring-2 ring-[#0F4C81]/10"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {complaintId}
                    </span>
                    <StatusBadge value={complaint.status} />
                  </div>

                  <p className="text-xs text-slate-500 mt-1">
                    {formatDate(complaint.created_at)}
                  </p>

                  <p className="text-sm text-slate-800 line-clamp-2 mt-2">
                    {complaint.complaint_text}
                  </p>

                  <p className="text-xs text-slate-500 mt-2 truncate">
                    {formatLocation(complaint)}
                  </p>
                </Link>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            {selected ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200">
                  <div>
                    <span className="font-mono text-base font-bold text-slate-900">
                      {selected.complaint_id}
                    </span>

                    <p className="text-xs text-slate-500 mt-0.5">
                      Submitted: {formatDate(selected.created_at)}
                    </p>
                  </div>

                  <StatusBadge value={selected.status} />
                </div>

                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Complaint Details
                  </h2>

                  <p className="text-sm text-slate-900 mt-1.5 leading-relaxed">
                    {selected.complaint_text}
                  </p>

                  <p className="text-xs text-slate-500 mt-2">
                    Language: {selected.language}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl text-xs space-y-1">
                  <div className="font-semibold text-slate-900">
                    Selected Location
                  </div>

                  <div className="text-slate-700">
                    {formatLocation(selected)}
                  </div>

                  {selected.latitude != null &&
                    selected.longitude != null && (
                      <div className="font-mono text-slate-500">
                        {selected.latitude}, {selected.longitude}
                      </div>
                    )}
                </div>

                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                    Status Timeline
                  </h2>

                  <StageTimeline currentStatus={selected.status} />

                  <p className="text-xs text-slate-500 mt-3">
                    This view shows your submitted and current status.
                    Detailed status history is not currently available through
                    the citizen API.
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
                Select a complaint to inspect its details and status.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
