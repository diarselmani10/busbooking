import { useState, useContext } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import api from "../Api";
import { startGoogleLogin } from "../utils/googleLogin";
import AuthLayout from "../components/AuthLayout.jsx";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [searchParams] = useSearchParams();
  const [error, setError] = useState(
    searchParams.has("error") ? "Google login failed. Please try again." : "",
  );
  const [loading, setLoading] = useState(false);

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  // Pages behind login (e.g. seat selection) send the user here with the
  // page they wanted in state.from; go back there after logging in.
  const from = location.state?.from;
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await api.post("/auth/login", { email, password });
      login(res.data.token);
      navigate(from ? `${from.pathname}${from.search || ""}` : "/", {
        replace: true,
      });
    } catch (err) {
      setError(err.response?.data?.error || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Log in" error={error}>
      <form onSubmit={handleLogin}>
        <label className="field">
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field">
          Password
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={loading}
        >
          {loading ? "Logging in…" : "Log in"}
        </button>
        <button
          type="button"
          onClick={startGoogleLogin}
          className="btn btn-secondary btn-block"
        >
          Continue with Google
        </button>
      </form>
      <p>
        New here?{" "}
        <Link to="/signup" state={location.state}>
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
