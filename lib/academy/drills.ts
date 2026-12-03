import {
  ASPECT_COUNTS,
  DIGBALA_HOUSES,
  EXALTATION_SIGNS,
  HOUSE_TOPICS,
  SIGN_LORDS,
  SIGN_MODALITIES,
  SIGNS,
  VARGA_METADATA,
  VIMSHOTTARI_YEARS,
  aspectsFrom,
  calculateChart,
  compoundRelationship,
  lordOfHouse,
  nakshatraAt,
  signAspectsFrom,
  signForHouse,
  vargaDivisionIndex,
  vargaSign,
  type ClassicalPlanet,
  type JyotishChart,
  type PlanetName,
  type VargaId,
} from "../jyotish";
import { applyExperiment } from "../laboratory/experiment";
import {
  type AcademyLens,
  type ChartFocus,
  houseFocus,
  planetFocus,
} from "./types";

export type SkillTrackId =
  | "lagna-houses"
  | "rashis-lords"
  | "graha-dignity"
  | "aspects"
  | "functional-yogas"
  | "vargas"
  | "nakshatra-timing"
  | "synthesis";

export interface SkillTrackMeta {
  id: SkillTrackId;
  title: string;
  shortLabel: string;
  zeroMemoryHint: string;
}

export const SKILL_TRACKS: SkillTrackMeta[] = [
  {
    id: "lagna-houses",
    title: "Lagna & House Geometry",
    shortLabel: "Lagna & Houses",
    zeroMemoryHint: "Kendras = 1·4·7·10; Trikoṇas = 1·5·9; count inclusively starting at 1.",
  },
  {
    id: "rashis-lords",
    title: "Rāśis & Orbital Lords",
    shortLabel: "Rāśis & Lords",
    zeroMemoryHint: "Crown Cancer(Moon) & Leo(Sun) → Mercury(3,6) → Venus(2,7) → Mars(1,8) → Jupiter(12,9) → Saturn(11,10).",
  },
  {
    id: "graha-dignity",
    title: "Dignity, Digbala & Maitrī",
    shortLabel: "Dignity & Maitrī",
    zeroMemoryHint: "Debilitation = 7th from Exaltation; Digbala: H1 Ju/Me, H10 Su/Ma, H7 Sa, H4 Mo/Ve.",
  },
  {
    id: "aspects",
    title: "Planetary & Sign Aspects",
    shortLabel: "Dṛṣṭi (Aspects)",
    zeroMemoryHint: "Mars 4·7·8, Jupiter 5·7·9, Saturn 3·7·10. Movable↔Fixed (skip neighbor), Dual↔Dual.",
  },
  {
    id: "functional-yogas",
    title: "Yogakāraka & Yogas",
    shortLabel: "Yogakāraka & Yogas",
    zeroMemoryHint: "Owning BOTH a Kendra (4,7,10) and a Trikoṇa (5,9) = single-planet Yogakāraka!",
  },
  {
    id: "vargas",
    title: "Divisional Charts (Vargas)",
    shortLabel: "Divisional Vargas",
    zeroMemoryHint: "D9 starts at Element’s Movable sign (Fire→Ari, Earth→Cap, Air→Lib, Water→Can); D10 Odd→1st, Even→9th.",
  },
  {
    id: "nakshatra-timing",
    title: "Nakṣatras & Daśā Timing",
    shortLabel: "Nakṣatras & Daśā",
    zeroMemoryHint: "0° Fire signs start at Ketu (Ashwini/Magha/Mula). Moon’s Nakṣatra lord starts Birth Mahādaśā.",
  },
  {
    id: "synthesis",
    title: "Multi-Layer House Synthesis",
    shortLabel: "Full Synthesis",
    zeroMemoryHint: "Combine House Sign + Lord’s Destination + Occupants + Incoming Aspects.",
  },
];

export interface GeneratedDrill {
  id: string;
  seed: number;
  track: SkillTrackId;
  difficulty: "Foundation" | "Intermediate" | "Expert";
  title: string;
  chart: JyotishChart;
  varga: VargaId;
  initialFocus: ChartFocus;
  initialLens: AcademyLens;
  prompt: string;
  answer:
    | { kind: "chart"; target: ChartFocus }
    | { kind: "choice"; options: string[]; correctIndex: number };
  derivation: {
    formulaTitle: string;
    steps: string[];
    proofLens: AcademyLens;
    proofFocus: ChartFocus;
    highlightHouses: number[];
    showStepCounts: boolean;
  };
}

function seededRand(seed: number) {
  let state = (seed * 1664525 + 1013904223) >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const BASE_ASTRONOMICAL = calculateChart({
  date: new Date("2000-01-01T12:00:00Z"),
  latitude: 22.5726,
  longitude: 88.3639,
});

export function buildProceduralChart(seed: number, forcedAscSign?: number): JyotishChart {
  const rand = seededRand(seed + 7919);
  const ascSign = forcedAscSign ?? Math.floor(rand() * 12);
  const ascLon = ascSign * 30 + 4 + Math.floor(rand() * 22);

  // Place classical planets into distinct signs so chart chips are crisp and unambiguous in drills
  const signPool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  for (let i = signPool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [signPool[i], signPool[j]] = [signPool[j], signPool[i]];
  }

  const classical: ClassicalPlanet[] = [
    "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn",
  ];
  const planets: Partial<Record<PlanetName, { longitude: number; retrograde?: boolean }>> = {};
  classical.forEach((p, idx) => {
    const s = signPool[idx];
    const deg = 2 + Math.floor(rand() * 26) + 0.5;
    planets[p] = {
      longitude: s * 30 + deg,
      retrograde: p !== "Sun" && p !== "Moon" && rand() < 0.2,
    };
  });
  const rahuSign = signPool[7];
  planets.Rahu = { longitude: rahuSign * 30 + 12, retrograde: true };

  return applyExperiment(BASE_ASTRONOMICAL, {
    ascendantLongitude: ascLon,
    planets,
  });
}

function shuffleChoices(
  correct: string,
  distractors: string[],
  rand: () => number,
): { options: string[]; correctIndex: number } {
  const unique = [correct, ...distractors.filter((d) => d !== correct)].slice(0, 3);
  for (let i = unique.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [unique[i], unique[j]] = [unique[j], unique[i]];
  }
  return { options: unique, correctIndex: unique.indexOf(correct) };
}

export function generateDrill(
  seed: number,
  requestedTrack: SkillTrackId | "adaptive",
  weakestTrack?: SkillTrackId,
): GeneratedDrill {
  const rand = seededRand(seed);
  const track: SkillTrackId =
    requestedTrack !== "adaptive"
      ? requestedTrack
      : weakestTrack && rand() < 0.45
        ? weakestTrack
        : SKILL_TRACKS[seed % SKILL_TRACKS.length].id;

  const variant = Math.floor(rand() * 2);

  if (track === "lagna-houses") {
    const chart = buildProceduralChart(seed);
    if (variant === 0) {
      const baseH = [2, 3, 4, 5, 6, 7, 9, 10][Math.floor(rand() * 8)];
      const step = [4, 5, 7, 9, 10][Math.floor(rand() * 5)];
      const targetH = ((baseH + step - 2) % 12) + 1;
      return {
        id: `drill-${seed}`,
        seed,
        track,
        difficulty: "Foundation",
        title: "Bhāvāt Bhāvam Inclusive House Count",
        chart,
        varga: "D1",
        initialFocus: houseFocus(baseH),
        initialLens: "placements",
        prompt: `Starting from House ${baseH} (${SIGNS[signForHouse(chart.ascendantSign, baseH)]}), click the house that is the ${step}th house counted inclusively from H${baseH}!`,
        answer: { kind: "chart", target: houseFocus(targetH) },
        derivation: {
          formulaTitle: "Inclusive Counting Rule (Start House = 1)",
          steps: [
            `Anchor at House ${baseH} as Step #1.`,
            `Formula: ((${baseH} + ${step} − 2) mod 12) + 1 = House ${targetH}.`,
            `House ${targetH} holds ${SIGNS[signForHouse(chart.ascendantSign, targetH)]} (${HOUSE_TOPICS[targetH - 1]}).`,
          ],
          proofLens: "placements",
          proofFocus: houseFocus(baseH),
          highlightHouses: [baseH, targetH],
          showStepCounts: true,
        },
      };
    }
    const targetSign = Math.floor(rand() * 12);
    const targetH = ((targetSign - chart.ascendantSign + 12) % 12) + 1;
    return {
      id: `drill-${seed}`,
      seed,
      track,
      difficulty: "Foundation",
      title: "Map Rāśi to Whole-Sign House",
      chart,
      varga: "D1",
      initialFocus: houseFocus(1),
      initialLens: "placements",
      prompt: `For ${SIGNS[chart.ascendantSign]} Lagna, click the house occupied by Sign #${targetSign + 1} (${SIGNS[targetSign]})!`,
      answer: { kind: "chart", target: houseFocus(targetH) },
      derivation: {
        formulaTitle: "Whole-Sign Lagna Rotation",
        steps: [
          `Lagna (H1) = Sign #${chart.ascendantSign + 1} (${SIGNS[chart.ascendantSign]}).`,
          `Count forward to Sign #${targetSign + 1} (${SIGNS[targetSign]}): ((${targetSign} − ${chart.ascendantSign} + 12) mod 12) + 1 = House ${targetH}.`,
        ],
        proofLens: "placements",
        proofFocus: houseFocus(1),
        highlightHouses: [1, targetH],
        showStepCounts: true,
      },
    };
  }

  if (track === "rashis-lords") {
    const chart = buildProceduralChart(seed);
    const house = Math.floor(rand() * 12) + 1;
    const sign = signForHouse(chart.ascendantSign, house);
    const lord = lordOfHouse(chart, house);
    const lordPos = chart.positions.find((p) => p.name === lord)!;
    const orbitRank: Record<ClassicalPlanet, string> = {
      Sun: "Solar Crown (Leo #5)",
      Moon: "Lunar Crown (Cancer #4)",
      Mercury: "1st orbit from Sun → Gemini (#3) & Virgo (#6)",
      Venus: "2nd orbit from Sun → Taurus (#2) & Libra (#7)",
      Mars: "3rd orbit from Sun → Aries (#1) & Scorpio (#8)",
      Jupiter: "4th orbit from Sun → Sagittarius (#9) & Pisces (#12)",
      Saturn: "5th outermost orbit → Capricorn (#10) & Aquarius (#11)",
    };
    return {
      id: `drill-${seed}`,
      seed,
      track,
      difficulty: "Foundation",
      title: "Orbital Lordship & Destination",
      chart,
      varga: "D1",
      initialFocus: houseFocus(house),
      initialLens: "placements",
      prompt: `Inspect House ${house} (${sign + 1}·${SIGNS[sign]}). Using Solar–Lunar orbital symmetry, click the planet chip on the chart that rules ${SIGNS[sign]}!`,
      answer: { kind: "chart", target: planetFocus(lord) },
      derivation: {
        formulaTitle: "Solar–Lunar Orbital Mirror Law",
        steps: [
          `House ${house} contains ${SIGNS[sign]} (Sign #${sign + 1}).`,
          `${lord}: ${orbitRank[lord]}.`,
          `On this chart, ${lord} sits in House ${lordPos.house} (${SIGNS[lordPos.sign]}), linking H${house} → H${lordPos.house}!`,
        ],
        proofLens: "lordship",
        proofFocus: houseFocus(house),
        highlightHouses: [house, lordPos.house],
        showStepCounts: false,
      },
    };
  }

  if (track === "graha-dignity") {
    const chart = buildProceduralChart(seed);
    const classical: ClassicalPlanet[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
    const chosen = classical[Math.floor(rand() * classical.length)];
    if (variant === 0) {
      const peakH = DIGBALA_HOUSES[chosen];
      return {
        id: `drill-${seed}`,
        seed,
        track,
        difficulty: "Intermediate",
        title: "Digbala (Directional Sky Strength)",
        chart,
        varga: "D1",
        initialFocus: planetFocus(chosen),
        initialLens: "placements",
        prompt: `Click the Kendra house on the chart where ${chosen} achieves peak Digbala (Directional Strength)!`,
        answer: { kind: "chart", target: houseFocus(peakH) },
        derivation: {
          formulaTitle: "Daily Sky Compass (Digbala)",
          steps: [
            `East Horizon (H1): Jupiter & Mercury (wisdom & intellect rise at dawn).`,
            `Noon Zenith (H10): Sun & Mars (command & vitality peak overhead).`,
            `West Sunset (H7): Saturn (endurance & balance); Midnight Nadir (H4): Moon & Venus (inner peace).`,
            `Therefore ${chosen} peaks in House ${peakH}!`,
          ],
          proofLens: "placements",
          proofFocus: houseFocus(peakH),
          highlightHouses: [peakH],
          showStepCounts: false,
        },
      };
    }
    const partner = classical.filter((p) => p !== chosen)[Math.floor(rand() * 6)];
    const rel = compoundRelationship(chart, chosen, partner);
    const labelMap = {
      "great-friend": "Great Friend (Adhimitra)",
      friend: "Friend (Mitra)",
      neutral: "Neutral (Sama)",
      enemy: "Enemy (Śatru)",
      "great-enemy": "Great Enemy (Adhiśatru)",
      self: "Self",
    } as const;
    const correct = labelMap[rel.compound];
    const allLabels = [
      "Great Friend (Adhimitra)",
      "Friend (Mitra)",
      "Neutral (Sama)",
      "Enemy (Śatru)",
      "Great Enemy (Adhiśatru)",
    ];
    const { options, correctIndex } = shuffleChoices(
      correct,
      allLabels.filter((l) => l !== correct),
      rand,
    );
    return {
      id: `drill-${seed}`,
      seed,
      track,
      difficulty: "Expert",
      title: "Pañcadhā Maitrī (5-Fold Compound Relationship)",
      chart,
      varga: "D1",
      initialFocus: planetFocus(chosen),
      initialLens: "lordship",
      prompt: `In this chart, ${chosen} regards ${partner} as a natural ${rel.natural}. Count ${partner}’s house position from ${chosen} — what is ${chosen}’s 5-fold compound relationship toward ${partner}?`,
      answer: { kind: "choice", options, correctIndex },
      derivation: {
        formulaTitle: "Natural (+1/0/−1) + Temporary (+1/−1)",
        steps: [
          `Natural attitude of ${chosen} → ${partner}: ${rel.natural}.`,
          `${partner} sits in the ${rel.relativeHouse}th sign counted from ${chosen}.`,
          `Houses 2, 3, 4, 10, 11, 12 = Temporary Friend (+1); Houses 1, 5, 6, 7, 8, 9 = Temporary Enemy (−1) → here Temporary ${rel.temporary}.`,
          `Combined result: ${correct}!`,
        ],
        proofLens: "lordship",
        proofFocus: planetFocus(chosen),
        highlightHouses: [
          chart.positions.find((p) => p.name === chosen)!.house,
          chart.positions.find((p) => p.name === partner)!.house,
        ],
        showStepCounts: true,
      },
    };
  }

  if (track === "aspects") {
    const chart = buildProceduralChart(seed);
    if (variant === 0) {
      const specials: ClassicalPlanet[] = ["Mars", "Jupiter", "Saturn"];
      const caster = specials[Math.floor(rand() * specials.length)];
      const pos = chart.positions.find((p) => p.name === caster)!;
      const nonSeventh = ASPECT_COUNTS[caster].filter((c) => c !== 7);
      const chosenCount = nonSeventh[Math.floor(rand() * nonSeventh.length)];
      const targetH = ((pos.house + chosenCount - 2) % 12) + 1;
      return {
        id: `drill-${seed}`,
        seed,
        track,
        difficulty: "Intermediate",
        title: `Special Graha Dṛṣṭi (${caster})`,
        chart,
        varga: "D1",
        initialFocus: planetFocus(caster),
        initialLens: "placements",
        prompt: `${caster} sits in House ${pos.house}. Click the house on the chart where ${caster}’s special ${chosenCount}th aspect lands!`,
        answer: { kind: "chart", target: houseFocus(targetH) },
        derivation: {
          formulaTitle: `${caster} Aspects: ${ASPECT_COUNTS[caster].join(", ")} (Inclusive Count)`,
          steps: [
            `Start at ${caster}’s house H${pos.house} as Step #1.`,
            `Count ${chosenCount} houses inclusively: ((${pos.house} + ${chosenCount} − 2) mod 12) + 1 = House ${targetH}!`,
          ],
          proofLens: "graha",
          proofFocus: planetFocus(caster),
          highlightHouses: [pos.house, targetH],
          showStepCounts: true,
        },
      };
    }
    const house = Math.floor(rand() * 12) + 1;
    const sign = signForHouse(chart.ascendantSign, house);
    const targets = signAspectsFrom(sign);
    const pickedTargetSign = targets[Math.floor(rand() * targets.length)];
    const targetH = ((pickedTargetSign - chart.ascendantSign + 12) % 12) + 1;
    const wrongSigns = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter(
      (s) => s !== sign && !targets.includes(s),
    );
    const { options, correctIndex } = shuffleChoices(
      `${SIGNS[pickedTargetSign]} (H${targetH})`,
      [
        `${SIGNS[wrongSigns[0]]} (H${((wrongSigns[0] - chart.ascendantSign + 12) % 12) + 1})`,
        `${SIGNS[wrongSigns[3]]} (H${((wrongSigns[3] - chart.ascendantSign + 12) % 12) + 1})`,
      ],
      rand,
    );
    return {
      id: `drill-${seed}`,
      seed,
      track,
      difficulty: "Intermediate",
      title: "Rāśi Dṛṣṭi Modality Symmetry",
      chart,
      varga: "D1",
      initialFocus: houseFocus(house),
      initialLens: "placements",
      prompt: `House ${house} holds ${SIGNS[sign]} (${SIGN_MODALITIES[sign % 3]} sign). Which sign/house receives a mutual Rāśi Dṛṣṭi (sign aspect) from ${SIGNS[sign]}?`,
      answer: { kind: "choice", options, correctIndex },
      derivation: {
        formulaTitle: "BPHS Ch. 8 Rāśi Dṛṣṭi Rule",
        steps: [
          `${SIGNS[sign]} is a ${SIGN_MODALITIES[sign % 3]} sign.`,
          `Movable ↔ Fixed (skipping the adjacent neighbor); Dual ↔ all other Dual signs.`,
          `${SIGNS[sign]} mutually aspects: ${targets.map((t) => SIGNS[t]).join(", ")}.`,
        ],
        proofLens: "rashi",
        proofFocus: houseFocus(house),
        highlightHouses: targets.map((t) => ((t - chart.ascendantSign + 12) % 12) + 1),
        showStepCounts: false,
      },
    };
  }

  if (track === "functional-yogas") {
    const ykLagnas: Array<{ asc: number; yk: ClassicalPlanet; houses: [number, number] }> = [
      { asc: 1, yk: "Saturn", houses: [9, 10] },     // Taurus
      { asc: 3, yk: "Mars", houses: [5, 10] },       // Cancer
      { asc: 4, yk: "Mars", houses: [4, 9] },        // Leo
      { asc: 6, yk: "Saturn", houses: [4, 5] },      // Libra
      { asc: 9, yk: "Venus", houses: [5, 10] },      // Capricorn
      { asc: 10, yk: "Venus", houses: [4, 9] },      // Aquarius
    ];
    const picked = ykLagnas[seed % ykLagnas.length];
    const chart = buildProceduralChart(seed, picked.asc);
    const ykPos = chart.positions.find((p) => p.name === picked.yk)!;
    return {
      id: `drill-${seed}`,
      seed,
      track,
      difficulty: "Intermediate",
      title: "Derive the Single-Planet Yogakāraka",
      chart,
      varga: "D1",
      initialFocus: houseFocus(1),
      initialLens: "placements",
      prompt: `For ${SIGNS[picked.asc]} Lagna, find which single planet rules BOTH a Kendra (4, 7, 10) and a Trikoṇa (5, 9) — and click that Yogakāraka planet on the chart!`,
      answer: { kind: "chart", target: planetFocus(picked.yk) },
      derivation: {
        formulaTitle: "Kendra Pillar + Trikoṇa Grace = Yogakāraka",
        steps: [
          `For ${SIGNS[picked.asc]} Lagna, inspect H${picked.houses[0]} (${SIGNS[signForHouse(picked.asc, picked.houses[0])]}) and H${picked.houses[1]} (${SIGNS[signForHouse(picked.asc, picked.houses[1])]}).`,
          `Both signs are ruled by ${picked.yk}!`,
          `${picked.yk} sits in House ${ykPos.house} in this chart, carrying united Kendra + Trikoṇa power there.`,
        ],
        proofLens: "lordship",
        proofFocus: planetFocus(picked.yk),
        highlightHouses: [picked.houses[0], picked.houses[1], ykPos.house],
        showStepCounts: false,
      },
    };
  }

  if (track === "vargas") {
    const chart = buildProceduralChart(seed);
    const classical: ClassicalPlanet[] = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
    const planet = classical[seed % classical.length];
    const pos = chart.positions.find((p) => p.name === planet)!;

    if (variant === 0) {
      const d9Sign = pos.vargas.D9;
      const sliceIdx = vargaDivisionIndex(pos.degree, 9);
      const elementSeeds = [
        "Fire sign → starts at Aries (#1)",
        "Earth sign → starts at Capricorn (#10)",
        "Air sign → starts at Libra (#7)",
        "Water sign → starts at Cancer (#4)",
      ];
      const d9House = ((d9Sign - vargaSign(chart.ascendantLongitude, "D9") + 12) % 12) + 1;
      const distractors = [
        SIGNS[(d9Sign + 4) % 12],
        SIGNS[(d9Sign + 7) % 12],
      ];
      const { options, correctIndex } = shuffleChoices(SIGNS[d9Sign], distractors, rand);
      return {
        id: `drill-${seed}`,
        seed,
        track,
        difficulty: "Expert",
        title: "Decode D9 Navāṃśa via Element-Seed Rule",
        chart,
        varga: "D1",
        initialFocus: planetFocus(planet),
        initialLens: "placements",
        prompt: `${planet} is at ${pos.degree.toFixed(1)}° ${SIGNS[pos.sign]} (slice #${sliceIdx + 1} of 9, since each Navāṃśa is 3°20′). Using the Element-Seed rule, which sign does ${planet} enter in D9 Navāṃśa?`,
        answer: { kind: "choice", options, correctIndex },
        derivation: {
          formulaTitle: "D9 Element-Seed Law (Zero Lookup Tables!)",
          steps: [
            `${SIGNS[pos.sign]}: ${elementSeeds[pos.sign % 4]}.`,
            `At ${pos.degree.toFixed(1)}°, slice = floor(${pos.degree.toFixed(1)}° / 3.333°) + 1 = #${sliceIdx + 1}.`,
            `Advance ${sliceIdx} signs from the Element Seed → ${SIGNS[d9Sign]} (House ${d9House} of D9)!`,
          ],
          proofLens: "placements",
          proofFocus: planetFocus(planet),
          highlightHouses: [pos.house],
          showStepCounts: false,
        },
      };
    }

    const d10Sign = pos.vargas.D10;
    const slice10 = vargaDivisionIndex(pos.degree, 10);
    const isOdd = pos.sign % 2 === 0;
    const { options, correctIndex } = shuffleChoices(
      SIGNS[d10Sign],
      [SIGNS[(d10Sign + 3) % 12], SIGNS[(d10Sign + 8) % 12]],
      rand,
    );
    return {
      id: `drill-${seed}`,
      seed,
      track,
      difficulty: "Expert",
      title: "Decode D10 Daśāṃśa (Career Varga)",
      chart,
      varga: "D1",
      initialFocus: planetFocus(planet),
      initialLens: "placements",
      prompt: `${planet} sits at ${pos.degree.toFixed(1)}° ${SIGNS[pos.sign]} (${isOdd ? "Odd" : "Even"} sign, 3° slice #${slice10 + 1} of 10). Which sign does ${planet} occupy in D10 Daśāṃśa?`,
      answer: { kind: "choice", options, correctIndex },
      derivation: {
        formulaTitle: VARGA_METADATA.D10.zeroMemoryFormula,
        steps: [
          `${SIGNS[pos.sign]} (Sign #${pos.sign + 1}) is ${isOdd ? "Odd → starts at itself (" + SIGNS[pos.sign] + ")" : "Even → starts at 9th from itself (" + SIGNS[(pos.sign + 8) % 12] + ")"}.`,
          `At ${pos.degree.toFixed(1)}° (3° per Daśāṃśa), ${planet} is in slice #${slice10 + 1}.`,
          `Counting ${slice10} steps forward lands on ${SIGNS[d10Sign]}!`,
        ],
        proofLens: "placements",
        proofFocus: planetFocus(planet),
        highlightHouses: [pos.house],
        showStepCounts: false,
      },
    };
  }

  if (track === "nakshatra-timing") {
    const chart = buildProceduralChart(seed);
    const moon = chart.positions.find((p) => p.name === "Moon")!;
    const nak = nakshatraAt(moon.longitude);
    const correct = `${nak.lord} Mahādaśā (${VIMSHOTTARI_YEARS[nak.lord]}y full cycle)`;
    const others: PlanetName[] = (["Venus", "Sun", "Mars", "Jupiter", "Saturn", "Mercury", "Rahu", "Ketu"] as PlanetName[])
      .filter((p) => p !== nak.lord);
    const { options, correctIndex } = shuffleChoices(
      correct,
      [
        `${others[0]} Mahādaśā (${VIMSHOTTARI_YEARS[others[0]]}y full cycle)`,
        `${others[3]} Mahādaśā (${VIMSHOTTARI_YEARS[others[3]]}y full cycle)`,
      ],
      rand,
    );
    return {
      id: `drill-${seed}`,
      seed,
      track,
      difficulty: "Intermediate",
      title: "Moon’s Nakṣatra → Birth Mahādaśā",
      chart,
      varga: "D1",
      initialFocus: planetFocus("Moon"),
      initialLens: "placements",
      prompt: `The Moon is at ${moon.degree.toFixed(1)}° ${SIGNS[moon.sign]} inside ${nak.name} Nakṣatra (Mansion #${nak.index + 1}, Pāda ${nak.pada}). Remembering that every Fire sign starts at 0° with Ketu → Venus → Sun → Moon → Mars → Rahu → Jupiter → Saturn → Mercury, which Mahādaśā starts life?`,
      answer: { kind: "choice", options, correctIndex },
      derivation: {
        formulaTitle: "9-Planet Cycle × 3 Fire Starts",
        steps: [
          `Mansion #${nak.index + 1} (${nak.name}) sits at index (${nak.index} mod 9) = ${(nak.index % 9) + 1} in the Vimśottarī sequence.`,
          `Sequence: 1 Ketu, 2 Venus, 3 Sun, 4 Moon, 5 Mars, 6 Rahu, 7 Jupiter, 8 Saturn, 9 Mercury.`,
          `Therefore ${nak.name} is ruled by ${nak.lord}, and Pāda ${nak.pada} places Moon in ${SIGNS[moon.vargas.D9]} Navāṃśa!`,
        ],
        proofLens: "placements",
        proofFocus: planetFocus("Moon"),
        highlightHouses: [moon.house],
        showStepCounts: false,
      },
    };
  }

  // Track 8: Synthesis
  const chart = buildProceduralChart(seed);
  const targetH = [1, 2, 4, 5, 7, 9, 10][seed % 7];
  const sign = signForHouse(chart.ascendantSign, targetH);
  const lord = lordOfHouse(chart, targetH);
  const lordPos = chart.positions.find((p) => p.name === lord)!;
  const incoming = chart.positions
    .filter((p) => p.name !== "Rahu" && p.name !== "Ketu" && p.house !== targetH)
    .flatMap((p) =>
      aspectsFrom(p, chart)
        .filter((a) => a.targetHouse === targetH)
        .map((a) => `${p.name} (${a.count}th from H${p.house})`),
    );

  const aspectNote = incoming.length
    ? `aspected by ${incoming[0]}`
    : "with no incoming classical planetary aspects";
  const correct = `H${targetH} (${SIGNS[sign]}) is ruled by ${lord} in H${lordPos.house}, ${aspectNote}.`;
  const wrongLord = SIGN_LORDS[(sign + 3) % 12];
  const wrongH = (lordPos.house % 12) + 1;
  const { options, correctIndex } = shuffleChoices(
    correct,
    [
      `H${targetH} (${SIGNS[sign]}) is ruled by ${wrongLord} in H${wrongH}, erasing H${targetH} themes.`,
      `H${targetH} (${SIGNS[sign]}) is ruled by ${lord} in H${wrongH}, aspected by Rahu’s 2nd aspect.`,
    ],
    rand,
  );

  return {
    id: `drill-${seed}`,
    seed,
    track: "synthesis",
    difficulty: "Expert",
    title: `Whole-House Structural Synthesis (H${targetH})`,
    chart,
    varga: "D1",
    initialFocus: houseFocus(targetH),
    initialLens: "combined",
    prompt: `Synthesize House ${targetH} (${HOUSE_TOPICS[targetH - 1]}): trace its sign lord’s destination AND verify incoming classical planet aspects on the chart.`,
    answer: { kind: "choice", options, correctIndex },
    derivation: {
      formulaTitle: "Lagna → Sign → Lord Destination → Incoming Aspects",
      steps: [
        `House ${targetH} holds ${SIGNS[sign]}, whose ruler is ${lord}.`,
        `${lord} travels to House ${lordPos.house} (${HOUSE_TOPICS[lordPos.house - 1]}).`,
        incoming.length
          ? `Incoming classical aspects onto H${targetH}: ${incoming.join(", ")}.`
          : `No classical planet casts a full aspect onto H${targetH}.`,
      ],
      proofLens: "combined",
      proofFocus: houseFocus(targetH),
      highlightHouses: [targetH, lordPos.house],
      showStepCounts: false,
    },
  };
}

export const EXALTATION_QUICK_MAP = EXALTATION_SIGNS;
