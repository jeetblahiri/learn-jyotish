import {
  aspectsFrom,
  calculateChart,
  lordOfSign,
  naturalRelationship,
  signAspectsFrom,
  signForHouse,
  type ClassicalPlanet,
  type JyotishChart,
  type PlanetName,
  type PlanetPosition,
} from "../jyotish";
import { applyExperiment, type ExperimentOverrides } from "../laboratory/experiment";

export type Lens = "placements" | "graha" | "rashi" | "relationships" | "combined";
export type ChartFocus = { kind: "house"; house: number } | { kind: "planet"; planet: PlanetName };

export const houseFocus = (house: number): ChartFocus => ({ kind: "house", house });
export const planetFocus = (planet: PlanetName): ChartFocus => ({ kind: "planet", planet });

export const lenses: { id: Lens; label: string }[] = [
  { id: "placements", label: "Placements" },
  { id: "graha", label: "Planet aspects" },
  { id: "rashi", label: "Sign aspects" },
  { id: "relationships", label: "Relationships" },
  { id: "combined", label: "Combined" },
];

export const planets: PlanetName[] = [
  "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu",
];

export const isClassicalPlanet = (planet: PlanetName): planet is ClassicalPlanet =>
  planet !== "Rahu" && planet !== "Ketu";

export const planetByName = (chart: JyotishChart, planet: PlanetName) =>
  chart.positions.find((position) => position.name === planet)!;

export const houseForSign = (chart: JyotishChart, sign: number) =>
  ((sign - chart.ascendantSign + 12) % 12) + 1;

export function inspectHouse(chart: JyotishChart, house: number) {
  const sign = signForHouse(chart.ascendantSign, house);
  return {
    sign,
    lord: planetByName(chart, lordOfSign(sign)),
    occupants: chart.positions.filter((position) => position.house === house),
    signAspects: signAspectsFrom(sign).map((target) => ({
      sign: target,
      house: houseForSign(chart, target),
      occupants: chart.positions.filter((position) => position.sign === target),
    })),
    incoming: chart.positions.filter((position) => isClassicalPlanet(position.name))
      .flatMap((position) => aspectsFrom(position, chart)
        .filter((aspect) => aspect.targetHouse === house)
        .map((aspect) => ({ ...aspect, house: position.house }))),
  };
}

export function readFocus(chart: JyotishChart, focus: ChartFocus) {
  let house: number;
  let planet: PlanetPosition | undefined;
  if (focus.kind === "house") {
    house = focus.house;
  } else {
    planet = planetByName(chart, focus.planet);
    house = planet.house;
  }
  return {
    ...inspectHouse(chart, house),
    house,
    planet,
    outgoing: planet && isClassicalPlanet(planet.name) ? aspectsFrom(planet, chart) : [],
  };
}

export type ChartReading = ReturnType<typeof readFocus>;
export type AspectDirection = "from" | "to";

export const signAspectSource = "https://www.siva.sh/brihat-parashara-hora-shastra/8/";

const samples = [
  {
    label: "Aries rising",
    ascendantLongitude: 10,
    placements: { Sun: 133, Moon: 47, Mercury: 146, Venus: 168, Mars: 282, Jupiter: 254, Saturn: 318, Rahu: 68 },
  },
  {
    label: "Taurus rising",
    ascendantLongitude: 44,
    placements: { Sun: 45, Moon: 104, Mercury: 26, Venus: 67, Mars: 139, Jupiter: 193, Saturn: 348, Rahu: 159 },
  },
] satisfies { label: string; ascendantLongitude: number; placements: Partial<Record<PlanetName, number>> }[];

export const sampleNames = samples.map((sample) => sample.label);

export function practiceChart(index = 0) {
  const sample = samples[index];
  const base = calculateChart({ date: new Date("2000-01-01T12:00:00Z"), latitude: 0, longitude: 0 });
  const overrides: ExperimentOverrides = {
    ascendantLongitude: sample.ascendantLongitude,
    planets: Object.fromEntries(Object.entries(sample.placements).map(([name, longitude]) =>
      [name, { longitude, retrograde: name === "Rahu" }],
    )),
  };
  return applyExperiment(base, overrides);
}

type Exercise =
  | { kind: "chart"; answer: ChartFocus }
  | { kind: "choice"; options: string[]; answer: number };

interface Lesson {
  id: string;
  label: string;
  title: string;
  description: string;
  lens: Lens;
  focus: ChartFocus;
  prompt: string;
  hint: string;
  explanation: string;
  exercise: Exercise;
}

export const lessons: Lesson[] = [
  {
    id: "houses",
    label: "Houses & rāśis",
    title: "Find your bearings",
    description: "A house is a place in the chart. A rāśi is the zodiac sign that fills it. House 1 contains the rising sign, called the Lagna.",
    lens: "placements",
    focus: houseFocus(1),
    prompt: "Select the house directly opposite the Lagna.",
    hint: "Start at the top diamond marked H1. Look for the diamond directly below the centre.",
    explanation: "House 7 sits opposite House 1. In this Aries-rising chart, Libra fills House 7.",
    exercise: { kind: "chart", answer: houseFocus(7) },
  },
  {
    id: "planets",
    label: "Planet placements",
    title: "Read a planet’s address",
    description: "A planet has both a house and a sign. Start with the planet, then read the house number and sign name in its cell.",
    lens: "placements",
    focus: houseFocus(1),
    prompt: "Find Capricorn in House 10 and select its planet.",
    hint: "H10 is the right-hand diamond. Tap the planet chip inside it.",
    explanation: "Mars occupies Capricorn in House 10. Saturn rules Capricorn, so it is the sign lord of Mars here.",
    exercise: { kind: "chart", answer: planetFocus("Mars") },
  },
  {
    id: "graha",
    label: "Planet aspects",
    title: "Follow a planet’s aspect",
    description: "In graha dṛṣṭi, each classical planet aspects the 7th house counted from itself. Mars also aspects the 4th and 8th.",
    lens: "graha",
    focus: planetFocus("Mars"),
    prompt: "Starting from Mars in H10, where does its 4th aspect land?",
    hint: "Count H10 as one, H11 as two, and H12 as three. Follow the matching solid line.",
    explanation: "The 4th aspect reaches H1. Counting starts at the planet’s own house, then wraps from H12 back to H1.",
    exercise: { kind: "choice", options: ["House 12", "House 1", "House 4"], answer: 1 },
  },
  {
    id: "rashi",
    label: "Sign aspects",
    title: "See how signs connect",
    description: "In rāśi dṛṣṭi, movable and fixed signs link across groups, skipping the adjacent sign. Each dual sign links to the other three dual signs.",
    lens: "rashi",
    focus: houseFocus(1),
    prompt: "Which adjacent fixed sign does movable Aries skip?",
    hint: "Look for the fixed sign right after Aries. It has no dashed line from H1.",
    explanation: "Aries skips Taurus. Its sign aspects reach Leo, Scorpio and Aquarius, regardless of which planets occupy those signs.",
    exercise: { kind: "choice", options: ["Leo", "Aquarius", "Taurus"], answer: 2 },
  },
  {
    id: "relationships",
    label: "Friends & enemies",
    title: "Check who hosts the planet",
    description: "Start with the planet’s sign lord. Natural friendship is directional, so read the relationship from the selected planet’s point of view.",
    lens: "relationships",
    focus: planetFocus("Venus"),
    prompt: "Venus is in Mercury’s sign. How does Venus regard Mercury?",
    hint: "Find the sign lord in the selection panel and look for Mercury in the relationship groups.",
    explanation: "Mercury is a natural friend of Venus. Venus is also debilitated in Virgo in this model. Host relationship and dignity are two different facts.",
    exercise: { kind: "choice", options: ["Friend", "Neutral", "Enemy"], answer: 0 },
  },
  {
    id: "synthesis",
    label: "Put it together",
    title: "Read a whole house",
    description: "Read the house in order: its sign, its lord’s location, its occupants, then the aspects it receives. Start with the empty 4th house.",
    lens: "combined",
    focus: houseFocus(4),
    prompt: "Which pair of observations can you verify for H4?",
    hint: "Follow the purple link to Cancer’s lord and the solid incoming line back to its planet.",
    explanation: "The Moon links home and roots (H4) with resources and stability (H2). Mars’s aspect adds a theme of action or effort. This is a starting interpretation to check against the rest of the chart.",
    exercise: { kind: "choice", options: ["Venus rules H4, and Saturn aspects it.", "Mars occupies H4, and the Moon aspects it.", "The Moon in H2 rules H4, and Mars aspects it."], answer: 2 },
  },
];

export function relationshipTo(from: PlanetName, to: PlanetName) {
  return isClassicalPlanet(from) && isClassicalPlanet(to) ? naturalRelationship(from, to) : undefined;
}

export function ordinal(value: number) {
  const suffix = value === 1 ? "st" : value === 2 ? "nd" : value === 3 ? "rd" : "th";
  return `${value}${suffix}`;
}
