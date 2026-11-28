import { BusIcon } from "./Icons.jsx";
import {
  formatDay,
  formatPrice,
  formatTime,
  pluralize,
} from "../utils/format.js";

const LOW_SEATS = 5;

export default function TripCard({ trip, passengers, onSelect }) {
  const departed = new Date(trip.date) < new Date();
  const seatsLeft = trip.seatsLeft;
  const soldOut = seatsLeft === 0;
  const notEnough = !soldOut && seatsLeft != null && seatsLeft < passengers;
  const unavailable = departed || soldOut || notEnough;
  const total = trip.price * passengers;

  let availability = null;
  if (departed) availability = { cls: "neutral", text: "Departed" };
  else if (soldOut) availability = { cls: "critical", text: "Sold out" };
  else if (notEnough)
    availability = { cls: "critical", text: `Only ${seatsLeft} left` };
  else if (seatsLeft != null && seatsLeft <= LOW_SEATS)
    availability = { cls: "warning", text: `Only ${seatsLeft} left` };
  else if (seatsLeft != null)
    availability = { cls: "success", text: `${seatsLeft} seats left` };

  return (
    <article className={`trip-card${unavailable ? " unavailable" : ""}`}>
      <div className="trip-main">
        <div className="trip-when">
          <span className="trip-time">{formatTime(trip.date)}</span>
          <span className="trip-day">{formatDay(trip.date)}</span>
        </div>

        <div className="trip-route" aria-label={`${trip.from} to ${trip.to}`}>
          <span className="trip-city">{trip.from}</span>
          <span className="trip-line" aria-hidden="true">
            <span className="trip-line-icon">
              <BusIcon size={16} />
            </span>
          </span>
          <span className="trip-city">{trip.to}</span>
        </div>

        <div className="trip-tags">
          {trip.busNumber && <span className="tag">Bus {trip.busNumber}</span>}
          {availability && (
            <span className={`tag tag-${availability.cls}`}>
              {availability.text}
            </span>
          )}
        </div>
      </div>

      <div className="trip-buy">
        <div className="trip-price">
          <span className="trip-price-value">{formatPrice(total)}</span>
          <span className="trip-price-note">
            {passengers > 1
              ? `${pluralize(passengers, "adult")} · ${formatPrice(trip.price)} each`
              : "per person"}
          </span>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={unavailable}
          onClick={() => onSelect(trip)}
        >
          {departed ? "Departed" : soldOut ? "Sold out" : "Select seats"}
        </button>
      </div>
    </article>
  );
}

export function TripCardSkeleton() {
  return (
    <div className="trip-card skeleton" aria-hidden="true">
      <div className="trip-main">
        <span className="sk sk-lg" />
        <span className="sk sk-md" />
        <span className="sk sk-sm" />
      </div>
      <div className="trip-buy">
        <span className="sk sk-md" />
        <span className="sk sk-btn" />
      </div>
    </div>
  );
}
