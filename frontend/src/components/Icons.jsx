// Small inline SVG icon set (stroke icons, inherit the text colour).

const base = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

const make = (children) => {
  const Icon = ({ size, ...props }) => (
    <svg {...base} {...(size && { width: size, height: size })} {...props}>
      {children}
    </svg>
  );
  return Icon;
};

export const BusIcon = make(
  <>
    <rect x="4" y="3" width="16" height="15" rx="3" />
    <path d="M4 11h16M8 21v-3M16 21v-3" />
    <circle cx="8" cy="14.5" r="0.6" fill="currentColor" />
    <circle cx="16" cy="14.5" r="0.6" fill="currentColor" />
  </>,
);

export const SwapIcon = make(
  <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />,
);

export const CalendarIcon = make(
  <>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M16 3v4M8 3v4M3 10h18" />
  </>,
);

export const UserIcon = make(
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </>,
);

export const PinIcon = make(
  <>
    <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" />
    <circle cx="12" cy="9" r="2.5" />
  </>,
);

export const SearchIcon = make(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </>,
);

export const ArrowRightIcon = make(<path d="M5 12h14M13 6l6 6-6 6" />);

export const ArrowLeftIcon = make(<path d="M19 12H5M11 18l-6-6 6-6" />);

export const ChevronLeftIcon = make(<path d="m15 18-6-6 6-6" />);

export const ChevronRightIcon = make(<path d="m9 18 6-6-6-6" />);

export const CheckIcon = make(<path d="M20 6 9 17l-5-5" />);

export const CheckCircleIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12 3 3 5-6" />
  </>,
);

export const SeatIcon = make(
  <path d="M7 13V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v7M5 13h14v4H5zM7 17v3M17 17v3" />,
);

export const ZapIcon = make(<path d="M13 2 4 14h7l-1 8 9-12h-7z" />);

export const TicketIcon = make(
  <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4zM14 6v12" />,
);

export const ChatIcon = make(
  <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />,
);

export const ClockIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>,
);

export const AlertIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v5M12 16h.01" />
  </>,
);

export const SteeringIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M12 14.5V21M9.6 11.2 3.3 9.6M14.4 11.2l6.3-1.6" />
  </>,
);

export const LogoutIcon = make(
  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
);

export const CloseIcon = make(<path d="M18 6 6 18M6 6l12 12" />);
