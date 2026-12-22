import { useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { socket, reconnectSocket } from "../socket";
import api, { refreshAccessToken } from "../Api";
import Ticket from "../components/Ticket.jsx";
import {
  AlertIcon,
  ArrowLeftIcon,
  BusIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  SteeringIcon,
} from "../components/Icons.jsx";
import {
  formatLongDay,
  formatPrice,
  formatTime,
  pluralize,
} from "../utils/format.js";
import { MAX_PASSENGERS } from "../utils/constants.js";
import "../styles/trip.css";
import "../styles/ticket.css";

// How long the server holds a seat while the user books (seatLockService).
const HOLD_MINUTES = 5;

// Lay seats out like a coach: two seats, the aisle, two seats. When the
// count allows, the back row is a 5-seat bench across the aisle.
// Each row has 5 slots; null is the aisle (or an empty slot).
function buildRows(total) {
  const rows = [];
  const remainder = total % 4;
  const bench = remainder === 1 && total >= 5;
  const fullRows = Math.floor(total / 4) - (bench ? 1 : 0);
  let n = 1;
  for (let r = 0; r < fullRows; r++) {
    rows.push([n, n + 1, null, n + 2, n + 3]);
    n += 4;
  }
  if (bench) {
    rows.push([n, n + 1, n + 2, n + 3, n + 4]);
  } else if (remainder > 0) {
    const row = [null, null, null, null, null];
    [0, 1, 3, 4].slice(0, remainder).forEach((col) => (row[col] = n++));
    rows.push(row);
  }
  return rows;
}

const readPassengers = (params) => {
  const n = Number(params.get("passengers"));
  return Number.isInteger(n) && n >= 1 ? Math.min(n, MAX_PASSENGERS) : null;
};

const TripDetails = () => {
  const { id } = useParams();
  const tripId = Number(id);
  const [params] = useSearchParams();
  const passengers = readPassengers(params);
  const limit = passengers ?? MAX_PASSENGERS;
  const navigate = useNavigate();
  const location = useLocation();

  const [trip, setTrip] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState([]);
  const [locked, setLocked] = useState([]);
  const [hint, setHint] = useState("");
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(null);

  // Latest selection for socket callbacks registered once per trip.
  const selectedRef = useRef(selected);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);
  const refreshingRef = useRef(false);
  const alertRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/trips/${tripId}`)
      .then((res) => !cancelled && setTrip(res.data))
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err.response?.status === 404
            ? "This trip doesn't exist or has been removed."
            : "We couldn't load this trip. Please try again.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [tripId]);

  // Make sure a booking error is seen (on phones the summary is below the map).
  useEffect(() => {
    if (error)
      alertRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [error]);

  // Clear short notices after a few seconds.
  useEffect(() => {
    if (!hint) return;
    const t = setTimeout(() => setHint(""), 4000);
    return () => clearTimeout(t);
  }, [hint]);

  useEffect(() => {
    if (!Number.isInteger(tripId)) return;

    // (Re)join the room on every connect. The server releases a socket's
    // holds when it disconnects, so take back the seats still selected.
    const joinTrip = () => {
      socket.emit("join-trip", tripId);
      selectedRef.current.forEach((seat) =>
        socket.emit("lock-seat", { tripId, seat }),
      );
    };

    const onBooked = ({ requestedSeats, allBookedSeats }) => {
      setTrip((prev) => prev && { ...prev, bookedSeats: allBookedSeats });
      setLocked((prev) => prev.filter((s) => !requestedSeats.includes(s)));
    };
    const onLocked = ({ seat }) =>
      setLocked((prev) => (prev.includes(seat) ? prev : [...prev, seat]));
    const onUnlocked = ({ seat }) =>
      setLocked((prev) => prev.filter((s) => s !== seat));
    const onSync = (seats) => setLocked(seats || []);

    const onRejected = ({ tripId: rejectedTrip, seat, reason }) => {
      if (rejectedTrip !== tripId) return;
      if (reason === "login") {
        // The socket connected with an expired token. Get a fresh one and
        // reconnect; joinTrip then re-holds the selected seats.
        if (refreshingRef.current) return;
        refreshingRef.current = true;
        refreshAccessToken()
          .then(reconnectSocket)
          .catch(() => {})
          .finally(() => (refreshingRef.current = false));
        return;
      }
      setSelected((prev) => prev.filter((s) => s !== seat));
      setHint(
        reason === "limit"
          ? `You can book up to ${MAX_PASSENGERS} seats per trip, including seats you've already booked.`
          : `Seat ${seat} was just taken by someone else.`,
      );
    };

    socket.on("connect", joinTrip);
    socket.on("seat-booked", onBooked);
    socket.on("seat-locked", onLocked);
    socket.on("seat-unlocked", onUnlocked);
    socket.on("sync-locked-seats", onSync);
    socket.on("seat-lock-rejected", onRejected);
    if (socket.connected) joinTrip();
    else socket.connect();

    return () => {
      // Leaving the page: give back any seats we were holding.
      selectedRef.current.forEach((seat) =>
        socket.emit("unlock-seat", { tripId, seat }),
      );
      socket.off("connect", joinTrip);
      socket.off("seat-booked", onBooked);
      socket.off("seat-locked", onLocked);
      socket.off("seat-unlocked", onUnlocked);
      socket.off("sync-locked-seats", onSync);
      socket.off("seat-lock-rejected", onRejected);
    };
  }, [tripId]);

  const rows = useMemo(
    () => buildRows(trip?.bus?.totalSeats || 40),
    [trip?.bus?.totalSeats],
  );

  const goBack = () => {
    // Back to the results if we came from them, otherwise to search.
    if (location.key !== "default") navigate(-1);
    else navigate("/");
  };

  if (loadError) {
    return (
      <div className="trip-page">
        <div className="container trip-narrow">
          <div className="empty-state">
            <span className="empty-icon">
              <BusIcon size={28} />
            </span>
            <h3>Trip not available</h3>
            <p>{loadError}</p>
            <Link to="/" className="btn btn-primary">
              Search trips
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="trip-page">
        <div className="container">
          <div className="trip-loading" aria-label="Loading trip">
            <span className="sk sk-lg" />
            <span className="sk sk-md" />
          </div>
        </div>
      </div>
    );
  }

  const bookedSeats = trip.bookedSeats || [];
  const departed = new Date(trip.date) < new Date();
  const totalSeats = trip.bus?.totalSeats || 40;
  const seatsLeft = totalSeats - bookedSeats.length;
  const sortedSeats = [...selected].sort((a, b) => a - b);
  const total = trip.price * selected.length;

  const toggleSeat = (seat) => {
    setError("");
    if (selected.includes(seat)) {
      socket.emit("unlock-seat", { tripId, seat });
      setSelected((prev) => prev.filter((s) => s !== seat));
      return;
    }
    if (bookedSeats.includes(seat) || locked.includes(seat)) return;

    if (selected.length >= limit) {
      if (limit === 1) {
        // One passenger: tapping another seat moves the selection.
        socket.emit("unlock-seat", { tripId, seat: selected[0] });
        socket.emit("lock-seat", { tripId, seat });
        setSelected([seat]);
      } else {
        setHint(
          `You've chosen ${pluralize(limit, "seat")}. Remove one to pick another.`,
        );
      }
      return;
    }
    socket.emit("lock-seat", { tripId, seat });
    setSelected((prev) => [...prev, seat]);
  };

  const handleBooking = async () => {
    if (selected.length === 0 || booking) return;
    setBooking(true);
    setError("");
    try {
      const res = await api.post("/bookings", {
        tripId,
        seats: sortedSeats,
      });
      // The server clears our holds on these seats as part of the booking.
      setSelected([]);
      setConfirmed({
        id: res.data.id,
        status: res.data.status,
        seats: sortedSeats,
      });
      window.scrollTo({ top: 0 });
    } catch (err) {
      const status = err.response?.status;
      if (status === 409) {
        setError(
          "Sorry, one or more of these seats were just taken. Please choose different seats.",
        );
        // Refresh the seat map and drop seats that are no longer free.
        api
          .get(`/trips/${tripId}`)
          .then((res) => {
            setTrip(res.data);
            setSelected((prev) =>
              prev.filter((s) => !res.data.bookedSeats?.includes(s)),
            );
          })
          .catch(() => {});
      } else {
        setError(
          err.response?.data?.error ||
            "We couldn't complete your booking. Please try again.",
        );
      }
    } finally {
      setBooking(false);
    }
  };

  if (confirmed) {
    return (
      <div className="trip-page">
        <div className="container trip-narrow confirm">
          <span className="confirm-icon" aria-hidden="true">
            <CheckIcon size={32} />
          </span>
          <h1>You're booked!</h1>
          <p className="confirm-sub">
            Booking #{confirmed.id} is confirmed. Have a nice trip.
          </p>
          <Ticket
            trip={trip}
            seats={confirmed.seats}
            status={confirmed.status}
            bookingId={confirmed.id}
          />
          <div className="confirm-actions">
            <Link to="/mybookings" className="btn btn-primary">
              View my bookings
            </Link>
            <Link to="/" className="btn btn-secondary">
              Book another trip
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const progress = passengers
    ? `${selected.length} of ${pluralize(passengers, "seat")} selected`
    : `Choose up to ${MAX_PASSENGERS} seats`;

  const ctaLabel = departed
    ? "This bus has departed"
    : booking
      ? "Booking…"
      : selected.length === 0
        ? "Select your seats"
        : `Book ${pluralize(selected.length, "seat")} · ${formatPrice(total)}`;

  return (
    <div className="trip-page">
      <div className="container">
        <button type="button" className="back-link" onClick={goBack}>
          <ArrowLeftIcon size={18} />
          Back to results
        </button>

        <header className="trip-header">
          <div>
            <h1 className="trip-title">
              {trip.from}
              <span className="trip-title-arrow" aria-hidden="true">
                →
              </span>
              {trip.to}
            </h1>
            <p className="trip-subtitle">
              {formatLongDay(trip.date)} · Departs {formatTime(trip.date)}
              {trip.bus?.busNumber && ` · Bus ${trip.bus.busNumber}`}
            </p>
          </div>
          <span
            className={`tag ${seatsLeft <= 5 ? "tag-warning" : "tag-success"}`}
          >
            {seatsLeft === 0 ? "Sold out" : `${seatsLeft} seats left`}
          </span>
        </header>

        <div className="trip-layout">
          <section className="seatmap-card" aria-labelledby="seatmap-title">
            <div className="seatmap-head">
              <div>
                <h2 id="seatmap-title">Choose your seats</h2>
                <p className="seatmap-progress">{progress}</p>
              </div>
              <ul className="seat-legend">
                <li>
                  <span className="seat-swatch available" /> Available
                </li>
                <li>
                  <span className="seat-swatch selected" /> Your seats
                </li>
                <li>
                  <span className="seat-swatch held" /> Being booked
                </li>
                <li>
                  <span className="seat-swatch booked" /> Taken
                </li>
              </ul>
            </div>

            {hint && (
              <p className="seat-hint" role="status">
                {hint}
              </p>
            )}

            <div className="bus">
              <div className="bus-front">
                <span className="bus-driver" title="Driver">
                  <SteeringIcon size={22} />
                </span>
                <span className="bus-front-label">Front</span>
                <span className="bus-door">Door</span>
              </div>

              <div className="bus-rows" role="group" aria-label="Seat map">
                {rows.map((row, r) => (
                  <div className="bus-row" key={r}>
                    {row.map((seat, c) => {
                      if (seat == null)
                        return (
                          <span
                            key={c}
                            className={c === 2 ? "bus-aisle" : "bus-gap"}
                            aria-hidden="true"
                          />
                        );
                      const isSelected = selected.includes(seat);
                      const isBooked = bookedSeats.includes(seat);
                      const isHeld = !isSelected && locked.includes(seat);
                      const state = isSelected
                        ? "selected"
                        : isBooked
                          ? "booked"
                          : isHeld
                            ? "held"
                            : "available";
                      const label = {
                        selected: "selected",
                        booked: "taken",
                        held: "being booked by someone else",
                        available: "available",
                      }[state];
                      return (
                        <button
                          key={c}
                          type="button"
                          className={`seat ${state}`}
                          disabled={departed || isBooked || isHeld}
                          aria-pressed={isSelected}
                          aria-label={`Seat ${seat}, ${label}`}
                          title={`Seat ${seat}`}
                          onClick={() => toggleSeat(seat)}
                        >
                          {isSelected ? <CheckIcon size={16} /> : seat}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <aside className="summary-card" aria-label="Booking summary">
            <h2>Your trip</h2>

            <div className="summary-route">
              <span className="summary-time">{formatTime(trip.date)}</span>
              <div className="summary-stops">
                <span>{trip.from}</span>
                <span>{trip.to}</span>
              </div>
            </div>

            <div className="summary-block">
              <span className="summary-label">
                {passengers
                  ? `Seats (${selected.length}/${passengers})`
                  : "Seats"}
              </span>
              {sortedSeats.length ? (
                <div className="seat-chips">
                  {sortedSeats.map((seat) => (
                    <button
                      key={seat}
                      type="button"
                      className="seat-chip"
                      onClick={() => toggleSeat(seat)}
                      aria-label={`Remove seat ${seat}`}
                    >
                      Seat {seat}
                      <CloseIcon size={14} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="summary-empty">
                  Pick seats on the map to continue.
                </p>
              )}
            </div>

            <div className="summary-lines">
              <div>
                <span>
                  {selected.length || 0} × {formatPrice(trip.price)}
                </span>
                <span>{formatPrice(total)}</span>
              </div>
              <div className="summary-total">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            {error && (
              <div className="alert alert-error" role="alert" ref={alertRef}>
                <AlertIcon size={18} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              className="btn btn-primary btn-block summary-cta"
              disabled={departed || booking || selected.length === 0}
              onClick={handleBooking}
            >
              {ctaLabel}
            </button>

            <p className="summary-note">
              <ClockIcon size={16} />
              Seats you pick are held for you for {HOLD_MINUTES} minutes.
            </p>
          </aside>
        </div>
      </div>

      {/* Phones: total and the book button stay in reach at the bottom */}
      <div className="mobile-bar">
        <div className="mobile-bar-total">
          <span>{pluralize(selected.length, "seat")}</span>
          <strong>{formatPrice(total)}</strong>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={departed || booking || selected.length === 0}
          onClick={handleBooking}
        >
          {booking ? "Booking…" : departed ? "Departed" : "Book now"}
        </button>
      </div>
    </div>
  );
};

export default TripDetails;
