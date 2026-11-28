import Navbar from "./Navbar";
import { Outlet } from "react-router-dom";
import "../styles/navbar.css";
import "../styles/ui.css";

export default function Layout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-content">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <span>© {new Date().getFullYear()} Travel App</span>
          <span>Bus tickets across Kosovo</span>
        </div>
      </footer>
    </div>
  );
}
