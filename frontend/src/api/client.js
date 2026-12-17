import axios from "axios";

const rawEnvUrl = (import.meta.env.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");
const resolvedBaseURL = rawEnvUrl
  ? (rawEnvUrl.endsWith("/api") ? rawEnvUrl : `${rawEnvUrl}/api`)
  : "/api";

const api = axios.create({
  baseURL: resolvedBaseURL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ppe_access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;

    if (status === 401 && originalRequest && !originalRequest._retriedWithoutToken) {
      originalRequest._retriedWithoutToken = true;
      localStorage.removeItem("ppe_access_token");
      if (originalRequest.headers) {
        delete originalRequest.headers.Authorization;
      }
      return api(originalRequest);
    }

    return Promise.reject(error);
  }
);

export function saveAuthSession({ access, refresh, user, role }) {
  if (access) localStorage.setItem("ppe_access_token", access);
  if (refresh) localStorage.setItem("ppe_refresh_token", refresh);
  if (user) localStorage.setItem("ppe_user", JSON.stringify(user));
  if (role) localStorage.setItem("ppe_role", role);
}

export function clearAuthSession() {
  localStorage.removeItem("ppe_access_token");
  localStorage.removeItem("ppe_refresh_token");
  localStorage.removeItem("ppe_user");
  localStorage.removeItem("ppe_role");
}

export function getAuthSession() {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("ppe_user") || "null");
  } catch {
    user = null;
  }
  return {
    token: localStorage.getItem("ppe_access_token"),
    user,
    role: localStorage.getItem("ppe_role") || "worker",
  };
}

export default api;
