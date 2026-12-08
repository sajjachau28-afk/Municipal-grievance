export const MUNICIPAL_CATEGORIES = [
  "Waste & Sanitation",
  "Roads & Potholes",
  "Water Supply",
  "Drainage & Sewage",
  "Streetlights",
  "Parks & Public Spaces",
  "Public Health & Hygiene",
  "Municipal Certificates",
];

export const PRIORITY_LEVELS = ["High", "Normal"];
export const COMPLAINT_STAGES = [
  "Submitted",
  "Assigned",
  "In Progress",
  "Resolved",
  "Rejected",
];

export const CATEGORY_DEPT_MAP = {
  "Waste & Sanitation": "Solid Waste Management Dept.",
  "Roads & Potholes": "Roads & Infrastructure Wing",
  "Water Supply": "Water Supply & Distribution",
  "Drainage & Sewage": "Stormwater & Sewerage Cell",
  "Streetlights": "Electrical & Street Lighting",
  "Parks & Public Spaces": "Parks & Civic Amenities",
  "Public Health & Hygiene": "Public Health & Sanitation",
  "Municipal Certificates": "Citizen Registry & Records",
};

export const DEPARTMENT_CREDENTIALS = [
  { username: "swm_staff", password: "dept123", department: "Solid Waste Management Dept." },
  { username: "roads_staff", password: "dept123", department: "Roads & Infrastructure Wing" },
  { username: "water_staff", password: "dept123", department: "Water Supply & Distribution" },
  { username: "drainage_staff", password: "dept123", department: "Stormwater & Sewerage Cell" },
  { username: "lights_staff", password: "dept123", department: "Electrical & Street Lighting" },
  { username: "parks_staff", password: "dept123", department: "Parks & Civic Amenities" },
  { username: "health_staff", password: "dept123", department: "Public Health & Sanitation" },
  { username: "registry_staff", password: "dept123", department: "Citizen Registry & Records" },
];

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

const GLOSSARY_TO_ENGLISH = [
  [/मुख्य सड़क|सड़क|sadak|road/gi, "road"],
  [/गहरा गड्ढा|गड्ढा|gaddha|pothole/gi, "deep pothole"],
  [/पानी|paani|pani|water/gi, "water supply"],
  [/कचरा|कूड़ा|kachra|kuda|garbage/gi, "garbage"],
  [/नाली|सीवर|nali|sewer|drain/gi, "drainage"],
  [/बत्ती|बिजली|batti|bijli|streetlight/gi, "streetlight"],
  [/दोपहिया वाहनों को खतरा हो रहा है|खतरा|danger|hazard/gi, "posing a safety hazard"],
  [/नहीं आ रहा|नहीं|nahi|nhi/gi, "not available"],
  [/बहुत|bohot|bahut/gi, "very"],
  [/समस्या|परेशानी|samasya|pareshani/gi, "issue"],
  [/जल्दी|jaldi|urgent/gi, "urgently"],
];

export function detectComplaintLanguage(text = "") {
  const trimmed = String(text).trim();
  if (!trimmed) return "English";

  if (/[\u0900-\u097F]/.test(trimmed)) {
    return "Hindi";
  }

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

export function translateComplaintToEnglish(text = "", language = "English") {
  const clean = String(text).trim();
  if (!clean) return "";
  if (language === "English") return clean;

  let mapped = clean;
  for (const [pattern, replacement] of GLOSSARY_TO_ENGLISH) {
    mapped = mapped.replace(pattern, replacement);
  }

  const hasUnmappedScript = /[\u0900-\u097F]/.test(mapped);
  if (hasUnmappedScript) {
    return `[Translated from Hindi] ${mapped} — Citizen reported a municipal civic issue requiring inspection.`;
  }
  if (mapped.toLowerCase() === clean.toLowerCase()) {
    return `[Translated from ${language}] ${clean}`;
  }
  return `[Translated from ${language}] ${mapped}`;
}

const CITIZEN_SESSION_KEY = "nagarsetu_citizen_session";
const ADMIN_SESSION_KEY = "nagarsetu_admin_session";
const DEPT_SESSION_KEY = "nagarsetu_department_session";

let pendingOtpChallenge = null;
let failedAdminAttempts = 0;
let adminLockUntil = 0;

function readStorage(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    if (value) {
      sessionStorage.setItem(key, JSON.stringify(value));
    } else {
      sessionStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

// Empty on startup: populated strictly when citizens submit complaints
let complaintsDb = [];

function toCitizenComplaint(record) {
  const { internal, ...rest } = record;
  return {
    ...rest,
    rejectionReason: internal?.rejectionReason || "",
    resolutionRemarks: internal?.resolutionRemarks || "",
  };
}

function inferMockCategory(text) {
  const t = String(text).toLowerCase();
  if (
    t.includes("water") ||
    t.includes("paani") ||
    t.includes("pani") ||
    t.includes("पानी")
  ) {
    return "Water Supply";
  }
  if (
    t.includes("road") ||
    t.includes("pothole") ||
    t.includes("गड्ढा") ||
    t.includes("sadak") ||
    t.includes("gaddha")
  ) {
    return "Roads & Potholes";
  }
  if (
    t.includes("drain") ||
    t.includes("sewage") ||
    t.includes("नाली") ||
    t.includes("nali")
  ) {
    return "Drainage & Sewage";
  }
  if (
    t.includes("light") ||
    t.includes("lamp") ||
    t.includes("बत्ती") ||
    t.includes("batti")
  ) {
    return "Streetlights";
  }
  if (t.includes("park") || t.includes("garden")) {
    return "Parks & Public Spaces";
  }
  if (t.includes("health") || t.includes("mosquito") || t.includes("स्वास्थ्य")) {
    return "Public Health & Hygiene";
  }
  if (t.includes("certificate") || t.includes("birth") || t.includes("प्रमाण")) {
    return "Municipal Certificates";
  }
  return "Waste & Sanitation";
}

export const mockApi = {
  async requestOtp({ channel, contact }) {
    const generatedCode = String(Math.floor(100000 + Math.random() * 900000));
    pendingOtpChallenge = {
      channel,
      contact,
      code: generatedCode,
      attemptsLeft: 3,
      expiresAt: Date.now() + 180000,
    };
    return {
      sent: true,
      channel,
      contact,
      expiresInSeconds: 180,
      hintForDemo: generatedCode,
      message: `A 6-digit verification code has been dispatched via ${channel}.`,
    };
  },

  async verifyOtp({ contact, otp }) {
    if (!pendingOtpChallenge || pendingOtpChallenge.contact !== contact) {
      throw new Error("No active OTP session found. Please request a new code.");
    }
    if (Date.now() > pendingOtpChallenge.expiresAt) {
      pendingOtpChallenge = null;
      throw new Error("This verification code has expired. Please request a new OTP.");
    }
    if (pendingOtpChallenge.attemptsLeft <= 0) {
      pendingOtpChallenge = null;
      throw new Error("Maximum verification attempts exceeded. Request a new OTP.");
    }
    if (String(otp).trim() !== pendingOtpChallenge.code) {
      pendingOtpChallenge.attemptsLeft -= 1;
      if (pendingOtpChallenge.attemptsLeft <= 0) {
        pendingOtpChallenge = null;
        throw new Error("Incorrect OTP. Maximum attempts reached—request a new code.");
      }
      throw new Error(
        `Incorrect verification code. ${pendingOtpChallenge.attemptsLeft} attempt(s) remaining.`
      );
    }

    const session = {
      contact,
      channel: pendingOtpChallenge.channel,
      verifiedAt: new Date().toLocaleString("en-IN"),
    };
    pendingOtpChallenge = null;
    writeStorage(CITIZEN_SESSION_KEY, session);
    return { user: session };
  },

  getSession() {
    return readStorage(CITIZEN_SESSION_KEY);
  },

  logout() {
    writeStorage(CITIZEN_SESSION_KEY, null);
  },

  async adminLogin({ username, password }) {
    if (Date.now() < adminLockUntil) {
      const waitSec = Math.ceil((adminLockUntil - Date.now()) / 1000);
      throw new Error(`Too many failed attempts. Try again in ${waitSec}s.`);
    }

    if (username.trim() === "admin" && password === "admin123") {
      failedAdminAttempts = 0;
      const admin = {
        username: "admin",
        role: "Municipal Administrator",
        loggedInAt: new Date().toLocaleString("en-IN"),
      };
      writeStorage(ADMIN_SESSION_KEY, admin);
      return { admin };
    }

    failedAdminAttempts += 1;
    if (failedAdminAttempts >= 3) {
      adminLockUntil = Date.now() + 60000;
      failedAdminAttempts = 0;
      throw new Error("Account locked for 60 seconds due to repeated failed sign-ins.");
    }
    throw new Error(
      `Invalid credentials. ${3 - failedAdminAttempts} attempt(s) remaining before temporary lock.`
    );
  },

  getAdminSession() {
    return readStorage(ADMIN_SESSION_KEY);
  },

  adminLogout() {
    writeStorage(ADMIN_SESSION_KEY, null);
  },

  async departmentLogin({ username, password }) {
    const match = DEPARTMENT_CREDENTIALS.find(
      (acc) => acc.username === username.trim() && acc.password === password
    );
    if (!match) {
      throw new Error("Invalid department staff credentials.");
    }
    const deptSession = {
      username: match.username,
      department: match.department,
      role: "Department Staff",
      loggedInAt: new Date().toLocaleString("en-IN"),
    };
    writeStorage(DEPT_SESSION_KEY, deptSession);
    return { staff: deptSession };
  },

  getDepartmentSession() {
    return readStorage(DEPT_SESSION_KEY);
  },

  departmentLogout() {
    writeStorage(DEPT_SESSION_KEY, null);
  },

  async submitComplaint({ language, text, location }) {
    const currentSession = readStorage(CITIZEN_SESSION_KEY);
    if (!currentSession) {
      throw new Error("Please verify your email or mobile number before submitting.");
    }
    const now = new Date().toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
    const id = `CMP-2026-${Math.floor(2000 + Math.random() * 7999)}`;
    const detectedLanguage = language || detectComplaintLanguage(text);
    const translatedText = translateComplaintToEnglish(text, detectedLanguage);
    const predictedCategory = inferMockCategory(`${text} ${translatedText}`);
    const priority = /danger|urgent|hazard|खतरा|flood|leak/i.test(text) ? "High" : "Normal";
    const needsManualReview =
      /unclear|both|multiple|nala|nali/i.test(text) && priority === "High";

    const record = {
      id,
      citizenContact: currentSession.contact,
      createdAt: now,
      language: detectedLanguage,
      text: text.trim(),
      location,
      status: "Submitted",
      history: [
        {
          stage: "Submitted",
          timestamp: now,
          note: needsManualReview
            ? "Submitted; flagged for manual classification review."
            : `Submitted and routed to ${CATEGORY_DEPT_MAP[predictedCategory]}.`,
        },
      ],
      notifications: [
        {
          event: "Registration",
          channel: currentSession.channel,
          confirmed: true,
          timestamp: now,
        },
      ],
      internal: {
        translatedText,
        predictedCategory,
        assignedDepartment: needsManualReview
          ? "Unassigned (Pending Manual Review)"
          : CATEGORY_DEPT_MAP[predictedCategory],
        priority,
        manualReviewRequired: needsManualReview,
        rejectionReason: "",
        resolutionRemarks: "",
      },
    };

    complaintsDb = [record, ...complaintsDb];

    return {
      id: record.id,
      registered: true,
      createdAt: record.createdAt,
      location: record.location,
      notification: record.notifications[0],
    };
  },

  async getMyComplaints() {
    const currentSession = readStorage(CITIZEN_SESSION_KEY);
    if (!currentSession) {
      throw new Error("Sign in required to view your complaints.");
    }
    return complaintsDb
      .filter((c) => c.citizenContact === currentSession.contact)
      .map(toCitizenComplaint);
  },

  async getMyComplaintById(complaintId) {
    const currentSession = readStorage(CITIZEN_SESSION_KEY);
    if (!currentSession) {
      throw new Error("Sign in required.");
    }
    const item = complaintsDb.find(
      (c) => c.id.toLowerCase() === String(complaintId).trim().toLowerCase()
    );
    if (!item) {
      throw new Error("Complaint not found.");
    }
    if (item.citizenContact !== currentSession.contact) {
      throw new Error(
        "Access denied: you can only view complaints linked to your verified account."
      );
    }
    return toCitizenComplaint(item);
  },

  async adminGetComplaints() {
    const admin = readStorage(ADMIN_SESSION_KEY);
    if (!admin) {
      throw new Error("Administrator session required.");
    }
    return complaintsDb.map((c) => ({ ...c, internal: { ...c.internal } }));
  },

  async adminConfirmAssignment(id, { category, priority }) {
    const admin = readStorage(ADMIN_SESSION_KEY);
    if (!admin) {
      throw new Error("Administrator session required.");
    }
    const existing = complaintsDb.find((c) => c.id === id);
    if (!existing) throw new Error("Complaint not found.");

    const dept = CATEGORY_DEPT_MAP[category];
    if (!dept) throw new Error("Select a valid municipal category.");

    const now = new Date().toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    const nextStatus = existing.status === "Submitted" ? "Assigned" : existing.status;

    const updated = {
      ...existing,
      status: nextStatus,
      history: [
        ...existing.history,
        {
          stage: nextStatus,
          timestamp: now,
          note: `Manual review completed: classified as ${category} and assigned to ${dept}.`,
        },
      ],
      internal: {
        ...existing.internal,
        translatedText:
          existing.internal?.translatedText ||
          translateComplaintToEnglish(existing.text, existing.language),
        predictedCategory: category,
        assignedDepartment: dept,
        priority: priority || existing.internal?.priority || "Normal",
        manualReviewRequired: false,
      },
    };

    complaintsDb = complaintsDb.map((c) => (c.id === id ? updated : c));
    return { ...updated, internal: { ...updated.internal } };
  },

  async adminUpdateComplaint(
    id,
    { status, category, priority, rejectionReason, resolutionRemarks, note }
  ) {
    const admin = readStorage(ADMIN_SESSION_KEY);
    if (!admin) {
      throw new Error("Administrator session required.");
    }
    const existing = complaintsDb.find((c) => c.id === id);
    if (!existing) throw new Error("Complaint not found.");

    const now = new Date().toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
    const nextHistory =
      status !== existing.status || note
        ? [
            ...existing.history,
            {
              stage: status,
              timestamp: now,
              note:
                note?.trim() ||
                (status === "Rejected" && rejectionReason
                  ? `Rejected: ${rejectionReason}`
                  : status === "Resolved" && resolutionRemarks
                    ? `Resolved: ${resolutionRemarks}`
                    : `Status updated to ${status}.`),
            },
          ]
        : existing.history;

    const nextNotifications = [...existing.notifications];
    if (status !== existing.status && (status === "Rejected" || status === "Resolved")) {
      nextNotifications.push({
        event: status,
        channel: existing.citizenContact.startsWith("+91") ? "SMS" : "Email",
        confirmed: true,
        timestamp: now,
      });
    }

    const updated = {
      ...existing,
      status,
      history: nextHistory,
      notifications: nextNotifications,
      internal: {
        ...existing.internal,
        translatedText:
          existing.internal?.translatedText ||
          translateComplaintToEnglish(existing.text, existing.language),
        predictedCategory: category,
        assignedDepartment:
          CATEGORY_DEPT_MAP[category] || existing.internal.assignedDepartment,
        priority,
        manualReviewRequired: false,
        rejectionReason:
          status === "Rejected" ? rejectionReason : existing.internal.rejectionReason,
        resolutionRemarks:
          status === "Resolved" ? resolutionRemarks : existing.internal.resolutionRemarks,
      },
    };

    complaintsDb = complaintsDb.map((c) => (c.id === id ? updated : c));
    return { ...updated, internal: { ...updated.internal } };
  },

  async departmentGetComplaints() {
    const deptSession = readStorage(DEPT_SESSION_KEY);
    if (!deptSession) {
      throw new Error("Department staff session required.");
    }
    return complaintsDb
      .filter(
        (c) =>
          !c.internal?.manualReviewRequired &&
          c.internal?.assignedDepartment === deptSession.department
      )
      .map((c) => ({ ...c, internal: { ...c.internal } }));
  },

  async departmentUpdateStatus(id, { status, rejectionReason, resolutionRemarks }) {
    const deptSession = readStorage(DEPT_SESSION_KEY);
    if (!deptSession) {
      throw new Error("Department staff session required.");
    }
    if (!["In Progress", "Resolved", "Rejected"].includes(status)) {
      throw new Error("Department staff can set status to In Progress, Resolved, or Rejected.");
    }
    if (status === "Rejected" && !String(rejectionReason || "").trim()) {
      throw new Error("Please enter a rejection reason before rejecting a complaint.");
    }
    if (status === "Resolved" && !String(resolutionRemarks || "").trim()) {
      throw new Error("Please enter resolution remarks before marking as resolved.");
    }

    const existing = complaintsDb.find((c) => c.id === id);
    if (!existing) throw new Error("Complaint not found.");
    if (existing.internal?.assignedDepartment !== deptSession.department) {
      throw new Error("Access denied: complaint belongs to another department.");
    }

    const now = new Date().toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    const historyNote =
      status === "Rejected"
        ? `Rejected by ${deptSession.department}: ${rejectionReason.trim()}`
        : status === "Resolved"
          ? `Resolved by ${deptSession.department}: ${resolutionRemarks.trim()}`
          : `Marked In Progress by ${deptSession.department}.`;

    const nextNotifications = [...existing.notifications];
    if (status === "Rejected" || status === "Resolved") {
      nextNotifications.push({
        event: status,
        channel: existing.citizenContact.startsWith("+91") ? "SMS" : "Email",
        confirmed: true,
        timestamp: now,
      });
    }

    const updated = {
      ...existing,
      status,
      history: [
        ...existing.history,
        {
          stage: status,
          timestamp: now,
          note: historyNote,
        },
      ],
      notifications: nextNotifications,
      internal: {
        ...existing.internal,
        rejectionReason:
          status === "Rejected" ? rejectionReason.trim() : existing.internal.rejectionReason,
        resolutionRemarks:
          status === "Resolved" ? resolutionRemarks.trim() : existing.internal.resolutionRemarks,
      },
    };

    complaintsDb = complaintsDb.map((c) => (c.id === id ? updated : c));
    return { ...updated, internal: { ...updated.internal } };
  },
};