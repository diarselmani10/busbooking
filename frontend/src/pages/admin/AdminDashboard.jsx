import { Link } from "react-router-dom";
import { ArrowRightIcon } from "../../components/Icons.jsx";
import "../../styles/admin.css";

const LINKS = [
  ["/admin/buses", "Add a bus"],
  ["/admin/trips", "Add a trip"],
  ["/trips", "See all trips"],
];

const AdminDashboard = () => {
  return (
    <>
      <header className="page-band">
        <div className="container">
          <h1>Admin</h1>
        </div>
      </header>
      <nav className="container page-body route-list" aria-label="Admin">
        {LINKS.map(([to, label]) => (
          <Link key={to} to={to}>
            {label}
            <ArrowRightIcon size={22} />
          </Link>
        ))}
      </nav>
    </>
  );
};

export default AdminDashboard;
