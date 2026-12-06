const STATUS_STYLES = {
  Submitted: "bg-slate-100 text-slate-700 border-slate-300 dot-slate-500",
  Assigned: "bg-blue-50 text-blue-800 border-blue-200 dot-blue-600",
  "In Progress": "bg-amber-50 text-amber-800 border-amber-200 dot-amber-500",
  Resolved: "bg-emerald-50 text-emerald-800 border-emerald-200 dot-emerald-600",
  Rejected: "bg-rose-50 text-rose-800 border-rose-200 dot-rose-600",
  High: "bg-rose-50 text-rose-800 border-rose-200 dot-rose-600",
  Normal: "bg-slate-100 text-slate-700 border-slate-200 dot-slate-500",
};

const DOT_COLORS = {
  Submitted: "bg-slate-500",
  Assigned: "bg-blue-600",
  "In Progress": "bg-amber-500",
  Resolved: "bg-emerald-600",
  Rejected: "bg-rose-600",
  High: "bg-rose-600",
  Normal: "bg-slate-400",
};

export default function StatusBadge({ value }) {
  const style = STATUS_STYLES[value] || STATUS_STYLES.Submitted;
  const dot = DOT_COLORS[value] || "bg-slate-500";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {value}
    </span>
  );
}