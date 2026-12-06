import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { apiClient } from "../api/client";
import LocationPickerMap from "../components/LocationPickerMap";

const HINGLISH_WORDS = new Set([
  "paani",
  "pani",
  "sadak",
  "gaddha",
  "kachra",
  "kuda",
  "bijli",
  "batti",
  "nali",
  "sewer",
  "pareshani",
  "samasya",
  "nahi",
  "nhi",
  "hai",
  "hain",
  "tha",
  "thi",
  "the",
  "bahut",
  "bohot",
  "kya",
  "aur",
  "mein",
  "me",
  "se",
  "ka",
  "ki",
  "ke",
  "ko",
  "par",
  "pe",
  "yahan",
  "wahan",
  "jahan",
  "abhi",
  "jaldi",
  "kripaya",
  "kripya",
  "bhai",
  "sahab",
  "ji",
  "wala",
  "wali",
  "wale",
  "raha",
  "rahi",
  "rahe",
  "ho",
  "hoga",
  "hogi",
  "kar",
  "karo",
  "karna",
  "dena",
  "dijiye",
  "dekho",
  "banao",
  "thik",
  "theek",
  "kharab",
  "band",
  "chalu",
]);

function detectComplaintLanguage(text = "") {
  const trimmed = text.trim();
  if (!trimmed) return "English";
  if (/[\u0900-\u097F]/.test(trimmed)) return "Hindi";

  const tokens = trimmed
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.some((word) => HINGLISH_WORDS.has(word))) {
    return "Hinglish";
  }

  return "English";
}

export default function SubmitComplaintPage({ session }) {
  const [text, setText] = useState("");
  const [location, setLocation] = useState({
    lat: 12.9716,
    lng: 77.5946,
    address: "",
    fallbackAddress: "",
    confirmed: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [receipt, setReceipt] = useState(null);

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (text.trim().length < 10) {
      setErrorMsg("Please enter at least 10 characters describing the municipal issue.");
      return;
    }
    const hasAddress = Boolean(location.address?.trim() || location.fallbackAddress?.trim());
    if (!location.confirmed && !hasAddress) {
      setErrorMsg("Please confirm the map location or enter a fallback address before submitting.");
      return;
    }

    const detectedLanguage = detectComplaintLanguage(text);

    setSubmitting(true);
    try {
      const res = await apiClient.submitComplaint({
        language: detectedLanguage,
        text: text.trim(),
        location: {
          lat: location.lat,
          lng: location.lng,
          address: location.address || "",
          fallbackAddress: location.fallbackAddress || "",
        },
      });
      setReceipt(res);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || "Could not submit complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    const displayLocation =
      receipt.location?.fallbackAddress ||
      receipt.location?.address ||
      `${receipt.location?.lat}, ${receipt.location?.lng}`;

    return (
      <div className="max-w-2xl mx-auto bg-white border border-slate-200/90 rounded-2xl p-7 sm:p-8 shadow-xs space-y-6">
        <div className="border-b border-slate-200 pb-4 flex items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Registration Confirmed
            </span>
            <h1 className="text-xl font-bold text-slate-900 mt-2">
              Your complaint has been registered.
            </h1>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl">
            <dt className="text-xs font-medium text-slate-500">Complaint ID</dt>
            <dd className="font-mono text-base font-bold text-[#0F4C81] mt-1">{receipt.id}</dd>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl">
            <dt className="text-xs font-medium text-slate-500">Submitted Date & Time</dt>
            <dd className="font-semibold text-slate-900 mt-1">{receipt.createdAt}</dd>
          </div>
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl sm:col-span-2">
            <dt className="text-xs font-medium text-slate-500">Selected Location</dt>
            <dd className="font-semibold text-slate-900 mt-1">{displayLocation}</dd>
            {receipt.location?.lat != null && receipt.location?.lng != null && (
              <dd className="font-mono text-xs text-slate-500 mt-1">
                {receipt.location.lat}, {receipt.location.lng}
              </dd>
            )}
          </div>
        </dl>

        {receipt.notification?.confirmed && (
          <p className="text-xs text-slate-700 bg-slate-100/80 border border-slate-200 rounded-xl p-3.5">
            Confirmation notification sent via {receipt.notification.channel} ({receipt.notification.timestamp}).
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              setText("");
            }}
            className="text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Submit Another Complaint
          </button>
          <Link
            to={`/complaints/${receipt.id}`}
            className="px-4 py-2.5 rounded-lg bg-[#0F4C81] text-white text-sm font-semibold hover:bg-[#0B3A63] shadow-xs transition-colors"
          >
            View in My Complaints &rarr;
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81] bg-[#0F4C81]/10 px-2.5 py-0.5 rounded-full">
          New Grievance
        </span>
        <h1 className="text-2xl font-bold text-slate-900 mt-1.5">Submit a Municipal Complaint</h1>
        <p className="text-sm text-slate-600 mt-1">
          Submitting as <span className="font-mono font-medium text-slate-900">{session.contact}</span>.
          Language is detected automatically from your text.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-xs space-y-6"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label htmlFor="complaint-text" className="block text-sm font-semibold text-slate-900">
              Complaint Details
            </label>
            <span className="text-[11px] font-medium text-[#0F4C81] bg-[#0F4C81]/10 px-2.5 py-0.5 rounded-full">
              Auto-detects English &bull; हिंदी &bull; Hinglish
            </span>
          </div>
          <textarea
            id="complaint-text"
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write in English, Hindi, or Hinglish—describe what happened and where..."
            className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white transition-all"
          />
        </div>

        <div>
          <span className="block text-sm font-semibold text-slate-900 mb-1.5">
            Complaint Location (Map)
          </span>
          <LocationPickerMap value={location} onChange={setLocation} />
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-medium">
            {errorMsg}
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-[#0F4C81] text-white text-sm font-semibold hover:bg-[#0B3A63] disabled:opacity-50 shadow-xs transition-colors cursor-pointer"
          >
            {submitting ? "Submitting Complaint..." : "Submit Complaint"}
          </button>
        </div>
      </form>
    </div>
  );
}