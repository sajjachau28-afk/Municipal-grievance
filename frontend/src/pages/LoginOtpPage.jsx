import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiClient } from "../api/client";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_MOBILE_REGEX = /^(?:\+91)?[6-9]\d{9}$/;

function maskContact(contact, method) {
  if (!contact) return "";
  if (method === "email") {
    const [user, domain] = contact.split("@");
    if (!domain) return contact;
    const visible = user.slice(0, 2);
    return `${visible}${"•".repeat(Math.max(3, user.length - 2))}@${domain}`;
  }
  const digits = contact.replace("+91", "");
  return `+91 ${digits.slice(0, 2)}••••${digits.slice(-4)}`;
}

export default function LoginOtpPage({ onSessionChange }) {
  const navigate = useNavigate();
  const [method, setMethod] = useState("email");
  const [channel, setChannel] = useState("Email");
  const [contact, setContact] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [cooldown, setCooldown] = useState(0);
  const [demoHint, setDemoHint] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const inputRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleMethodSwitch = (nextMethod) => {
    setMethod(nextMethod);
    setChannel(nextMethod === "email" ? "Email" : "SMS");
    setContact("");
    setOtpSent(false);
    setDigits(["", "", "", "", "", ""]);
    setDemoHint("");
    setErrorMsg("");
  };

  const validateContact = () => {
    const trimmed = contact.trim();
    if (method === "email") {
      if (!EMAIL_REGEX.test(trimmed)) {
        return "Enter a valid email address (for example, citizen@example.com).";
      }
      return "";
    }
    if (!INDIAN_MOBILE_REGEX.test(trimmed)) {
      return "Enter a valid 10-digit Indian mobile number (starting with 6–9, optional +91).";
    }
    return "";
  };

  const sendCode = async () => {
    setErrorMsg("");
    const validationError = validateContact();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const normalizedContact =
        method === "mobile" && !contact.trim().startsWith("+91")
          ? `+91${contact.trim()}`
          : contact.trim();

      const res = await apiClient.requestOtp({ channel, contact: normalizedContact });
      setContact(normalizedContact);
      setOtpSent(true);
      setDigits(["", "", "", "", "", ""]);
      setCooldown(30);
      setDemoHint(res.hintForDemo || "");
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || "Unable to send OTP.");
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
      pasted.forEach((ch, idx) => {
        updated[idx] = ch;
      });
      setDigits(updated);
      const nextFocus = Math.min(pasted.length, 5);
      inputRefs.current[nextFocus]?.focus();
      return;
    }

    const updated = [...digits];
    updated[index] = clean;
    setDigits(updated);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    const code = digits.join("");
    if (code.length !== 6) {
      setErrorMsg("Enter all 6 digits of your verification code.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.verifyOtp({ contact: contact.trim(), otp: code });
      onSessionChange(res.user);
      navigate("/");
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || "OTP verification failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white border border-slate-200/90 rounded-2xl p-7 shadow-xs space-y-5">
      <div>
        <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81] bg-[#0F4C81]/10 px-2.5 py-0.5 rounded-full">
          Citizen Identity Verification
        </span>
        <h1 className="text-xl font-bold text-slate-900 mt-2">
          {otpSent ? "Enter 6-Digit Security Code" : "Verify Contact & Sign In"}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {otpSent
            ? `Sent via ${channel} to ${maskContact(contact, method)}.`
            : "Authenticate with your email address or 10-digit Indian mobile number."}
        </p>
      </div>

      {!otpSent ? (
        <>
          <div className="grid grid-cols-2 gap-1.5 border border-slate-200 p-1 rounded-xl bg-slate-100/80">
            <button
              type="button"
              onClick={() => handleMethodSwitch("email")}
              className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                method === "email"
                  ? "bg-white text-[#0F4C81] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Email Address
            </button>
            <button
              type="button"
              onClick={() => handleMethodSwitch("mobile")}
              className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                method === "mobile"
                  ? "bg-white text-[#0F4C81] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Indian Mobile
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="contact-input"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                {method === "email" ? "Email Address" : "Mobile Number (+91 or 10 digits)"}
              </label>
              <input
                id="contact-input"
                type={method === "email" ? "email" : "tel"}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={
                  method === "email" ? "citizen@example.com" : "+919876543210 or 9876543210"
                }
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="otp-channel"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Delivery Channel
              </label>
              <select
                id="otp-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm bg-white"
              >
                {method === "email" ? (
                  <option value="Email">Email</option>
                ) : (
                  <>
                    <option value="SMS">SMS</option>
                    <option value="Email">Email</option>
                  </>
                )}
              </select>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={sendCode}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0F4C81] text-white text-sm font-semibold hover:bg-[#0B3A63] disabled:opacity-50 shadow-xs transition-colors cursor-pointer"
            >
              {submitting ? "Sending Code..." : "Send Verification Code"}
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={handleVerify} className="space-y-5">
          <div className="flex justify-between gap-2">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={digit}
                aria-label={`OTP digit ${idx + 1}`}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="w-11 h-12 text-center font-mono text-lg font-bold border border-slate-300 rounded-xl bg-slate-50 focus:bg-white"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting || digits.join("").length < 6}
            className="w-full py-2.5 px-4 rounded-lg bg-[#0F4C81] text-white text-sm font-semibold hover:bg-[#0B3A63] disabled:opacity-50 shadow-xs transition-colors cursor-pointer"
          >
            {submitting ? "Verifying Code..." : "Verify & Continue"}
          </button>

          <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setDigits(["", "", "", "", "", ""]);
                setErrorMsg("");
              }}
              className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
            >
              Change contact
            </button>

            <div>
              {cooldown > 0 ? (
                <span>Resend in {cooldown}s</span>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={sendCode}
                  className="font-semibold text-[#0F4C81] hover:underline cursor-pointer"
                >
                  Resend OTP
                </button>
              )}
            </div>
          </div>

          {demoHint && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-center justify-between">
              <span>Mock mode active (no SMS gateway connected):</span>
              <span className="font-mono font-bold text-slate-900">{demoHint}</span>
            </div>
          )}
        </form>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-medium">
          {errorMsg}
        </div>
      )}
    </div>
  );
}