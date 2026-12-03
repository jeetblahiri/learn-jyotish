import { ASPECT_COUNTS, EXALTATION_SIGNS, MOOLATRIKONA, NATURAL_ENEMIES, NATURAL_FRIENDS, OWN_SIGNS, SIGN_LORDS, SIGNS } from "./constants";
import type { ClassicalPlanet, JyotishChart, PlanetName, PlanetPosition, RuleProvenance } from "./types";
import { signedAngularDelta } from "./astronomy";

export const PARASHARI_PROVENANCE: RuleProvenance = {
  kind: "traditional-rule", tradition: "Parashari teaching model", rule: "Whole-sign lordship and graha-drishti rules",
  note: "Node aspect and dignity rules vary by lineage and are labelled separately.",
};

export function lordOfSign(sign: number): ClassicalPlanet { return SIGN_LORDS[((sign % 12) + 12) % 12]; }
export function signForHouse(ascendantSign: number, house: number): number { return (ascendantSign + house - 1) % 12; }
export function lordOfHouse(chart: JyotishChart, house: number): ClassicalPlanet { return lordOfSign(signForHouse(chart.ascendantSign, house)); }
export function housesRuled(chart: JyotishChart, planet: ClassicalPlanet): number[] {
  return Array.from({ length: 12 }, (_, index) => index + 1).filter((house) => lordOfHouse(chart, house) === planet);
}

export function naturalRelationship(from: ClassicalPlanet, to: ClassicalPlanet) {
  if (from === to) return "self";
  if (NATURAL_FRIENDS[from].includes(to)) return "friend";
  if (NATURAL_ENEMIES[from].includes(to)) return "enemy";
  return "neutral";
}

/** Temporary (Tatkalika) friendship: planets in 2, 3, 4, 10, 11, 12 signs from `from` are temporary friends. */
export function temporaryRelationship(
  chart: JyotishChart,
  from: ClassicalPlanet,
  to: ClassicalPlanet,
): "self" | "friend" | "enemy" {
  if (from === to) return "self";
  const a = chart.positions.find((item) => item.name === from)!;
  const b = chart.positions.find((item) => item.name === to)!;
  const relativeSignCount = ((b.sign - a.sign + 12) % 12) + 1;
  return [2, 3, 4, 10, 11, 12].includes(relativeSignCount) ? "friend" : "enemy";
}

export type CompoundRelationship =
  | "self"
  | "great-friend"
  | "friend"
  | "neutral"
  | "enemy"
  | "great-enemy";

/** Five-fold (Pañcadhā) relationship combining natural (+1/0/-1) and temporary (+1/-1) relationship. */
export function compoundRelationship(
  chart: JyotishChart,
  from: ClassicalPlanet,
  to: ClassicalPlanet,
): {
  natural: "self" | "friend" | "neutral" | "enemy";
  temporary: "self" | "friend" | "enemy";
  compound: CompoundRelationship;
  relativeHouse: number;
} {
  const a = chart.positions.find((item) => item.name === from)!;
  const b = chart.positions.find((item) => item.name === to)!;
  const relativeHouse = ((b.sign - a.sign + 12) % 12) + 1;
  if (from === to) {
    return { natural: "self", temporary: "self", compound: "self", relativeHouse: 1 };
  }
  const natural = naturalRelationship(from, to);
  const temporary = temporaryRelationship(chart, from, to);
  const natScore = natural === "friend" ? 1 : natural === "enemy" ? -1 : 0;
  const tempScore = temporary === "friend" ? 1 : -1;
  const total = natScore + tempScore;
  const compound: CompoundRelationship =
    total >= 2
      ? "great-friend"
      : total === 1
        ? "friend"
        : total === 0
          ? "neutral"
          : total === -1
            ? "enemy"
            : "great-enemy";
  return { natural, temporary, compound, relativeHouse };
}

export const DIGBALA_HOUSES: Record<ClassicalPlanet, number> = {
  Jupiter: 1,
  Mercury: 1,
  Moon: 4,
  Venus: 4,
  Saturn: 7,
  Sun: 10,
  Mars: 10,
};

export interface DigbalaResult {
  peakHouse: number;
  zeroHouse: number;
  houseDistance: number;
  status: "digbali" | "strong" | "moderate" | "nisphala";
  directionName: string;
  explanation: string;
}

export function digbalaOf(position: PlanetPosition): DigbalaResult | undefined {
  if (position.name === "Rahu" || position.name === "Ketu") return undefined;
  const peakHouse = DIGBALA_HOUSES[position.name];
  const zeroHouse = ((peakHouse + 5) % 12) + 1;
  const rawDiff = Math.abs(position.house - peakHouse);
  const houseDistance = Math.min(rawDiff, 12 - rawDiff);
  const directionName =
    peakHouse === 1
      ? "East (Rising Horizon · H1)"
      : peakHouse === 10
        ? "South (Zenith / Midday · H10)"
        : peakHouse === 7
          ? "West (Setting Horizon · H7)"
          : "North (Nadir / Midnight · H4)";
  const status: DigbalaResult["status"] =
    houseDistance === 0
      ? "digbali"
      : houseDistance <= 2
        ? "strong"
        : houseDistance >= 6
          ? "nisphala"
          : "moderate";
  return {
    peakHouse,
    zeroHouse,
    houseDistance,
    status,
    directionName,
    explanation: `${position.name} gains directional strength (Digbala) in H${peakHouse} (${directionName}) and loses it opposite in H${zeroHouse}. Currently in H${position.house}.`,
  };
}

export interface CombustionResult {
  combust: boolean;
  orbLimit: number;
  separation: number;
  note: string;
}

export function combustionOf(chart: JyotishChart, planet: PlanetName): CombustionResult | undefined {
  if (planet === "Sun" || planet === "Rahu" || planet === "Ketu") return undefined;
  const sun = chart.positions.find((item) => item.name === "Sun")!;
  const target = chart.positions.find((item) => item.name === planet)!;
  const separation = Math.abs(signedAngularDelta(target.longitude, sun.longitude));
  const orbLimit =
    planet === "Moon"
      ? 12
      : planet === "Mars"
        ? 17
        : planet === "Mercury"
          ? target.retrograde ? 12 : 14
          : planet === "Jupiter"
            ? 11
            : planet === "Venus"
              ? target.retrograde ? 8 : 10
              : 15; // Saturn
  const combust = separation <= orbLimit;
  return {
    combust,
    orbLimit,
    separation,
    note: combust
      ? `${planet} is ${separation.toFixed(1)}° from the Sun (within traditional ${orbLimit}° combustion orb): outer visibility may feel absorbed by solar themes, requiring inward poise.`
      : `${planet} is ${separation.toFixed(1)}° from the Sun (outside ${orbLimit}° combustion orb).`,
  };
}

export const SIGN_MODALITIES = ["movable", "fixed", "dual"] as const;

/** Rāśi dṛṣṭi by modality, as described in Brihat Parashara Hora Shastra, ch. 8. */
export function signAspectsFrom(sign: number): number[] {
  const modality = sign % 3;
  return SIGNS.flatMap((_, target) => {
    if (modality === 2) return target !== sign && target % 3 === 2 ? [target] : [];
    const adjacent = (sign + (modality === 0 ? 1 : 11)) % 12;
    return target % 3 === 1 - modality && target !== adjacent ? [target] : [];
  });
}

export interface DignityResult {
  label: "exalted" | "debilitated" | "moolatrikona" | "own-sign" | "friend-sign" | "enemy-sign" | "neutral-sign" | "tradition-dependent";
  signLord?: ClassicalPlanet;
  explanation: string;
  provenance: RuleProvenance;
}

export function dignityOf(position: PlanetPosition): DignityResult {
  if (position.name === "Rahu" || position.name === "Ketu") return {
    label: "tradition-dependent", explanation: "Node dignity schemes differ. Judge the node through its dispositor, house and contacts before adopting a lineage-specific exaltation rule.",
    provenance: { ...PARASHARI_PROVENANCE, rule: "Node dignity deliberately left unresolved" },
  };
  const planet = position.name;
  const signLord = lordOfSign(position.sign);
  const moola = MOOLATRIKONA[planet];
  if (moola && moola.sign === position.sign && position.degree >= moola.from && position.degree < moola.to) return { label: "moolatrikona", signLord, explanation: `${planet} occupies its teaching-model moolatrikona degree range. Exact ranges vary in some teaching lineages.`, provenance: PARASHARI_PROVENANCE };
  if (EXALTATION_SIGNS[planet] === position.sign) return { label: "exalted", signLord, explanation: `${planet} is in its traditional exaltation sign; this describes access to its function, not a guaranteed favourable outcome.`, provenance: PARASHARI_PROVENANCE };
  if ((EXALTATION_SIGNS[planet] + 6) % 12 === position.sign) return { label: "debilitated", signLord, explanation: `${planet} is in its traditional debilitation sign; adaptation, support and cancellation conditions must be examined.`, provenance: PARASHARI_PROVENANCE };
  if (OWN_SIGNS[planet].includes(position.sign)) return { label: "own-sign", signLord, explanation: `${planet} is in a sign it rules and can use familiar methods.`, provenance: PARASHARI_PROVENANCE };
  const relationship = naturalRelationship(planet, signLord);
  if (relationship === "friend") return { label: "friend-sign", signLord, explanation: `${planet} is in the sign of its natural friend ${signLord}. Temporary relationships are not included in this basic layer.`, provenance: PARASHARI_PROVENANCE };
  if (relationship === "enemy") return { label: "enemy-sign", signLord, explanation: `${planet} is in the sign of its natural enemy ${signLord}. This modifies ease of expression rather than deciding the result alone.`, provenance: PARASHARI_PROVENANCE };
  return { label: "neutral-sign", signLord, explanation: `${planet} has a neutral natural relationship with sign lord ${signLord}; inspect dispositor condition and chart context.`, provenance: PARASHARI_PROVENANCE };
}

export interface AspectHit { source: PlanetName; count: number; targetHouse: number; targetPlanets: PlanetName[]; traditionDependent: boolean }

export function aspectsFrom(position: PlanetPosition, chart: JyotishChart): AspectHit[] {
  return ASPECT_COUNTS[position.name].map((count) => {
    const targetHouse = ((position.house + count - 2) % 12) + 1;
    return { source: position.name, count, targetHouse, targetPlanets: chart.positions.filter((item) => item.house === targetHouse).map((item) => item.name), traditionDependent: position.name === "Rahu" || position.name === "Ketu" };
  });
}

export function aspectsHouse(position: PlanetPosition, house: number): boolean {
  return ASPECT_COUNTS[position.name].some((count) => ((position.house + count - 2) % 12) + 1 === house);
}

export interface Conjunction { first: PlanetName; second: PlanetName; separation: number; sameHouse: boolean; sameSign: boolean; close: boolean }

export function conjunctions(chart: JyotishChart, closeOrb = 8): Conjunction[] {
  const result: Conjunction[] = [];
  for (let first = 0; first < chart.positions.length; first += 1) for (let second = first + 1; second < chart.positions.length; second += 1) {
    const a = chart.positions[first]; const b = chart.positions[second];
    const separation = Math.abs(signedAngularDelta(a.longitude, b.longitude));
    if (a.house === b.house || separation <= closeOrb) result.push({ first: a.name, second: b.name, separation, sameHouse: a.house === b.house, sameSign: a.sign === b.sign, close: separation <= closeOrb });
  }
  return result;
}

export interface DispositorStep { planet: PlanetName; sign: number; dispositor: ClassicalPlanet; dispositorHouse: number }
export interface DispositorChain { start: PlanetName; steps: DispositorStep[]; finalDispositor?: ClassicalPlanet; cycle?: PlanetName[] }

export function dispositorChain(chart: JyotishChart, start: PlanetName, maxSteps = 12): DispositorChain {
  const steps: DispositorStep[] = []; const route: PlanetName[] = [start]; let current = start;
  for (let index = 0; index < maxSteps; index += 1) {
    const position = chart.positions.find((item) => item.name === current);
    if (!position) break;
    const dispositor = lordOfSign(position.sign);
    const dispositorPosition = chart.positions.find((item) => item.name === dispositor);
    if (!dispositorPosition) break;
    steps.push({ planet: current, sign: position.sign, dispositor, dispositorHouse: dispositorPosition.house });
    if (dispositor === current) return { start, steps, finalDispositor: dispositor };
    const cycleIndex = route.indexOf(dispositor);
    if (cycleIndex >= 0) return { start, steps, cycle: [...route.slice(cycleIndex), dispositor] };
    route.push(dispositor); current = dispositor;
  }
  return { start, steps };
}

export interface FunctionalRole {
  planet: ClassicalPlanet; ruledHouses: number[]; labels: Array<"trinal-lord" | "angular-lord" | "dusthana-lord" | "maraka-lord" | "yogakaraka-candidate" | "mixed">;
  explanation: string;
}

export function functionalRole(chart: JyotishChart, planet: ClassicalPlanet): FunctionalRole {
  const ruledHouses = housesRuled(chart, planet);
  const labels: FunctionalRole["labels"] = [];
  const trinal = ruledHouses.some((house) => [1, 5, 9].includes(house));
  const angular = ruledHouses.some((house) => [1, 4, 7, 10].includes(house));
  if (trinal) labels.push("trinal-lord");
  if (angular) labels.push("angular-lord");
  if (ruledHouses.some((house) => [6, 8, 12].includes(house))) labels.push("dusthana-lord");
  if (ruledHouses.some((house) => [2, 7].includes(house))) labels.push("maraka-lord");
  if (ruledHouses.some((house) => [4, 7, 10].includes(house)) && ruledHouses.some((house) => [5, 9].includes(house))) labels.push("yogakaraka-candidate");
  if (labels.length > 1 && !labels.includes("yogakaraka-candidate")) labels.push("mixed");
  return { planet, ruledHouses, labels, explanation: `${planet} rules ${ruledHouses.map((house) => `H${house}`).join(" and ")} for ${SIGNS[chart.ascendantSign]} rising. These are functional teaching labels, not a moral good/bad verdict.` };
}
