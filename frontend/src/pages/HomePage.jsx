import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../Api.jsx";
import SearchBar from "../components/SearchBar.jsx";
import { MAX_PASSENGERS } from "../utils/constants.js";
import TripCard, { TripCardSkeleton } from "../components/TripCard.jsx";
import ChatbotWidget from "../components/ChatbotWidget.jsx";
import {
  ArrowRightIcon,
  ChatIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SeatIcon,
  TicketIcon,
  ZapIcon,
  BusIcon,
} from "../components/Icons.jsx";
import {
  addDays,
  formatDay,
  formatLongDay,
  isSunday,
  pluralize,
  todayInput,
} from "../utils/format.js";
import "../styles/navbar.css";
import "../styles/home.css";

const POPULAR_ROUTES = [
  ["Prishtina", "Prizren"],
  ["Prishtina", "Peja"],
  ["Ferizaj", "Prishtina"],
  ["Gjilan", "Prishtina"],
  ["Mitrovica", "Prishtina"],
  ["Prizren", "Peja"],
];

const FEATURES = [
  {
    icon: SeatIcon,
    title: "Live seat map",
    text: "See which seats are free, taken or being picked by someone else, in real time.",
  },
  {
    icon: ZapIcon,
    title: "Instant confirmation",
    text: "Your seats are confirmed the moment you book. No waiting, no phone calls.",
  },
  {
    icon: TicketIcon,
    title: "All tickets in one place",
    text: "Find every upcoming and past trip under My bookings.",
  },
  {
    icon: ChatIcon,
    title: "Booking assistant",
    text: "Ask the chat assistant in English or Albanian and let it book for you.",
  },
];

const SORTS = [
  { id: "time", label: "Earliest" },
  { id: "price", label: "Cheapest" },
];

const readQuery = (params) => {
  const today = todayInput();
  const date = params.get("date");
  const passengers = Number(params.get("passengers"));
  return {
    from: params.get("from") || "",
    to: params.get("to") || "",
    date: date && date >= today ? date : today,
    passengers:
      Number.isInteger(passengers) && passengers >= 1
        ? Math.min(passengers, MAX_PASSENGERS)
        : 1,
  };
};

const HomePage = () => {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const query = useMemo(() => readQuery(params), [params]);
  const searched = Boolean(query.from && query.to);
  const searchKey = `${query.from}|${query.to}|${query.date}`;

  // Results are stored with the search they belong to, so "loading" is just
  // "the newest results are for a different search".
  const [results, setResults] = useState({ key: null, trips: [], error: "" });
  const [sort, setSort] = useState("time");
  const loading = searched && results.key !== searchKey;

  useEffect(() => {
    if (!searched) return;
    let cancelled = false;
    api
      .get("/trips/search", {
        params: { from: query.from, to: query.to, date: query.date },
      })
      .then((res) => {
        if (!cancelled)
          setResults({ key: searchKey, trips: res.data, error: "" });
      })
      .catch((err) => {
        if (cancelled) return;
        // The API answers 404 when there are simply no trips that day.
        const error =
          err.response?.status === 404
            ? ""
            : "We couldn't load trips right now. Please try again.";
        setResults({ key: searchKey, trips: [], error });
      });
    return () => {
      cancelled = true;
    };
  }, [searched, searchKey, query.from, query.to, query.date]);

  const trips = useMemo(() => {
    const list = [...results.trips];
    if (sort === "price") list.sort((a, b) => a.price - b.price);
    else list.sort((a, b) => new Date(a.date) - new Date(b.date));
    return list;
  }, [results.trips, sort]);

  const search = (next) => {
    setParams({
      from: next.from,
      to: next.to,
      date: next.date,
      passengers: String(next.passengers),
    });
  };

  const changeDate = (date) => search({ ...query, date });

  const selectTrip = (trip) =>
    navigate(`/trips/${trip.id}?passengers=${query.passengers}`);

  // A week of dates around the selected one, never before today.
  const today = todayInput();
  const stripStart =
    addDays(query.date, -3) < today ? today : addDays(query.date, -3);
  const days = Array.from({ length: 7 }, (_, i) => addDays(stripStart, i));
  const cheapest = trips.length ? Math.min(...trips.map((t) => t.price)) : null;
  // Only highlight the cheapest trip when prices actually differ.
  const showCheapest = trips.some((t) => t.price !== cheapest);

  return (
    <div className="home">
      <section className={`hero${searched ? " hero-compact" : ""}`}>
        <div className="hero-inner">
          {!searched && (
            <>
              <h1>Bus tickets across Kosovo</h1>
              <p className="hero-sub">
                Compare departures, choose your seat on a live seat map and book
                in seconds.
              </p>
            </>
          )}
          {/* Remount when the URL changes so the fields show that search */}
          <SearchBar
            key={params.toString()}
            initial={query}
            onSearch={search}
          />
        </div>
      </section>

      {searched ? (
        <section className="results container" aria-live="polite">
          <header className="results-head">
            <div>
              <h2 className="results-title">
                {query.from}
                <ArrowRightIcon size={22} />
                {query.to}
              </h2>
              <p className="results-sub">
                {formatLongDay(`${query.date}T12:00:00`)} ·{" "}
                {pluralize(query.passengers, "adult")}
              </p>
            </div>
          </header>

          <div className="date-strip" role="tablist" aria-label="Travel date">
            <button
              type="button"
              className="date-nav"
              onClick={() => changeDate(addDays(query.date, -1))}
              disabled={query.date <= today}
              aria-label="Previous day"
            >
              <ChevronLeftIcon size={18} />
            </button>
            <div className="date-days">
              {days.map((d) => {
                const [weekday, ...rest] = formatDay(`${d}T12:00:00`).split(
                  " ",
                );
                return (
                  <button
                    key={d}
                    type="button"
                    role="tab"
                    aria-selected={d === query.date}
                    className={`date-day${d === query.date ? " active" : ""}`}
                    onClick={() => changeDate(d)}
                  >
                    <span className="date-weekday">
                      {d === today ? "Today" : weekday.replace(",", "")}
                    </span>
                    <span className="date-num">{rest.join(" ")}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="date-nav"
              onClick={() => changeDate(addDays(query.date, 1))}
              aria-label="Next day"
            >
              <ChevronRightIcon size={18} />
            </button>
          </div>

          {!loading && trips.length > 0 && (
            <div className="results-toolbar">
              <span className="results-count">
                {pluralize(trips.length, "trip")} found
              </span>
              <div className="segmented" role="group" aria-label="Sort trips">
                {SORTS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={sort === s.id ? "active" : ""}
                    aria-pressed={sort === s.id}
                    onClick={() => setSort(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="trip-list">
            {loading &&
              Array.from({ length: 3 }, (_, i) => <TripCardSkeleton key={i} />)}

            {!loading &&
              trips.map((trip) => (
                <div key={trip.id} className="trip-item">
                  {sort === "time" &&
                    showCheapest &&
                    trip.price === cheapest && (
                      <span className="trip-badge">Cheapest</span>
                    )}
                  <TripCard
                    trip={trip}
                    passengers={query.passengers}
                    onSelect={selectTrip}
                  />
                </div>
              ))}

            {!loading && trips.length === 0 && (
              <div className="empty-state">
                <span className="empty-icon">
                  <BusIcon size={28} />
                </span>
                <h3>
                  {results.error
                    ? "Something went wrong"
                    : "No buses on this day"}
                </h3>
                <p>
                  {results.error ||
                    (isSunday(query.date)
                      ? "Buses don't run on Sundays. Try another day."
                      : `We couldn't find any buses from ${query.from} to ${query.to} on this date.`)}
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => changeDate(addDays(query.date, 1))}
                >
                  Try the next day
                  <ArrowRightIcon size={18} />
                </button>
              </div>
            )}
          </div>
        </section>
      ) : (
        <>
          <section className="container section">
            <h2 className="section-title">Popular routes</h2>
            <div className="route-grid">
              {POPULAR_ROUTES.map(([from, to]) => (
                <button
                  key={`${from}-${to}`}
                  type="button"
                  className="route-card"
                  onClick={() =>
                    search({ from, to, date: today, passengers: 1 })
                  }
                >
                  <span className="route-icon">
                    <BusIcon size={20} />
                  </span>
                  <span className="route-names">
                    <span>{from}</span>
                    <ArrowRightIcon size={16} />
                    <span>{to}</span>
                  </span>
                  <span className="route-cta" aria-hidden="true">
                    <ChevronRightIcon size={18} />
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="container section">
            <h2 className="section-title">Why book with us</h2>
            <div className="feature-grid">
              {FEATURES.map(({ icon, title, text }) => {
                const Icon = icon;
                return (
                  <div key={title} className="feature">
                    <span className="feature-icon">
                      <Icon size={22} />
                    </span>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      <ChatbotWidget />
    </div>
  );
};

export default HomePage;
