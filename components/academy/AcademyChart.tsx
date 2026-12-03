"use client";

import { useId, type KeyboardEvent } from "react";
import { northIndianCells } from "@/components/jyotish/northIndianGeometry";
import {
  ASPECT_COUNTS,
  SIGNS,
  VARGA_METADATA,
  dignityOf,
  lordOfSign,
  naturalRelationship,
  signAspectsFrom,
  signForHouse,
  signOnlyDignity,
  vargaSign,
  type ClassicalPlanet,
  type JyotishChart,
  type PlanetName,
  type VargaId,
} from "@/lib/jyotish";
import {
  houseFocus,
  planetFocus,
  type AcademyChartStyle,
  type AcademyLens,
  type AspectDirection,
  type ChartFocus,
} from "@/lib/academy/types";
import styles from "./Academy.module.css";

export {
  houseFocus,
  planetFocus,
  type AcademyChartStyle,
  type AcademyLens,
  type AspectDirection,
  type ChartFocus,
};

const HOUSE_CENTERS: readonly [number, number][] = [
  [50, 23.5],
  [25, 10],
  [10.8, 24.5],
  [23.5, 49.5],
  [10.8, 74.5],
  [25, 88.5],
  [50, 74.5],
  [75, 88.5],
  [89.2, 74.5],
  [76.5, 49.5],
  [89.2, 24.5],
  [75, 10],
];

const SIGN_SHORT = [
  "Ari", "Tau", "Gem", "Can", "Leo", "Vir",
  "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis",
] as const;

const PLANET_SHORT: Record<PlanetName, string> = {
  Sun: "Su",
  Moon: "Mo",
  Mars: "Ma",
  Mercury: "Me",
  Jupiter: "Ju",
  Venus: "Ve",
  Saturn: "Sa",
  Rahu: "Ra",
  Ketu: "Ke",
};

const SOUTH_SIGN_GRID: readonly number[] = [11, 0, 1, 2, 10, -1, -1, 3, 9, -1, -1, 4, 8, 7, 6, 5];

export const isClassical = (name: PlanetName): name is ClassicalPlanet =>
  name !== "Rahu" && name !== "Ketu";

interface ProjectedPlanet {
  name: PlanetName;
  sign: number;
  house: number;
  degree: number;
  retrograde: boolean;
  dignitySymbol: string;
  dignityText: string;
  vargottama: boolean;
}

export function projectChartToVarga(chart: JyotishChart, varga: VargaId) {
  const ascSign =
    varga === "D1"
      ? chart.ascendantSign
      : vargaSign(chart.ascendantLongitude, varga);

  const planets: ProjectedPlanet[] = chart.positions.map((pos) => {
    const sign = varga === "D1" ? pos.sign : pos.vargas[varga];
    const house = ((sign - ascSign + 12) % 12) + 1;
    const vargottama = pos.sign === pos.vargas.D9;
    let dignitySymbol = "";
    let dignityText = "neutral";
    if (varga === "D1") {
      const dig = dignityOf(pos).label;
      dignityText = dig;
      if (dig === "exalted") dignitySymbol = "↑";
      else if (dig === "debilitated") dignitySymbol = "↓";
      else if (dig === "own-sign" || dig === "moolatrikona") dignitySymbol = "●";
    } else {
      const dig = signOnlyDignity(pos.name, sign);
      dignityText = dig;
      if (dig === "exalted") dignitySymbol = "↑";
      else if (dig === "debilitated") dignitySymbol = "↓";
      else if (dig === "own-sign") dignitySymbol = "●";
    }
    return {
      name: pos.name,
      sign,
      house,
      degree: pos.degree,
      retrograde: pos.retrograde,
      dignitySymbol,
      dignityText,
      vargottama,
    };
  });

  return { ascSign, planets };
}

type LineKind = "graha" | "rashi" | "lord";
interface ChartConnection {
  from: number;
  to: number;
  kind: LineKind;
  label: string;
}

export function computeConnections(
  ascSign: number,
  planets: ProjectedPlanet[],
  focus: ChartFocus,
  lens: AcademyLens,
  direction: AspectDirection,
): {
  activeHouse: number;
  selectedPlanet?: ProjectedPlanet;
  lordPlanet: ProjectedPlanet;
  lines: ChartConnection[];
} {
  const selectedPlanet =
    focus.kind === "planet"
      ? planets.find((item) => item.name === focus.planet)
      : undefined;
  const activeHouse = selectedPlanet ? selectedPlanet.house : focus.kind === "house" ? focus.house : 1;
  const activeSign = signForHouse(ascSign, activeHouse);
  const lordName = lordOfSign(activeSign);
  const lordPlanet = planets.find((item) => item.name === lordName)!;
  const lines: ChartConnection[] = [];

  if (lens === "graha" || lens === "combined") {
    if (direction === "from" && selectedPlanet && isClassical(selectedPlanet.name)) {
      for (const count of ASPECT_COUNTS[selectedPlanet.name]) {
        const targetHouse = ((selectedPlanet.house + count - 2) % 12) + 1;
        lines.push({
          from: selectedPlanet.house,
          to: targetHouse,
          kind: "graha",
          label: `${selectedPlanet.name} ${count}th aspect → H${targetHouse}`,
        });
      }
    } else {
      for (const p of planets) {
        if (!isClassical(p.name) || p.house === activeHouse) continue;
        for (const count of ASPECT_COUNTS[p.name]) {
          const targetHouse = ((p.house + count - 2) % 12) + 1;
          if (targetHouse === activeHouse) {
            lines.push({
              from: p.house,
              to: activeHouse,
              kind: "graha",
              label: `${p.name} (H${p.house}) ${count}th aspect → H${activeHouse}`,
            });
          }
        }
      }
    }
  }

  if (lens === "rashi" || lens === "combined") {
    for (const targetSign of signAspectsFrom(activeSign)) {
      const targetHouse = ((targetSign - ascSign + 12) % 12) + 1;
      lines.push({
        from: activeHouse,
        to: targetHouse,
        kind: "rashi",
        label: `${SIGNS[activeSign]} ↔ ${SIGNS[targetSign]} sign aspect`,
      });
    }
  }

  if ((lens === "lordship" || lens === "combined") && lordPlanet.house !== activeHouse) {
    lines.push({
      from: activeHouse,
      to: lordPlanet.house,
      kind: "lord",
      label: `H${activeHouse} lord ${lordPlanet.name} sits in H${lordPlanet.house}`,
    });
  }

  return { activeHouse, selectedPlanet, lordPlanet, lines };
}

function buildCurvePath(line: ChartConnection, bendLines: boolean): string {
  const [x1, y1] = HOUSE_CENTERS[line.from - 1];
  const [x2, y2] = HOUSE_CENTERS[line.to - 1];
  const dist = Math.hypot(x2 - x1, y2 - y1) || 1;
  const dx = (x2 - x1) / dist;
  const dy = (y2 - y1) / dist;
  const startPad = 7.4;
  const endPad = 8.8;
  const bend = bendLines ? ({ graha: 0, rashi: 6.5, lord: -8.5 } as const)[line.kind] : 0;
  const side = line.from < line.to ? 1 : -1;
  return `M ${x1 + dx * startPad} ${y1 + dy * startPad} Q ${(x1 + x2) / 2 - dy * bend * side} ${(y1 + y2) / 2 + dx * bend * side} ${x2 - dx * endPad} ${y2 - dy * endPad}`;
}

function handleSvgKeyDown(event: KeyboardEvent<SVGElement>, activate: () => void) {
  if (event.key === "Enter") {
    event.preventDefault();
    activate();
  } else if (event.key === " ") {
    event.preventDefault();
  }
}

function handleSvgKeyUp(event: KeyboardEvent<SVGElement>, activate: () => void) {
  if (event.key === " ") {
    event.preventDefault();
    activate();
  }
}

export interface AcademyChartProps {
  chart: JyotishChart;
  varga?: VargaId;
  chartStyle?: AcademyChartStyle;
  focus: ChartFocus;
  lens?: AcademyLens;
  direction?: AspectDirection;
  highlightHouses?: number[];
  showStepCounts?: boolean;
  compact?: boolean;
  onSelect: (focus: ChartFocus) => void;
}

export function AcademyChart({
  chart,
  varga = "D1",
  chartStyle = "north",
  focus,
  lens = "placements",
  direction = "from",
  highlightHouses = [],
  showStepCounts = false,
  compact = false,
  onSelect,
}: AcademyChartProps) {
  const id = useId();
  const { ascSign, planets } = projectChartToVarga(chart, varga);
  const { activeHouse, selectedPlanet, lordPlanet, lines } = computeConnections(
    ascSign,
    planets,
    focus,
    lens,
    direction,
  );
  const linkedHouses = new Set(lines.flatMap((l) => [l.from, l.to]));
  const highlightedSet = new Set(highlightHouses);
  const showRelations = lens === "lordship" || lens === "combined";
  const vargaInfo = VARGA_METADATA[varga];

  if (chartStyle === "south") {
    return (
      <div
        className={`${styles.southGrid} ${compact ? styles.southCompact : ""}`}
        role="group"
        aria-label={`Interactive South Indian ${varga} (${vargaInfo.sanskrit}) chart. ${SIGNS[ascSign]} Lagna. Zodiac signs stay in fixed cells clockwise from Aries at top-left second cell.`}
      >
        {SOUTH_SIGN_GRID.map((sign, cellIdx) => {
          if (sign < 0) return null;
          const house = ((sign - ascSign + 12) % 12) + 1;
          const occupants = planets.filter((p) => p.sign === sign);
          const isCurrent = activeHouse === house;
          const isLinked = linkedHouses.has(house);
          const isHighlighted = highlightedSet.has(house);
          const stepNumber = ((house - activeHouse + 12) % 12) + 1;
          return (
            <div
              key={sign}
              className={styles.southCell}
              style={{
                gridColumn: (cellIdx % 4) + 1,
                gridRow: Math.floor(cellIdx / 4) + 1,
              }}
              data-current={isCurrent || undefined}
              data-linked={isLinked || undefined}
              data-highlighted={isHighlighted || undefined}
            >
              <button
                type="button"
                className={styles.southHouseBtn}
                aria-pressed={focus.kind === "house" && isCurrent}
                aria-label={`Select House ${house}, ${SIGNS[sign]}${house === 1 ? ", Lagna" : ""}`}
                onClick={() => onSelect(houseFocus(house))}
              >
                <span className={styles.southSignText}>{SIGN_SHORT[sign]}</span>
                <span className={styles.southHouseNum}>
                  {house === 1 ? "H1·ASC" : `H${house}`}
                </span>
                {showStepCounts && (
                  <span className={styles.stepPill}>
                    #{stepNumber}
                  </span>
                )}
              </button>
              <div className={styles.southPlanets}>
                {occupants.map((p) => {
                  const isActive = selectedPlanet?.name === p.name;
                  const relation =
                    showRelations && selectedPlanet && isClassical(selectedPlanet.name) && isClassical(p.name)
                      ? naturalRelationship(selectedPlanet.name, p.name)
                      : undefined;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      className={styles.southPlanetChip}
                      aria-pressed={isActive}
                      aria-label={`Select ${p.name}, House ${house}, ${SIGNS[sign]}`}
                      data-active={isActive || undefined}
                      data-lord={(showRelations && lordPlanet.name === p.name) || undefined}
                      data-relation={relation}
                      onClick={() => onSelect(planetFocus(p.name))}
                    >
                      <span>{PLANET_SHORT[p.name]}</span>
                      {p.dignitySymbol && <sup aria-hidden="true">{p.dignitySymbol}</sup>}
                      {p.vargottama && varga === "D9" && <sup aria-hidden="true">★</sup>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        <div className={styles.southCenterBox}>
          <span className={styles.southVargaBadge}>{varga} · {vargaInfo.sanskrit}</span>
          <strong>{SIGNS[ascSign]} Lagna</strong>
          <small>{lines.length > 0 ? `${lines[0].label}${lines.length > 1 ? ` (+${lines.length - 1})` : ""}` : "Fixed signs · clockwise"}</small>
        </div>
      </div>
    );
  }

  return (
    <svg
      className={`${styles.northSvg} ${compact ? styles.northCompact : ""}`}
      viewBox="-1 -1 102 102"
      role="group"
      aria-label={`Interactive North Indian ${varga} (${vargaInfo.sanskrit}) chart. House 1 (${SIGNS[ascSign]} Lagna) is at the top diamond; houses proceed counter-clockwise.`}
    >
      <defs>
        <marker id={`${id}-graha`} markerWidth="4.2" markerHeight="4.2" refX="3.4" refY="2.1" orient="auto">
          <path className={styles.grahaMarker} d="M0 0 4.2 2.1 0 4.2Z" />
        </marker>
        <marker id={`${id}-rashi`} markerWidth="4.8" markerHeight="4.8" refX="2.4" refY="2.4">
          <circle className={styles.rashiMarker} cx="2.4" cy="2.4" r="1.5" />
        </marker>
        <marker id={`${id}-lord`} markerWidth="5" markerHeight="5" refX="2.5" refY="2.5">
          <path className={styles.lordMarker} d="M2.5 0 5 2.5 2.5 5 0 2.5Z" />
        </marker>
      </defs>

      {northIndianCells.map((points, idx) => {
        const house = idx + 1;
        const sign = signForHouse(ascSign, house);
        const isCurrent = activeHouse === house;
        const isLinked = linkedHouses.has(house);
        const isHighlighted = highlightedSet.has(house);
        return (
          <polygon
            key={house}
            points={points}
            role="button"
            tabIndex={0}
            aria-label={`Select House ${house}, ${SIGNS[sign]}${house === 1 ? ", Lagna" : ""}`}
            aria-pressed={focus.kind === "house" && isCurrent}
            className={styles.northCell}
            data-current={isCurrent || undefined}
            data-linked={isLinked || undefined}
            data-highlighted={isHighlighted || undefined}
            onClick={() => onSelect(houseFocus(house))}
            onKeyDown={(e) => handleSvgKeyDown(e, () => onSelect(houseFocus(house)))}
            onKeyUp={(e) => handleSvgKeyUp(e, () => onSelect(houseFocus(house)))}
          />
        );
      })}

      <path
        className={styles.northGridLines}
        d="M0 0H100V100H0Z M50 0L100 50L50 100L0 50Z M0 0L100 100 M100 0L0 100"
        aria-hidden="true"
      />

      <g className={styles.connectionGroup} aria-hidden="true">
        {lines.map((line, idx) => (
          <path
            key={`${line.kind}-${line.from}-${line.to}-${idx}`}
            className={styles.connectionLine}
            data-kind={line.kind}
            d={buildCurvePath(line, lens === "combined")}
            markerStart={line.kind === "rashi" ? `url(#${id}-rashi)` : undefined}
            markerEnd={`url(#${id}-${line.kind})`}
          />
        ))}
      </g>

      {HOUSE_CENTERS.map(([cx, cy], idx) => {
        const house = idx + 1;
        const sign = signForHouse(ascSign, house);
        const occupants = planets.filter((p) => p.house === house);
        const stepNumber = ((house - activeHouse + 12) % 12) + 1;
        const cols = occupants.length <= 2 ? Math.max(1, occupants.length) : 2;
        const chipW = occupants.length > 2 ? 5.6 : 6.4;
        const chipH = occupants.length > 2 ? 4.3 : 4.9;
        const gapX = occupants.length > 2 ? 6.0 : 7.0;
        const gapY = 4.6;

        return (
          <g key={house} className={styles.cellContent} data-current={activeHouse === house || undefined}>
            <text
              x={cx}
              y={cy - (occupants.length > 2 ? 5.6 : 4.5)}
              className={styles.svgHouseLabel}
              data-current={activeHouse === house || undefined}
            >
              {house === 1 ? "H1 · LAGNA" : `H${house}`}
              {showStepCounts ? ` (${stepNumber})` : ""}
            </text>
            <text
              x={cx}
              y={cy - (occupants.length > 2 ? 1.8 : 0.7)}
              className={styles.svgSignLabel}
            >
              { `${sign + 1}·${SIGN_SHORT[sign]}` }
            </text>

            {occupants.map((p, pIdx) => {
              const row = Math.floor(pIdx / cols);
              const col = pIdx % cols;
              const itemsInRow = Math.min(cols, occupants.length - row * cols);
              const px = cx + (col - (itemsInRow - 1) / 2) * gapX;
              const py = cy + (occupants.length > 2 ? 0.5 : 1.0) + row * gapY;
              const isActive = selectedPlanet?.name === p.name;
              const relation =
                showRelations && selectedPlanet && isClassical(selectedPlanet.name) && isClassical(p.name)
                  ? naturalRelationship(selectedPlanet.name, p.name)
                  : undefined;
              const badge = p.dignitySymbol || (p.vargottama && varga === "D9" ? "★" : "");

              return (
                <g
                  key={p.name}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isActive}
                  aria-label={`Select ${p.name}, House ${house}, ${SIGNS[sign]}${p.dignityText !== "neutral" ? `, ${p.dignityText}` : ""}`}
                  className={styles.svgPlanetChip}
                  data-active={isActive || undefined}
                  data-lord={(showRelations && lordPlanet.name === p.name) || undefined}
                  data-relation={relation}
                  onClick={() => onSelect(planetFocus(p.name))}
                  onKeyDown={(e) => handleSvgKeyDown(e, () => onSelect(planetFocus(p.name)))}
                  onKeyUp={(e) => handleSvgKeyUp(e, () => onSelect(planetFocus(p.name)))}
                >
                  <rect
                    x={px - chipW / 2}
                    y={py}
                    rx="1.1"
                    width={chipW}
                    height={chipH}
                  />
                  <text x={px} y={py + chipH * 0.72}>
                    {PLANET_SHORT[p.name]}{badge}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
