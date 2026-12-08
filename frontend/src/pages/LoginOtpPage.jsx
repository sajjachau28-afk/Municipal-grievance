
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_MOBILE_REGEX = /^(?:\+91)?[6-9]\d{9}$/;

function maskContact(contact, method) {
  if (!contact) return "";

  if (method === "email") {
    const [user, domain] = contact.split("@");
    return domain
      ? `${user.slice(0, 2)}${"•".repeat(Math.max(3, user.length - 2))}@${domain}`
      : contact;
  }

  const digits = contact.replace("+91", "");
  return `+91 ${digits.slice(0, 2)}••••${digits.slice(-4)}`;
}

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;
  const message = error.response?.data?.message;

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return detail || message || error.message || "Something went wrong.";
}

export default function LoginOtpPage({ onSessionChange }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isAdminLogin = location.pathname === "/staff-console/login";
  const isDepartmentLogin =
    location.pathname === "/department-console/login";

  const loginContent = isAdminLogin
    ? {
        badge: "Administrator Portal",
        title: "Administrator Login",
        subtitle: "Sign in to manage and monitor municipal grievances.",
      }
    : isDepartmentLogin
      ? {
          badge: "Department Portal",
          title: "Department Staff Login",
          subtitle:
            "Sign in to review and resolve complaints assigned to your department.",
        }
      : {
          badge: "Citizen Portal",
          title: "Citizen Login",
          subtitle:
            "Sign in to submit and track your municipal grievances.",
        };

  const [mode, setMode] = useState("login");
  const [method, setMethod] = useState("email");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [cooldown, setCooldown] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const inputRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = setInterval(() => {
      setCooldown((current) => Math.max(0, current - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldown]);

  const resetForm = () => {
    setName("");
    setContact("");
    setOtpSent(false);
    setRegistered(false);
    setDigits(["", "", "", "", "", ""]);
    setCooldown(0);
    setErrorMsg("");
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    resetForm();
  };

  const switchMethod = (nextMethod) => {
    setMethod(nextMethod);
    resetForm();
  };

  const normalizedContact = () => {
    const value = contact.trim();

    if (method === "email") return value.toLowerCase();

    const cleaned = value.replace(/\s/g, "");
    return cleaned.startsWith("+91") ? cleaned : `+91${cleaned}`;
  };

  const validateForm = () => {
    if (mode === "register" && !name.trim()) {
      return "Please enter your full name.";
    }

    if (mode === "register" && name.trim().length < 2) {
      return "Name must contain at least 2 characters.";
    }

    if (method === "email" && !EMAIL_REGEX.test(contact.trim())) {
      return "Enter a valid email address.";
    }

    if (
      method === "mobile" &&
      !INDIAN_MOBILE_REGEX.test(contact.trim())
    ) {
      return "Enter a valid 10-digit Indian mobile number starting with 6–9.";
    }

    return "";
  };

  const sendCode = async () => {
    setErrorMsg("");

    if (cooldown > 0 && otpSent) return;

    const validationError = validateForm();

    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);

    try {
      const finalContact = normalizedContact();

      if (mode === "register" && !registered) {
        await apiClient.registerCitizen({
          name: name.trim(),
          contact: finalContact,
        });

        setRegistered(true);
      }

      await apiClient.requestOtp({ contact: finalContact });

      setContact(finalContact);
      setOtpSent(true);
      setDigits(["", "", "", "", "", ""]);
      setCooldown(60);

      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } catch (error) {
      setErrorMsg(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDigitChange = (index, value) => {
    const clean = value.replace(/\D/g, "");

    if (!clean) {
      const updated = [...digits];
      updated[index] = "";
      setDigits(updated);
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split("");
      const updated = ["", "", "", "", "", ""];

      pasted.forEach((digit, idx) => {
        updated[idx] = digit;
      });

      setDigits(updated);
      inputRefs.current[Math.min(pasted.length, 5)]?.focus();
      return;
    }

    const updated = [...digits];
    updated[index] = clean;
    setDigits(updated);

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  
const handleVerify = async (event) => {
  event.preventDefault();
  setErrorMsg("");

  const code = digits.join("");

  if (code.length !== 6) {
    setErrorMsg("Enter all 6 digits of your verification code.");
    return;
  }

  setSubmitting(true);

  try {
    const response = await apiClient.verifyOtp({
      contact: contact.trim(),
      otp: code,
    });

    // Email verified, but admin has not activated the account yet.
    if (response.verified && !response.active) {
      setErrorMsg(
        response.message ||
          "Your email has been verified. Your account is awaiting admin activation."
      );
      setOtpSent(false);
      setDigits(["", "", "", "", "", ""]);
      setCooldown(0);
      return;
    }

    const user = response.user;

    // Guard against missing user data or an incomplete login response.
    if (!user || !user.role) {
      setErrorMsg(
        "Verification succeeded, but user information could not be loaded. Please try logging in again."
      );
      return;
    }

    // Prevent a user from entering a different portal using an account with the wrong role.
    if (isAdminLogin && user.role !== "admin") {
      setErrorMsg("This account does not have administrator access.");
      return;
    }

    if (isDepartmentLogin && user.role !== "department") {
      setErrorMsg("This account does not have department staff access.");
      return;
    }

    if (!isAdminLogin && !isDepartmentLogin && user.role !== "citizen") {
      setErrorMsg("Please use the correct portal for this account.");
      return;
    }

    onSessionChange(user);

    if (user.role === "admin") {
      navigate("/staff-console");
    } else if (user.role === "department") {
      navigate("/department-console");
    } else {
      navigate("/");
    }
  } catch (error) {
    setErrorMsg(getErrorMessage(error));
  } finally {
    setSubmitting(false);
  }
};


  const handleChangeContact = () => {
    setOtpSent(false);
    setDigits(["", "", "", "", "", ""]);
    setCooldown(0);
    setErrorMsg("");
  };

  return (
    <div className="mx-auto w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
      <div className="grid min-h-[540px] md:grid-cols-2">

        {/* Branding panel */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#082f55] via-[#0F4C81] to-[#17649b] p-8 text-white sm:p-10">
          <div className="absolute -right-24 -top-20 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute -right-10 -top-6 h-52 w-52 rounded-full border border-white/10" />
          <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-white/5" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-xl font-bold">
                N
              </div>

              <div>
                <p className="text-xl font-bold tracking-tight">
                  NagarSetu
                </p>
                <p className="text-[11px] tracking-widest text-blue-100">
                  CONNECT · REPORT · RESOLVE
                </p>
              </div>
            </div>

            <div className="mt-20 max-w-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
                Your city. Your voice.
              </p>

              <h2 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
                Together, let's build a better city.
              </h2>

              <p className="mt-5 text-sm leading-7 text-blue-100">
                Report municipal issues, follow complaint progress and stay
                connected with your local administration.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-12 border-t border-white/15 pt-5">
            <p className="text-xs text-blue-100">
              A smarter, more responsive municipal grievance system.
            </p>
          </div>
        </div>

        {/* Form panel */}
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
          <div className="mb-7">
            <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#0F4C81]">
              {loginContent.badge}
            </span>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              {otpSent
                ? "Verify your identity"
                : mode === "register"
                  ? "Create your account"
                  : loginContent.title}
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {otpSent
                ? `Enter the 6-digit code sent to ${maskContact(contact, method)}.`
                : mode === "register"
                  ? "Create an account to submit and track your municipal complaints."
                  : loginContent.subtitle}
            </p>
          </div>

          {!otpSent ? (
            <>
              {mode === "register" && (
                <div className="mb-5">
                  <label
                    htmlFor="citizen-name"
                    className="mb-2 block text-xs font-semibold text-slate-700"
                  >
                    Full name
                  </label>

                  <input
                    id="citizen-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#0F4C81] focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                </div>
              )}

              <div className="mb-5">
                <label className="mb-2 block text-xs font-semibold text-slate-700">
                  Sign in using
                </label>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                  {["email", "mobile"].map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => switchMethod(option)}
                      className={`rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                        method === option
                          ? "bg-white text-[#0F4C81] shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {option === "email" ? "Email address" : "Mobile number"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-5">
                <label
                  htmlFor="contact-input"
                  className="mb-2 block text-xs font-semibold text-slate-700"
                >
                  {method === "email"
                    ? "Email address"
                    : "Indian mobile number"}
                </label>

                <input
                  id="contact-input"
                  type={method === "email" ? "email" : "tel"}
                  value={contact}
                  onChange={(event) => setContact(event.target.value)}
                  placeholder={
                    method === "email"
                      ? "citizen@example.com"
                      : "+919876543210 or 9876543210"
                  }
                  autoComplete={method === "email" ? "email" : "tel"}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#0F4C81] focus:bg-white focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={sendCode}
                className="w-full rounded-xl bg-[#0F4C81] px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-900/10 transition hover:bg-[#0B3A63] disabled:opacity-50"
              >
                {submitting
                  ? "Please wait..."
                  : mode === "register"
                    ? "Create account & send OTP"
                    : "Send verification code"}
              </button>

              {!isAdminLogin && !isDepartmentLogin && (
                <p className="mt-6 text-center text-xs text-slate-500">
                  {mode === "login"
                    ? "New to NagarSetu?"
                    : "Already have an account?"}{" "}
                  <button
                    type="button"
                    onClick={() =>
                      switchMode(mode === "login" ? "register" : "login")
                    }
                    className="font-bold text-[#0F4C81] hover:underline"
                  >
                    {mode === "login"
                      ? "Create an account"
                      : "Sign in"}
                  </button>
                </p>
              )}
            </>
          ) : (
            <form onSubmit={handleVerify}>
              <div className="flex justify-between gap-2">
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => {
                      inputRefs.current[index] = element;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    aria-label={`OTP digit ${index + 1}`}
                    onChange={(event) =>
                      handleDigitChange(index, event.target.value)
                    }
                    onKeyDown={(event) => handleKeyDown(index, event)}
                    className="h-12 w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 text-center font-mono text-lg font-bold outline-none transition focus:border-[#0F4C81] focus:bg-white focus:ring-4 focus:ring-blue-100"
                  />
                ))}
              </div>

              <button
                type="submit"
                disabled={submitting || digits.join("").length !== 6}
                className="mt-6 w-full rounded-xl bg-[#0F4C81] px-4 py-3 text-sm font-semibold text-white shadow-md shadow-blue-900/10 transition hover:bg-[#0B3A63] disabled:opacity-50"
              >
                {submitting ? "Verifying..." : "Verify & continue"}
              </button>

              <div className="mt-5 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={handleChangeContact}
                  className="font-medium text-slate-500 hover:text-slate-900"
                >
                  Change contact
                </button>

                {cooldown > 0 ? (
                  <span className="text-slate-500">
                    Resend in {cooldown}s
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={sendCode}
                    className="font-semibold text-[#0F4C81] hover:underline"
                  >
                    Resend OTP
                  </button>
                )}
              </div>

              <p className="mt-5 rounded-xl bg-blue-50 p-3 text-xs leading-5 text-blue-800">
                Development mode: check the backend terminal for the OTP.
                Email/SMS delivery is not configured yet.
              </p>
            </form>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800"
            >
              {errorMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
