import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  BusIcon,
  SearchIcon,
  TicketIcon,
  LogoutIcon,
  SeatIcon,
  CalendarIcon,
} from "./Icons.jsx";
import "../styles/navbar.css";

const navClass = ({ isActive }) => `nav-link${isActive ? " active" : ""}`;

const Navbar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const initial = (user?.name || user?.email || "?").trim()[0]?.toUpperCase();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar" aria-label="Main">
      <Link to="/" className="navbar-brand">
        <span className="navbar-logo">
          <BusIcon size={20} />
        </span>
        Travel App
      </Link>

      <div className="navbar-links">
        {user?.role === "ADMIN" && (
          <>
            <NavLink
              to="/admin/trips"
              className={navClass}
              title="Manage trips"
            >
              <BusIcon />
              <span className="nav-label">Manage trips</span>
            </NavLink>
            <NavLink
              to="/admin/buses"
              className={navClass}
              title="Manage buses"
            >
              <SeatIcon />
              <span className="nav-label">Manage buses</span>
            </NavLink>
            <NavLink to="/trips" className={navClass} title="All trips">
              <CalendarIcon />
              <span className="nav-label">All trips</span>
            </NavLink>
          </>
        )}

        <NavLink to="/" end className={navClass} title="Search trips">
          <SearchIcon />
          <span className="nav-label">Search</span>
        </NavLink>

        {user ? (
          <>
            <NavLink to="/mybookings" className={navClass} title="My bookings">
              <TicketIcon />
              <span className="nav-label">My bookings</span>
            </NavLink>
            <span className="nav-divider" aria-hidden="true" />
            <span className="nav-user" title={user.email}>
              <span className="nav-avatar" aria-hidden="true">
                {initial}
              </span>
              <span className="nav-user-name">{user.name}</span>
            </span>
            <button
              type="button"
              className="nav-link"
              onClick={handleLogout}
              title="Log out"
            >
              <LogoutIcon />
              <span className="nav-label">Log out</span>
            </button>
          </>
        ) : (
          <Link to="/login" className="nav-cta">
            Log in
          </Link>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
