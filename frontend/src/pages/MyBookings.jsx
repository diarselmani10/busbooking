import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../Api.jsx";
import Ticket from "../components/Ticket.jsx";
import { TicketIcon } from "../components/Icons.jsx";
import "../styles/ticket.css";
import "../styles/bookings.css";

const MyBookings = () => {
  // null while loading; the error message when loading failed
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("upcoming");

  useEffect(() => {
    let cancelled = false;
    api
      .get("/bookings/my")
      .then((res) => !cancelled && setBookings(res.data))
      .catch((err) => {
        if (cancelled) return;
        console.error("Failed to fetch bookings:", err);
        setError("We couldn't load your bookings. Please try again.");
        setBookings([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const { upcoming, past } = useMemo(() => {
    const now = new Date();
    const list = bookings ?? [];
    const byDate = (a, b) => new Date(a.trip.date) - new Date(b.trip.date);
    return {
      upcoming: list.filter((b) => new Date(b.trip.date) >= now).sort(byDate),
      past: list
        .filter((b) => new Date(b.trip.date) < now)
        .sort((a, b) => byDate(b, a)),
    };
  }, [bookings]);

  const shown = tab === "upcoming" ? upcoming : past;

  return (
    <div className="bookings-page">
      <header className="page-band">
        <div className="container bookings-head">
          <h1>My bookings</h1>
          <div className="band-tabs" role="tablist" aria-label="Bookings">
            {[
              ["upcoming", "Upcoming", upcoming.length],
              ["past", "Past", past.length],
            ].map(([id, label, count]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
              >
                {label}
                {bookings && `, ${count}`}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="container page-body">
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {bookings === null ? (
          <div className="ticket-list" aria-label="Loading bookings">
            {[0, 1].map((i) => (
              <div key={i} className="ticket ticket-skeleton">
                <span className="sk sk-lg" />
                <span className="sk sk-md" />
              </div>
            ))}
          </div>
        ) : shown.length ? (
          <div className="ticket-list">
            {shown.map((b) => (
              <Ticket
                key={b.id}
                trip={b.trip}
                seats={b.bookedSeats.map((s) => s.seatNumber)}
                status={b.status}
                bookingId={b.id}
                past={tab === "past"}
              />
            ))}
          </div>
        ) : (
          !error && (
            <div className="empty-state">
              <span className="empty-icon">
                <TicketIcon size={28} />
              </span>
              <h3>
                {tab === "upcoming" ? "No upcoming trips" : "No past trips yet"}
              </h3>
              <p>
                {tab === "upcoming"
                  ? "When you book a bus, your ticket will show up here."
                  : "Trips you've taken will be listed here."}
              </p>
              <Link to="/" className="btn btn-primary">
                Search trips
              </Link>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export default MyBookings;
