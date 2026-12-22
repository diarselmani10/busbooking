import { formatDay, formatPrice, formatTime } from "../utils/format.js";

const STATUS = {
  CONFIRMED: { cls: "success", label: "Confirmed" },
  PENDING: { cls: "warning", label: "Waiting for confirmation" },
  CANCELLED: { cls: "critical", label: "Cancelled" },
};

// A booking shown as a ticket: departure on the left, the trip in the middle
// and a tear-off stub with seats and total on the right.
export default function Ticket({ trip, seats, status, bookingId, past }) {
  const sorted = [...seats].sort((a, b) => a - b);
  const state = STATUS[status] ?? { cls: "neutral", label: status };
  const details = [
    trip.bus?.busNumber && `Bus ${trip.bus.busNumber}`,
    bookingId != null && `booking ${bookingId}`,
  ].filter(Boolean);

  return (
    <article className={`ticket${past ? " ticket-past" : ""}`}>
      <div className="ticket-when">
        <span className="ticket-date">{formatDay(trip.date)}</span>
        <span className="ticket-time">{formatTime(trip.date)}</span>
      </div>

      <div className="ticket-main">
        <h2 className="ticket-route">
          {trip.from} to {trip.to}
        </h2>
        {details.length > 0 && (
          <p className="ticket-meta">{details.join(", ")}</p>
        )}
        {status && (
          <p className={`status status-${state.cls}`}>
            {past && status === "CONFIRMED" ? "Completed" : state.label}
          </p>
        )}
      </div>

      <dl className="ticket-stub">
        <div>
          <dt>{sorted.length === 1 ? "Seat" : "Seats"}</dt>
          <dd>{sorted.join(", ")}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>{formatPrice(trip.price * sorted.length)}</dd>
        </div>
      </dl>
    </article>
  );
}
