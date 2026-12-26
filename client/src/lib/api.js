import axios from "axios";

// If running in Docker, the API base URL should be the external port
// If running locally, it is usually localhost:4000
const baseURL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

export const api = axios.create({ baseURL });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("hp_token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && !location.pathname.startsWith("/login")) {
      localStorage.removeItem("hp_token");
      localStorage.removeItem("hp_user");
      location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export function currentUser() {
  try {
    return JSON.parse(localStorage.getItem("hp_user") || "null");
  } catch {
    return null;
  }
}