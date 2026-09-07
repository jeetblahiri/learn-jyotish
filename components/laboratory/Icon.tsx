import type { CSSProperties } from "react";
export type IconName =
  | "orbit"
  | "chart"
  | "experiment"
  | "book"
  | "gym"
  | "cases"
  | "texts"
  | "search"
  | "note"
  | "arrow"
  | "play"
  | "pause"
  | "reset"
  | "pin"
  | "settings"
  | "close"
  | "menu"
  | "layers"
  | "expand"
  | "check"
  | "time"
  | "sun";
const paths: Record<IconName, string> = {
  orbit: "M21 12a9 9 0 1 1-9-9 M3 18C-1 12 14-1 20 4S9 26 3 18 M12 10v4m-2-2h4",
  chart: "M3 3h18v18H3z M3 3l18 18M21 3L3 21M12 3l9 9-9 9-9-9z",
  experiment: "M9 3h6m-5 0v7L4 20q0 1 2 1h12q2 0 2-1l-6-10V3M7 15h10",
  book: "M12 5v16M12 5Q7 2 3 4v15q5-2 9 2 4-4 9-2V4q-4-2-9 1",
  gym: "M8 5H5v14h3m8-14h3v14h-3M2 9v6m20-6v6M8 12h8",
  cases: "M3 7h18v14H3zM8 7V3h8v4M3 12h18m-10-2h2v4h-2z",
  texts: "M5 3h13v18H5q-3-2 0-4h13M5 3v14m4-10h5m-5 4h5",
  search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14m5 12 6 6",
  note: "M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  play: "m8 5 11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  reset: "M4 9a8 8 0 1 1 0 6M4 3v6h6",
  pin: "M12 22s7-8 7-14A7 7 0 0 0 5 8c0 6 7 14 7 14M12 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  settings: "M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-5 0v6",
  close: "m6 6 12 12M6 18 18 6",
  menu: "M4 6h16M4 12h16M4 18h16",
  layers: "m12 3 10 6-10 6L2 9zM2 13l10 6 10-6M2 17l10 6 10-6",
  expand: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5",
  check: "m4 12 5 5L20 6",
  time: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18m0 4v5l4 2",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
};
export default function Icon({
  name,
  size = 20,
  style,
}: {
  name: IconName;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      <path d={paths[name]} />
    </svg>
  );
}
