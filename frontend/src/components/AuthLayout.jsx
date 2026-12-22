import { Link } from "react-router-dom";
import { BusDrawing, BusLogo, Landscape } from "./BusArt.jsx";
import "../styles/navbar.css";
import "../styles/ui.css";
import "../styles/auth.css";

// Login and signup: the bus on the left, the form on the right.
export default function AuthLayout({ title, error, children }) {
  return (
    <div className="auth-page">
      <div className="auth-art">
        <Landscape />
        <Link to="/" className="navbar-brand">
          <BusLogo />
          Travel App
        </Link>
        <p className="auth-tagline">Your seat is waiting</p>
        <BusDrawing />
      </div>
      <main className="auth-main">
        <div className="auth-form">
          <h1>{title}</h1>
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
