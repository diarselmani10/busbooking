// Shared formatting helpers so every page shows dates, times and prices
// the same way.

const priceFormat = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
});

export const formatPrice = (value) => priceFormat.format(Number(value) || 0);

export const formatTime = (date) =>
  new Date(date).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

// "Thu, 12 Nov"
export const formatDay = (date) =>
  new Date(date).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

// "Thursday, 12 November 2026"
export const formatLongDay = (date) =>
  new Date(date).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

// Local calendar date as YYYY-MM-DD (toISOString would shift to UTC).
export const toDateInput = (date) => {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const todayInput = () => toDateInput(new Date());

export const addDays = (dateInput, days) => {
  const d = new Date(`${dateInput}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateInput(d);
};

export const isSunday = (dateInput) =>
  new Date(`${dateInput}T12:00:00`).getDay() === 0;

export const pluralize = (n, one, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
