import {
  allSupportedVargas,
  aspectsFrom,
  calculateChart,
  detectYogaCandidates,
  dignityOf,
  housesRuled,
  lordOfSign,
  nakshatraAt,
  normalizeDegrees,
  SIGNS,
  vargaSign,
  vimshottariTimeline,
  type ClassicalPlanet,
  type JyotishChart,
  type PlanetName,
} from "../jyotish";

export interface PlanetOverride {
  longitude?: number;
  retrograde?: boolean;
}
export interface ExperimentOverrides {
  ascendantLongitude?: number;
  planets: Partial<Record<PlanetName, PlanetOverride>>;
}
export const EMPTY_OVERRIDES: ExperimentOverrides = { planets: {} };
export function hasOverrides(overrides: ExperimentOverrides) {
  return (
    overrides.ascendantLongitude !== undefined ||
    Object.keys(overrides.planets).length > 0
  );
}

/** Apply explicitly hypothetical coordinates; never mutate astronomical inputs. */
export function applyExperiment(
  base: JyotishChart,
  overrides: ExperimentOverrides,
): JyotishChart {
  if (!hasOverrides(overrides)) return base;
  const asc =
    overrides.ascendantLongitude === undefined
      ? base.ascendantLongitude
      : normalizeDegrees(overrides.ascendantLongitude);
  if (!Number.isFinite(asc)) throw new RangeError("Ascendant must be finite.");
  const ascendantSign =
    overrides.ascendantLongitude === undefined
      ? base.ascendantSign
      : Math.floor(asc / 30);
  const edits = { ...overrides.planets };
  // The lunar nodes form one axis, including in the sandbox.
  if (edits.Rahu?.longitude !== undefined)
    edits.Ketu = {
      ...edits.Ketu,
      longitude: normalizeDegrees(edits.Rahu.longitude + 180),
    };
  else if (edits.Ketu?.longitude !== undefined)
    edits.Rahu = {
      ...edits.Rahu,
      longitude: normalizeDegrees(edits.Ketu.longitude + 180),
    };
  const positions = base.positions.map((p) => {
    const edit = edits[p.name];
    const longitude = normalizeDegrees(edit?.longitude ?? p.longitude);
    if (!Number.isFinite(longitude))
      throw new RangeError("Planetary longitude must be finite.");
    const sign = Math.floor(longitude / 30);
    const retrograde = edit?.retrograde ?? p.retrograde;
    return {
      ...p,
      longitude,
      tropicalLongitude:
        edit?.longitude === undefined ? p.tropicalLongitude : undefined,
      sign,
      degree: longitude % 30,
      house: ((sign - ascendantSign + 12) % 12) + 1,
      retrograde,
      speed:
        edit?.retrograde === undefined
          ? p.speed
          : (retrograde ? -1 : 1) * Math.abs(p.speed),
      nakshatra: nakshatraAt(longitude),
      vargas: allSupportedVargas(longitude),
    };
  });
  return {
    ...base,
    date: new Date(base.date),
    ascendantLongitude: asc,
    ascendantSign,
    positions,
    warnings: [
      ...base.warnings,
      {
        code: "synthetic-experiment",
        message:
          "This chart contains hypothetical edits. Edited positions and motion are experimental inputs, not an astronomical sky.",
      },
    ],
  };
}
export interface Difference {
  id: string;
  entity: string;
  property: string;
  before: string;
  after: string;
  changed: boolean;
}
export function chartDifferences(
  before: JyotishChart,
  after: JyotishChart,
): Difference[] {
  const rows: Difference[] = [];
  const add = (entity: string, property: string, a: string, b: string) =>
    rows.push({
      id: `${entity}-${property}`,
      entity,
      property,
      before: a,
      after: b,
      changed: a !== b,
    });
  add("Lagna", "Rāśi", SIGNS[before.ascendantSign], SIGNS[after.ascendantSign]);
  add(
    "Lagna",
    "D9",
    SIGNS[vargaSign(before.ascendantLongitude, "D9")],
    SIGNS[vargaSign(after.ascendantLongitude, "D9")],
  );
  for (const p of before.positions) {
    const q = after.positions.find((q) => q.name === p.name)!;
    add(
      p.name,
      "Longitude",
      `${p.longitude.toFixed(4)}°`,
      `${q.longitude.toFixed(4)}°`,
    );
    add(p.name, "Sign", SIGNS[p.sign], SIGNS[q.sign]);
    add(p.name, "House", `H${p.house}`, `H${q.house}`);
    if (p.name !== "Rahu" && p.name !== "Ketu")
      add(
        p.name,
        "Lordship",
        housesRuled(before, p.name as ClassicalPlanet)
          .map((h) => `H${h}`)
          .join(" · "),
        housesRuled(after, p.name as ClassicalPlanet)
          .map((h) => `H${h}`)
          .join(" · "),
      );
    add(
      p.name,
      "Aspects",
      aspectsFrom(p, before)
        .map((a) => `${a.count} → H${a.targetHouse}`)
        .join(" · "),
      aspectsFrom(q, after)
        .map((a) => `${a.count} → H${a.targetHouse}`)
        .join(" · "),
    );
    add(p.name, "Dispositor", lordOfSign(p.sign), lordOfSign(q.sign));
    add(p.name, "Dignity", dignityOf(p).label, dignityOf(q).label);
    add(p.name, "Nakṣatra", p.nakshatra.name, q.nakshatra.name);
    add(p.name, "Pāda", String(p.nakshatra.pada), String(q.nakshatra.pada));
    add(p.name, "D9", SIGNS[p.vargas.D9], SIGNS[q.vargas.D9]);
    add(p.name, "D10", SIGNS[p.vargas.D10], SIGNS[q.vargas.D10]);
    add(
      p.name,
      "Motion",
      p.retrograde ? "Retrograde" : "Direct",
      q.retrograde ? "Retrograde" : "Direct",
    );
  }
  const a = detectYogaCandidates(before),
    b = detectYogaCandidates(after);
  for (const id of new Set([...a, ...b].map((y) => y.id))) {
    const yoga = [...a, ...b].find((y) => y.id === id)!;
    add(
      yoga.name,
      `Yoga: ${id}`,
      a.some((y) => y.id === id) ? "Candidate detected" : "Conditions absent",
      b.some((y) => y.id === id) ? "Candidate detected" : "Conditions absent",
    );
  }
  const dashaA = vimshottariTimeline(before, 1)[0],
    dashaB = vimshottariTimeline(after, 1)[0];
  add("Moon", "Birth daśā", dashaA.lord, dashaB.lord);
  add("Moon", "Daśā end", dashaA.end.toISOString(), dashaB.end.toISOString());
  return rows;
}
export interface UncertaintyProperty {
  id: string;
  label: string;
  values: string[];
  stable: boolean;
}
export function sampleTimeUncertainty(
  base: JyotishChart,
  minutes: number,
  count = 21,
) {
  if (!Number.isFinite(minutes) || minutes < 0 || minutes > 120)
    throw new RangeError("Uncertainty must be 0–120 minutes.");
  if (!Number.isInteger(count) || count < 3 || count > 61 || count % 2 !== 1)
    throw new RangeError("Use an odd sample count from 3 to 61.");
  const samples = Array.from({ length: count }, (_, i) => {
    const offsetMinutes = -minutes + (2 * minutes * i) / (count - 1);
    return {
      offsetMinutes,
      chart: calculateChart({
        date: new Date(base.date.getTime() + offsetMinutes * 60000),
        latitude: base.latitude,
        longitude: base.longitude,
        settings: base.settings,
      }),
    };
  });
  const properties: UncertaintyProperty[] = [];
  const add = (
    id: string,
    label: string,
    fn: (chart: JyotishChart) => string,
  ) => {
    const values = [...new Set(samples.map((s) => fn(s.chart)))];
    properties.push({ id, label, values, stable: values.length === 1 });
  };
  add("asc-d1", "Lagna · D1", (c) => SIGNS[c.ascendantSign]);
  add(
    "asc-d9",
    "Lagna · D9",
    (c) => SIGNS[vargaSign(c.ascendantLongitude, "D9")],
  );
  add(
    "asc-d10",
    "Lagna · D10",
    (c) => SIGNS[vargaSign(c.ascendantLongitude, "D10")],
  );
  for (const name of base.positions.map((p) => p.name)) {
    const p = (c: JyotishChart) => c.positions.find((p) => p.name === name)!;
    add(`${name}-house`, `${name} · house`, (c) => `H${p(c).house}`);
    add(`${name}-sign`, `${name} · sign`, (c) => SIGNS[p(c).sign]);
    add(
      `${name}-nak`,
      `${name} · nakṣatra / pāda`,
      (c) => `${p(c).nakshatra.name} ${p(c).nakshatra.pada}`,
    );
    add(`${name}-d9`, `${name} · D9`, (c) => SIGNS[p(c).vargas.D9]);
    add(`${name}-d10`, `${name} · D10`, (c) => SIGNS[p(c).vargas.D10]);
  }
  const ends = samples.map((s) =>
    vimshottariTimeline(s.chart, 1)[0].end.getTime(),
  );
  return {
    samples,
    properties,
    dashaEndRange: [
      new Date(Math.min(...ends)),
      new Date(Math.max(...ends)),
    ] as const,
  };
}
