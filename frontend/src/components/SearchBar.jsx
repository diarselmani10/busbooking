import { useRef, useState } from "react";
import CityInput from "./CityInput.jsx";
import { SearchIcon, SwapIcon } from "./Icons.jsx";
import { todayInput } from "../utils/format.js";
import { CITIES, MAX_PASSENGERS } from "../utils/constants.js";

// Match a typed city to its canonical spelling ("prishtina" -> "Prishtina").
const normalizeCity = (value) =>
  CITIES.find((c) => c.toLowerCase() === value.trim().toLowerCase()) ??
  value.trim();

export default function SearchBar({ initial, onSearch }) {
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [date, setDate] = useState(initial.date);
  const [passengers, setPassengers] = useState(initial.passengers);
  const [error, setError] = useState("");
  const fromRef = useRef(null);
  const toRef = useRef(null);

  const submit = (e) => {
    e.preventDefault();
    const f = normalizeCity(from);
    const t = normalizeCity(to);
    if (!f) {
      setError("Where are you leaving from?");
      fromRef.current?.focus();
      return;
    }
    if (!t) {
      setError("Where are you going?");
      toRef.current?.focus();
      return;
    }
    if (f === t) {
      setError("Pick two different cities.");
      return;
    }
    setError("");
    setFrom(f);
    setTo(t);
    onSearch({ from: f, to: t, date, passengers });
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <form className="search-bar" onSubmit={submit} noValidate>
      <div className="sb-route">
        <CityInput
          label="From"
          placeholder="Leaving from"
          value={from}
          onChange={setFrom}
          cities={CITIES}
          inputRef={fromRef}
        />
        <button
          type="button"
          className="sb-swap"
          onClick={swap}
          aria-label="Swap departure and destination"
          title="Swap"
        >
          <SwapIcon size={18} />
        </button>
        <CityInput
          label="To"
          placeholder="Going to"
          value={to}
          onChange={setTo}
          cities={CITIES}
          inputRef={toRef}
        />
      </div>

      <div className="sb-field sb-date">
        <label htmlFor="sb-date">Date</label>
        <input
          id="sb-date"
          type="date"
          value={date}
          min={todayInput()}
          onChange={(e) => setDate(e.target.value || todayInput())}
        />
      </div>

      <div className="sb-field sb-passengers">
        <label htmlFor="sb-passengers">Passengers</label>
        <select
          id="sb-passengers"
          value={passengers}
          onChange={(e) => setPassengers(Number(e.target.value))}
        >
          {Array.from({ length: MAX_PASSENGERS }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? "adult" : "adults"}
            </option>
          ))}
        </select>
      </div>

      <button type="submit" className="sb-submit">
        <SearchIcon size={20} />
        <span>Search</span>
      </button>

      {error && (
        <p className="sb-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
