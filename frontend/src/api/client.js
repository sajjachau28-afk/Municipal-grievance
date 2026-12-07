
import axios from "axios";
import { mockApi } from "./MockService";

const useMockApi = import.meta.env.VITE_USE_MOCK_API !== "false";

const TOKEN_KEY = "nagarsetu_access_token";
const USER_KEY = "nagarsetu_user";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

function getContactPayload(contact) {
  const value = contact.trim();

  if (value.includes("@")) {
    return { email: value.toLowerCase() };
  }

  return { mobile: value.replace(/\s/g, "") };
}

function requireBackendForStaffManagement() {
  if (useMockApi) {
    throw new Error(
      "Staff account management requires the backend API. Set VITE_USE_MOCK_API=false in your frontend environment file and restart the frontend."
    );
  }
}

export const apiClient = {
  // Authentication

  async registerCitizen(payload) {
    if (useMockApi) {
      if (typeof mockApi.registerCitizen === "function") {
        return mockApi.registerCitizen(payload);
      }

      throw new Error(
        "Citizen registration is available through the backend API. Disable mock mode to use it."
      );
    }

    const { data } = await http.post("/auth/register", {
      name: payload.name.trim(),
      ...getContactPayload(payload.contact),
    });

    return data;
  },

  async requestOtp(payload) {
    if (useMockApi) return mockApi.requestOtp(payload);

    const { data } = await http.post(
      "/auth/send-otp",
      getContactPayload(payload.contact)
    );

    return data;
  },

  async verifyOtp(payload) {
    if (useMockApi) return mockApi.verifyOtp(payload);

    const { data } = await http.post("/auth/verify-otp", {
      ...getContactPayload(payload.contact),
      otp: payload.otp,
    });

    // An inactive staff account can verify its email,
    // but the backend deliberately does not issue a token.
    if (!data.access_token) {
      return {
        user: null,
        verified: data.verified ?? true,
        active: data.active ?? false,
        message:
          data.message ||
          "Your email has been verified. Your account is awaiting admin activation.",
      };
    }

    localStorage.setItem(TOKEN_KEY, data.access_token);

    try {
      const user = await this.getCurrentUser();
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      return { user, verified: true, active: true };
    } catch (error) {
      this.logout();
      throw error;
    }
  },

  async getCurrentUser() {
    if (useMockApi) return mockApi.getSession();

    const { data } = await http.get("/auth/me");
    return data;
  },

  getSession() {
    if (useMockApi) return mockApi.getSession();

    try {
      return JSON.parse(localStorage.getItem(USER_KEY)) || null;
    } catch {
      return null;
    }
  },

  async refreshSession() {
    if (useMockApi) return mockApi.getSession();

    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;

    try {
      const user = await this.getCurrentUser();
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      return user;
    } catch {
      this.logout();
      return null;
    }
  },

  logout() {
    if (useMockApi) {
      mockApi.logout();
      return;
    }

    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },

  // Citizen complaints

  async submitComplaint(payload) {
    if (useMockApi) return mockApi.submitComplaint(payload);

    const { data } = await http.post("/complaints", payload);
    return data;
  },

  async getMyComplaints() {
    if (useMockApi) return mockApi.getMyComplaints();

    const { data } = await http.get("/complaints/my");
    return data;
  },

  async getMyComplaintById(id) {
    if (useMockApi) return mockApi.getMyComplaintById(id);

    const { data } = await http.get(
      `/complaints/my/${encodeURIComponent(id)}`
    );
    return data;
  },

  // Admin complaint management

  async adminGetComplaints(params = {}) {
    if (useMockApi) return mockApi.adminGetComplaints();

    const { data } = await http.get("/admin/complaints", { params });
    return data;
  },

  async adminGetStats() {
    if (useMockApi) return mockApi.adminGetStats?.();

    const { data } = await http.get("/admin/stats");
    return data;
  },

  async adminGetAnalytics() {
    if (useMockApi) return mockApi.adminGetAnalytics?.();

    const { data } = await http.get("/admin/analytics");
    return data;
  },

  async adminGetManualReview() {
    if (useMockApi) return mockApi.adminGetManualReview?.();

    const { data } = await http.get("/admin/manual-review");
    return data;
  },

  async adminGetComplaintById(id) {
    if (useMockApi) return mockApi.adminGetComplaintById?.(id);

    const { data } = await http.get(
      `/admin/complaints/${encodeURIComponent(id)}`
    );
    return data;
  },

  async adminConfirmAssignment(id, payload) {
    if (useMockApi) return mockApi.adminConfirmAssignment(id, payload);

    const { data } = await http.patch(
      `/admin/complaints/${encodeURIComponent(id)}/classify`,
      { category: payload.category }
    );
    return data;
  },

  // Admin staff account management

  async adminGetStaffAccounts() {
    requireBackendForStaffManagement();

    const { data } = await http.get("/admin/accounts");
    return data;
  },

  async adminCreateStaffAccount(payload) {
    requireBackendForStaffManagement();

    const { data } = await http.post("/admin/accounts", {
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      role: payload.role,
      department: payload.role === "department" ? payload.department : null,
    });

    return data;
  },

  async adminUpdateStaffAccountStatus(userId, isActive) {
    requireBackendForStaffManagement();

    const { data } = await http.patch(
      `/admin/accounts/${encodeURIComponent(userId)}/status`,
      { is_active: isActive }
    );

    return data;
  },

  // Department

  async departmentGetComplaints() {
    if (useMockApi) return mockApi.departmentGetComplaints();

    const { data } = await http.get("/department/complaints");
    return data;
  },

  async departmentGetStats() {
    if (useMockApi) return mockApi.departmentGetStats?.();

    const { data } = await http.get("/department/stats");
    return data;
  },

  async departmentGetComplaintHistory(id) {
    if (useMockApi) return mockApi.departmentGetComplaintHistory?.(id);

    const { data } = await http.get(
      `/department/complaints/${encodeURIComponent(id)}/history`
    );
    return data;
  },

  async departmentUpdateStatus(id, payload) {
    if (useMockApi) return mockApi.departmentUpdateStatus(id, payload);

    const { data } = await http.patch(
      `/department/complaints/${encodeURIComponent(id)}/status`,
      {
        status: payload.status,
        remarks:
          payload.remarks ??
          payload.resolutionRemarks ??
          payload.rejectionReason ??
          null,
      }
    );

    return data;
  },
};
