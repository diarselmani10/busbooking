import { BusIcon } from "./Icons.jsx";
import {
  formatDay,
  formatPrice,
  formatTime,
  pluralize,
} from "../utils/format.js";

const STATUS = {
  CONFIRMED: { cls: "success", label: "Confirmed" },
  PENDING: { cls: "warning", label: "Pending" },
  CANCELLED: { cls: "critical", label: "Cancelled" },
};

// A booking shown as a paper-style ticket: trip on the left, a perforated
// stub with seats, total and booking number on the right.
export default function Ticket({ trip, seats, status, bookingId, past }) {
  const sorted = [...seats].sort((a, b) => a - b);
  const total = trip.price * sorted.length;
  const state = STATUS[status] ?? { cls: "neutral", label: status };

  return (
    <article className={`ticket${past ? " ticket-past" : ""}`}>
      <div className="ticket-main">
        <div className="ticket-top">
          <span className="ticket-date">{formatDay(trip.date)}</span>
          {status && (
            <span className={`tag tag-${state.cls}`}>
              {past && status === "CONFIRMED" ? "Completed" : state.label}
            </span>
          )}
        </div>

        <div className="ticket-time">{formatTime(trip.date)}</div>

        <div className="ticket-route" aria-label={`${trip.from} to ${trip.to}`}>
          <span className="ticket-city">{trip.from}</span>
          <span className="trip-line" aria-hidden="true">
            <span className="trip-line-icon">
              <BusIcon size={16} />
            </span>
          </span>
          <span className="ticket-city">{trip.to}</span>
        </div>

        <div className="ticket-meta">
          {trip.bus?.busNumber && <span>Bus {trip.bus.busNumber}</span>}
          <span>{pluralize(sorted.length, "passenger")}</span>
        </div>
      </div>

      <div className="ticket-stub">
        <div>
          <span className="ticket-label">
            {sorted.length === 1 ? "Seat" : "Seats"}
          </span>
          <span className="ticket-seats">{sorted.join(", ")}</span>
        </div>
        <div>
          <span className="ticket-label">Total</span>
          <span className="ticket-total">{formatPrice(total)}</span>
        </div>
        {bookingId != null && (
          <span className="ticket-ref">Booking #{bookingId}</span>
        )}
      </div>
    </article>
  );
}
