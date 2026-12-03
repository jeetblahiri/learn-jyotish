"use client";

import { useMemo, useState } from "react";
import {
  AYANAMSHA_METADATA,
  HOUSE_TOPICS,
  SIGNS,
  SUPPORTED_VARGAS,
  VARGA_METADATA,
  activeDashaAt,
  aspectsFrom,
  calculateChart,
  combustionOf,
  compareChartWithVarga,
  compoundRelationship,
  detectYogaCandidates,
  digbalaOf,
  dignityOf,
  dispositorChain,
  functionalRole,
  housesRuled,
  lordOfHouse,
  signAspectsFrom,
  signForHouse,
  synthesizeChart,
  vimshottariTimeline,
  type PlanetName,
  type VargaId,
} from "@/lib/jyotish";
import {
  EMPTY_OVERRIDES,
  applyExperiment,
  hasOverrides,
  type ExperimentOverrides,
} from "@/lib/laboratory/experiment";
import type { LabInput } from "@/lib/laboratory/storage";
import InputDialog from "@/components/laboratory/InputDialog";
import { TEACHING_CHARTS, buildTeachingChart } from "@/lib/academy/curriculum";
import {
  AcademyChart,
  type AcademyChartStyle,
  type AcademyLens,
  type AspectDirection,
  type ChartFocus,
  houseFocus,
  isClassical,
  planetFocus,
} from "./AcademyChart";
import styles from "./Academy.module.css";

const DEFAULT_BIRTH_INPUT: LabInput = {
  date: "1995-08-18T05:45:00.000Z",
  latitude: 22.5726,
  longitude: 88.3639,
  place: "Kolkata, India",
  ayanamsha: "lahiri",
};

const DOMAIN_GUIDES: Array<{
  id: string;
  label: string;
  house: number;
  varga: VargaId;
  karakas: PlanetName[];
  readingTip: string;
}> = [
  {
    id: "self",
    label: "Self & Vitality (H1 + D9)",
    house: 1,
    varga: "D9",
    karakas: ["Sun"],
    readingTip: "Inspect Lagna sign, Lagna lord’s destination, aspects on H1, and D9 Lagna + D9 dignity of the Lagna lord.",
  },
  {
    id: "wealth",
    label: "Wealth & Speech (H2 + D2/D9)",
    house: 2,
    varga: "D2",
    karakas: ["Jupiter"],
    readingTip: "Connect H2 & H11 lords with Trikoṇa lords (Dhana Yogas), inspect Jupiter, and check Solar vs Lunar Hora balance in D2.",
  },
  {
    id: "courage",
    label: "Initiative & Skills (H3 + D3)",
    house: 3,
    varga: "D3",
    karakas: ["Mars"],
    readingTip: "Check H3 (an Upachaya growth house), its lord, Mars’s capacity, and Drekkāṇa (D3) support for sustained effort.",
  },
  {
    id: "home",
    label: "Home & Inner Peace (H4 + D4)",
    house: 4,
    varga: "D4",
    karakas: ["Moon", "Venus"],
    readingTip: "Evaluate H4, its lord, Moon’s emotional steadiness, and Chaturthāṃśa (D4) for grounded sanctuary and property.",
  },
  {
    id: "creativity",
    label: "Intelligence & Legacy (H5 + D7)",
    house: 5,
    varga: "D7",
    karakas: ["Jupiter"],
    readingTip: "Read H5 (Purva Puṇya & discernment), 5th lord, Jupiter, and Saptāṃśa (D7) for creative authorship and children.",
  },
  {
    id: "partnership",
    label: "Marriage & Partnership (H7 + D9)",
    house: 7,
    varga: "D9",
    karakas: ["Venus", "Jupiter"],
    readingTip: "Compare D1 H7 & 7th lord with D9 Lagna, D9 7th house, and D1 7th lord’s placement & dignity inside D9 Navāṃśa!",
  },
  {
    id: "dharma",
    label: "Wisdom & Mentors (H9 + D9)",
    house: 9,
    varga: "D9",
    karakas: ["Jupiter", "Sun"],
    readingTip: "Trace H9 (highest Dharma Trikoṇa), 9th lord’s link to H1/H10, Jupiter, and D9 confirmation.",
  },
  {
    id: "career",
    label: "Career & Vocation (H10 + D10)",
    house: 10,
    varga: "D10",
    karakas: ["Saturn", "Sun", "Mercury"],
    readingTip: "Read D1 H10 + 10th lord first, then check D10 Lagna, D10 H10, and where the D1 10th lord lands in D10 Daśāṃśa!",
  },
];

export interface ChartVargaStudioProps {
  chartStyle: AcademyChartStyle;
  onChartStyleChange: (style: AcademyChartStyle) => void;
}

export function ChartVargaStudio({
  chartStyle,
  onChartStyleChange,
}: ChartVargaStudioProps) {
  const [sourceChoice, setSourceChoice] = useState<number | "custom">(1); // Capricorn Varga Lab default
  const [birthInput, setBirthInput] = useState<LabInput>(DEFAULT_BIRTH_INPUT);
  const [showBirthModal, setShowBirthModal] = useState(false);
  const [overrides, setOverrides] = useState<ExperimentOverrides>(EMPTY_OVERRIDES);

  const [companionVarga, setCompanionVarga] = useState<VargaId>("D9");
  const [lens, setLens] = useState<AcademyLens>("combined");
  const [direction, setDirection] = useState<AspectDirection>("from");
  const [focus, setFocus] = useState<ChartFocus>(planetFocus("Saturn"));
  const [showStepCounts, setShowStepCounts] = useState(false);
  const [domainId, setDomainId] = useState("career");

  const baseChart = useMemo(() => {
    if (sourceChoice === "custom") {
      return calculateChart({
        date: new Date(birthInput.date),
        latitude: birthInput.latitude,
        longitude: birthInput.longitude,
        settings: { ayanamsha: birthInput.ayanamsha },
      });
    }
    return buildTeachingChart(sourceChoice);
  }, [birthInput, sourceChoice]);

  const chart = useMemo(
    () => applyExperiment(baseChart, overrides),
    [baseChart, overrides],
  );

  const vargaComparison = useMemo(
    () => compareChartWithVarga(chart, companionVarga),
    [chart, companionVarga],
  );

  const yogas = useMemo(() => detectYogaCandidates(chart), [chart]);
  const timeline = useMemo(() => vimshottariTimeline(chart, 95), [chart]);
  const nowDasha = useMemo(() => activeDashaAt(timeline, new Date()), [timeline]);

  const activeDomain = DOMAIN_GUIDES.find((d) => d.id === domainId) ?? DOMAIN_GUIDES[7];
  const domainSynthesis = useMemo(
    () => synthesizeChart(chart, { house: activeDomain.house }),
    [chart, activeDomain.house],
  );
  const domainLord = lordOfHouse(chart, activeDomain.house);
  const domainLordComp = vargaComparison.planets.find((p) => p.name === domainLord)!;

  const selectedPlanetName = focus.kind === "planet" ? focus.planet : undefined;
  const selectedPlanetPos = selectedPlanetName
    ? chart.positions.find((p) => p.name === selectedPlanetName)
    : undefined;
  const inspectedHouse = selectedPlanetPos
    ? selectedPlanetPos.house
    : focus.kind === "house"
      ? focus.house
      : 1;
  const inspectedSign = signForHouse(chart.ascendantSign, inspectedHouse);
  const inspectedLord = lordOfHouse(chart, inspectedHouse);
  const inspectedLordPos = chart.positions.find((p) => p.name === inspectedLord)!;

  return (
    <div className={styles.studioContainer}>
      <header className={styles.sectionBanner}>
        <div>
          <span className={styles.kickerBadge}>Stereo D1 + Varga Workbench · Live Synthesis</span>
          <h2>Chart & Divisional Varga Studio</h2>
          <p className={styles.subtleText}>
            Read your own birth chart or curated case charts side-by-side with D9 Navāṃśa, D10 Daśāṃśa, and 6 more Parāśarī vargas — or test “What-If” planet shifts in real time.
          </p>
        </div>

        <div className={styles.studioControlsRow}>
          <label htmlFor="studio-chart-picker" className={styles.visuallyHidden}>
            Select chart source
          </label>
          <select
            id="studio-chart-picker"
            value={sourceChoice}
            onChange={(e) => {
              const val = e.target.value === "custom" ? "custom" : Number(e.target.value);
              setSourceChoice(val);
              setOverrides(EMPTY_OVERRIDES);
            }}
          >
            {TEACHING_CHARTS.map((item, idx) => (
              <option key={item.id} value={idx}>
                {item.label}
              </option>
            ))}
            <option value="custom">My Birth Chart ({birthInput.place})</option>
          </select>

          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => setShowBirthModal(true)}
          >
            {sourceChoice === "custom" ? "Edit Birth Data" : "Calculate Birth Chart"}
          </button>

          <div className={styles.segmentedGroup} role="group" aria-label="Chart geometry style">
            <button
              type="button"
              aria-pressed={chartStyle === "north"}
              onClick={() => onChartStyleChange("north")}
            >
              North
            </button>
            <button
              type="button"
              aria-pressed={chartStyle === "south"}
              onClick={() => onChartStyleChange("south")}
            >
              South
            </button>
          </div>
        </div>
      </header>

      {/* Dual Chart Bar */}
      <div className={styles.studioToolbar}>
        <div className={styles.pillRow} role="group" aria-label="Chart visual layer">
          {(
            [
              ["placements", "Placements"],
              ["graha", "Planet Aspects"],
              ["rashi", "Sign Aspects"],
              ["lordship", "Lordship"],
              ["combined", "All Layers"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={styles.lensPill}
              aria-pressed={lens === id}
              onClick={() => setLens(id)}
            >
              {label}
            </button>
          ))}
          {(lens === "graha" || lens === "combined") && selectedPlanetPos && (
            <button
              type="button"
              className={styles.ghostPill}
              onClick={() => setDirection(direction === "from" ? "to" : "from")}
            >
              Aspects: {direction === "from" ? `Outgoing from ${selectedPlanetPos.name}` : `Incoming to H${inspectedHouse}`}
            </button>
          )}
          <button
            type="button"
            className={styles.ghostPill}
            aria-pressed={showStepCounts}
            onClick={() => setShowStepCounts(!showStepCounts)}
          >
            {showStepCounts ? "Hide" : "Show"} Step Numbers
          </button>
        </div>

        <div className={styles.pillRow} role="group" aria-label="Companion divisional chart">
          <span className={styles.toolbarLabel}>Companion Varga:</span>
          {SUPPORTED_VARGAS.filter((v) => v !== "D1").map((v) => (
            <button
              key={v}
              type="button"
              className={styles.filterPill}
              aria-pressed={companionVarga === v}
              onClick={() => setCompanionVarga(v)}
            >
              {v} · {VARGA_METADATA[v].sanskrit}
            </button>
          ))}
        </div>
      </div>

      {/* Stereo Side-by-Side D1 + Companion Varga + Live Inspector */}
      <div className={styles.stereoGrid}>
        <section className={styles.chartPanel} aria-labelledby="d1-studio-title">
          <div className={styles.chartTopBar}>
            <div>
              <span className={styles.kickerBadge}>Root Tree · Outer Setup</span>
              <h3 id="d1-studio-title">D1 Rāśi · {SIGNS[chart.ascendantSign]} Lagna</h3>
            </div>
            {hasOverrides(overrides) && (
              <button
                type="button"
                className={styles.ghostPill}
                onClick={() => setOverrides(EMPTY_OVERRIDES)}
              >
                Reset What-If Edits
              </button>
            )}
          </div>
          <div className={styles.chartStageWrap}>
            <AcademyChart
              chart={chart}
              varga="D1"
              chartStyle={chartStyle}
              focus={focus}
              lens={lens}
              direction={direction}
              showStepCounts={showStepCounts}
              onSelect={setFocus}
            />
          </div>
        </section>

        <section className={styles.chartPanel} aria-labelledby="varga-studio-title">
          <div className={styles.chartTopBar}>
            <div>
              <span className={styles.kickerBadge}>Inner Fruit · {vargaComparison.varga.title}</span>
              <h3 id="varga-studio-title">
                {companionVarga} {vargaComparison.varga.sanskrit} ·{" "}
                {SIGNS[vargaComparison.vargaAscendantSign]} Lagna
              </h3>
            </div>
          </div>
          <div className={styles.chartStageWrap}>
            <AcademyChart
              chart={chart}
              varga={companionVarga}
              chartStyle={chartStyle}
              focus={focus}
              lens={lens}
              direction={direction}
              showStepCounts={showStepCounts}
              onSelect={setFocus}
            />
          </div>
          <p className={styles.zeroMemFooter}>
            <strong>{companionVarga} Formula:</strong> {vargaComparison.varga.zeroMemoryFormula}
          </p>
        </section>

        {/* Deep Selection Inspector + Sandbox Sliders */}
        <aside className={styles.inspectorPanel} aria-label="Selected planet or house deep inspector">
          <span className={styles.kickerBadge}>
            {selectedPlanetPos ? "Selected Graha Deep-Dive" : "Selected Bhāva Deep-Dive"}
          </span>
          <h3>
            {selectedPlanetPos
              ? `${selectedPlanetPos.name} in ${SIGNS[selectedPlanetPos.sign]} (H${selectedPlanetPos.house})`
              : `House ${inspectedHouse} · ${SIGNS[inspectedSign]}`}
          </h3>
          <p className={styles.subtleText}>
            {selectedPlanetPos
              ? `${selectedPlanetPos.degree.toFixed(2)}° · ${selectedPlanetPos.nakshatra.name} Pāda ${selectedPlanetPos.nakshatra.pada}${selectedPlanetPos.retrograde ? " · ℞ Retrograde" : ""}`
              : `Life domain: ${HOUSE_TOPICS[inspectedHouse - 1]}`}
          </p>

          <dl className={styles.inspectorFacts}>
            <div>
              <dt>{selectedPlanetPos ? "Sign Dispositor" : "House Lord"}</dt>
              <dd>
                <button
                  type="button"
                  className={styles.inlineLinkBtn}
                  onClick={() => setFocus(planetFocus(inspectedLord))}
                >
                  {inspectedLord} → H{inspectedLordPos.house} ({SIGNS[inspectedLordPos.sign]})
                </button>
              </dd>
            </div>

            {selectedPlanetPos && (
              <>
                <div>
                  <dt>D1 Dignity</dt>
                  <dd>{dignityOf(selectedPlanetPos).label.replace("-", " ")}</dd>
                </div>
                <div>
                  <dt>{companionVarga} Placement</dt>
                  <dd>
                    {SIGNS[selectedPlanetPos.vargas[companionVarga]]} (
                    {vargaComparison.planets
                      .find((p) => p.name === selectedPlanetPos.name)!
                      .trajectory.replace("-", " ")}
                    )
                  </dd>
                </div>
                {isClassical(selectedPlanetPos.name) && (
                  <>
                    <div>
                      <dt>Houses Ruled</dt>
                      <dd>
                        {housesRuled(chart, selectedPlanetPos.name)
                          .map((h) => `H${h}`)
                          .join(" & ")}{" "}
                        ({functionalRole(chart, selectedPlanetPos.name).labels[0]?.replace("-", " ")})
                      </dd>
                    </div>
                    <div>
                      <dt>Digbala</dt>
                      <dd>
                        {digbalaOf(selectedPlanetPos)?.status} (peaks H
                        {digbalaOf(selectedPlanetPos)?.peakHouse})
                      </dd>
                    </div>
                    <div>
                      <dt>Host Compound Maitrī</dt>
                      <dd>
                        {compoundRelationship(
                          chart,
                          selectedPlanetPos.name,
                          inspectedLord,
                        ).compound.replace("-", " ")}
                      </dd>
                    </div>
                  </>
                )}
                {combustionOf(chart, selectedPlanetPos.name) && (
                  <div>
                    <dt>Solar Proximity</dt>
                    <dd>
                      {combustionOf(chart, selectedPlanetPos.name)!.combust
                        ? `Combust (${combustionOf(chart, selectedPlanetPos.name)!.separation.toFixed(1)}°)`
                        : `Clear (${combustionOf(chart, selectedPlanetPos.name)!.separation.toFixed(1)}°)`}
                    </dd>
                  </div>
                )}
                <div>
                  <dt>Dispositor Chain</dt>
                  <dd>
                    {dispositorChain(chart, selectedPlanetPos.name).finalDispositor
                      ? `Resolves → ${dispositorChain(chart, selectedPlanetPos.name).finalDispositor}`
                      : `Exchange: ${dispositorChain(chart, selectedPlanetPos.name).cycle?.join(" ↔ ")}`}
                  </dd>
                </div>
              </>
            )}

            {!selectedPlanetPos && (
              <>
                <div>
                  <dt>Occupants</dt>
                  <dd>
                    {chart.positions
                      .filter((p) => p.house === inspectedHouse)
                      .map((p) => p.name)
                      .join(", ") || "Empty — read via lord & aspects"}
                  </dd>
                </div>
                <div>
                  <dt>Incoming Graha Aspects</dt>
                  <dd>
                    {chart.positions
                      .filter((p) => isClassical(p.name) && p.house !== inspectedHouse)
                      .flatMap((p) =>
                        aspectsFrom(p, chart)
                          .filter((a) => a.targetHouse === inspectedHouse)
                          .map((a) => `${p.name} (${a.count}th)`),
                      )
                      .join(", ") || "None"}
                  </dd>
                </div>
                <div>
                  <dt>Rāśi Dṛṣṭi Signs</dt>
                  <dd>
                    {signAspectsFrom(inspectedSign)
                      .map((s) => SIGNS[s].slice(0, 3))
                      .join(", ")}
                  </dd>
                </div>
              </>
            )}
          </dl>

          <details className={styles.whatIfDisclosure}>
            <summary>What-If Experiment Controls (Shift Lagna or Planet)</summary>
            <div className={styles.whatIfBody}>
              <label htmlFor="whatif-lagna">
                Hypothetical Lagna Longitude: <strong>{chart.ascendantLongitude.toFixed(1)}°</strong> ({SIGNS[chart.ascendantSign]})
                <input
                  id="whatif-lagna"
                  type="range"
                  min="0"
                  max="359"
                  step="1"
                  value={Math.round(chart.ascendantLongitude)}
                  onChange={(e) =>
                    setOverrides((prev) => ({
                      ...prev,
                      ascendantLongitude: Number(e.target.value),
                    }))
                  }
                />
              </label>
              {selectedPlanetPos && (
                <label htmlFor="whatif-planet">
                  Move {selectedPlanetPos.name}: <strong>{selectedPlanetPos.longitude.toFixed(1)}°</strong> ({SIGNS[selectedPlanetPos.sign]} {selectedPlanetPos.degree.toFixed(1)}°)
                  <input
                    id="whatif-planet"
                    type="range"
                    min="0"
                    max="359.5"
                    step="0.5"
                    value={selectedPlanetPos.longitude}
                    onChange={(e) =>
                      setOverrides((prev) => ({
                        ...prev,
                        planets: {
                          ...prev.planets,
                          [selectedPlanetPos.name]: {
                            ...prev.planets[selectedPlanetPos.name],
                            longitude: Number(e.target.value),
                          },
                        },
                      }))
                    }
                  />
                </label>
              )}
            </div>
          </details>
        </aside>
      </div>

      {/* Guided Domain Reader + Tree & Fruit Table */}
      <div className={styles.studioBottomGrid}>
        <section className={styles.cardBox} aria-labelledby="guided-domain-heading">
          <span className={styles.kickerBadge}>Guided Expert Synthesis</span>
          <h3 id="guided-domain-heading">Step-by-Step Life Domain Reader</h3>
          <div className={styles.pillRow} role="group" aria-label="Choose life domain to read">
            {DOMAIN_GUIDES.map((d) => (
              <button
                key={d.id}
                type="button"
                className={styles.filterPill}
                aria-pressed={domainId === d.id}
                onClick={() => {
                  setDomainId(d.id);
                  setCompanionVarga(d.varga);
                  setFocus(houseFocus(d.house));
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
          <p className={styles.subtleText}>{activeDomain.readingTip}</p>
          <ol className={styles.protocolSteps}>
            <li>
              <strong>D1 Promise (House {activeDomain.house}):</strong>{" "}
              {domainSynthesis.supporting[0]?.statement}
            </li>
            <li>
              <strong>{activeDomain.varga} Varga Check on H{activeDomain.house} Lord ({domainLord}):</strong>{" "}
              {domainLordComp.summary}
            </li>
            <li>
              <strong>Kāraka ({activeDomain.karakas.join(", ")}) & Modifiers:</strong>{" "}
              {domainSynthesis.modifying.slice(0, 2).map((m) => m.statement).join(" ") ||
                "Inspect natural kāraka dignity and house placement."}
            </li>
            <li>
              <strong>Working Synthesis ({domainSynthesis.confidence} convergence):</strong>{" "}
              {domainSynthesis.claim}
            </li>
          </ol>
        </section>

        <section className={styles.cardBox} aria-labelledby="trajectory-heading">
          <span className={styles.kickerBadge}>Tree (D1) vs Fruit ({companionVarga})</span>
          <h3 id="trajectory-heading">Planet-by-Planet Varga Trajectory</h3>
          <div className={styles.roleTableWrap}>
            <table className={styles.compactTable}>
              <caption>Comparison between D1 Rāśi and {companionVarga} ({vargaComparison.varga.sanskrit})</caption>
              <thead>
                <tr>
                  <th scope="col">Graha</th>
                  <th scope="col">D1 Rāśi</th>
                  <th scope="col">{companionVarga}</th>
                  <th scope="col">Trajectory Insight</th>
                </tr>
              </thead>
              <tbody>
                {vargaComparison.planets.map((row) => (
                  <tr key={row.name} data-highlight={row.vargottama || row.trajectory === "rising-maturity" || undefined}>
                    <th scope="row">
                      <button
                        type="button"
                        className={styles.inlineLinkBtn}
                        onClick={() => setFocus(planetFocus(row.name))}
                      >
                        {row.name}
                      </button>
                    </th>
                    <td>
                      {SIGNS[row.d1Sign].slice(0, 3)} · H{row.d1House}{" "}
                      {row.d1Dignity !== "neutral" ? `(${row.d1Dignity.replace("-sign", "")})` : ""}
                    </td>
                    <td>
                      {SIGNS[row.vargaSign].slice(0, 3)} · H{row.vargaHouse}{" "}
                      {row.vargaDignity !== "neutral" ? `(${row.vargaDignity.replace("-sign", "")})` : ""}
                    </td>
                    <td>
                      {row.vargottama ? (
                        <span className={styles.roleBadgeYk}>★ Vargottama</span>
                      ) : row.trajectory === "rising-maturity" ? (
                        <span className={styles.roleBadgeGood}>↗ Strengthens in {companionVarga}</span>
                      ) : row.trajectory === "sustained-strength" ? (
                        <span className={styles.roleBadgeGood}>✓ Strong in Both</span>
                      ) : row.trajectory === "inner-test" ? (
                        <span className={styles.roleBadgeCaution}>↘ Needs Inner Care</span>
                      ) : (
                        <span className={styles.roleBadgeMixed}>Steady</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Structural Yogas & Vimshottari Dasha */}
      <div className={styles.studioBottomGrid}>
        <section className={styles.cardBox} aria-labelledby="yogas-heading">
          <span className={styles.kickerBadge}>Structural Combinations</span>
          <h3 id="yogas-heading">Detected Yoga Candidates ({yogas.length})</h3>
          {yogas.length === 0 ? (
            <p className={styles.subtleText}>No textbook yoga candidates detected in this configuration.</p>
          ) : (
            <ul className={styles.yogaList}>
              {yogas.slice(0, 6).map((y) => (
                <li key={y.id}>
                  <strong>{y.name}</strong> ({y.participants.join(" + ")}): {y.evidence.join(" ")}{" "}
                  <small>{y.cautions[0]}</small>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={styles.cardBox} aria-labelledby="dasha-heading">
          <span className={styles.kickerBadge}>Vimśottarī Daśā Clock (120-Year Sequence)</span>
          <h3 id="dasha-heading">
            Life Chapters {sourceChoice === "custom" && nowDasha.maha ? `· Active Now: ${nowDasha.maha.lord} / ${nowDasha.antar?.lord ?? ""}` : ""}
          </h3>
          <div className={styles.dashaStrip}>
            {timeline.slice(0, 7).map((period) => {
              const isCurrent = nowDasha.maha?.lord === period.lord && nowDasha.maha?.start === period.start;
              return (
                <div
                  key={`${period.lord}-${period.start.toISOString()}`}
                  className={styles.dashaChip}
                  data-active={isCurrent || undefined}
                >
                  <strong>{period.lord}</strong>
                  <span>
                    {period.displayStart.getUTCFullYear()} – {period.end.getUTCFullYear()}
                  </span>
                </div>
              );
            })}
          </div>
          {sourceChoice === "custom" && (
            <p className={styles.subtleText} style={{ marginTop: "0.65rem" }}>
              Calculated with {AYANAMSHA_METADATA[chart.settings.ayanamsha].label} sidereal model, whole-sign houses, and mean lunar nodes.
            </p>
          )}
        </section>
      </div>

      {showBirthModal && (
        <InputDialog
          learning
          input={birthInput}
          onApply={(next) => {
            setBirthInput(next);
            setSourceChoice("custom");
            setOverrides(EMPTY_OVERRIDES);
            setShowBirthModal(false);
          }}
          onClose={() => setShowBirthModal(false)}
        />
      )}
    </div>
  );
}
