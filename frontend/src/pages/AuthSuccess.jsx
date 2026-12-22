import { useEffect, useContext, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { finishGoogleLogin } from "../utils/googleLogin";
import "../styles/navbar.css";

export default function AuthSuccess() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const handled = useRef(false);

  useEffect(() => {
    // Guard against running twice (StrictMode / login identity changes).
    if (handled.current) return;
    handled.current = true;
    try {
      const token = finishGoogleLogin(hash);
      if (!token) throw new Error("This login wasn't started in this tab");
      login(token);
      // Replace, so the address holding the token isn't kept in the history.
      navigate("/homepage", { replace: true });
    } catch (err) {
      console.error("Google login failed:", err);
      navigate("/login?error=oauth_failed", { replace: true });
    }
  }, [hash, login, navigate]);

  return <p>Signing you in...</p>;
}
