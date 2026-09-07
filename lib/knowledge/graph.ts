import {
  ASPECT_COUNTS,
  EXALTATION_SIGNS,
  HOUSE_TOPICS,
  NAKSHATRAS,
  NATURAL_ENEMIES,
  NATURAL_FRIENDS,
  SIGN_LORDS,
  SIGNS,
  VIMSHOTTARI_SEQUENCE,
  type ClassicalPlanet,
  type JyotishChart,
  type PlanetName,
} from "../jyotish";
import { sources, type EpistemicStatus } from "./sources";
export type EntityType =
  | "Graha"
  | "Rashi"
  | "Bhava"
  | "Nakshatra"
  | "Pada"
  | "Varga"
  | "Yoga"
  | "Dasha"
  | "Aspect"
  | "Dignity"
  | "Avastha"
  | "Bala"
  | "Karaka"
  | "Lagna"
  | "Arudha"
  | "Text"
  | "Verse"
  | "Rule"
  | "Interpretation"
  | "Case"
  | "LifeEvent"
  | "Concept";
export type Relation =
  | "owns"
  | "occupies"
  | "aspects"
  | "disposits"
  | "exalts"
  | "debilitates"
  | "friends_with"
  | "enemies_with"
  | "signifies"
  | "rules"
  | "associated_with"
  | "forms"
  | "activates"
  | "supported_by"
  | "contradicted_by"
  | "derived_from"
  | "cited_in"
  | "requires";
export interface KnowledgeEntity {
  id: string;
  type: EntityType;
  label: string;
  aliases: string[];
  definition: string;
  status: EpistemicStatus;
  sourceIds: string[];
  available: boolean;
}
export interface KnowledgeEdge {
  from: string;
  to: string;
  relation: Relation;
  status: EpistemicStatus;
  sourceId: string;
}
const planets: PlanetName[] = [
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
const sanskrit = [
  "Sūrya",
  "Chandra",
  "Budha",
  "Śukra",
  "Maṅgala",
  "Guru",
  "Śani",
  "Rāhu",
  "Ketu",
];
const concepts: [string, string, string, string[]][] = [
  [
    "lagna",
    "Lagna",
    "The eastern intersection of the horizon and ecliptic, expressed as sidereal longitude. Its sign sets the first whole-sign house.",
    [],
  ],
  [
    "house",
    "Bhāva",
    "A field counted from the ascendant sign. This laboratory uses twelve whole-sign houses.",
    ["lagna"],
  ],
  [
    "lordship",
    "Lordship",
    "The ruler of the sign assigned to a house. Moving a planet does not change which houses it rules.",
    ["lagna", "house"],
  ],
  ["kendra", "Kendra", "The angular houses: 1, 4, 7 and 10.", ["house"]],
  ["trikona", "Trikona", "The trinal houses: 1, 5 and 9.", ["house"]],
  [
    "functional",
    "Functional nature",
    "A traditional classification based on the houses a planet owns for a particular Lagna.",
    ["lordship", "kendra", "trikona"],
  ],
  [
    "yogakaraka",
    "Yogakāraka",
    "In this teaching convention, a single planet owns a non-lagna kendra (4, 7, 10) and a non-lagna trikona (5, 9). This identifies a candidate role, not a promised outcome.",
    ["functional"],
  ],
  [
    "dispositor",
    "Dispositor",
    "The planetary ruler of the sign occupied by another planet. It connects placement to sign ownership.",
    ["lordship"],
  ],
  [
    "aspects",
    "Graha dṛṣṭi",
    "Full traditional planetary aspects counted inclusively from the occupied house. Node aspects differ across traditions.",
    ["house"],
  ],
  [
    "dignity",
    "Dignity",
    "Traditional sign and degree classifications: exaltation, debilitation, mūlatrikoṇa, own sign and natural relationship to the sign lord.",
    ["lordship"],
  ],
  [
    "sidereal",
    "Sidereal conversion",
    "Normalize tropical longitude minus the chosen ayanamsha into the interval [0°, 360°).",
    [],
  ],
];
export const entities: KnowledgeEntity[] = [
  ...planets.map((name, i) => ({
    id: `graha:${name}`,
    type: "Graha" as const,
    label: name,
    aliases: [
      sanskrit[i],
      name === "Saturn" ? "Shani" : "",
      name === "Jupiter" ? "Brihaspati" : "",
    ],
    definition: `${name} / ${sanskrit[i]}. ${name === "Rahu" || name === "Ketu" ? "A lunar node, not a physical planet. Node dignity and aspect schemes are contested." : `Its full Parāśari aspect counts are ${ASPECT_COUNTS[name].join(", ")}. Inspect its placement, ownership and dispositor separately.`}`,
    status: "traditional" as const,
    sourceIds: ["parashari-model"],
    available: true,
  })),
  ...SIGNS.map((name, i) => ({
    id: `rashi:${i}`,
    type: "Rashi" as const,
    label: name,
    aliases: [`sign ${i + 1}`],
    definition: `${name}: sidereal longitude ${i * 30}° to ${(i + 1) * 30}° (upper boundary excluded). Its traditional lord is ${SIGN_LORDS[i]}.`,
    status: "traditional" as const,
    sourceIds: ["parashari-model"],
    available: true,
  })),
  ...HOUSE_TOPICS.map((topic, i) => ({
    id: `bhava:${i + 1}`,
    type: "Bhava" as const,
    label: `House ${i + 1}`,
    aliases: [
      `H${i + 1}`,
      `${i + 1}${i === 0 ? "st" : i === 1 ? "nd" : i === 2 ? "rd" : "th"}`,
    ],
    definition: `Traditional topics: ${topic}. The sign depends on the chosen Lagna; it is not permanently tied to a planet.`,
    status: "traditional" as const,
    sourceIds: ["parashari-model"],
    available: true,
  })),
  ...NAKSHATRAS.map((name, i) => ({
    id: `nakshatra:${i}`,
    type: "Nakshatra" as const,
    label: name,
    aliases: [`nakshatra ${i + 1}`],
    definition: `Mansion ${i + 1}, ${((i * 360) / 27).toFixed(4)}°–${(((i + 1) * 360) / 27).toFixed(4)}°. Four pādas of 3°20′. Vimśottarī lord: ${VIMSHOTTARI_SEQUENCE[i % 9]}.`,
    status: "traditional" as const,
    sourceIds: ["parashari-model"],
    available: true,
  })),
  ...concepts.map(([id, label, definition]) => ({
    id: `concept:${id}`,
    type: "Concept" as const,
    label,
    aliases: [id],
    definition,
    status: (id === "sidereal"
      ? "calculated"
      : "traditional") as EpistemicStatus,
    sourceIds: [id === "sidereal" ? "sidereal-method" : "parashari-model"],
    available: true,
  })),
  ...["D1", "D9", "D10"].map((id) => ({
    id: `varga:${id}`,
    type: "Varga" as const,
    label: id,
    aliases: [
      id === "D9"
        ? "Navamsa Navāṃśa"
        : id === "D10"
          ? "Dasamsa Daśāṃśa"
          : "Rashi",
    ],
    definition:
      id === "D1"
        ? "The un-divided rāśi chart."
        : id === "D9"
          ? "Nine divisions per sign. Movable signs start from themselves, fixed from their ninth, dual from their fifth."
          : "Ten divisions per sign. Odd-numbered signs start from themselves; even-numbered signs from their ninth.",
    status: "traditional" as const,
    sourceIds: ["parashari-model"],
    available: true,
  })),
  ...sources.map((s) => ({
    id: `source:${s.id}`,
    type: "Text" as const,
    label: s.title,
    aliases: [s.id],
    definition: s.note,
    status: (s.kind === "classical-text"
      ? "classical"
      : "modern") as EpistemicStatus,
    sourceIds: [s.id],
    available: s.status !== "awaiting-edition",
  })),
];
export const edges: KnowledgeEdge[] = [];
function edge(
  from: string,
  to: string,
  relation: Relation,
  status: EpistemicStatus = "traditional",
  sourceId = "parashari-model",
) {
  edges.push({ from, to, relation, status, sourceId });
}
SIGN_LORDS.forEach((p, i) => edge(`graha:${p}`, `rashi:${i}`, "owns"));
for (const p of planets.filter(
  (p) => p !== "Rahu" && p !== "Ketu",
) as ClassicalPlanet[]) {
  edge(`graha:${p}`, `rashi:${EXALTATION_SIGNS[p]}`, "exalts");
  edge(`graha:${p}`, `rashi:${(EXALTATION_SIGNS[p] + 6) % 12}`, "debilitates");
  NATURAL_FRIENDS[p].forEach((q) =>
    edge(`graha:${p}`, `graha:${q}`, "friends_with"),
  );
  NATURAL_ENEMIES[p].forEach((q) =>
    edge(`graha:${p}`, `graha:${q}`, "enemies_with"),
  );
}
NAKSHATRAS.forEach((_, i) =>
  edge(`graha:${VIMSHOTTARI_SEQUENCE[i % 9]}`, `nakshatra:${i}`, "rules"),
);
concepts.forEach(([id, , , prereqs]) =>
  prereqs.forEach((prereq) =>
    edge(`concept:${id}`, `concept:${prereq}`, "requires"),
  ),
);
export function graphForChart(chart: JyotishChart) {
  return [
    ...edges,
    ...chart.positions.flatMap((p) => [
      {
        from: `graha:${p.name}`,
        to: `rashi:${p.sign}`,
        relation: "occupies" as const,
        status: (chart.warnings.some((w) => w.code === "synthetic-experiment")
          ? "inference"
          : "calculated") as EpistemicStatus,
        sourceId: "astronomy-engine",
      },
      {
        from: `graha:${p.name}`,
        to: `bhava:${p.house}`,
        relation: "occupies" as const,
        status: "traditional" as const,
        sourceId: "parashari-model",
      },
      {
        from: `graha:${lordOf(p.sign)}`,
        to: `graha:${p.name}`,
        relation: "disposits" as const,
        status: "traditional" as const,
        sourceId: "parashari-model",
      },
    ]),
  ];
}
function lordOf(sign: number) {
  return SIGN_LORDS[sign];
}
export function prerequisites(id: string): KnowledgeEntity[] {
  const result = new Set<string>();
  function visit(node: string) {
    for (const e of edges.filter(
      (e) => e.from === node && e.relation === "requires",
    )) {
      if (!result.has(e.to)) {
        result.add(e.to);
        visit(e.to);
      }
    }
  }
  visit(id);
  return entities.filter((e) => result.has(e.id));
}
export function normalizeSearch(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
export function searchKnowledge(query: string) {
  const terms = normalizeSearch(query)
    .split(/\W+/)
    .filter(
      (t) =>
        t.length > 1 &&
        !["why", "is", "the", "for", "in", "of", "does", "what"].includes(t),
    );
  if (!terms.length) return entities.filter((e) => e.type === "Concept");
  return entities
    .map((entity) => {
      const title = normalizeSearch(
        [entity.label, ...entity.aliases].join(" "),
      );
      const body = normalizeSearch(entity.definition);
      return {
        entity,
        score: terms.reduce(
          (s, t) => s + (title.includes(t) ? 4 : body.includes(t) ? 1 : 0),
          0,
        ),
      };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)
    .map((x) => x.entity);
}
