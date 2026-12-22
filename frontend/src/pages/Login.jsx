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
import "../styles/auth.css";
import "../styles/navbar.css";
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
    <div className="auth-container">
      <div className="auth-card">
        <h1>Login</h1>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
          <div className="auth-divider"></div>
          <button
            type="button"
            onClick={startGoogleLogin}
            className="google-login-btn"
          >
            Continue with Google
          </button>

          <div className="auth-link">
            <Link to="/signup">
              <button type="button">Go to Signup</button>
            </Link>
          </div>
        </form>

        {error && <p className="auth-error">{error}</p>}
      </div>
    </div>
  );
}
