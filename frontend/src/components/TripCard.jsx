import { formatPrice, formatTime, pluralize } from "../utils/format.js";

const LOW_SEATS = 5;

const availability = (trip, passengers, departed) => {
  const left = trip.seatsLeft;
  if (departed) return { cls: "neutral", text: "Already left" };
  if (left == null) return null;
  if (left === 0) return { cls: "critical", text: "Sold out" };
  if (left < passengers || left <= LOW_SEATS)
    return {
      cls: "critical",
      text: `Only ${pluralize(left, "seat")} left`,
    };
  return { cls: "success", text: `${left} seats left` };
};

export default function TripCard({ trip, passengers, onSelect }) {
  const departed = new Date(trip.date) < new Date();
  const soldOut = trip.seatsLeft === 0;
  const unavailable =
    departed || (trip.seatsLeft != null && trip.seatsLeft < passengers);
  const seats = availability(trip, passengers, departed);

  return (
    <article className={`trip-card${unavailable ? " unavailable" : ""}`}>
      <div className="trip-time">{formatTime(trip.date)}</div>

      <div className="trip-info">
        <h3 className="trip-route">
          {trip.from} to {trip.to}
        </h3>
        {trip.busNumber && <p className="trip-bus">Bus {trip.busNumber}</p>}
        {seats && <p className={`status status-${seats.cls}`}>{seats.text}</p>}
      </div>

      <div className="trip-price">
        <strong>{formatPrice(trip.price * passengers)}</strong>
        <span>
          {passengers > 1 ? `${formatPrice(trip.price)} each` : "per person"}
        </span>
      </div>

      <button
        type="button"
        className="btn btn-primary"
        disabled={unavailable}
        onClick={() => onSelect(trip)}
      >
        {departed
          ? "Departed"
          : soldOut
            ? "Sold out"
            : unavailable
              ? "Not enough seats"
              : "Choose seats"}
      </button>
    </article>
  );
}

export function TripCardSkeleton() {
  return (
    <div className="trip-card" aria-hidden="true">
      <span className="sk sk-time" />
      <span className="trip-info">
        <span className="sk sk-lg" />
        <span className="sk sk-md" />
      </span>
      <span className="sk sk-btn" />
    </div>
  );
}
