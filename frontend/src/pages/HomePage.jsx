import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../Api.jsx";
import SearchBar from "../components/SearchBar.jsx";
import { MAX_PASSENGERS } from "../utils/constants.js";
import TripCard, { TripCardSkeleton } from "../components/TripCard.jsx";
import ChatbotWidget from "../components/ChatbotWidget.jsx";
import { BusDrawing, Landscape } from "../components/BusArt.jsx";
import { ArrowRightIcon, BusIcon } from "../components/Icons.jsx";
import {
  addDays,
  formatDay,
  formatLongDay,
  formatPrice,
  formatTime,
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

const FAQS = [
  {
    q: "How long is my seat held?",
    a: "Five minutes from when you pick it. Nobody else can book it during that time.",
  },
  {
    q: "How many seats can I book?",
    a: `Up to ${MAX_PASSENGERS} seats per trip on one account.`,
  },
  { q: "Do buses run on Sundays?", a: "No. Buses run Monday to Saturday." },
  {
    q: "Where do I find my ticket?",
    a: "Under My bookings, right after you book.",
  },
];

const TIMES = [
  { id: "morning", label: "Morning, before 12:00", from: 0, to: 12 },
  { id: "afternoon", label: "Afternoon, 12:00 to 17:00", from: 12, to: 17 },
  { id: "evening", label: "Evening, from 17:00", from: 17, to: 24 },
];

const inTime = (trip, time) => {
  const hour = new Date(trip.date).getHours();
  return hour >= time.from && hour < time.to;
};

const isFull = (trip) => trip.seatsLeft === 0;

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
  const [times, setTimes] = useState([]);
  const [hideFull, setHideFull] = useState(false);
  // Phones only: the search form and filters stay folded until asked for.
  const [editing, setEditing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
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
    const list = results.trips.filter(
      (trip) =>
        (!times.length ||
          TIMES.some((t) => times.includes(t.id) && inTime(trip, t))) &&
        !(hideFull && isFull(trip)),
    );
    if (sort === "price") list.sort((a, b) => a.price - b.price);
    else list.sort((a, b) => new Date(a.date) - new Date(b.date));
    return list;
  }, [results.trips, sort, times, hideFull]);

  const toggleTime = (id) =>
    setTimes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    );

  const clearFilters = () => {
    setTimes([]);
    setHideFull(false);
  };

  const search = (next) => {
    setEditing(false);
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
  const sorts = trips.length
    ? [
        {
          id: "time",
          label: "Earliest",
          value: formatTime(Math.min(...trips.map((t) => new Date(t.date)))),
        },
        {
          id: "price",
          label: "Cheapest",
          value: formatPrice(Math.min(...trips.map((t) => t.price))),
        },
      ]
    : [];
  const hasResults = !loading && results.trips.length > 0;

  // Remount when the URL changes so the fields show that search.
  const searchBar = (
    <SearchBar
      key={params.toString()}
      initial={query}
      onSearch={search}
      compact={searched}
    />
  );

  return (
    <div className="home">
      {searched ? (
        <>
          <section className={`search-head${editing ? " editing" : ""}`}>
            <div className="container">
              <button
                type="button"
                className="search-summary"
                aria-expanded={editing}
                onClick={() => setEditing(!editing)}
              >
                <span>
                  <strong>
                    {query.from} to {query.to}
                  </strong>
                  {formatDay(`${query.date}T12:00:00`)},{" "}
                  {pluralize(query.passengers, "adult")}
                </span>
                <span className="search-change">
                  {editing ? "Close" : "Change"}
                </span>
              </button>
              {searchBar}
            </div>
          </section>

          <div className="date-strip" role="group" aria-label="Travel date">
            <div className="date-days">
              {days.map((d) => {
                const [weekday, ...rest] = formatDay(`${d}T12:00:00`).split(
                  " ",
                );
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={d === query.date}
                    className="date-day"
                    onClick={() => changeDate(d)}
                  >
                    <span className="date-weekday">
                      {d === today ? "Today" : weekday.replace(",", "")}
                    </span>
                    {rest.join(" ")}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="results container">
            <header className="results-head">
              <h1>
                {query.from} to {query.to}
              </h1>
              <p>
                {formatLongDay(`${query.date}T12:00:00`)},{" "}
                {pluralize(query.passengers, "adult")}
              </p>
            </header>

            <div className="results-layout">
              {hasResults && (
                <aside
                  className={`filters${showFilters ? " open" : ""}`}
                  aria-label="Filters"
                >
                  <button
                    type="button"
                    className="btn btn-secondary filters-toggle"
                    aria-expanded={showFilters}
                    onClick={() => setShowFilters(!showFilters)}
                  >
                    {showFilters ? "Hide filters" : "Filter by time and seats"}
                  </button>
                  <div className="filters-body">
                    <fieldset>
                      <legend>Departure time</legend>
                      {TIMES.map((t) => (
                        <label key={t.id} className="check">
                          <input
                            type="checkbox"
                            checked={times.includes(t.id)}
                            onChange={() => toggleTime(t.id)}
                          />
                          <span>{t.label}</span>
                          <span className="check-count">
                            {results.trips.filter((x) => inTime(x, t)).length}
                          </span>
                        </label>
                      ))}
                    </fieldset>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={hideFull}
                        onChange={(e) => setHideFull(e.target.checked)}
                      />
                      <span>Hide full buses</span>
                    </label>
                  </div>
                </aside>
              )}

              <section
                className="results-main"
                aria-label="Trips"
                aria-live="polite"
              >
                {hasResults && sorts.length > 0 && (
                  <div className="sorts" role="group" aria-label="Sort trips">
                    {sorts.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={sort === s.id}
                        onClick={() => setSort(s.id)}
                      >
                        {s.label}
                        <span>{s.value}</span>
                      </button>
                    ))}
                  </div>
                )}

                {loading && [0, 1, 2].map((i) => <TripCardSkeleton key={i} />)}

                {!loading &&
                  trips.map((trip) => (
                    <TripCard
                      key={trip.id}
                      trip={trip}
                      passengers={query.passengers}
                      onSelect={selectTrip}
                    />
                  ))}

                {hasResults && trips.length === 0 && (
                  <div className="empty-state">
                    <h3>No buses match your filters</h3>
                    <p>Clear them to see every bus on this day.</p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={clearFilters}
                    >
                      Clear filters
                    </button>
                  </div>
                )}

                {!loading && results.trips.length === 0 && (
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
                      className="btn btn-primary"
                      onClick={() => changeDate(addDays(query.date, 1))}
                    >
                      Try the next day
                    </button>
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      ) : (
        <>
          <section className="hero">
            <Landscape />
            <div className="container hero-inner">
              <div className="hero-text">
                <h1>Bus tickets across Kosovo</h1>
                <p>Compare departures and pick your own seat.</p>
              </div>
              <BusDrawing />
            </div>
          </section>
          <div className="container hero-search">{searchBar}</div>

          <section className="container section">
            <h2>Popular routes</h2>
            <div className="route-list">
              {POPULAR_ROUTES.map(([from, to]) => (
                <button
                  key={`${from}-${to}`}
                  type="button"
                  onClick={() =>
                    search({ from, to, date: today, passengers: 1 })
                  }
                >
                  {from} to {to}
                  <ArrowRightIcon size={22} />
                </button>
              ))}
            </div>
          </section>

          <section className="container section">
            <div className="ask">
              <div>
                <h2>Rather just ask?</h2>
                <p>
                  The booking assistant finds buses, compares prices and books
                  your seat. It speaks English and Albanian.
                </p>
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => setChatOpen(true)}
                >
                  Open the assistant
                </button>
              </div>
              <div className="ask-chat" lang="sq" aria-hidden="true">
                <p>A ka autobus për Prizren nesër?</p>
                <p>
                  Po, nesër ka autobusë nga Prishtina në Prizren. Sa vende
                  dëshironi?
                </p>
              </div>
            </div>
          </section>

          <section className="container section faq">
            <h2>Good to know before you book</h2>
            <div>
              {FAQS.map(({ q, a }, i) => (
                <details key={q} open={i === 0}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>
        </>
      )}

      <ChatbotWidget open={chatOpen} setOpen={setChatOpen} />
    </div>
  );
};

export default HomePage;
