// The app's own drawings: the small bus in the logo, and the bus on the road
// used on the home and login pages.

const WINDOWS = [18, 92, 166, 240];
const WHEELS = [96, 336];

export function BusLogo() {
  return (
    <svg
      className="bus-logo"
      width="34"
      height="24"
      viewBox="0 0 34 24"
      aria-hidden="true"
    >
      <rect y="1" width="34" height="18" rx="5" fill="var(--accent)" />
      <rect x="4" y="5" width="7" height="6" rx="1" fill="var(--primary)" />
      <rect x="13" y="5" width="7" height="6" rx="1" fill="var(--primary)" />
      <rect x="22" y="5" width="8" height="9" rx="1" fill="var(--primary)" />
      <circle cx="9" cy="19" r="4" fill="var(--ink-deep)" />
      <circle cx="25" cy="19" r="4" fill="var(--ink-deep)" />
    </svg>
  );
}

export function BusDrawing() {
  return (
    <svg className="bus-drawing" viewBox="0 0 490 186" aria-hidden="true">
      <path
        d="M26 0H430Q462 0 470 34L482 92Q486 108 486 122V146Q486 156 476 156H12Q0 156 0 144V26Q0 0 26 0Z"
        fill="#fff"
      />
      <path d="M0 104H484Q486 112 486 122V132H0Z" fill="var(--accent)" />
      <g fill="var(--primary-dark)">
        {WINDOWS.map((x) => (
          <rect key={x} x={x} y="20" width="66" height="56" rx="6" />
        ))}
        <rect x="314" y="20" width="54" height="56" rx="6" />
        <path d="M424 20H442Q452 20 455 32L466 76Q468 84 460 84H430Q424 84 424 78Z" />
      </g>
      <g stroke="var(--primary-dark)" strokeWidth="3">
        <rect x="378" y="20" width="38" height="124" rx="6" fill="#dce4fa" />
        <path d="M397 22V142" />
      </g>
      <rect x="472" y="112" width="12" height="14" rx="4" fill="#fff" />
      {WHEELS.map((x) => (
        <g key={x}>
          <circle
            cx={x}
            cy="154"
            r="28"
            fill="var(--ink-deep)"
            stroke="#fff"
            strokeWidth="5"
          />
          <circle cx={x} cy="154" r="10" fill="#b9c6ee" />
        </g>
      ))}
    </svg>
  );
}

// Hills and road that fill the bottom of a blue panel, behind its content.
export function Landscape() {
  return (
    <div className="landscape" aria-hidden="true">
      <svg viewBox="0 0 1280 210" preserveAspectRatio="none">
        <path
          d="M0 130 150 50 260 105 430 0 600 98 760 26 900 88 1050 10 1280 115V210H0Z"
          fill="var(--hill)"
        />
        <path
          d="M0 170 220 105 420 158 640 98 860 162 1080 94 1280 150V210H0Z"
          fill="var(--primary-dark)"
        />
      </svg>
      <div className="landscape-road" />
    </div>
  );
}
