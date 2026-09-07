import {
  HOUSE_TOPICS,
  aspectsFrom,
  dignityOf,
  functionalRole,
  housesRuled,
  lordOfHouse,
  lordOfSign,
  SIGNS,
  signForHouse,
  type JyotishChart,
  type PlanetName,
} from "../jyotish";
import type { EpistemicStatus } from "../knowledge/sources";
export interface Derivation {
  id: string;
  label: string;
  value: string;
  status: EpistemicStatus;
  sourceId: string;
  conceptId: string;
  steps: { label: string; value: string }[];
  note: string;
}
export function compilePlanet(
  chart: JyotishChart,
  name: PlanetName,
): Derivation[] {
  const p = chart.positions.find((p) => p.name === name)!;
  const synthetic = chart.warnings.some(
    (w) => w.code === "synthetic-experiment",
  );
  const make = (
    id: string,
    label: string,
    value: string,
    status: EpistemicStatus,
    steps: Derivation["steps"],
    note: string,
    conceptId = id,
    sourceId = "parashari-model",
  ): Derivation => ({
    id,
    label,
    value,
    status,
    steps,
    note,
    conceptId: `concept:${conceptId}`,
    sourceId,
  });
  const rows = [
    make(
      "longitude",
      "Sidereal longitude",
      `${p.longitude.toFixed(4)}°`,
      synthetic ? "inference" : "calculated",
      p.tropicalLongitude === undefined
        ? [
            { label: "Experiment input", value: `${p.longitude.toFixed(4)}°` },
            { label: "Normalize", value: "((λ % 360) + 360) % 360" },
          ]
        : [
            { label: "UTC instant", value: chart.date.toISOString() },
            {
              label: "Tropical longitude",
              value: `${p.tropicalLongitude.toFixed(4)}°`,
            },
            {
              label: "Subtract ayanamsha",
              value: `− ${chart.ayanamshaDegrees.toFixed(4)}°`,
            },
            {
              label: "Normalize to [0, 360)",
              value: `${p.longitude.toFixed(4)}°`,
            },
          ],
      synthetic
        ? "The scenario contains synthetic edits. Numerical precision is not a claim of astronomical accuracy."
        : "Astronomy Engine coordinates with the selected approximate ayanamsha.",
      "sidereal",
      "astronomy-engine",
    ),
    make(
      "house",
      "Whole-sign house",
      `House ${p.house}`,
      "traditional",
      [
        {
          label: "Lagna sign",
          value: `${SIGNS[chart.ascendantSign]} · index ${chart.ascendantSign}`,
        },
        { label: "Planet sign", value: `${SIGNS[p.sign]} · index ${p.sign}` },
        {
          label: "Count inclusively",
          value: `((${p.sign} − ${chart.ascendantSign} + 12) % 12) + 1`,
        },
        { label: "Result", value: `House ${p.house}` },
      ],
      "One complete sign per house. House-cusp methods are separate models.",
    ),
    make(
      "lordship",
      "10th lord",
      lordOfHouse(chart, 10),
      "traditional",
      [
        { label: "Lagna", value: SIGNS[chart.ascendantSign] },
        {
          label: "10th house sign",
          value: SIGNS[signForHouse(chart.ascendantSign, 10)],
        },
        { label: "Sign ruler", value: lordOfHouse(chart, 10) },
        {
          label: "Therefore",
          value: `${lordOfHouse(chart, 10)} is the 10th lord`,
        },
      ],
      "Rulership follows the house's sign; moving its lord does not change ownership.",
    ),
    make(
      "dispositor",
      "Dispositor",
      lordOfSign(p.sign),
      "traditional",
      [
        { label: "Selected graha", value: p.name },
        { label: "Occupied sign", value: SIGNS[p.sign] },
        { label: "Sign lord", value: lordOfSign(p.sign) },
        {
          label: "Relationship",
          value: `${lordOfSign(p.sign)} disposits ${p.name}`,
        },
      ],
      "Inspect the dispositor's placement and condition before interpretation.",
    ),
    make(
      "dignity",
      "Dignity",
      dignityOf(p).label,
      "traditional",
      [
        { label: "Graha", value: p.name },
        {
          label: "Sign and degree",
          value: `${SIGNS[p.sign]} ${p.degree.toFixed(4)}°`,
        },
        { label: "Match degree/sign rules", value: dignityOf(p).label },
      ],
      dignityOf(p).explanation,
    ),
    make(
      "aspects",
      "Full aspects",
      aspectsFrom(p, chart)
        .map((a) => `H${a.targetHouse}`)
        .join(" · "),
      p.name === "Rahu" || p.name === "Ketu" ? "contested" : "traditional",
      [
        { label: "Occupied house", value: `H${p.house}` },
        ...aspectsFrom(p, chart).map((a) => ({
          label: `${a.count}th aspect · inclusive count`,
          value: `((${p.house} + ${a.count} − 2) % 12) + 1 = H${a.targetHouse}`,
        })),
      ],
      "Graha dṛṣṭi is a traditional mapping. Node aspects vary by lineage; these are not physical beams.",
    ),
    make(
      "nakshatra",
      "Nakṣatra / pāda",
      `${p.nakshatra.name} · ${p.nakshatra.pada}`,
      "traditional",
      [
        { label: "Mansion span", value: "360° / 27 = 13°20′" },
        {
          label: "Mansion index",
          value: `floor(${p.longitude.toFixed(4)}° / 13⅓°) = ${p.nakshatra.index}`,
        },
        { label: "Pāda span", value: "13°20′ / 4 = 3°20′" },
        {
          label: "Pāda",
          value: `floor(${p.nakshatra.degreeWithin.toFixed(4)}° / 3⅓°) + 1 = ${p.nakshatra.pada}`,
        },
      ],
      "The 27 equal-mansion scheme; endpoints are excluded from the preceding segment.",
      "sidereal",
    ),
    make(
      "varga",
      "Navāṃśa · D9",
      SIGNS[p.vargas.D9],
      "traditional",
      [
        {
          label: "D1 longitude",
          value: `${SIGNS[p.sign]} ${p.degree.toFixed(4)}°`,
        },
        { label: "Division width", value: "30° / 9 = 3°20′" },
        {
          label: "Division number",
          value: `${Math.min(8, Math.floor(p.degree / (30 / 9) + 1e-12)) + 1} of 9`,
        },
        {
          label: "Start rule",
          value:
            p.sign % 3 === 0
              ? "Movable → same sign"
              : p.sign % 3 === 1
                ? "Fixed → ninth sign"
                : "Dual → fifth sign",
        },
        { label: "Map division", value: SIGNS[p.vargas.D9] },
      ],
      "This is a mathematical traditional subdivision, not a new astronomical position.",
      "sidereal",
    ),
  ];
  if (p.name !== "Rahu" && p.name !== "Ketu") {
    const role = functionalRole(chart, p.name),
      ruled = housesRuled(chart, p.name);
    rows.push(
      make(
        "functional",
        "Functional role",
        role.labels.includes("yogakaraka-candidate")
          ? "Yogakāraka candidate"
          : "Contextual lordship",
        "traditional",
        [
          { label: "Lagna", value: SIGNS[chart.ascendantSign] },
          {
            label: "Owned houses",
            value: ruled.map((h) => `H${h}`).join(" · "),
          },
          {
            label: "Non-lagna kendra (4, 7, 10)",
            value:
              ruled.filter((h) => [4, 7, 10].includes(h)).join(", ") || "None",
          },
          {
            label: "Non-lagna trikona (5, 9)",
            value: ruled.filter((h) => [5, 9].includes(h)).join(", ") || "None",
          },
          {
            label: "Combined ownership",
            value: role.labels.includes("yogakaraka-candidate")
              ? "Both conditions met"
              : "Both conditions are not met",
          },
        ],
        role.explanation,
        "yogakaraka",
      ),
    );
  }
  return rows;
}

export function compileHouse(chart: JyotishChart, house: number): Derivation {
  const sign = signForHouse(chart.ascendantSign, house),
    lord = lordOfHouse(chart, house);
  return {
    id: `house-${house}`,
    label: `House ${house}`,
    value: `${SIGNS[sign]} · ${lord} ruled`,
    status: "traditional",
    sourceId: "parashari-model",
    conceptId: "concept:house",
    steps: [
      { label: "Lagna sign", value: SIGNS[chart.ascendantSign] },
      {
        label: `Count ${house} signs inclusively`,
        value: `(${chart.ascendantSign} + ${house} − 1) % 12 = ${sign}`,
      },
      { label: "Assigned sign", value: SIGNS[sign] },
      { label: "Traditional ruler", value: lord },
      {
        label: "Occupants",
        value:
          chart.positions
            .filter((p) => p.house === house)
            .map((p) => p.name)
            .join(", ") || "Empty — lordship still applies",
      },
    ],
    note: `Traditional topics: ${HOUSE_TOPICS[house - 1]}. An empty house is not an absent life area.`,
  };
}
