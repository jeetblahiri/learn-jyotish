import { EXALTATION_SIGNS, OWN_SIGNS, SIGNS } from "./constants";
import type { ClassicalPlanet, JyotishChart, PlanetName, VargaId } from "./types";

export const SUPPORTED_VARGAS: readonly VargaId[] = [
  "D1", "D2", "D3", "D4", "D7", "D9", "D10", "D12",
] as const;

export interface VargaInfo {
  id: VargaId;
  divisions: number;
  segmentText: string;
  sanskrit: string;
  title: string;
  lifeDomain: string;
  rootHouse: number;
  karakas: PlanetName[];
  zeroMemoryFormula: string;
  readingRule: string;
}

export const VARGA_METADATA: Record<VargaId, VargaInfo> = {
  D1: {
    id: "D1",
    divisions: 1,
    segmentText: "30°00′",
    sanskrit: "Rāśi",
    title: "Root Chart (Physical Promise)",
    lifeDomain: "Body, environment, outer circumstances, and baseline promise of all 12 houses",
    rootHouse: 1,
    karakas: ["Sun"],
    zeroMemoryFormula: "1 sign = 30°. Whole-sign houses count forward from the Lagna sign.",
    readingRule: "Read D1 as the tree: what life sets on the table before checking inner fruit in D9 or domain vargas.",
  },
  D2: {
    id: "D2",
    divisions: 2,
    segmentText: "15°00′",
    sanskrit: "Horā",
    title: "Wealth & Sustenance",
    lifeDomain: "Resources, livelihood style, solar self-direction vs lunar adaptability",
    rootHouse: 2,
    karakas: ["Jupiter", "Sun", "Moon"],
    zeroMemoryFormula: "Odd signs: 0–15° Leo (Sun), 15–30° Cancer (Moon). Even signs reverse: Moon first, Sun second.",
    readingRule: "Sun’s Leo Hora favours self-directed initiative; Moon’s Cancer Hora favours receptive, relational sustenance.",
  },
  D3: {
    id: "D3",
    divisions: 3,
    segmentText: "10°00′",
    sanskrit: "Drekkāṇa",
    title: "Courage, Initiative & Siblings",
    lifeDomain: "Self-effort, courage, skills, siblings, teammates, and how you take action",
    rootHouse: 3,
    karakas: ["Mars"],
    zeroMemoryFormula: "Pure Trikoṇa jump within the same element: 0–10° → 1st, 10–20° → 5th, 20–30° → 9th from the sign.",
    readingRule: "Inspect D1 3rd lord, Mars, and D3 Lagna lord to see how courage and initiative hold up under pressure.",
  },
  D4: {
    id: "D4",
    divisions: 4,
    segmentText: "7°30′",
    sanskrit: "Chaturthāṃśa",
    title: "Home, Property & Inner Peace",
    lifeDomain: "Home, land, vehicles, emotional sanctuary, and foundational security",
    rootHouse: 4,
    karakas: ["Moon", "Venus", "Mars"],
    zeroMemoryFormula: "Pure Kendra jump within the same modality: 1st → 4th → 7th → 10th from the sign every 7°30′.",
    readingRule: "Cross-check D1 4th lord, Moon/Mars/Venus, and D4 Lagna when judging home stability or relocation.",
  },
  D7: {
    id: "D7",
    divisions: 7,
    segmentText: "4°17′09″",
    sanskrit: "Saptāṃśa",
    title: "Children, Creation & Legacy",
    lifeDomain: "Children, creative output, authorship, students, and generative legacy",
    rootHouse: 5,
    karakas: ["Jupiter"],
    zeroMemoryFormula: "7 parts of 4°17′. Odd signs count from the sign itself; Even signs count from the 7th opposite sign.",
    readingRule: "Check D1 5th lord, Jupiter, and D7 Lagna lord together to evaluate creative vitality and progeny themes.",
  },
  D9: {
    id: "D9",
    divisions: 9,
    segmentText: "3°20′",
    sanskrit: "Navāṃśa",
    title: "Dharma, Marriage & Inner Fruit",
    lifeDomain: "Realized inner strength of planets, dharma, marriage/partnership quality, and second-half maturity",
    rootHouse: 9,
    karakas: ["Venus", "Jupiter"],
    zeroMemoryFormula: "9 parts of 3°20′ (= 1 Nakṣatra Pāda!). Starts at the Movable sign of the same element: Fire→Aries, Earth→Capricorn, Air→Libra, Water→Cancer.",
    readingRule: "Never read D1 without D9! D1 is the tree; D9 is the fruit. Vargottama (same sign in D1 & D9) locks in enduring strength.",
  },
  D10: {
    id: "D10",
    divisions: 10,
    segmentText: "3°00′",
    sanskrit: "Daśāṃśa",
    title: "Career, Karma & Public Impact",
    lifeDomain: "Profession, authority, vocation, public contribution, and execution in society",
    rootHouse: 10,
    karakas: ["Sun", "Saturn", "Mercury", "Jupiter"],
    zeroMemoryFormula: "10 parts of 3°. Odd signs count from the sign itself (1st); Even signs count from the 9th sign from itself.",
    readingRule: "Track where the D1 10th lord lands in D10, plus D10 Lagna, its H10 occupants, and Saturn/Sun/Mercury.",
  },
  D12: {
    id: "D12",
    divisions: 12,
    segmentText: "2°30′",
    sanskrit: "Dvādaśāṃśa",
    title: "Lineage, Parents & Conditioning",
    lifeDomain: "Parents, ancestral patterns, family heritage, and inherited support or duty",
    rootHouse: 12,
    karakas: ["Sun", "Moon"],
    zeroMemoryFormula: "12 parts of 2°30′. Every sign starts from itself and walks forward through all 12 signs.",
    readingRule: "Examine D1 4th/9th lords, Sun & Moon, and D12 Lagna to understand family roots and parental patterns.",
  },
};

export function normalizeDegrees(value: number): number {
  const result = value % 360;
  return result === 0 ? 0 : result < 0 ? result + 360 : result;
}

export function vargaDivisionIndex(degreeInSign: number, divisions: number): number {
  if (divisions <= 1) return 0;
  const width = 30 / divisions;
  return Math.min(divisions - 1, Math.floor(degreeInSign / width + 1e-12));
}

/** Authentic Parāśarī divisional chart (varga) sign calculations (BPHS Ch. 6). */
export function vargaSign(longitude: number, varga: VargaId): number {
  const value = normalizeDegrees(longitude);
  const sign = Math.floor(value / 30);
  const degree = value % 30;
  const isOddSign = sign % 2 === 0; // 0=Aries (1st sign, odd), 1=Taurus (2nd sign, even)

  switch (varga) {
    case "D1":
      return sign;
    case "D2": {
      const firstHalf = vargaDivisionIndex(degree, 2) === 0;
      if (isOddSign) return firstHalf ? 4 : 3; // Leo (4) then Cancer (3)
      return firstHalf ? 3 : 4; // Cancer (3) then Leo (4)
    }
    case "D3": {
      const d = vargaDivisionIndex(degree, 3);
      return (sign + d * 4) % 12; // 1st, 5th, 9th
    }
    case "D4": {
      const d = vargaDivisionIndex(degree, 4);
      return (sign + d * 3) % 12; // 1st, 4th, 7th, 10th
    }
    case "D7": {
      const d = vargaDivisionIndex(degree, 7);
      const start = isOddSign ? sign : sign + 6;
      return (start + d) % 12;
    }
    case "D9": {
      const d = vargaDivisionIndex(degree, 9);
      const modality = sign % 3; // 0=movable, 1=fixed, 2=dual
      const start = modality === 0 ? sign : modality === 1 ? sign + 8 : sign + 4;
      return (start + d) % 12;
    }
    case "D10": {
      const d = vargaDivisionIndex(degree, 10);
      const start = isOddSign ? sign : sign + 8;
      return (start + d) % 12;
    }
    case "D12": {
      const d = vargaDivisionIndex(degree, 12);
      return (sign + d) % 12;
    }
  }
}

export function allSupportedVargas(longitude: number): Record<VargaId, number> {
  return {
    D1: vargaSign(longitude, "D1"),
    D2: vargaSign(longitude, "D2"),
    D3: vargaSign(longitude, "D3"),
    D4: vargaSign(longitude, "D4"),
    D7: vargaSign(longitude, "D7"),
    D9: vargaSign(longitude, "D9"),
    D10: vargaSign(longitude, "D10"),
    D12: vargaSign(longitude, "D12"),
  };
}

export type VargaSignDignity = "exalted" | "own-sign" | "debilitated" | "neutral";

export function signOnlyDignity(planet: PlanetName, sign: number): VargaSignDignity {
  if (planet === "Rahu" || planet === "Ketu") return "neutral";
  const classical = planet as ClassicalPlanet;
  if (EXALTATION_SIGNS[classical] === sign) return "exalted";
  if ((EXALTATION_SIGNS[classical] + 6) % 12 === sign) return "debilitated";
  if (OWN_SIGNS[classical].includes(sign)) return "own-sign";
  return "neutral";
}

export type D1ToVargaTrajectory =
  | "vargottama"
  | "rising-maturity"
  | "sustained-strength"
  | "inner-test"
  | "steady";

export interface VargaPlanetComparison {
  name: PlanetName;
  d1Sign: number;
  d1House: number;
  d1Dignity: VargaSignDignity;
  vargaSign: number;
  vargaHouse: number;
  vargaDignity: VargaSignDignity;
  vargottama: boolean;
  divisionNumber: number;
  trajectory: D1ToVargaTrajectory;
  summary: string;
}

export function compareChartWithVarga(chart: JyotishChart, varga: VargaId): {
  varga: VargaInfo;
  vargaAscendantSign: number;
  planets: VargaPlanetComparison[];
} {
  const info = VARGA_METADATA[varga];
  const vargaAscendantSign = vargaSign(chart.ascendantLongitude, varga);
  const isStrong = (d: VargaSignDignity) => d === "exalted" || d === "own-sign";

  const planets = chart.positions.map((p) => {
    const targetSign = p.vargas[varga];
    const targetHouse = ((targetSign - vargaAscendantSign + 12) % 12) + 1;
    const d1Dig = signOnlyDignity(p.name, p.sign);
    const vDig = signOnlyDignity(p.name, targetSign);
    const vargottama = varga !== "D1" && p.sign === targetSign;
    const divisionNumber = vargaDivisionIndex(p.degree, info.divisions) + 1;

    let trajectory: D1ToVargaTrajectory = "steady";
    let summary = `${p.name} moves from ${SIGNS[p.sign]} (H${p.house}) in D1 to ${SIGNS[targetSign]} (H${targetHouse}) in ${varga}.`;

    if (vargottama) {
      trajectory = "vargottama";
      summary = `${p.name} occupies ${SIGNS[p.sign]} in both D1 and ${varga} (Vargottama): outer placement and ${varga} expression reinforce the same sign method.`;
    } else if (!isStrong(d1Dig) && isStrong(vDig)) {
      trajectory = "rising-maturity";
      summary = `${p.name} gains sign dignity in ${varga} (${SIGNS[targetSign]}, ${vDig.replace("-", " ")}), suggesting capability that strengthens with practice and maturity.`;
    } else if (isStrong(d1Dig) && isStrong(vDig)) {
      trajectory = "sustained-strength";
      summary = `${p.name} holds strong dignity in both D1 (${SIGNS[p.sign]}) and ${varga} (${SIGNS[targetSign]}), backing outer promise with inner capacity.`;
    } else if (isStrong(d1Dig) && vDig === "debilitated") {
      trajectory = "inner-test";
      summary = `${p.name} starts strong in D1 (${SIGNS[p.sign]}) yet enters debilitation in ${varga} (${SIGNS[targetSign]}): visible talent needs conscious inner refinement.`;
    } else if (d1Dig === "debilitated" && vDig !== "debilitated") {
      trajectory = "rising-maturity";
      summary = `${p.name} leaves D1 debilitation (${SIGNS[p.sign]}) for ${SIGNS[targetSign]} in ${varga}, moderating early friction over time.`;
    }

    return {
      name: p.name,
      d1Sign: p.sign,
      d1House: p.house,
      d1Dignity: d1Dig,
      vargaSign: targetSign,
      vargaHouse: targetHouse,
      vargaDignity: vDig,
      vargottama,
      divisionNumber,
      trajectory,
      summary,
    };
  });

  return { varga: info, vargaAscendantSign, planets };
}
