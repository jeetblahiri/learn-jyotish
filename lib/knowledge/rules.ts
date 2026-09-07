import {
  dignityOf,
  housesRuled,
  SIGNS,
  type ClassicalPlanet,
  type JyotishChart,
  type PlanetName,
} from "../jyotish";
export type Condition =
  | { kind: "relative-kendra"; planet: PlanetName; from: PlanetName }
  | { kind: "angular"; planet: PlanetName }
  | { kind: "dignity"; planet: PlanetName; labels: string[] }
  | { kind: "owns"; planet: ClassicalPlanet; houses: number[] };
export interface LabRule {
  id: string;
  name: string;
  sanskrit: string;
  tradition: string;
  conditions: Condition[];
  exceptions: Condition[];
  modifiers: Condition[];
  sourceId: string;
  interpretation: string;
  confidence: "structural-candidate";
  limits: string;
  relatedConcepts: string[];
}
export const labRules: LabRule[] = [
  {
    id: "gajakesari",
    name: "Gajakesari · structural candidate",
    sanskrit: "Gajakeśarī",
    tradition: "Parāśari teaching convention",
    conditions: [{ kind: "relative-kendra", planet: "Jupiter", from: "Moon" }],
    exceptions: [],
    modifiers: [
      {
        kind: "dignity",
        planet: "Jupiter",
        labels: ["debilitated", "enemy-sign"],
      },
    ],
    sourceId: "parashari-model",
    interpretation:
      "A traditional Moon–Jupiter angular relationship. It alone does not establish status, prosperity or any life event.",
    confidence: "structural-candidate",
    limits:
      "This starter rule checks only sign-based angularity. Combustion, afflictions and competing definitions are not fully evaluated. No verse-level citation has been verified.",
    relatedConcepts: ["kendra", "dignity", "aspects"],
  },
  {
    id: "sasa",
    name: "Śaśa · structural candidate",
    sanskrit: "Śaśa",
    tradition: "Parāśari teaching convention",
    conditions: [
      { kind: "angular", planet: "Saturn" },
      {
        kind: "dignity",
        planet: "Saturn",
        labels: ["own-sign", "moolatrikona", "exalted"],
      },
    ],
    exceptions: [],
    modifiers: [],
    sourceId: "parashari-model",
    interpretation:
      "An angular Saturn in its own or exaltation sign meets this elementary Mahāpuruṣa pattern. Meaning requires wider chart context.",
    confidence: "structural-candidate",
    limits:
      "Full strength, combustion and cancellation tests are not implemented; do not treat this as a completed yoga judgment.",
    relatedConcepts: ["kendra", "dignity"],
  },
  ...(["Venus", "Saturn", "Mars"] as ClassicalPlanet[]).map((planet) => ({
    id: `yogakaraka-${planet}`,
    name: `${planet} · Yogakāraka role`,
    sanskrit: "Yogakāraka",
    tradition: "Parāśari teaching convention",
    conditions: [
      { kind: "owns" as const, planet, houses: [4, 7, 10] },
      { kind: "owns" as const, planet, houses: [5, 9] },
    ],
    exceptions: [],
    modifiers: [{ kind: "dignity" as const, planet, labels: ["debilitated"] }],
    sourceId: "parashari-model",
    interpretation:
      "One planet carries both angular and trinal ownership. This is a functional classification, not a guaranteed result.",
    confidence: "structural-candidate" as const,
    limits:
      "The first house is excluded from this specific combined-ownership test. Placement, strength and timing modify interpretation.",
    relatedConcepts: ["lagna", "lordship", "kendra", "trikona", "yogakaraka"],
  })),
];
export function evaluateCondition(
  condition: Condition,
  chart: JyotishChart,
): { passed: boolean; explanation: string } {
  const p = chart.positions.find((p) => p.name === condition.planet)!;
  if (condition.kind === "relative-kendra") {
    const from = chart.positions.find((p) => p.name === condition.from)!;
    const offset = ((p.sign - from.sign + 12) % 12) + 1;
    return {
      passed: [1, 4, 7, 10].includes(offset),
      explanation: `${p.name} is ${offset} signs from ${condition.from}; required counts are 1, 4, 7 or 10.`,
    };
  }
  if (condition.kind === "angular")
    return {
      passed: [1, 4, 7, 10].includes(p.house),
      explanation: `${p.name} occupies H${p.house}; required houses are 1, 4, 7 or 10.`,
    };
  if (condition.kind === "dignity") {
    const dignity = dignityOf(p).label;
    return {
      passed: condition.labels.includes(dignity),
      explanation: `${p.name} in ${SIGNS[p.sign]} is ${dignity}; this check matches ${condition.labels.join(" / ")}.`,
    };
  }
  const houses = housesRuled(chart, condition.planet);
  return {
    passed: houses.some((h) => condition.houses.includes(h)),
    explanation: `${condition.planet} owns H${houses.join(" and H")}; at least one must be H${condition.houses.join(" / H")}.`,
  };
}
export function evaluateRules(chart: JyotishChart) {
  return labRules.map((rule) => {
    const conditions = rule.conditions.map((c) => evaluateCondition(c, chart)),
      exceptions = rule.exceptions.map((c) => evaluateCondition(c, chart)),
      modifiers = rule.modifiers.map((c) => evaluateCondition(c, chart));
    return {
      rule,
      conditions,
      exceptions,
      modifiers,
      fired:
        conditions.every((c) => c.passed) && !exceptions.some((c) => c.passed),
    };
  });
}
