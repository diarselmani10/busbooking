import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL + "/api",
  withCredentials: true,
});

// Refresh tokens are single-use (the server revokes each one as it issues the
// next), so concurrent refreshes would race and log the user out. Every caller
// shares one in-flight refresh instead.
let refreshing = null;

export const refreshAccessToken = () => {
  if (!refreshing) {
    refreshing = axios
      .post(
        import.meta.env.VITE_API_URL + "/api/auth/refresh",
        {},
        { withCredentials: true },
      )
      .then((res) => {
        localStorage.setItem("token", res.data.token);
        return res.data.token;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
};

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
