import type { PlanetName } from "../jyotish";

export type ChartFocus =
  | { kind: "house"; house: number }
  | { kind: "planet"; planet: PlanetName };

export type AcademyLens =
  | "placements"
  | "graha"
  | "rashi"
  | "lordship"
  | "combined";

export type AspectDirection = "from" | "to";
export type AcademyChartStyle = "north" | "south";

export type IntuitionWidgetId =
  | "house-architecture"
  | "orbital-symmetry"
  | "graha-strength"
  | "functional-lagna"
  | "drishti-tracer"
  | "varga-magnifier"
  | "nakshatra-dasha"
  | "synthesis-protocol";

export const houseFocus = (house: number): ChartFocus => ({ kind: "house", house });
export const planetFocus = (planet: PlanetName): ChartFocus => ({ kind: "planet", planet });
