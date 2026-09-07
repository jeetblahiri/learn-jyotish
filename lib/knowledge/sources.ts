export type EpistemicStatus =
  | "calculated"
  | "traditional"
  | "classical"
  | "commentarial"
  | "modern"
  | "inference"
  | "contested";
export interface SourceRecord {
  id: string;
  title: string;
  kind: "software" | "method" | "classical-text";
  status: "documented" | "teaching-convention" | "awaiting-edition";
  url?: string;
  note: string;
  chapters: ChapterRecord[];
}
export interface ChapterRecord {
  id: string;
  title: string;
  verses: VerseRecord[];
}
export interface VerseRecord {
  id: string;
  number: string;
  original: string;
  translation: string;
  translator: string;
  edition: string;
  page: string;
  url: string;
  verified: boolean;
  ruleIds: string[];
}
export const sources: SourceRecord[] = [
  {
    id: "astronomy-engine",
    title: "Astronomy Engine · Don Cross",
    kind: "software",
    status: "documented",
    url: "https://github.com/cosinekitty/astronomy",
    note: "The planetary astronomy library. Its published angular accuracy target is approximately one arcminute; this is not an accuracy guarantee for our sidereal or ascendant models.",
    chapters: [],
  },
  {
    id: "sidereal-method",
    title: "Swiss Ephemeris · sidereal documentation",
    kind: "method",
    status: "documented",
    url: "https://www.astro.com/swisseph/swisseph.htm",
    note: "Reference for tropical-to-sidereal conversion and ayanamsha conventions. This application does not run Swiss Ephemeris; its ayanamsha is an educational approximation.",
    chapters: [],
  },
  {
    id: "parashari-model",
    title: "Parāśari teaching conventions",
    kind: "method",
    status: "teaching-convention",
    note: "Explicit whole-sign lordship, natural relationships and full graha aspects inherited from the existing engine. Edition-level citations are not yet verified. These mappings are traditional conventions, not quoted classical verses.",
    chapters: [],
  },
  ...[
    ["bphs", "Bṛhat Parāśara Horā Śāstra"],
    ["brihat-jataka", "Bṛhat Jātaka"],
    ["phaladipika", "Phaladīpikā"],
    ["saravali", "Sarāvalī"],
    ["jataka-parijata", "Jātaka Pārijāta"],
    ["laghu-parashari", "Laghu Parāśarī"],
    ["jaimini-sutras", "Jaimini Sūtras"],
  ].map(([id, title]) => ({
    id,
    title,
    kind: "classical-text" as const,
    status: "awaiting-edition" as const,
    note: "Coming soon · a verified edition, verse location, translator and rights review are required before excerpts and rule citations can be added.",
    chapters: [],
  })),
];
export function sourceById(id: string) {
  return sources.find((s) => s.id === id);
}
