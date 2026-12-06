import { Link } from "react-router-dom";

export default function CitizenHomePage({ session }) {
  const steps = [
    {
      num: "01",
      title: "Verify Identity via OTP",
      desc: "Authenticate securely using your email address or 10-digit Indian mobile number so every update stays linked to you.",
    },
    {
      num: "02",
      title: "Write & Pin Exact Location",
      desc: "Describe the issue naturally in English, Hindi, or Hinglish and place the marker directly on the interactive city map.",
    },
    {
      num: "03",
      title: "Track Real-Time Milestones",
      desc: "Receive a unique complaint ID, monitor progress stages under My Complaints, and get confirmed SMS/Email updates.",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-[#0F4C81] via-[#0D416E] to-[#082C4C] text-white rounded-2xl p-7 sm:p-10 shadow-sm border border-[#0B3A63]">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-blue-100 border border-white/15">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Official Citizen Grievance Redressal Service
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
            Report civic issues in your language. Track every step to resolution.
          </h1>
          <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-2xl">
            NagarSetu connects residents directly with municipal departments. Submit complaints in
            English, Hindi, or Hinglish with pinpoint map coordinates and transparent tracking.
          </p>

          <div className="flex flex-wrap gap-3 pt-3">
            <Link
              to={session ? "/submit" : "/login"}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#0F4C81] text-sm font-semibold hover:bg-blue-50 shadow-xs transition-colors"
            >
              <span>{session ? "Submit New Complaint" : "Verify Contact & Submit"}</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
            <Link
              to={session ? "/complaints" : "/login"}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/10 text-white border border-white/20 text-sm font-medium hover:bg-white/15 transition-colors"
            >
              Track My Complaints
            </Link>
          </div>
        </div>
      </section>

      {/* Workflow Cards */}
      <section className="space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          How the Portal Works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {steps.map((step) => (
            <div
              key={step.num}
              className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-2xs hover:border-slate-300 transition-colors"
            >
              <span className="inline-block font-mono text-xs font-semibold text-[#0F4C81] bg-[#0F4C81]/10 px-2.5 py-1 rounded-md">
                STEP {step.num}
              </span>
              <h3 className="text-base font-semibold text-slate-900 mt-3">{step.title}</h3>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Account Status Card */}
      <section className="bg-white border border-slate-200/90 rounded-xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Citizen Session & Privacy</h2>
            {session ? (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                Verified
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                Verification Required
              </span>
            )}
          </div>
          {session ? (
            <p className="text-xs sm:text-sm text-slate-600">
              Signed in as <span className="font-mono font-medium text-slate-900">{session.contact}</span>{" "}
              (verified {session.verifiedAt}). Only complaints registered under your verified contact are accessible.
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-slate-600">
              Complete quick OTP verification via email or Indian mobile number before filing or tracking complaints.
            </p>
          )}
        </div>
        {!session && (
          <Link
            to="/login"
            className="shrink-0 px-4 py-2 rounded-lg bg-[#0F4C81] text-white text-xs font-semibold hover:bg-[#0B3A63] transition-colors text-center"
          >
            Login / Verify OTP
          </Link>
        )}
      </section>
    </div>
  );
}