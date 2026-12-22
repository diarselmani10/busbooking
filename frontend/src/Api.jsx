import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL + "/api",
  withCredentials: true,
});

// Refresh tokens are single-use (the server revokes each one as it issues the
// next), so concurrent refreshes would race and log the user out. Every caller
// shares one in-flight refresh instead.
let refreshing = null;

// Other tabs share the same cookie, so take turns with them too. If another
// tab refreshed while we waited, use the token it stored.
const refreshOnce = async (staleToken) => {
  const current = localStorage.getItem("token");
  if (current && current !== staleToken) return current;
  const res = await axios.post(
    import.meta.env.VITE_API_URL + "/api/auth/refresh",
    {},
    { withCredentials: true },
  );
  localStorage.setItem("token", res.data.token);
  return res.data.token;
};

export const refreshAccessToken = () => {
  if (!refreshing) {
    const stale = localStorage.getItem("token");
    const run = () => refreshOnce(stale);
    refreshing = (
      navigator.locks
        ? navigator.locks.request("refresh-token", run)
        : run()
    ).finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
};

/** End the session on the server so the refresh cookie stops working. */
export const endSession = () =>
  axios.post(
    import.meta.env.VITE_API_URL + "/api/auth/logout",
    {},
    { withCredentials: true },
  );

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response &&
      error.response.status === 401 &&
      // A wrong password isn't an expired session.
      !originalRequest.url?.startsWith("/auth/") &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        const newToken = await refreshAccessToken();
        originalRequest.headers.Authorization = `Bearer ${newToken}`;

        return api(originalRequest);
      } catch (refreshError) {
        console.error("Refresh token failed:", refreshError);
        localStorage.removeItem("token");
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
