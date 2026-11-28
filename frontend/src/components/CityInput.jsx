import { useId, useState } from "react";
import { PinIcon } from "./Icons.jsx";

// Text input with a filterable city list (keyboard + mouse), used in the
// search bar for "From" and "To".
export default function CityInput({
  label,
  value,
  onChange,
  cities,
  placeholder,
  inputRef,
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const query = value.trim().toLowerCase();
  const exact = cities.some((c) => c.toLowerCase() === query);
  const options =
    !query || exact
      ? cities
      : cities.filter((c) => c.toLowerCase().includes(query));

  const choose = (city) => {
    onChange(city);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && open && options[active]) {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="sb-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        ref={inputRef}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && options.length > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => {
          setOpen(true);
          setActive(0);
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {open && options.length > 0 && (
        <ul className="city-list" id={`${id}-list`} role="listbox">
          {options.map((city, i) => (
            <li
              key={city}
              role="option"
              aria-selected={i === active}
              className={i === active ? "active" : ""}
              // mousedown fires before the input's blur closes the list
              onMouseDown={(e) => {
                e.preventDefault();
                choose(city);
              }}
              onMouseEnter={() => setActive(i)}
            >
              <PinIcon size={16} />
              {city}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
