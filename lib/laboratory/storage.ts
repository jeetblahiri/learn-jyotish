import type { AyanamshaId, PlanetName } from "../jyotish";
import type { ExperimentOverrides } from "./experiment";
export const LAB_STORAGE_KEY = "drishti.laboratory.v1";
export interface LabInput {
  date: string;
  latitude: number;
  longitude: number;
  place: string;
  ayanamsha: AyanamshaId;
}
export interface SavedExperiment {
  id: string;
  title: string;
  hypothesis: string;
  createdAt: string;
  input: LabInput;
  overrides: ExperimentOverrides;
  selected: PlanetName;
}
const planetNames = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Rahu",
  "Ketu",
];
export function validExperiment(value: unknown): value is SavedExperiment {
  if (!value || typeof value !== "object") return false;
  const v = value as SavedExperiment;
  if (
    typeof v.id !== "string" ||
    typeof v.title !== "string" ||
    typeof v.hypothesis !== "string" ||
    typeof v.createdAt !== "string" ||
    !planetNames.includes(v.selected) ||
    !v.input ||
    !v.overrides ||
    typeof v.overrides.planets !== "object" ||
    v.overrides.planets === null
  )
    return false;
  if (
    typeof v.input.date !== "string" ||
    !Number.isFinite(Date.parse(v.input.date)) ||
    typeof v.input.place !== "string" ||
    !Number.isFinite(v.input.latitude) ||
    Math.abs(v.input.latitude) > 90 ||
    !Number.isFinite(v.input.longitude) ||
    Math.abs(v.input.longitude) > 180 ||
    !["lahiri", "raman-approx", "kp-approx"].includes(v.input.ayanamsha)
  )
    return false;
  if (
    v.overrides.ascendantLongitude !== undefined &&
    !Number.isFinite(v.overrides.ascendantLongitude)
  )
    return false;
  return Object.entries(v.overrides.planets).every(
    ([key, e]) =>
      planetNames.includes(key) &&
      e &&
      typeof e === "object" &&
      (e.longitude === undefined || Number.isFinite(e.longitude)) &&
      (e.retrograde === undefined || typeof e.retrograde === "boolean"),
  );
}
export function parseExperiments(text: string): SavedExperiment[] {
  const data: unknown = JSON.parse(text);
  if (
    !data ||
    typeof data !== "object" ||
    !("version" in data) ||
    data.version !== 1 ||
    !("experiments" in data) ||
    !Array.isArray(data.experiments) ||
    !data.experiments.every(validExperiment)
  )
    throw new Error("This file is not a valid Drishti laboratory v1 export.");
  return data.experiments;
}
export function readExperiments(): SavedExperiment[] {
  if (typeof window === "undefined") return [];
  try {
    const text = window.localStorage.getItem(LAB_STORAGE_KEY);
    return text ? parseExperiments(text) : [];
  } catch {
    return [];
  }
}
export function serializeExperiments(experiments: SavedExperiment[]) {
  return JSON.stringify(
    { format: "drishti-laboratory", version: 1, experiments },
    null,
    2,
  );
}
export function writeExperiments(experiments: SavedExperiment[]) {
  window.localStorage.setItem(
    LAB_STORAGE_KEY,
    serializeExperiments(experiments),
  );
}
