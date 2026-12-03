import { calculateChart, type JyotishChart, type PlanetName, type VargaId } from "../jyotish";
import { applyExperiment, type ExperimentOverrides } from "../laboratory/experiment";
import {
  type AcademyLens,
  type ChartFocus,
  type IntuitionWidgetId,
  houseFocus,
  planetFocus,
} from "./types";

export interface TeachingChartPreset {
  id: string;
  label: string;
  subtitle: string;
  ascendantLongitude: number;
  placements: Partial<Record<PlanetName, number>>;
}

export const TEACHING_CHARTS: TeachingChartPreset[] = [
  {
    id: "aries-foundation",
    label: "Chart A · Aries Rising (Dharma & Command)",
    subtitle: "Exalted Mars in H10, Own-sign Sun/Jupiter/Saturn, Exalted Moon in H2",
    ascendantLongitude: 11,
    placements: {
      Sun: 133,
      Moon: 47,
      Mars: 282,
      Mercury: 146,
      Jupiter: 254,
      Venus: 168,
      Saturn: 318,
      Rahu: 68,
    },
  },
  {
    id: "capricorn-varga",
    label: "Chart B · Capricorn Rising (Varga & Yogakāraka Lab)",
    subtitle: "Vargottama Yogakāraka Venus in H10; D1-Debilitated → D9-Exalted Saturn with Parivartana",
    ascendantLongitude: 285,
    placements: {
      Sun: 130,
      Moon: 38,
      Mars: 288,
      Mercury: 167,
      Jupiter: 108,
      Venus: 182,
      Saturn: 21,
      Rahu: 72,
    },
  },
  {
    id: "taurus-saturn",
    label: "Chart C · Taurus Rising (Creative Stewardship)",
    subtitle: "Yogakāraka Saturn in H10 Aquarius, Moon in Cancer H3",
    ascendantLongitude: 44,
    placements: {
      Sun: 45,
      Moon: 104,
      Mercury: 26,
      Venus: 67,
      Mars: 139,
      Jupiter: 193,
      Saturn: 308,
      Rahu: 159,
    },
  },
  {
    id: "cancer-wisdom",
    label: "Chart D · Cancer Rising (Heart, Counsel & Action)",
    subtitle: "Yogakāraka Mars in H10 Aries, Exalted Saturn in H4, Jupiter in H9 Pisces",
    ascendantLongitude: 102,
    placements: {
      Sun: 16,
      Moon: 112,
      Mars: 14,
      Mercury: 352,
      Jupiter: 344,
      Venus: 48,
      Saturn: 198,
      Rahu: 288,
    },
  },
  {
    id: "libra-balance",
    label: "Chart E · Libra Rising (Alliances & Structure)",
    subtitle: "Venus in Pisces H6, Saturn in Capricorn H4, Jupiter in Gemini H9",
    ascendantLongitude: 195,
    placements: {
      Sun: 312,
      Moon: 198,
      Mars: 82,
      Mercury: 325,
      Jupiter: 74,
      Venus: 342,
      Saturn: 284,
      Rahu: 18,
    },
  },
  {
    id: "leo-authority",
    label: "Chart F · Leo Rising (Vision & Public Voice)",
    subtitle: "Sun in Aries H9 Exalted, Mars in Scorpio H4, Moon in Sagittarius H5",
    ascendantLongitude: 134,
    placements: {
      Sun: 10,
      Moon: 246,
      Mars: 224,
      Mercury: 355,
      Jupiter: 138,
      Venus: 38,
      Saturn: 192,
      Rahu: 108,
    },
  },
];

export function buildTeachingChart(index = 0): JyotishChart {
  const preset = TEACHING_CHARTS[index] ?? TEACHING_CHARTS[0];
  const base = calculateChart({
    date: new Date("2000-01-01T12:00:00Z"),
    latitude: 22.5726,
    longitude: 88.3639,
  });
  const overrides: ExperimentOverrides = {
    ascendantLongitude: preset.ascendantLongitude,
    planets: Object.fromEntries(
      Object.entries(preset.placements).map(([name, longitude]) => [
        name,
        { longitude, retrograde: name === "Rahu" || name === "Ketu" },
      ]),
    ),
  };
  return applyExperiment(base, overrides);
}

export type CheckpointAnswer =
  | { kind: "chart"; target: ChartFocus }
  | { kind: "choice"; options: string[]; correctIndex: number };

export interface CurriculumCheckpoint {
  id: string;
  title: string;
  chartIndex: number;
  varga?: VargaId;
  lens: AcademyLens;
  initialFocus: ChartFocus;
  highlightHouses?: number[];
  prompt: string;
  hint: string;
  explanation: string;
  answer: CheckpointAnswer;
}

export interface ConceptCard {
  heading: string;
  keyInsight: string;
  detail: string;
}

export interface MasteryModule {
  id: string;
  number: number;
  shortTitle: string;
  title: string;
  sanskritSubtitle: string;
  zeroMemoryKey: string;
  summary: string;
  widget: IntuitionWidgetId;
  defaultChartIndex: number;
  defaultLens: AcademyLens;
  defaultVarga?: VargaId;
  defaultFocus: ChartFocus;
  concepts: ConceptCard[];
  checkpoints: CurriculumCheckpoint[];
}

export const MASTERY_MODULES: MasteryModule[] = [
  {
    id: "lagna-bhavas",
    number: 1,
    shortTitle: "Lagna & 12 Houses",
    title: "The Lagna & Architecture of the 12 Bhāvas",
    sanskritSubtitle: "Lagna · Kendra · Trikoṇa · Puruṣārtha",
    zeroMemoryKey:
      "Houses are NOT 12 random topics — they are 4 astronomical sky directions (Kendras 1·4·7·10) woven with 4 life-purpose triangles (Dharma, Artha, Kāma, Mokṣa).",
    summary:
      "Lagna (House 1) is the zodiac sign rising on the eastern horizon at the exact moment of birth. In North Indian charts, House 1 stays anchored at the top diamond and houses proceed counter-clockwise; in South Indian charts, zodiac signs stay fixed clockwise while Lagna marks House 1.",
    widget: "house-architecture",
    defaultChartIndex: 0,
    defaultLens: "placements",
    defaultFocus: houseFocus(1),
    concepts: [
      {
        heading: "1. Lagna = Where Sky Enters Body",
        keyInsight: "Earth’s rotation sweeps all 12 signs across the eastern horizon every 24 hours (~2 hours per sign).",
        detail: "Whichever sign is rising becomes House 1 (Tanu Bhāva — self, body, orientation). Whole-sign houses place each subsequent zodiac sign into Houses 2 through 12.",
      },
      {
        heading: "2. Kendras (1·4·7·10) vs Trikoṇas (1·5·9)",
        keyInsight: "Kendras are action pillars (How much power?); Trikoṇas are dharma & grace channels (Toward what purpose?).",
        detail: "House 1 belongs to BOTH Kendra and Trikoṇa — making the Lagna and its lord the unifying bridge of the entire chart.",
      },
      {
        heading: "3. Empty House ≠ Empty Life Area",
        keyInsight: "With 9 grahas and 12 houses, every human chart has at least 3 empty houses!",
        detail: "An unoccupied house simply operates through its zodiac sign, the house where its sign-lord travels, and any aspects reaching it.",
      },
    ],
    checkpoints: [
      {
        id: "m1-c1",
        title: "Locate the 7th Angle Opposite Lagna",
        chartIndex: 0,
        lens: "placements",
        initialFocus: houseFocus(1),
        prompt: "On the chart, select the Kendra house directly opposite the Lagna (180° western setting horizon — partnerships & encounters).",
        hint: "House 1 is the top center diamond. Look directly below the center for the lower central diamond.",
        explanation: "House 7 (Libra in this Aries-rising chart) sits directly opposite House 1: Self (H1, East rising) meets the Equal Other (H7, West setting).",
        answer: { kind: "chart", target: houseFocus(7) },
      },
      {
        id: "m1-c2",
        title: "Trace the Dharma Trikoṇa",
        chartIndex: 0,
        lens: "placements",
        initialFocus: houseFocus(1),
        highlightHouses: [1, 5],
        prompt: "Houses 1 and 5 are highlighted. Click the third house that completes the 120° Dharma Trikoṇa (1 · 5 · 9) of higher wisdom and mentors.",
        hint: "Count counter-clockwise from H1 at the top, or locate H9 on the lower-right outer triangle containing Jupiter.",
        explanation: "Houses 1, 5, and 9 form the Dharma Trikoṇa (Aries, Leo, Sagittarius here — all three Fire signs!). Jupiter occupies H9 in its own sign Sagittarius.",
        answer: { kind: "chart", target: houseFocus(9) },
      },
      {
        id: "m1-c3",
        title: "Apply Bhāvāt Bhāvam (House from House)",
        chartIndex: 0,
        lens: "placements",
        initialFocus: houseFocus(5),
        prompt: "Using inclusive counting (where H5 itself counts as 1), which house is the 5th from the 5th house?",
        hint: "Count inclusively: H5(1) → H6(2) → H7(3) → H8(4) → ?",
        explanation: "Counting inclusively from H5 lands on House 9! That is why H5 (intelligence, past merit) and H9 (higher wisdom, dharma) echo and reinforce one another.",
        answer: {
          kind: "choice",
          options: ["House 10", "House 9", "House 1"],
          correctIndex: 1,
        },
      },
    ],
  },
  {
    id: "rashis-lords",
    number: 2,
    shortTitle: "Rāśis & Orbital Lords",
    title: "The 12 Rāśis & Zero-Memory Solar–Lunar Lordship",
    sanskritSubtitle: "Bhūta · Gati · Rāśyādhipati",
    zeroMemoryKey:
      "Crown Cancer (Moon) & Leo (Sun) at the top, then walk outward by real planetary orbit: Mercury → Venus → Mars → Jupiter → Saturn. All 12 sign lords fall out by pure mirror symmetry!",
    summary:
      "A Rāśi is NOT an actor — it is the climate and terrain through which a planet acts. Combine 4 Elements (Fire, Earth, Air, Water) × 3 Modalities (Movable, Fixed, Dual) + the Orbital Sign Lord to derive any sign’s nature on the spot.",
    widget: "orbital-symmetry",
    defaultChartIndex: 0,
    defaultLens: "lordship",
    defaultFocus: houseFocus(10),
    concepts: [
      {
        heading: "1. The Orbital Mirror Law",
        keyInsight: "Sun rules Leo (5); Moon rules Cancer (4). Every classical planet outward gets one sign backward from Cancer and one sign forward from Leo!",
        detail: "Mercury → Gemini (3) & Virgo (6). Venus → Taurus (2) & Libra (7). Mars → Aries (1) & Scorpio (8). Jupiter → Pisces (12) & Sagittarius (9). Saturn → Aquarius (11) & Capricorn (10).",
      },
      {
        heading: "2. Element × Modality = Sign Style",
        keyInsight: "Fire initiates vision, Earth builds tangible form, Air connects ideas/people, Water attunes emotionally.",
        detail: "Movable (Chara: 1,4,7,10) launches change; Fixed (Sthira: 2,5,8,11) consolidates and endures; Dual (Dwiswabhava: 3,6,9,12) adapts and bridges transitions.",
      },
      {
        heading: "3. Sign Lord = Landlord of the House",
        keyInsight: "Any planet sitting in a sign is a guest; the sign’s ruler is the host (dispositor) supplying resources.",
        detail: "Mars in Capricorn (10·Cap) acts with fiery martial drive, yet inside Saturn’s disciplined, movable-earth terrain.",
      },
    ],
    checkpoints: [
      {
        id: "m2-c1",
        title: "Derive Lordship by Orbital Symmetry",
        chartIndex: 0,
        lens: "lordship",
        initialFocus: houseFocus(10),
        prompt: "House 10 contains Sign 10 (Capricorn), sitting at the outermost edge opposite Cancer & Leo. Click the planet on the chart that rules Capricorn (and Aquarius).",
        hint: "The outermost classical planet rules signs 10 (Capricorn) and 11 (Aquarius). Find chip 'Sa' in House 11!",
        explanation: "Saturn is the farthest classical orbit, ruling both Capricorn (10) and Aquarius (11). Here Saturn sits right next door in H11 Aquarius (its own sign!).",
        answer: { kind: "chart", target: planetFocus("Saturn") },
      },
      {
        id: "m2-c2",
        title: "Synthesize Element + Modality",
        chartIndex: 0,
        lens: "placements",
        initialFocus: houseFocus(2),
        prompt: "Taurus (Sign 2) is Earth + Fixed + ruled by Venus. Which behavioural description follows directly from those three building blocks?",
        hint: "Earth = tangible value/form; Fixed = steady/enduring; Venus = harmony, craft, and appreciation.",
        explanation: "Earth (tangible) + Fixed (enduring) + Venus (value & harmony) naturally produces patient, sensual craftsmanship and material steadiness — zero rote memorization required.",
        answer: {
          kind: "choice",
          options: [
            "Restless philosophical debate and rapid travel",
            "Stabilizing tangible value, craft, and steady endurance",
            "Impulsive combat and sudden upheaval",
          ],
          correctIndex: 1,
        },
      },
      {
        id: "m2-c3",
        title: "Identify the Host (Dispositor) of the Moon",
        chartIndex: 0,
        lens: "lordship",
        initialFocus: planetFocus("Moon"),
        prompt: "In Chart A, the Moon sits in House 2 (2·Taurus). Click the planet on the chart that hosts (rules) Taurus.",
        hint: "Step 2 outward from Cancer/Leo in the orbital wheel is Venus (ruling Taurus 2 & Libra 7). Find 'Ve' on the chart!",
        explanation: "Venus rules Taurus, making Venus the Moon’s sign dispositor. Even though the Moon is exalted in Taurus, checking Venus (in H6 Virgo) tells us how effortlessly Taurus’s resources flow.",
        answer: { kind: "chart", target: planetFocus("Venus") },
      },
    ],
  },
  {
    id: "grahas-dignity",
    number: 3,
    shortTitle: "Grahas, Dignity & Maitrī",
    title: "The 9 Grahas, Dignity Axes, Digbala & 5-Fold Friendship",
    sanskritSubtitle: "Ucca · Nīca · Digbala · Pañcadhā Maitrī",
    zeroMemoryKey:
      "Every debilitation sign is simply 180° (7th sign) opposite exaltation; Digbala follows the daily sky (East=Wisdom, Noon=Power, West=Maturity, Midnight=Peace); Compound Friendship is just (+1/0/−1) + (+1/−1)!",
    summary:
      "Grahas are living psychological and cosmic functions. Before calling any planet ‘good’ or ‘bad’, separate its Capacity (sign dignity & directional strength) from its Relationship with its host (5-fold friendship).",
    widget: "graha-strength",
    defaultChartIndex: 0,
    defaultLens: "lordship",
    defaultFocus: planetFocus("Mars"),
    concepts: [
      {
        heading: "1. Capacity ≠ Morality",
        keyInsight: "Exaltation (↑) means high volume and skill; Debilitation (↓) means constraint or unconventional adaptation — NOT doom.",
        detail: "Sun ↑ Aries / ↓ Libra · Moon ↑ Taurus / ↓ Scorpio · Mars ↑ Capricorn / ↓ Cancer · Mercury ↑ Virgo / ↓ Pisces · Jupiter ↑ Cancer / ↓ Capricorn · Venus ↑ Pisces / ↓ Virgo · Saturn ↑ Libra / ↓ Aries.",
      },
      {
        heading: "2. Digbala (Directional Sky Strength)",
        keyInsight: "Picture the Sun’s daily path across the four Kendras!",
        detail: "H1 East Dawn: Jupiter & Mercury (guidance & intellect wake up). H10 Noon Zenith: Sun & Mars (command & executive visibility peak). H7 West Dusk: Saturn (fair contract & realism). H4 Midnight Nadir: Moon & Venus (home, heart, and rejuvenation).",
      },
      {
        heading: "3. Two Camps + Proximity = Pañcadhā Maitrī",
        keyInsight: "Natural relationship is directional; Temporary friendship comes from sitting 2, 3, 4, 10, 11, or 12 signs away.",
        detail: "For example, Venus is a natural friend of Mercury (+1), AND if Mercury sits 2 signs away (+1), Mercury becomes an Adhimitra (Great Friend, +2) to Venus!",
      },
    ],
    checkpoints: [
      {
        id: "m3-c1",
        title: "Spot Dual Peak: Exaltation + Digbala",
        chartIndex: 0,
        lens: "placements",
        initialFocus: houseFocus(1),
        prompt: "In Chart A, one planet is BOTH exalted in its sign (↑) AND sitting in its exact Digbala peak house (House 10, Noon Zenith). Click that planet!",
        hint: "Look at House 10 (10·Capricorn) on the right diamond. Sun and Mars both gain Digbala in H10!",
        explanation: "Mars sits in H10 Capricorn: Capricorn is Mars’s exaltation sign (disciplined strategy) AND H10 is Mars’s Digbala peak! That gives Mars extraordinary executive capacity.",
        answer: { kind: "chart", target: planetFocus("Mars") },
      },
      {
        id: "m3-c2",
        title: "Use the 180° Exaltation–Debilitation Mirror",
        chartIndex: 3,
        lens: "placements",
        initialFocus: houseFocus(4),
        prompt: "We know the Sun is exalted in Aries (Sign 1). Using the 180° mirror law, which planet is exalted in Libra (Sign 7, opposite Aries) in House 4 of Chart D?",
        hint: "In Chart D (Cancer rising), look at H4 (7·Libra) and see which planet carries the ↑ exaltation mark — the patient counterbalance to solar ego!",
        explanation: "Saturn is exalted in Libra (and debilitated in Aries) — the exact opposite of the Sun! King (Sun) peaks in individual initiative (Aries); Servant-Judge (Saturn) peaks in impartial balance (Libra).",
        answer: { kind: "chart", target: planetFocus("Saturn") },
      },
      {
        id: "m3-c3",
        title: "Distinguish Dignity from Natural Friendship",
        chartIndex: 0,
        lens: "lordship",
        initialFocus: planetFocus("Venus"),
        prompt: "In Chart A, Venus sits in H6 Virgo (Mercury’s sign). Which statement accurately separates Venus’s dignity from its natural relationship with Mercury?",
        hint: "Venus and Mercury belong to the same Artisan/Worldly friendship camp, yet Virgo is opposite Pisces (Venus’s exaltation).",
        explanation: "Mercury is a natural friend of Venus, yet Virgo is Venus’s debilitation sign because hyper-analytical Virgo over-dissects unconditional Pisces romance. Dignity and host friendship answer two distinct questions!",
        answer: {
          kind: "choice",
          options: [
            "Mercury is Venus’s enemy, and Venus is exalted in Virgo.",
            "Mercury is Venus’s natural friend, even though Venus is debilitated in Virgo.",
            "Dignity and friendship are always identical in Jyotish.",
          ],
          correctIndex: 1,
        },
      },
    ],
  },
  {
    id: "functional-lordship",
    number: 4,
    shortTitle: "Lords & Yogakāraka",
    title: "Functional Lordship, Yogakāraka & Dispositor Chains",
    sanskritSubtitle: "Bhāveśa · Yogakāraka · Parivartana",
    zeroMemoryKey:
      "A planet’s agenda comes from the houses it rules for YOUR Lagna. When one planet rules BOTH a Kendra (4·7·10) and a Trikoṇa (5·9), it fuses Action + Grace into a single-planet Yogakāraka!",
    summary:
      "Natural benefics/malefics describe temperament (Jupiter is gentle; Mars is sharp). Functional lordship describes assignment for a specific Lagna. Tracing where house lords travel — and who hosts whom — reveals the hidden wiring of the entire chart.",
    widget: "functional-lagna",
    defaultChartIndex: 1,
    defaultLens: "lordship",
    defaultFocus: planetFocus("Venus"),
    concepts: [
      {
        heading: "1. House A’s Lord in House B = Structural Bridge",
        keyInsight: "Where the lord goes, the house’s energy flows!",
        detail: "If the 4th lord (home, inner peace) sits in House 10 (career), public vocation and inner home life become directly intertwined.",
      },
      {
        heading: "2. Instant Yogakāraka Derivation (6 Lagnas Have One!)",
        keyInsight: "Only Mars, Venus, and Saturn rule two signs spaced 4 or 5 signs apart so they can hit Kendra + Trikoṇa simultaneously!",
        detail: "Capricorn & Aquarius Lagna → Venus (H5+H10 / H4+H9). Taurus & Libra Lagna → Saturn (H9+H10 / H4+H5). Cancer & Leo Lagna → Mars (H5+H10 / H4+H9).",
      },
      {
        heading: "3. Dispositor Chains & Parivartana (Mutual Exchange)",
        keyInsight: "Follow Planet → Sign Lord → Sign Lord until a planet sits in its own sign (Final Dispositor) or two planets swap signs (Parivartana)!",
        detail: "When two planets occupy each other’s signs (e.g. Mars in Capricorn and Saturn in Aries), they cooperate like two ambassadors trading embassies.",
      },
    ],
    checkpoints: [
      {
        id: "m4-c1",
        title: "Find the Yogakāraka for Capricorn Lagna",
        chartIndex: 1,
        lens: "lordship",
        initialFocus: houseFocus(1),
        highlightHouses: [5, 10],
        prompt: "In Chart B (Capricorn Rising), House 5 holds Taurus (2·Tau) and House 10 holds Libra (7·Lib). Click the single planet that rules BOTH H5 (Trikoṇa) and H10 (Kendra)!",
        hint: "Which planet rules both Taurus and Libra? Find it sitting proudly inside House 10!",
        explanation: "Venus rules both H5 (Taurus, creative intelligence) and H10 (Libra, career pillar), making Venus the supreme Yogakāraka for Capricorn Lagna — and here it sits in its own sign in H10!",
        answer: { kind: "chart", target: planetFocus("Venus") },
      },
      {
        id: "m4-c2",
        title: "Discover a Parivartana (Mutual Sign Exchange)",
        chartIndex: 1,
        lens: "lordship",
        initialFocus: planetFocus("Saturn"),
        prompt: "In Chart B, Lagna lord Saturn sits in H4 Aries (Mars’s sign), while H4 lord Mars sits in H1 Capricorn (Saturn’s sign). What does this create?",
        hint: "Check both planets’ signs: Saturn in Mars’s sign + Mars in Saturn’s sign, PLUS exalted Mars in a Kendra cancels Saturn’s debilitation!",
        explanation: "Saturn and Mars form a Kendra Parivartana Yoga (mutual exchange between H1 and H4) AND Nīcabhaṅga (cancellation of Saturn’s debilitation) because Saturn’s host Mars is exalted in H1!",
        answer: {
          kind: "choice",
          options: [
            "Saturn remains permanently ruined with zero support",
            "Parivartana (mutual sign exchange) + Nīcabhaṅga support between H1 and H4",
            "Both planets lose their house ownership",
          ],
          correctIndex: 1,
        },
      },
      {
        id: "m4-c3",
        title: "Derive Yogakāraka for Cancer Rising",
        chartIndex: 3,
        lens: "lordship",
        initialFocus: houseFocus(10),
        prompt: "Switch to Chart D (Cancer Rising). Look at House 5 (8·Scorpio) and House 10 (1·Aries), then click the Yogakāraka planet for Cancer Lagna!",
        hint: "Who rules both Aries and Scorpio? Look inside House 10!",
        explanation: "For Cancer Lagna, Mars rules H5 (Scorpio) and H10 (Aries) — so natural ‘malefic’ Mars becomes Cancer’s constructive Yogakāraka! Never judge Mars without checking Lagna first.",
        answer: { kind: "chart", target: planetFocus("Mars") },
      },
    ],
  },
  {
    id: "aspects-drishti",
    number: 5,
    shortTitle: "Planetary & Sign Aspects",
    title: "Mastering Dṛṣṭi: Planetary Aspects & Sign Aspects",
    sanskritSubtitle: "Graha Dṛṣṭi · Viśeṣa Dṛṣṭi · Rāśi Dṛṣṭi",
    zeroMemoryKey:
      "Every planet aspects 7th. Special full aspects match archetype: Jupiter blesses Trikoṇas (5·9), Mars guards & strikes (4·8), Saturn demands grit & karma (3·10). Sign aspects link Movable↔Fixed (minus neighbor) & Dual↔Dual!",
    summary:
      "In Jyotish, ‘Dṛṣṭi’ means gaze or influence. Parāśara teaches two distinct aspect layers: Graha Dṛṣṭi (directional planetary desire rays counted inclusively from the planet’s house) and Rāśi Dṛṣṭi (permanent mutual sight lines between zodiac signs).",
    widget: "drishti-tracer",
    defaultChartIndex: 0,
    defaultLens: "graha",
    defaultFocus: planetFocus("Saturn"),
    concepts: [
      {
        heading: "1. Always Count the Planet’s Own House as 1!",
        keyInsight: "Formula: Target House = ((Planet House + Aspect − 2) mod 12) + 1.",
        detail: "If Mars is in H10, count H10(1) → H11(2) → H12(3) → H1(4th aspect!). Wrapping past H12 back to H1 becomes effortless once you see the step numbers.",
      },
      {
        heading: "2. Outgoing vs Incoming Gaze",
        keyInsight: "Graha Dṛṣṭi is ONE-WAY for special aspects! Saturn in H11 aspects H1 (3rd aspect), but a planet in H1 does NOT aspect H11 back unless it has an 11th aspect (none do!).",
        detail: "When reading any house, always switch to ‘Incoming Aspects’ to see every planet projecting its agenda into that room.",
      },
      {
        heading: "3. Rāśi Dṛṣṭi (Sign Aspects) Are Always Mutual",
        keyInsight: "Movable signs aspect all Fixed signs EXCEPT the adjacent one; Dual signs aspect all other Dual signs.",
        detail: "Because signs are environments, Rāśi Dṛṣṭi shows which houses and planets have permanent structural visibility to one another.",
      },
    ],
    checkpoints: [
      {
        id: "m5-c1",
        title: "Trace Saturn’s Special 10th Aspect",
        chartIndex: 0,
        lens: "graha",
        initialFocus: planetFocus("Saturn"),
        prompt: "In Chart A, Saturn sits in House 11. Saturn casts full 3rd, 7th, and 10th aspects. Click the house on the chart where Saturn’s 10th aspect lands!",
        hint: "Count inclusively from H11 as 1 (or count 3 houses backward from H11!): H11(1) → H12(2) → H1(3) ... → H8(10)! Follow the third solid arrow.",
        explanation: "Saturn’s 10th aspect from H11 lands on House 8! Pro shortcut: the 10th house forward is always 3 houses backward (11 − 3 = 8).",
        answer: { kind: "chart", target: houseFocus(8) },
      },
      {
        id: "m5-c2",
        title: "Find Every Planet Aspecting Lagna (H1)",
        chartIndex: 0,
        lens: "graha",
        initialFocus: houseFocus(1),
        prompt: "Select House 1 on Chart A (or look at incoming aspect arrows into H1). Which THREE classical planets simultaneously cast special aspects onto House 1?",
        hint: "Check H10 (4th aspect → H1), H9 (5th aspect → H1), and H11 (3rd aspect → H1)!",
        explanation: "Mars from H10 (4th aspect), Jupiter from H9 (5th aspect), and Saturn from H11 (3rd aspect) ALL converge on House 1! Even though H1 has zero occupants, it receives massive planetary focus.",
        answer: {
          kind: "choice",
          options: [
            "Sun, Moon, and Venus",
            "Mars (4th), Jupiter (5th), and Saturn (3rd)",
            "Only Mercury from House 5",
          ],
          correctIndex: 1,
        },
      },
      {
        id: "m5-c3",
        title: "Master Rāśi Dṛṣṭi Symmetry",
        chartIndex: 0,
        lens: "rashi",
        initialFocus: houseFocus(3),
        prompt: "Switch your eye to House 3 (3·Gemini, a Dual sign). In Rāśi Dṛṣṭi, which three signs mutually aspect Gemini?",
        hint: "Dual signs (3, 6, 9, 12) aspect all other Dual signs!",
        explanation: "Gemini (3) is Dual, so its Rāśi Dṛṣṭi links directly to Virgo (6), Sagittarius (9), and Pisces (12) — forming the four corners of the mutable cross!",
        answer: {
          kind: "choice",
          options: [
            "Virgo, Sagittarius, and Pisces (the other three Dual signs)",
            "Aries, Cancer, and Libra",
            "Taurus, Leo, and Scorpio",
          ],
          correctIndex: 0,
        },
      },
    ],
  },
  {
    id: "divisional-vargas",
    number: 6,
    shortTitle: "Divisional Charts (Vargas)",
    title: "How to Read Divisional Charts (D9 Navāṃśa, D10 Daśāṃśa & Beyond)",
    sanskritSubtitle: "Ṣoḍaśavarga · Navāṃśa · Daśāṃśa · Vargottama",
    zeroMemoryKey:
      "D1 is the Tree (outer setup); D9 is the Fruit (inner capacity). D9 starts at the Movable sign of the same Element (Fire→Aries, Earth→Capricorn, Air→Libra, Water→Cancer); D10 starts at 1st (Odd) or 9th (Even)!",
    summary:
      "Beginners either ignore divisional charts or misread them in isolation. Experts read D1 and Vargas as a Stereo Pair: first check D1’s house & lord, then check Varga Lagna, whether the planet is Vargottama (same sign in D1 & D9), and whether its dignity rises or falls from D1 to D9/D10!",
    widget: "varga-magnifier",
    defaultChartIndex: 1,
    defaultLens: "placements",
    defaultVarga: "D9",
    defaultFocus: planetFocus("Saturn"),
    concepts: [
      {
        heading: "1. Zero-Memory Formulas for Key Vargas",
        keyInsight: "D3 jumps Trikoṇas (1·5·9). D4 jumps Kendras (1·4·7·10). D9 starts at Element’s Movable sign. D10 starts 1st (Odd) / 9th (Even). D12 starts at self!",
        detail: "You never have to memorize giant varga lookup grids — every Parāśarī varga is a harmonic symmetry of odd/even, modality, or element.",
      },
      {
        heading: "2. The Tree & Fruit Law (D1 ↔ D9 Trajectory)",
        keyInsight: "Debilitated in D1 → Exalted in D9 = tough start, extraordinary mastery with time!",
        detail: "Conversely, Exalted in D1 → Debilitated in D9 warns against coasting on surface talent without inner integrity. Vargottama (same sign in D1 & D9) aligns outer and inner nature seamlessly.",
      },
      {
        heading: "3. The 4-Step Expert Protocol for Specific Vargas (e.g. D10 Career)",
        keyInsight: "Never read a Varga without anchoring it back to D1!",
        detail: "(1) Read D1 House + D1 House Lord + Kāraka. (2) Inspect Varga Lagna & its lord. (3) Check the D1 House Lord’s sign dignity & house inside the Varga! (4) Synthesize whether the Varga confirms, refines, or moderates D1.",
      },
    ],
    checkpoints: [
      {
        id: "m6-c1",
        title: "Decode D1 → D9 ‘Tree & Fruit’ Transformation",
        chartIndex: 1,
        varga: "D9",
        lens: "placements",
        initialFocus: planetFocus("Saturn"),
        prompt: "In Chart B (shown here in D9 Navāṃśa), Lagna lord Saturn was Debilitated at 21° Aries in D1. Look at Saturn (‘Sa↑’) on this D9 chart — how does D9 transform Saturn’s story?",
        hint: "At 21° Aries (7th slice of Fire sign Aries → starts Aries: 1+6 = 7·Libra!), check Saturn’s sign and ↑ symbol in D9!",
        explanation: "At 21° Aries, Saturn lands in 7·Libra in D9 — its EXALTATION sign (↑)! So while D1 shows early friction or heavy duty in H4, D9 reveals deep inner resilience and late-blooming mastery.",
        answer: {
          kind: "choice",
          options: [
            "Saturn stays debilitated in Aries in D9, confirming lifelong weakness",
            "Saturn rises into Exaltation in Libra in D9 — turning early D1 struggle into mature inner strength",
            "Divisional charts erase D1 completely",
          ],
          correctIndex: 1,
        },
      },
      {
        id: "m6-c2",
        title: "Spot a Vargottama Yogakāraka Planet",
        chartIndex: 1,
        varga: "D9",
        lens: "placements",
        initialFocus: houseFocus(1),
        prompt: "On Chart B’s D9 Navāṃśa chart, click the planet marked Vargottama (occupying 7·Libra in BOTH D1 and D9 — look for ‘Ve●’ in House 6 of D9!).",
        hint: "Venus is at 2° Libra in D1 (1st slice of Air-Movable Libra → Libra in D9!). Find chip ‘Ve’ in 7·Libra on the D9 chart.",
        explanation: "Venus sits at 2° Libra in D1 and stays in Libra in D9 (Vargottama ★) — AND stays in Libra in D10 Daśāṃśa too! That triple sign continuity makes Capricorn’s Yogakāraka remarkably steady.",
        answer: { kind: "chart", target: planetFocus("Venus") },
      },
      {
        id: "m6-c3",
        title: "Derive D9 Using the Element-Seed Shortcut",
        chartIndex: 1,
        varga: "D9",
        lens: "placements",
        initialFocus: houseFocus(1),
        prompt: "Without any table: Leo is a FIRE sign. Which sign does the 1st Navāṃśa (0°00′–3°20′) of EVERY Fire sign (Aries, Leo, Sagittarius) start from?",
        hint: "Remember the Element-Seed law: every element starts its D9 count from the Movable sign of that element!",
        explanation: "All three Fire signs (Aries, Leo, Sagittarius) start their D9 count at Aries (Movable Fire)! Earth starts at Capricorn, Air at Libra, Water at Cancer. Nine divisions × 12 signs become effortless!",
        answer: {
          kind: "choice",
          options: ["Leo", "Aries (Movable Fire)", "Cancer"],
          correctIndex: 1,
        },
      },
    ],
  },
  {
    id: "nakshatras-yogas-timing",
    number: 7,
    shortTitle: "Nakṣatras, Yogas & Timing",
    title: "The 27 Nakṣatras, Structural Yogas & Vimśottarī Timing",
    sanskritSubtitle: "Nakṣatra · Rāja Yoga · Vimśottarī Daśā · Gochara",
    zeroMemoryKey:
      "27 Nakṣatras × 4 Pādas = 108 D9 steps! Moon’s Nakṣatra sets your 120-year Vimśottarī Daśā clock, while Yogas are simply structural links (Kendra + Trikoṇa = Rāja Yoga; 2/11 + 1/5/9 = Dhana Yoga).",
    summary:
      "A natal chart shows potential (the wiring in the house); Yogas show high-voltage circuits; Vimśottarī Daśā shows WHICH room’s breaker switch is turned on during a chapter of life; and Gochara (transits of Saturn & Jupiter) triggers specific windows.",
    widget: "nakshatra-dasha",
    defaultChartIndex: 0,
    defaultLens: "combined",
    defaultFocus: planetFocus("Moon"),
    concepts: [
      {
        heading: "1. Moon’s Nakṣatra = Mind’s Deeper Lens + Daśā Clock",
        keyInsight: "Every Fire sign (0° Aries, 0° Leo, 0° Sagittarius) begins a fresh 9-Nakṣatra cycle starting with Ketu (Ashwini, Magha, Mula)!",
        detail: "How far the Moon has traveled through its birth Nakṣatra determines the remaining balance of your first Mahādaśā at birth.",
      },
      {
        heading: "2. Yogas Without Memorizing 300 Names",
        keyInsight: "Understand 5 structural families and you understand 90% of Parāśarī yogas!",
        detail: "(1) Rāja Yoga: Kendra lord + Trikoṇa lord linked. (2) Dhana Yoga: H2/H11 lord + H1/H5/H9 lord linked. (3) Pañca Mahāpuruṣa: Mars/Mercury/Jupiter/Venus/Saturn in own/exalted sign in a Kendra. (4) Gajakesarī: Jupiter in Kendra from Moon. (5) Parivartana / Viparīta / Nīcabhaṅga.",
      },
      {
        heading: "3. Timing Hierarchy: Promise → Daśā → Double Transit",
        keyInsight: "Never predict an event from a transit alone!",
        detail: "First verify natal promise (D1 + Varga). Second check whether the active Mahādaśā & Antardaśā lords connect to that house. Third check whether transiting Jupiter and Saturn aspect or occupy that house (Double Transit).",
      },
    ],
    checkpoints: [
      {
        id: "m7-c1",
        title: "Identify a Pañca Mahāpuruṣa Yoga on the Chart",
        chartIndex: 0,
        lens: "placements",
        initialFocus: houseFocus(1),
        prompt: "A Pañca Mahāpuruṣa Yoga forms when Mars, Mercury, Jupiter, Venus, or Saturn occupies a Kendra (1·4·7·10) in its own or exaltation sign. Click the planet forming Ruchaka Mahāpuruṣa Yoga in Chart A!",
        hint: "Check the four central Kendra diamonds (H1, H4, H7, H10) for an exalted classical planet!",
        explanation: "Mars occupies Kendra House 10 in its exaltation sign Capricorn (Ma↑), forming Ruchaka Mahāpuruṣa Yoga — structured, decisive executive drive.",
        answer: { kind: "chart", target: planetFocus("Mars") },
      },
      {
        id: "m7-c2",
        title: "Connect Nakṣatra Pāda to D9 & Birth Daśā",
        chartIndex: 0,
        lens: "placements",
        initialFocus: planetFocus("Moon"),
        prompt: "In Chart A, the Moon is at 17° Taurus — inside Rohiṇī Nakṣatra (ruled by the Moon). Which Mahādaśā begins this person’s life at birth?",
        hint: "Vimśottarī Daśā ALWAYS starts from the planetary lord of the Moon’s natal Nakṣatra!",
        explanation: "Because the Moon occupies Rohiṇī (whose Vimśottarī lord is the Moon, 10 years total), life begins in Moon Mahādaśā, followed in sequence by Mars (7y) → Rahu (18y) → Jupiter (16y)!",
        answer: {
          kind: "choice",
          options: [
            "Venus Mahādaśā (because Taurus is ruled by Venus)",
            "Moon Mahādaśā (because Rohiṇī Nakṣatra is ruled by the Moon)",
            "Always Ketu Mahādaśā for everyone",
          ],
          correctIndex: 1,
        },
      },
      {
        id: "m7-c3",
        title: "Apply Safe Timing Hierarchy",
        chartIndex: 0,
        lens: "combined",
        initialFocus: houseFocus(7),
        prompt: "Suppose transiting Jupiter enters House 7 next month. What is the expert Jyotish procedure before concluding anything about partnership?",
        hint: "Remember the 3-step pyramid: Natal Promise (D1+D9) → Active Daśā/Antardaśā → Transit trigger.",
        explanation: "Transits are weather; the natal chart is climate and Daśā is the season! Always verify natal H7, its lord Venus, D9 Navāṃśa, and whether the active Daśā/Antardaśā activates relational houses.",
        answer: {
          kind: "choice",
          options: [
            "Guarantee marriage immediately based on Jupiter’s transit alone",
            "Check natal H7 & Venus in D1 + D9 first, then verify if active Mahādaśā/Antardaśā also activates H7 themes",
            "Ignore transits completely",
          ],
          correctIndex: 1,
        },
      },
    ],
  },
  {
    id: "master-synthesis",
    number: 8,
    shortTitle: "Master Chart Synthesis",
    title: "Consolidating Everything: The 6-Step Expert Reading Protocol",
    sanskritSubtitle: "Deśa-Kāla-Pātra · Whole-Chart Synthesis",
    zeroMemoryKey:
      "Read every question in the exact same 6-step order: Lagna Frame → House Sign & Lord Destination → Occupants & Dignity → Incoming Aspects → Varga Fruit (D9/D10) → Active Daśā!",
    summary:
      "You now hold every core instrument of Vedic Jyotish in one unified mental model. Mastery is not knowing obscure trivia — it is weighing convergence (when D1, Lordship, Aspects, Kāraka, and Varga repeat the same story) while keeping counter-evidence honest.",
    widget: "synthesis-protocol",
    defaultChartIndex: 1,
    defaultLens: "combined",
    defaultFocus: houseFocus(10),
    concepts: [
      {
        heading: "1. The Rule of Convergence (3+ Independent Witnesses)",
        keyInsight: "One factor is a whisper; three independent structural echoes form a major life theme.",
        detail: "When House + House Lord + Natural Kāraka + Divisional Chart (D9/D10) all point toward teaching, leadership, or research, confidence rises substantially.",
      },
      {
        heading: "2. Keep Contradictions Visible (Mixed Tone = Real Life)",
        keyInsight: "Human lives are rarely 100% smooth or 100% blocked!",
        detail: "A strong 10th house with Saturn’s aspect doesn’t cancel success — it shows meaningful achievement earned through accountability, patience, and heavy stewardship.",
      },
      {
        heading: "3. Deśa · Kāla · Pātra (Context, Era & Agency)",
        keyInsight: "Symbols describe archetypes and dynamics, never fatalistic verdicts.",
        detail: "Always frame insights constructively so chart reading empowers self-knowledge, timing awareness, and wise effort.",
      },
    ],
    checkpoints: [
      {
        id: "m8-c1",
        title: "Full Synthesis #1: Read Empty House 4 in Chart A",
        chartIndex: 0,
        lens: "combined",
        initialFocus: houseFocus(4),
        prompt: "In Chart A (Aries Rising), inspect unoccupied House 4 (4·Cancer) with the Combined lens. Trace its lord and incoming aspects — which synthesis is structurally verified?",
        hint: "Follow Cancer’s lord (Moon) to H2 Taurus (↑ exalted), and trace the incoming Graha aspect arrow from H10 into H4!",
        explanation: "Cancer’s lord Moon sits exalted in H2 (resources, family continuity), while exalted H10 Mars casts its 7th aspect onto H4: inner roots connect strongly to family stability and decisive career responsibility.",
        answer: {
          kind: "choice",
          options: [
            "H4 is empty, so home and inner life have no significance.",
            "H4 lord Moon is exalted in H2 and Mars aspects H4 from H10 — linking roots with family stability and active duty.",
            "Saturn occupies H4 and debilitates the Moon.",
          ],
          correctIndex: 1,
        },
      },
      {
        id: "m8-c2",
        title: "Full Synthesis #2: Career Reading Across D1 + D9 + D10",
        chartIndex: 1,
        lens: "combined",
        initialFocus: houseFocus(10),
        prompt: "In Chart B (Capricorn Rising), evaluate Career (H10): H10 holds Libra with Yogakāraka Venus at 2° Libra (own sign in D1, Vargottama in D9, own sign in D10!), aspected by Mars from H1. What is the soundest synthesis?",
        hint: "Count the converging witnesses: Yogakāraka + Own Sign Kendra (Mālavya) + Vargottama in D9 & D10 + Lagna Lord/Mars activation!",
        explanation: "Four independent layers converge: Yogakāraka Venus in own-sign H10, Vargottama continuity in D9 & D10, plus exalted Mars’s 10th-house energy from H1 — a strongly repeated theme of creative leadership, diplomacy, or design stewardship.",
        answer: {
          kind: "choice",
          options: [
            "Strongly repeated vocational promise combining diplomacy/design value (Venus) with decisive execution (Mars), backed by D9 & D10 continuity.",
            "Weak career promise because Jupiter is not in House 10.",
            "Guaranteed effortless billionaire status without checking Daśā or effort.",
          ],
          correctIndex: 0,
        },
      },
      {
        id: "m8-c3",
        title: "Trace Where the Lagna Lord Carries Life Focus",
        chartIndex: 3,
        lens: "lordship",
        initialFocus: houseFocus(1),
        prompt: "In Chart D (Cancer Rising), click the house where Lagna lord Moon sits to see which life arena magnetizes this person’s core attention!",
        hint: "Cancer’s lord is the Moon (‘Mo’). Look at House 1 itself in Chart D!",
        explanation: "The Moon sits right in House 1 in its own sign Cancer! When the Lagna lord occupies Lagna in its own sign, self-direction, emotional authenticity, and vitality anchor directly in personal presence.",
        answer: { kind: "chart", target: houseFocus(1) },
      },
    ],
  },
];
