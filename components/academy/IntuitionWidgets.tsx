"use client";

import { useState } from "react";
import {
  ASPECT_COUNTS,
  DIGBALA_HOUSES,
  EXALTATION_SIGNS,
  HOUSE_TOPICS,
  NAKSHATRAS,
  OWN_SIGNS,
  SIGN_LORDS,
  SIGN_MODALITIES,
  SIGNS,
  SUPPORTED_VARGAS,
  VARGA_METADATA,
  VIMSHOTTARI_SEQUENCE,
  VIMSHOTTARI_YEARS,
  compoundRelationship,
  dispositorChain,
  functionalRole,
  lordOfHouse,
  signAspectsFrom,
  signForHouse,
  synthesizeChart,
  vargaDivisionIndex,
  vargaSign,
  vimshottariTimeline,
  type ClassicalPlanet,
  type JyotishChart,
  type PlanetName,
  type VargaId,
} from "@/lib/jyotish";
import { signProfiles } from "@/lib/content/profiles";
import {
  type AcademyLens,
  type ChartFocus,
  type IntuitionWidgetId,
  houseFocus,
  planetFocus,
} from "@/lib/academy/types";
import styles from "./Academy.module.css";

export type { IntuitionWidgetId };

const CLASSICAL_PLANETS: ClassicalPlanet[] = [
  "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn",
];

const ORBITAL_PAIRS: Array<{
  order: number;
  planet: ClassicalPlanet;
  glyph: string;
  orbitLabel: string;
  signs: [number, number] | [number];
  why: string;
}> = [
  {
    order: 0,
    planet: "Moon",
    glyph: "☾",
    orbitLabel: "Luminary Crown (Left)",
    signs: [3],
    why: "Cancer (4) sits at the northern solstice peak alongside Leo — the Queen beside the King.",
  },
  {
    order: 0,
    planet: "Sun",
    glyph: "☉",
    orbitLabel: "Luminary Crown (Right)",
    signs: [4],
    why: "Leo (5) is the single solar throne of radiance. Every other classical planet receives two symmetric signs flanking Cancer & Leo!",
  },
  {
    order: 1,
    planet: "Mercury",
    glyph: "☿",
    orbitLabel: "1st Orbit Outward",
    signs: [2, 5],
    why: "Closest orbit to the Sun → rules the two signs immediately hugging Cancer & Leo: Gemini (3) and Virgo (6).",
  },
  {
    order: 2,
    planet: "Venus",
    glyph: "♀",
    orbitLabel: "2nd Orbit Outward",
    signs: [1, 6],
    why: "Second orbit outward → rules the next symmetric pair: Taurus (2) and Libra (7).",
  },
  {
    order: 3,
    planet: "Mars",
    glyph: "♂",
    orbitLabel: "3rd Orbit Outward",
    signs: [0, 7],
    why: "First orbit beyond Earth → rules Aries (1) and Scorpio (8).",
  },
  {
    order: 4,
    planet: "Jupiter",
    glyph: "♃",
    orbitLabel: "4th Orbit Outward",
    signs: [11, 8],
    why: "Giant outer guardian → rules Pisces (12) and Sagittarius (9).",
  },
  {
    order: 5,
    planet: "Saturn",
    glyph: "♄",
    orbitLabel: "5th Outermost Classical Orbit",
    signs: [10, 9],
    why: "Farthest naked-eye boundary directly opposite the luminaries → rules Aquarius (11) and Capricorn (10).",
  },
];

const HOUSE_GROUPS: Array<{
  id: string;
  label: string;
  sanskrit: string;
  houses: number[];
  logic: string;
}> = [
  {
    id: "kendra",
    label: "Kendras (1 · 4 · 7 · 10)",
    sanskrit: "Viṣṇu Sthāna · Pillars",
    houses: [1, 4, 7, 10],
    logic: "The 4 astronomical angles: Rising East (H1 Self), Midnight Nadir (H4 Home), Setting West (H7 Partner), Midday Zenith (H10 Action). Planets here act visibly and strongly.",
  },
  {
    id: "trikona",
    label: "Trikoṇas (1 · 5 · 9)",
    sanskrit: "Lakṣmī Sthāna · Grace & Dharma",
    houses: [1, 5, 9],
    logic: "120° equilateral triangle of purpose: Self (H1), Creative Intelligence & Merit (H5), Higher Wisdom & Mentors (H9). Always functionally supportive.",
  },
  {
    id: "artha",
    label: "Artha Trine (2 · 6 · 10)",
    sanskrit: "Material Sustenance",
    houses: [2, 6, 10],
    logic: "Stored resources & speech (H2), daily work & problem-solving (H6), public career & responsibility (H10).",
  },
  {
    id: "kama",
    label: "Kāma Trine (3 · 7 · 11)",
    sanskrit: "Connection & Desire",
    houses: [3, 7, 11],
    logic: "Initiative & communication (H3), 1-on-1 partnership (H7), communities, alliances & gains (H11).",
  },
  {
    id: "moksha",
    label: "Mokṣa Trine (4 · 8 · 12)",
    sanskrit: "Inner Peace & Liberation",
    houses: [4, 8, 12],
    logic: "Inner emotional ground (H4), deep transformation & hidden truth (H8), letting go, solitude & transcendence (H12).",
  },
  {
    id: "upachaya",
    label: "Upachayas (3 · 6 · 10 · 11)",
    sanskrit: "Houses of Growth",
    houses: [3, 6, 10, 11],
    logic: "Domains that improve with age, effort, and grit. Natural malefics (Mars, Saturn, Sun, Rahu) excel here because friction builds skill.",
  },
  {
    id: "dusthana",
    label: "Dusthānas (6 · 8 · 12)",
    sanskrit: "Houses of Friction & Change",
    houses: [6, 8, 12],
    logic: "Places one step away from the angles: acute repair/debt/illness (H6), sudden vulnerability/research (H8), loss/retreat/release (H12).",
  },
];

const EXALTATION_WHY: Record<ClassicalPlanet, string> = {
  Sun: "Aries (0°) is the vernal spark of pure pioneering initiative (Mars). Opposite in Libra (7th from Aries), the King must compromise at the bargaining table — debilitation.",
  Moon: "Taurus offers steady, fertile earthly safety (Venus) so the receptive Moon feels secure. Opposite in Scorpio, guarded survival depth unsettles lunar calm.",
  Mars: "Capricorn (Saturn) gives the Commander disciplined strategy and chain-of-command. Opposite in Cancer, raw martial heat enters the tender emotional home.",
  Mercury: "Virgo is Mercury’s own earth laboratory — analytical precision grounded in practical utility. Opposite in boundless Pisces, pure intuition dissolves linear logic.",
  Jupiter: "Cancer nurtures wisdom with heartfelt care and protection. Opposite in pragmatic Capricorn, rigid transactional hierarchy constrains expansive grace.",
  Venus: "Pisces elevates love, art, and devotion beyond calculation into unconditional beauty. Opposite in Virgo, critical micro-inspection dries up romance.",
  Saturn: "Libra represents impartial justice, fair contract, and balanced measure — Saturn’s highest ethic. Opposite in impulsive Aries, impatient ego clashes with patient time.",
};

export interface IntuitionWidgetProps {
  widget: IntuitionWidgetId;
  chart: JyotishChart;
  onHighlightHouses?: (houses: number[]) => void;
  onSelectFocus?: (focus: ChartFocus) => void;
  onSetLens?: (lens: AcademyLens) => void;
  onToggleStepCounts?: (enabled: boolean) => void;
  showStepCounts?: boolean;
}

export function IntuitionWidget({
  widget,
  chart,
  onHighlightHouses,
  onSelectFocus,
  onSetLens,
  onToggleStepCounts,
  showStepCounts = false,
}: IntuitionWidgetProps) {
  switch (widget) {
    case "house-architecture":
      return <HouseArchitectureWidget onHighlightHouses={onHighlightHouses} />;
    case "orbital-symmetry":
      return <OrbitalSymmetryWidget />;
    case "graha-strength":
      return <GrahaStrengthWidget chart={chart} onSelectFocus={onSelectFocus} />;
    case "functional-lagna":
      return <FunctionalLagnaWidget chart={chart} onSelectFocus={onSelectFocus} />;
    case "drishti-tracer":
      return (
        <DrishtiTracerWidget
          chart={chart}
          showStepCounts={showStepCounts}
          onSelectFocus={onSelectFocus}
          onSetLens={onSetLens}
          onToggleStepCounts={onToggleStepCounts}
        />
      );
    case "varga-magnifier":
      return <VargaMagnifierWidget />;
    case "nakshatra-dasha":
      return <NakshatraDashaWidget chart={chart} />;
    case "synthesis-protocol":
      return <SynthesisProtocolWidget chart={chart} onSelectFocus={onSelectFocus} />;
  }
}

function HouseArchitectureWidget({
  onHighlightHouses,
}: {
  onHighlightHouses?: (houses: number[]) => void;
}) {
  const [groupIndex, setGroupIndex] = useState(0);
  const [baseHouse, setBaseHouse] = useState(5);
  const [stepCount, setStepCount] = useState(5);
  const activeGroup = HOUSE_GROUPS[groupIndex];
  const derivedHouse = ((baseHouse + stepCount - 2) % 12) + 1;

  return (
    <div className={styles.widgetBox}>
      <div className={styles.widgetHead}>
        <span className={styles.kickerBadge}>Zero-Memorization Geometry</span>
        <h3>12 Houses = 4 Angles + 4 Purpose Triangles</h3>
      </div>

      <div className={styles.pillRow} role="group" aria-label="Structural house patterns">
        {HOUSE_GROUPS.map((g, idx) => (
          <button
            key={g.id}
            type="button"
            className={styles.filterPill}
            aria-pressed={groupIndex === idx}
            onClick={() => {
              setGroupIndex(idx);
              onHighlightHouses?.(g.houses);
            }}
          >
            {g.label}
          </button>
        ))}
        {onHighlightHouses && (
          <button
            type="button"
            className={styles.ghostPill}
            onClick={() => onHighlightHouses([])}
          >
            Clear chart highlight
          </button>
        )}
      </div>

      <div className={styles.insightCallout}>
        <strong>{activeGroup.sanskrit}:</strong> {activeGroup.logic}
      </div>

      <div className={styles.bhavatBox}>
        <h4>Bhāvāt Bhāvam (“House from House” Harmonic Rule)</h4>
        <p className={styles.subtleText}>
          Count the same distance again from a house to find its secondary echo — always counting the starting house as <strong>1</strong>.
        </p>
        <div className={styles.inlineControls}>
          <label htmlFor="bhavat-step">
            Count
            <select
              id="bhavat-step"
              value={stepCount}
              onChange={(e) => setStepCount(Number(e.target.value))}
            >
              {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                <option key={n} value={n}>{n}th</option>
              ))}
            </select>
          </label>
          <label htmlFor="bhavat-base">
            from
            <select
              id="bhavat-base"
              value={baseHouse}
              onChange={(e) => setBaseHouse(Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                <option key={h} value={h}>H{h} ({HOUSE_TOPICS[h - 1].split(",")[0]})</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={styles.smallActionBtn}
            onClick={() => onHighlightHouses?.([baseHouse, derivedHouse])}
          >
            = <strong>H{derivedHouse}</strong> ({HOUSE_TOPICS[derivedHouse - 1]})
          </button>
        </div>
      </div>
    </div>
  );
}

function OrbitalSymmetryWidget() {
  const [selectedOrbit, setSelectedOrbit] = useState(2); // Mercury default
  const [selectedElement, setSelectedElement] = useState<"fire" | "earth" | "air" | "water">("fire");
  const [selectedModality, setSelectedModality] = useState<"movable" | "fixed" | "dual">("movable");

  const activePair = ORBITAL_PAIRS[selectedOrbit];
  const matchedSign = signProfiles.find(
    (s) => s.element === selectedElement && s.modality === selectedModality,
  )!;

  return (
    <div className={styles.widgetBox}>
      <div className={styles.widgetHead}>
        <span className={styles.kickerBadge}>Zero-Memorization Secret #1</span>
        <h3>Never Memorize Sign Lords Again: The Solar–Lunar Orbital Wheel</h3>
        <p className={styles.subtleText}>
          Place <strong>Cancer (Moon ☾)</strong> and <strong>Leo (Sun ☉)</strong> at the top crown. Walk outward in astronomical order from the Sun — every planet rules two mirror-image signs!
        </p>
      </div>

      <div className={styles.orbitalLayout}>
        <svg
          className={styles.orbitalSvg}
          viewBox="0 0 240 240"
          role="img"
          aria-label="Solar-Lunar symmetry wheel showing Cancer and Leo at the top and symmetric sign pairs ruled by Mercury, Venus, Mars, Jupiter, and Saturn."
        >
          <circle cx="120" cy="120" r="106" className={styles.wheelOuter} />
          <circle cx="120" cy="120" r="66" className={styles.wheelInner} />
          {/* Symmetry axis between Cancer (index 3) and Leo (index 4) */}
          <line x1="120" y1="8" x2="120" y2="232" className={styles.symmetryAxis} />
          {SIGNS.map((signName, signIdx) => {
            // Position index 3 (Cancer) just left of top (-105 deg) and index 4 (Leo) just right of top (-75 deg)
            // Moving clockwise: 4->Leo(-75), 5->Virgo(-45), 6->Libra(-15), 7->Scorpio(15), 8->Sag(45), 9->Cap(75),
            // 10->Aqu(105), 11->Pis(135), 0->Ari(165), 1->Tau(195), 2->Gem(225), 3->Can(255=-105)
            const offsetSteps = (signIdx - 4 + 12) % 12;
            const angleDeg = -75 + offsetSteps * 30;
            const rad = (angleDeg * Math.PI) / 180;
            const x = 120 + Math.cos(rad) * 86;
            const y = 120 + Math.sin(rad) * 86;
            const isHighlighted = (activePair.signs as number[]).includes(signIdx);
            const lord = SIGN_LORDS[signIdx];
            return (
              <g
                key={signName}
                className={styles.wheelNode}
                data-active={isHighlighted || undefined}
                onClick={() => {
                  const found = ORBITAL_PAIRS.findIndex((item) =>
                    (item.signs as number[]).includes(signIdx),
                  );
                  if (found >= 0) setSelectedOrbit(found);
                }}
              >
                <circle cx={x} cy={y} r={isHighlighted ? 17 : 14.5} />
                <text x={x} y={y - 2} className={styles.wheelSignCode}>
                  {signIdx + 1}·{signName.slice(0, 3)}
                </text>
                <text x={x} y={y + 7} className={styles.wheelLordCode}>
                  {lord.slice(0, 2)}
                </text>
              </g>
            );
          })}
          <text x="120" y="116" className={styles.wheelCenterTitle}>
            {activePair.glyph} {activePair.planet}
          </text>
          <text x="120" y="131" className={styles.wheelCenterSub}>
            {activePair.signs.map((s) => SIGNS[s]).join(" & ")}
          </text>
        </svg>

        <div className={styles.orbitalSteps}>
          {ORBITAL_PAIRS.map((item, idx) => (
            <button
              key={`${item.planet}-${idx}`}
              type="button"
              className={styles.orbitStepBtn}
              aria-pressed={selectedOrbit === idx}
              onClick={() => setSelectedOrbit(idx)}
            >
              <span className={styles.orbitGlyph}>{item.glyph}</span>
              <span>
                <strong>{item.planet}</strong> · {item.orbitLabel}
                <small>{item.signs.map((s) => `${s + 1} ${SIGNS[s]}`).join(" ↔ ")}</small>
              </span>
            </button>
          ))}
          <p className={styles.insightCallout}>{activePair.why}</p>
        </div>
      </div>

      <div className={styles.matrixSection}>
        <h4>Derive Any Rāśi’s Personality: 4 Elements × 3 Modalities</h4>
        <div className={styles.inlineControls}>
          <div className={styles.pillRow} role="group" aria-label="Choose element">
            {(["fire", "earth", "air", "water"] as const).map((el) => (
              <button
                key={el}
                type="button"
                className={styles.filterPill}
                aria-pressed={selectedElement === el}
                onClick={() => setSelectedElement(el)}
              >
                {el[0].toUpperCase() + el.slice(1)}
              </button>
            ))}
          </div>
          <div className={styles.pillRow} role="group" aria-label="Choose modality">
            {(["movable", "fixed", "dual"] as const).map((mod) => (
              <button
                key={mod}
                type="button"
                className={styles.filterPill}
                aria-pressed={selectedModality === mod}
                onClick={() => setSelectedModality(mod)}
              >
                {mod[0].toUpperCase() + mod.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.derivedSignCard}>
          <div>
            <span className={styles.kickerBadge}>
              Sign #{matchedSign.number} · {matchedSign.sanskrit}
            </span>
            <h4>
              {matchedSign.name} — Ruled by {matchedSign.ruler}
            </h4>
            <p>
              <strong>Formula:</strong> {selectedElement.toUpperCase()} medium +{" "}
              {selectedModality.toUpperCase()} pace + {matchedSign.ruler} ={" "}
              <em>{matchedSign.style}</em>.
            </p>
          </div>
          <div className={styles.dualToneTags}>
            <span>Constructive: {matchedSign.constructive.join(", ")}</span>
            <span>Strained: {matchedSign.distorted.join(", ")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function GrahaStrengthWidget({
  chart,
  onSelectFocus,
}: {
  chart: JyotishChart;
  onSelectFocus?: (focus: ChartFocus) => void;
}) {
  const [planet, setPlanet] = useState<ClassicalPlanet>("Saturn");
  const [other, setOther] = useState<ClassicalPlanet>("Venus");
  const exSign = EXALTATION_SIGNS[planet];
  const debSign = (exSign + 6) % 12;
  const digHouse = DIGBALA_HOUSES[planet];
  const compound = compoundRelationship(chart, planet, other === planet ? "Sun" : other);

  return (
    <div className={styles.widgetBox}>
      <div className={styles.widgetHead}>
        <span className={styles.kickerBadge}>Zero-Memorization Dignity & Maitrī</span>
        <h3>Exaltation Axis, Directional Compass (Digbala) & 5-Fold Friendship</h3>
      </div>

      <div className={styles.pillRow} role="group" aria-label="Inspect classical planet">
        {CLASSICAL_PLANETS.map((p) => (
          <button
            key={p}
            type="button"
            className={styles.filterPill}
            aria-pressed={planet === p}
            onClick={() => {
              setPlanet(p);
              if (other === p) setOther(p === "Sun" ? "Moon" : "Sun");
              onSelectFocus?.(planetFocus(p));
            }}
          >
            {p}
          </button>
        ))}
      </div>

      <div className={styles.threeColCards}>
        <div className={styles.miniFactCard}>
          <span className={styles.miniLabel}>Own Rāśis</span>
          <strong>{OWN_SIGNS[planet].map((s) => SIGNS[s]).join(" & ")}</strong>
          <small>Familiar home environment</small>
        </div>
        <div className={styles.miniFactCard}>
          <span className={styles.miniLabel}>Exalted ↑ vs Debilitated ↓ (180°)</span>
          <strong>
            {SIGNS[exSign]} ↑ ↔ {SIGNS[debSign]} ↓
          </strong>
          <small>Debilitation is ALWAYS 7th from exaltation</small>
        </div>
        <div className={styles.miniFactCard}>
          <span className={styles.miniLabel}>Digbala (Directional Peak)</span>
          <strong>House {digHouse}</strong>
          <small>
            {digHouse === 1
              ? "East / Rising (Wisdom & Intellect)"
              : digHouse === 10
                ? "South / Noon Zenith (Authority & Force)"
                : digHouse === 7
                  ? "West / Sunset (Maturity & Balance)"
                  : "North / Midnight (Heart & Sanctuary)"}
          </small>
        </div>
      </div>

      <p className={styles.insightCallout}>
        <strong>Why {planet} peaks in {SIGNS[exSign]}:</strong> {EXALTATION_WHY[planet]}
      </p>

      <div className={styles.bhavatBox}>
        <h4>Pañcadhā Maitrī (5-Fold Compound Relationship Calculator on Current Chart)</h4>
        <p className={styles.subtleText}>
          Two natural camps: <strong>Dharma/Solar Camp</strong> (Sun, Moon, Mars, Jupiter) vs{" "}
          <strong>Worldly/Artisan Camp</strong> (Venus, Saturn, Mercury). Add{" "}
          <strong>+1 Temporary Friend</strong> if the other planet sits in{" "}
          <code>2, 3, 4, 10, 11, 12</code> from {planet}, else <strong>−1</strong>!
        </p>
        <div className={styles.inlineControls}>
          <span>How <strong>{planet}</strong> regards:</span>
          <select
            aria-label="Target planet for relationship check"
            value={other === planet ? "Sun" : other}
            onChange={(e) => setOther(e.target.value as ClassicalPlanet)}
          >
            {CLASSICAL_PLANETS.filter((p) => p !== planet).map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <span className={styles.formulaReadout}>
            Natural <strong>{compound.natural}</strong> + Temp{" "}
            <strong>{compound.temporary}</strong> ({compound.relativeHouse}th sign from {planet}) ={" "}
            <mark className={styles.compoundTag}>{compound.compound.replace("-", " ")}</mark>
          </span>
        </div>
      </div>
    </div>
  );
}

function FunctionalLagnaWidget({
  chart,
  onSelectFocus,
}: {
  chart: JyotishChart;
  onSelectFocus?: (focus: ChartFocus) => void;
}) {
  const [lagnaSign, setLagnaSign] = useState(chart.ascendantSign);
  const [chainStart, setChainStart] = useState<PlanetName>("Moon");

  const simulatedChart: JyotishChart = {
    ...chart,
    ascendantSign: lagnaSign,
  };
  const chain = dispositorChain(chart, chainStart);

  return (
    <div className={styles.widgetBox}>
      <div className={styles.widgetHead}>
        <span className={styles.kickerBadge}>Zero-Memorization Functional Roles</span>
        <h3>Rotate Lagna to Derive Functional Benefics & Yogakārakas Live</h3>
        <p className={styles.subtleText}>
          Never memorize 12 separate tables! Just check which houses a planet’s two signs land in. Owning <strong>both a Kendra (4, 7, 10) AND a Trikoṇa (5, 9)</strong> makes a single planet a <strong>Yogakāraka</strong>!
        </p>
      </div>

      <div className={styles.inlineControls}>
        <label htmlFor="functional-lagna-select">
          Inspect Rising Sign (Lagna):
          <select
            id="functional-lagna-select"
            value={lagnaSign}
            onChange={(e) => setLagnaSign(Number(e.target.value))}
          >
            {SIGNS.map((s, idx) => (
              <option key={s} value={idx}>
                {idx + 1}. {s} Lagna
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.roleTableWrap}>
        <table className={styles.compactTable}>
          <caption>Functional lordships for {SIGNS[lagnaSign]} Lagna</caption>
          <thead>
            <tr>
              <th scope="col">Graha</th>
              <th scope="col">Houses Ruled</th>
              <th scope="col">Structural Role</th>
            </tr>
          </thead>
          <tbody>
            {CLASSICAL_PLANETS.map((p) => {
              const role = functionalRole(simulatedChart, p);
              const isYK = role.labels.includes("yogakaraka-candidate");
              const isTrikona = role.labels.includes("trinal-lord");
              const isDusthana = role.labels.includes("dusthana-lord");
              return (
                <tr key={p} data-highlight={isYK || undefined}>
                  <th scope="row">
                    <button
                      type="button"
                      className={styles.inlineLinkBtn}
                      onClick={() => onSelectFocus?.(planetFocus(p))}
                    >
                      {p}
                    </button>
                  </th>
                  <td>
                    {role.ruledHouses
                      .map((h) => `H${h} (${SIGNS[signForHouse(lagnaSign, h)].slice(0, 3)})`)
                      .join(" + ")}
                  </td>
                  <td>
                    {isYK ? (
                      <span className={styles.roleBadgeYk}>★ Yogakāraka (Kendra + Trikoṇa)</span>
                    ) : isTrikona && !isDusthana ? (
                      <span className={styles.roleBadgeGood}>Functional Benefic (Trikoṇa Lord)</span>
                    ) : isDusthana && !isTrikona ? (
                      <span className={styles.roleBadgeCaution}>Functional Challenge (Dusthāna Lord)</span>
                    ) : (
                      <span className={styles.roleBadgeMixed}>Contextual ({role.labels.join(", ")})</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className={styles.bhavatBox}>
        <div className={styles.inlineControls}>
          <label htmlFor="dispositor-select">
            <strong>Live Dispositor Chain</strong> on current chart starting from:
            <select
              id="dispositor-select"
              value={chainStart}
              onChange={(e) => setChainStart(e.target.value as PlanetName)}
            >
              {chart.positions.map((p) => (
                <option key={p.name} value={p.name}>{p.name}</option>
              ))}
            </select>
          </label>
        </div>
        <p className={styles.chainReadout}>
          {chain.steps.map((s, i) => (
            <span key={`${s.planet}-${i}`}>
              <strong>{s.planet}</strong> ({SIGNS[s.sign]}) →{" "}
            </span>
          ))}
          {chain.finalDispositor ? (
            <mark className={styles.compoundTag}>
              Final Dispositor: {chain.finalDispositor} (own sign)
            </mark>
          ) : (
            <mark className={styles.compoundTag}>
              Mutual Exchange / Loop: {chain.cycle?.join(" ↔ ")}
            </mark>
          )}
        </p>
      </div>
    </div>
  );
}

function DrishtiTracerWidget({
  chart,
  showStepCounts,
  onSelectFocus,
  onSetLens,
  onToggleStepCounts,
}: {
  chart: JyotishChart;
  showStepCounts: boolean;
  onSelectFocus?: (focus: ChartFocus) => void;
  onSetLens?: (lens: AcademyLens) => void;
  onToggleStepCounts?: (enabled: boolean) => void;
}) {
  const [selected, setSelected] = useState<ClassicalPlanet>("Mars");
  const [rashiIndex, setRashiIndex] = useState(chart.ascendantSign);
  const pos = chart.positions.find((p) => p.name === selected)!;
  const counts = ASPECT_COUNTS[selected];
  const rashiTargets = signAspectsFrom(rashiIndex);

  const aspectWhy: Record<ClassicalPlanet, string> = {
    Mars: "Mars (4th, 7th, 8th): Commander shields home/flank (4th), confronts opposite (7th), and strikes sudden vulnerabilities (8th).",
    Jupiter: "Jupiter (5th, 7th, 9th): Guru blesses the entire Dharma-Trikoṇa triangle of intelligence (5th) and higher wisdom (9th), plus 7th.",
    Saturn: "Saturn (3rd, 7th, 10th): Taskmaster demands sustained personal effort (3rd), accountability to others (7th), and public karma (10th).",
    Sun: "Sun (7th only): Direct royal beam straight across the 180° horizon.",
    Moon: "Moon (7th only): Reflective emotional awareness directly opposite itself.",
    Mercury: "Mercury (7th only): Direct communicative dialogue with the opposite house.",
    Venus: "Venus (7th only): Direct relational reciprocity across the 7th axis.",
  };

  return (
    <div className={styles.widgetBox}>
      <div className={styles.widgetHead}>
        <span className={styles.kickerBadge}>Two Aspect Systems · Zero Confusion</span>
        <h3>Graha Dṛṣṭi (Planetary Desire Gaze) vs Rāśi Dṛṣṭi (Sign Geometry)</h3>
      </div>

      <div className={styles.inlineControls}>
        <div className={styles.pillRow} role="group" aria-label="Select planet to trace aspects">
          {(["Mars", "Jupiter", "Saturn", "Sun", "Venus"] as ClassicalPlanet[]).map((p) => (
            <button
              key={p}
              type="button"
              className={styles.filterPill}
              aria-pressed={selected === p}
              onClick={() => {
                setSelected(p);
                onSelectFocus?.(planetFocus(p));
                onSetLens?.("graha");
              }}
            >
              {p} ({ASPECT_COUNTS[p].join(", ")})
            </button>
          ))}
        </div>
        {onToggleStepCounts && (
          <button
            type="button"
            className={styles.smallActionBtn}
            aria-pressed={showStepCounts}
            onClick={() => onToggleStepCounts(!showStepCounts)}
          >
            {showStepCounts ? "Hide" : "Show"} inclusive step numbers (1–12) on chart
          </button>
        )}
      </div>

      <div className={styles.insightCallout}>
        <p style={{ margin: "0 0 0.4rem" }}><strong>{aspectWhy[selected]}</strong></p>
        <p style={{ margin: 0 }}>
          In this chart, <strong>{selected}</strong> sits in <strong>H{pos.house}</strong> (count H{pos.house} = 1):{" "}
          {counts
            .map((c) => `${c}th aspect → H${((pos.house + c - 2) % 12) + 1}`)
            .join(" · ")}
          .
        </p>
      </div>

      <div className={styles.bhavatBox}>
        <h4>Rāśi Dṛṣṭi (Sign Aspects — BPHS Ch. 8): Pure Modality Symmetry</h4>
        <div className={styles.inlineControls}>
          <label htmlFor="rashi-drishti-sign">
            Pick Sign:
            <select
              id="rashi-drishti-sign"
              value={rashiIndex}
              onChange={(e) => {
                const s = Number(e.target.value);
                setRashiIndex(s);
                const h = ((s - chart.ascendantSign + 12) % 12) + 1;
                onSelectFocus?.(houseFocus(h));
                onSetLens?.("rashi");
              }}
            >
              {SIGNS.map((s, idx) => (
                <option key={s} value={idx}>
                  {s} ({SIGN_MODALITIES[idx % 3]})
                </option>
              ))}
            </select>
          </label>
          <span>
            Aspects →{" "}
            <strong>{rashiTargets.map((t) => `${SIGNS[t]} (${SIGN_MODALITIES[t % 3]})`).join(", ")}</strong>
          </span>
        </div>
        <p className={styles.subtleText}>
          Rule: <strong>Movable ↔ Fixed</strong> (except the adjacent neighbor sign!), and{" "}
          <strong>Dual ↔ all other Dual signs</strong>. Always mutual!
        </p>
      </div>
    </div>
  );
}

function VargaMagnifierWidget() {
  const [varga, setVarga] = useState<VargaId>("D9");
  const [sign, setSign] = useState(0); // Aries
  const [degree, setDegree] = useState(11.5);

  const info = VARGA_METADATA[varga];
  const lon = sign * 30 + degree;
  const activeSlice = vargaDivisionIndex(degree, info.divisions);
  const resultingSign = vargaSign(lon, varga);
  const isVargottama = varga !== "D1" && resultingSign === sign;
  const elementNames = ["Fire (starts at Aries)", "Earth (starts at Capricorn)", "Air (starts at Libra)", "Water (starts at Cancer)"];

  return (
    <div className={styles.widgetBox}>
      <div className={styles.widgetHead}>
        <span className={styles.kickerBadge}>Divisional Charts Without Memorization</span>
        <h3>Interactive Varga Slicer: Watch 30° Transform Into {varga} ({info.sanskrit})</h3>
      </div>

      <div className={styles.pillRow} role="group" aria-label="Select divisional chart formula">
        {SUPPORTED_VARGAS.filter((v) => v !== "D1").map((v) => (
          <button
            key={v}
            type="button"
            className={styles.filterPill}
            aria-pressed={varga === v}
            onClick={() => setVarga(v)}
          >
            {v} · {VARGA_METADATA[v].sanskrit}
          </button>
        ))}
      </div>

      <div className={styles.inlineControls}>
        <label htmlFor="varga-sign-picker">
          D1 Sign:
          <select
            id="varga-sign-picker"
            value={sign}
            onChange={(e) => setSign(Number(e.target.value))}
          >
            {SIGNS.map((s, idx) => (
              <option key={s} value={idx}>
                {idx + 1}. {s} ({idx % 2 === 0 ? "Odd" : "Even"} · {SIGN_MODALITIES[idx % 3]})
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="varga-degree-slider" className={styles.sliderField}>
          Degree in {SIGNS[sign]}: <strong>{degree.toFixed(2)}°</strong>
          <input
            id="varga-degree-slider"
            type="range"
            min="0"
            max="29.95"
            step="0.1"
            value={degree}
            onChange={(e) => setDegree(Number(e.target.value))}
          />
        </label>
      </div>

      <div className={styles.sliceBar} role="group" aria-label={`${varga} slices inside ${SIGNS[sign]}`}>
        {Array.from({ length: info.divisions }, (_, i) => {
          const width = 30 / info.divisions;
          const midLon = sign * 30 + (i + 0.5) * width;
          const mappedSign = vargaSign(midLon, varga);
          const sameAsD1 = mappedSign === sign;
          return (
            <button
              key={i}
              type="button"
              className={styles.sliceBtn}
              aria-pressed={activeSlice === i}
              data-vargottama={sameAsD1 || undefined}
              onClick={() => setDegree(Number(((i + 0.5) * width).toFixed(2)))}
            >
              <small>#{i + 1}</small>
              <strong>{SIGNS[mappedSign].slice(0, 3)}</strong>
              <span>{(i * width).toFixed(1)}°</span>
            </button>
          );
        })}
      </div>

      <div className={styles.insightCallout}>
        <p style={{ margin: "0 0 0.35rem" }}>
          <strong>Result:</strong> {degree.toFixed(2)}° {SIGNS[sign]} falls in slice{" "}
          <strong>#{activeSlice + 1} of {info.divisions}</strong> ({info.segmentText} each) →{" "}
          <strong>{SIGNS[resultingSign]}</strong> in {varga}
          {isVargottama ? " (★ Vargottama — same sign as D1!)" : ""}.
        </p>
        <p style={{ margin: 0 }}>
          <strong>Zero-Memory Shortcut:</strong> {info.zeroMemoryFormula}{" "}
          {varga === "D9" && (
            <em>Because {SIGNS[sign]} is {elementNames[sign % 4]}, its 1st slice always starts there!</em>
          )}
        </p>
      </div>
    </div>
  );
}

function NakshatraDashaWidget({ chart }: { chart: JyotishChart }) {
  const moon = chart.positions.find((p) => p.name === "Moon")!;
  const [lordIdx, setLordIdx] = useState(
    VIMSHOTTARI_SEQUENCE.indexOf(moon.nakshatra.lord),
  );
  const activeLord = VIMSHOTTARI_SEQUENCE[lordIdx];
  const tripletIndices = [lordIdx, lordIdx + 9, lordIdx + 18];
  const firstPeriod = vimshottariTimeline(chart, 30)[0];

  return (
    <div className={styles.widgetBox}>
      <div className={styles.widgetHead}>
        <span className={styles.kickerBadge}>The 108 Cosmic Equation</span>
        <h3>27 Nakṣatras × 4 Pādas = 108 = 12 Rāśis × 9 Navāṃśas</h3>
        <p className={styles.subtleText}>
          Every 13°20′ Nakṣatra has four 3°20′ Pādas — and 3°20′ is <em>literally</em> one D9 Navāṃśa! Even better: the 9 Daśā lords repeat identically 3 times starting at 0° Aries, 0° Leo, and 0° Sagittarius!
        </p>
      </div>

      <div className={styles.pillRow} role="group" aria-label="Vimshottari 9-lord cycle">
        {VIMSHOTTARI_SEQUENCE.map((lord, idx) => (
          <button
            key={lord}
            type="button"
            className={styles.filterPill}
            aria-pressed={lordIdx === idx}
            onClick={() => setLordIdx(idx)}
          >
            {idx + 1}. {lord} ({VIMSHOTTARI_YEARS[lord]}y)
          </button>
        ))}
      </div>

      <div className={styles.threeColCards}>
        {tripletIndices.map((nakIdx, cycleNum) => {
          const startDeg = (nakIdx * 360) / 27;
          const startSign = Math.floor(startDeg / 30);
          return (
            <div key={nakIdx} className={styles.miniFactCard}>
              <span className={styles.miniLabel}>Cycle {cycleNum + 1} · Mansion #{nakIdx + 1}</span>
              <strong>{NAKSHATRAS[nakIdx]}</strong>
              <small>
                Starts {(startDeg % 30).toFixed(1)}° {SIGNS[startSign]} · Pādas →{" "}
                {[0, 1, 2, 3]
                  .map((p) => SIGNS[vargaSign(startDeg + p * (10 / 3) + 0.5, "D9")].slice(0, 3))
                  .join(", ")}
              </small>
            </div>
          );
        })}
      </div>

      <p className={styles.insightCallout}>
        <strong>Active Chart Moon:</strong> {moon.nakshatra.name} · Pāda {moon.nakshatra.pada} → D9{" "}
        <strong>{SIGNS[moon.vargas.D9]}</strong> · Birth Mahādaśā:{" "}
        <strong>{firstPeriod.lord}</strong> ({VIMSHOTTARI_YEARS[activeLord]}-year ruler when {activeLord} starts).
      </p>
    </div>
  );
}

function SynthesisProtocolWidget({
  chart,
  onSelectFocus,
}: {
  chart: JyotishChart;
  onSelectFocus?: (focus: ChartFocus) => void;
}) {
  const [house, setHouse] = useState(10);
  const sign = signForHouse(chart.ascendantSign, house);
  const lordName = lordOfHouse(chart, house);
  const lordPos = chart.positions.find((p) => p.name === lordName)!;
  const synthesis = synthesizeChart(chart, { house });
  const domainVarga: VargaId =
    house === 10 ? "D10" : house === 4 ? "D4" : house === 5 ? "D7" : house === 3 ? "D3" : house === 2 ? "D2" : "D9";

  return (
    <div className={styles.widgetBox}>
      <div className={styles.widgetHead}>
        <span className={styles.kickerBadge}>Master Reading Protocol (L-P-A-C-V-D)</span>
        <h3>Read Any House in 6 Repeatable Steps — Never Guess</h3>
      </div>

      <div className={styles.inlineControls}>
        <label htmlFor="synthesis-house-picker">
          Choose Life Field to Synthesize:
          <select
            id="synthesis-house-picker"
            value={house}
            onChange={(e) => {
              const h = Number(e.target.value);
              setHouse(h);
              onSelectFocus?.(houseFocus(h));
            }}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
              <option key={h} value={h}>
                House {h} — {HOUSE_TOPICS[h - 1]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <ol className={styles.protocolSteps}>
        <li>
          <strong>1. Lagna Frame:</strong> {SIGNS[chart.ascendantSign]} rising sets{" "}
          <strong>{SIGNS[sign]}</strong> on House {house}.
        </li>
        <li>
          <strong>2. House Lord Destination:</strong> H{house} lord{" "}
          <button
            type="button"
            className={styles.inlineLinkBtn}
            onClick={() => onSelectFocus?.(planetFocus(lordName))}
          >
            {lordName}
          </button>{" "}
          carries H{house} matters into <strong>House {lordPos.house}</strong> ({HOUSE_TOPICS[lordPos.house - 1]}).
        </li>
        <li>
          <strong>3. Occupants & Dignity:</strong>{" "}
          {chart.positions.filter((p) => p.house === house).map((p) => p.name).join(", ") ||
            "House is unoccupied — read purely through its sign, lord, and incoming aspects."}
        </li>
        <li>
          <strong>4. Aspects & Modifying Contacts:</strong>{" "}
          {synthesis.modifying.map((m) => m.statement).slice(0, 2).join(" ") || "No major external modifiers."}
        </li>
        <li>
          <strong>5. Divisional Confirmation (D9 & {domainVarga}):</strong> H{house} lord {lordName} sits in{" "}
          <strong>{SIGNS[lordPos.vargas.D9]}</strong> in D9
          {domainVarga !== "D9" ? ` and ${SIGNS[lordPos.vargas[domainVarga]]} in ${domainVarga}` : ""}
          {lordPos.sign === lordPos.vargas.D9 ? " (★ Vargottama!)" : ""}.
        </li>
        <li>
          <strong>6. Balanced Hypothesis ({synthesis.confidence} repetition):</strong> {synthesis.claim}
        </li>
      </ol>
    </div>
  );
}
