
import { Link } from "react-router-dom";

export default function CitizenHomePage({ session }) {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl border border-[#0B3A63] bg-gradient-to-br from-[#0F4C81] via-[#0D416E] to-[#082C4C] px-6 py-10 text-white shadow-sm sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-32 right-24 h-72 w-72 rounded-full border-[35px] border-white/5" />

        <div className="relative max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-100">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Your voice matters. Your city matters.
          </span>

          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            A better city starts with
            <span className="block text-blue-200">being heard.</span>
          </h1>

          <p className="max-w-2xl text-sm leading-7 text-blue-100 sm:text-base">
            Noticed a pothole, overflowing garbage, water shortage or a
            broken streetlight? Report the issue to your municipal department.
            Your complaint can help make your neighbourhood cleaner, safer
            and better for everyone.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={session ? "/submit" : "/login"}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#0F4C81] shadow-sm transition hover:bg-blue-50"
            >
              Submit a Complaint
              <span aria-hidden="true">→</span>
            </Link>

            <Link
              to={session ? "/complaints" : "/login"}
              className="inline-flex items-center rounded-lg border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              Track My Complaints
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-[1.3fr_0.7fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0F4C81]">
            Make a difference locally
          </p>

          <h2 className="mt-3 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Don't let civic issues go unnoticed.
          </h2>

          <p className="mt-3 text-sm leading-7 text-slate-600">
            Use NagarSetu to bring local problems to the attention of the
            relevant municipal team. You can describe an issue in English,
            Hindi or Hinglish and provide its location so the concerned team
            can understand where help is needed.
          </p>

          <Link
            to={session ? "/submit" : "/login"}
            className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#0F4C81] hover:text-[#0B3A63]"
          >
            Report an issue in your area
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-[#EAF2FA] p-6 sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#0F4C81] shadow-sm">
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>

          <h2 className="mt-4 text-lg font-bold text-slate-900">
            Your complaint. Your account.
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Sign in to submit complaints and follow their progress. Your
            complaint records are associated with your verified account.
          </p>

          {!session && (
            <Link
              to="/login"
              className="mt-5 inline-flex rounded-lg bg-[#0F4C81] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0B3A63]"
            >
              Login / Verify OTP
            </Link>
          )}
        </div>
      </section>

      {session && (
        <section className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-900">
              Welcome back{session.name ? `, ${session.name}` : ""}!
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              You are signed in and can submit a new complaint or check the
              progress of your existing complaints.
            </p>
          </div>

          <Link
            to="/complaints"
            className="shrink-0 text-sm font-semibold text-emerald-800 hover:text-emerald-950"
          >
            View my complaints →
          </Link>
        </section>
      )}
    </div>
  );
}
