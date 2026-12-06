import axios from "axios";
import { mockApi } from "./MockService";

const useMockApi = import.meta.env.VITE_USE_MOCK_API !== "false";

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api",
  withCredentials: true,
});

export const apiClient = {
  async requestOtp(payload) {
    if (useMockApi) return mockApi.requestOtp(payload);
    const { data } = await http.post("/auth/otp/request", payload);
    return data;
  },

  async verifyOtp(payload) {
    if (useMockApi) return mockApi.verifyOtp(payload);
    const { data } = await http.post("/auth/otp/verify", payload);
    return data;
  },

  getSession() {
    if (useMockApi) return mockApi.getSession();
    return null;
  },

  logout() {
    if (useMockApi) mockApi.logout();
  },

  async adminLogin(payload) {
    if (useMockApi) return mockApi.adminLogin(payload);
    const { data } = await http.post("/admin/login", payload);
    return data;
  },

  getAdminSession() {
    if (useMockApi) return mockApi.getAdminSession();
    return null;
  },

  adminLogout() {
    if (useMockApi) mockApi.adminLogout();
  },

  async departmentLogin(payload) {
    if (useMockApi) return mockApi.departmentLogin(payload);
    const { data } = await http.post("/department/login", payload);
    return data;
  },

  getDepartmentSession() {
    if (useMockApi) return mockApi.getDepartmentSession();
    return null;
  },

  departmentLogout() {
    if (useMockApi) mockApi.departmentLogout();
  },

  async submitComplaint(payload) {
    if (useMockApi) return mockApi.submitComplaint(payload);
    const { data } = await http.post("/complaints", payload);
    return data;
  },

  async getMyComplaints() {
    if (useMockApi) return mockApi.getMyComplaints();
    const { data } = await http.get("/complaints/mine");
    return data;
  },

  async getMyComplaintById(id) {
    if (useMockApi) return mockApi.getMyComplaintById(id);
    const { data } = await http.get(`/complaints/mine/${encodeURIComponent(id)}`);
    return data;
  },

  async adminGetComplaints() {
    if (useMockApi) return mockApi.adminGetComplaints();
    const { data } = await http.get("/admin/complaints");
    return data;
  },

  async adminConfirmAssignment(id, payload) {
    if (useMockApi) return mockApi.adminConfirmAssignment(id, payload);
    const { data } = await http.post(
      `/admin/complaints/${encodeURIComponent(id)}/assign`,
      payload
    );
    return data;
  },

  async adminUpdateComplaint(id, payload) {
    if (useMockApi) return mockApi.adminUpdateComplaint(id, payload);
    const { data } = await http.patch(
      `/admin/complaints/${encodeURIComponent(id)}`,
      payload
    );
    return data;
  },

  async departmentGetComplaints() {
    if (useMockApi) return mockApi.departmentGetComplaints();
    const { data } = await http.get("/department/complaints");
    return data;
  },

  async departmentUpdateStatus(id, payload) {
    if (useMockApi) return mockApi.departmentUpdateStatus(id, payload);
    const { data } = await http.patch(
      `/department/complaints/${encodeURIComponent(id)}/status`,
      payload
    );
    return data;
  },
};