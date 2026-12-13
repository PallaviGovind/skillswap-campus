import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api" });

// Before every request: add the login token, so the server knows who is asking
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// After a failed request: if the login has expired (401), forget it and go back to the welcome page
api.interceptors.response.use(undefined, (err) => {
  if (err.response?.status === 401 && localStorage.getItem("token")) {
    localStorage.removeItem("token");
    window.location.reload();
  }
  return Promise.reject(err);
});

// The server's own message, or a hint when there was no answer at all
export const errorText = (err) =>
  err.response?.data?.message || "Could not reach the server. Check that it is running.";

export default api;
