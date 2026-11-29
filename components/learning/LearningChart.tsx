import { useId, type KeyboardEvent } from "react";
import { northIndianCells } from "@/components/jyotish/northIndianGeometry";
import { SIGNS, signForHouse, type JyotishChart, type PlanetName } from "@/lib/jyotish";
import {
  houseFocus,
  planetFocus,
  relationshipTo,
  type AspectDirection,
  type ChartFocus,
  type ChartReading,
  type Lens,
} from "@/lib/content/chart-learning";
import styles from "./LearningLab.module.css";

const labelPositions = [
  [50, 23], [25, 9], [10.8, 24], [23, 49], [10.8, 74], [25, 87],
  [50, 73], [75, 87], [89.2, 74], [77, 49], [89.2, 24], [75, 9],
] as const;

const planetLabels: Record<PlanetName, string> = {
  Sun: "Su", Moon: "Mo", Mercury: "Me", Venus: "Ve", Mars: "Ma",
  Jupiter: "Ju", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke",
};

type LineKind = "graha" | "rashi" | "lord";
type Connection = { from: number; to: number; kind: LineKind };

function chartConnections(reading: ChartReading, lens: Lens, direction: AspectDirection) {
  const { house, lord, incoming, outgoing, signAspects } = reading;
  const lines: Connection[] = [];

  if (lens === "graha" || lens === "combined") {
    if (direction === "from" && reading.planet) {
      lines.push(...outgoing.map((aspect): Connection => ({ from: house, to: aspect.targetHouse, kind: "graha" })));
    } else {
      lines.push(...incoming.map((aspect): Connection => ({ from: aspect.house, to: house, kind: "graha" })));
    }
  }
  if (lens === "rashi" || lens === "combined") {
    lines.push(...signAspects.map((target): Connection => ({ from: house, to: target.house, kind: "rashi" })));
  }
  if ((lens === "relationships" || lens === "combined") && lord.house !== house) {
    lines.push({ from: house, to: lord.house, kind: "lord" });
  }
  return lines;
}

function linePath({ from, to, kind }: Connection, combined: boolean) {
  const [x1, y1] = labelPositions[from - 1];
  const [x2, y2] = labelPositions[to - 1];
  const distance = Math.hypot(x2 - x1, y2 - y1);
  const dx = (x2 - x1) / distance;
  const dy = (y2 - y1) / distance;
  const clearStart = 8.2;
  const clearEnd = 9.4;
  const bend = combined ? ({ graha: 0, rashi: 7, lord: -9 })[kind] : 0;
  const side = from < to ? 1 : -1;
  return `M ${x1 + dx * clearStart} ${y1 + dy * clearStart} Q ${(x1 + x2) / 2 - dy * bend * side} ${(y1 + y2) / 2 + dx * bend * side} ${x2 - dx * clearEnd} ${y2 - dy * clearEnd}`;
}

function selectWithKeyboard(event: KeyboardEvent<SVGElement>, select: () => void) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    select();
  }
}

export function LearningChart({
  chart, focus, reading, lens, direction, onSelect,
}: {
  chart: JyotishChart;
  focus: ChartFocus;
  reading: ChartReading;
  lens: Lens;
  direction: AspectDirection;
  onSelect: (focus: ChartFocus) => void;
}) {
  const id = useId();
  const selectedPlanet = reading.planet?.name;
  const lines = chartConnections(reading, lens, direction);
  const linkedHouses = new Set(lines.flatMap(({ from, to }) => [from, to]));
  const showRelations = lens === "relationships" || lens === "combined";

  return (
    <svg className={styles.diagram} viewBox="-1 -1 102 102" role="group" aria-label="Interactive North Indian D1 chart. House 1 is at the top. Houses proceed counter-clockwise.">
      <defs>
        <marker id={`${id}-arrow`} markerWidth="4" markerHeight="4" refX="3.3" refY="2" orient="auto">
          <path className={styles.grahaArrow} d="M0 0 4 2 0 4Z" />
        </marker>
        <marker id={`${id}-rashi`} markerWidth="5" markerHeight="5" refX="2.5" refY="2.5">
          <circle className={styles.rashiDot} cx="2.5" cy="2.5" r="1.55" />
        </marker>
        <marker id={`${id}-lord`} markerWidth="5" markerHeight="5" refX="2.5" refY="2.5">
          <path className={styles.lordDot} d="M2.5 0 5 2.5 2.5 5 0 2.5Z" />
        </marker>
      </defs>
      {northIndianCells.map((points, index) => {
        const house = index + 1;
        const sign = SIGNS[signForHouse(chart.ascendantSign, house)];
        return (
          <polygon
            key={house} points={points} role="button" tabIndex={0}
            aria-label={`Select House ${house}, ${sign}${house === 1 ? ", Lagna" : ""}`}
            aria-pressed={focus.kind === "house" && reading.house === house}
            className={styles.cell}
            data-current={reading.house === house}
            data-linked={linkedHouses.has(house)}
            onClick={() => onSelect(houseFocus(house))}
            onKeyDown={(event) => selectWithKeyboard(event, () => onSelect(houseFocus(house)))}
          />
        );
      })}
      <path className={styles.chartGrid} d="M0 0H100V100H0Z M50 0L100 50L50 100L0 50Z M0 0L100 100 M100 0L0 100" />
      <g className={styles.connections} aria-hidden="true">
        {lines.map((line, index) => (
          <path
            key={`${line.kind}-${line.from}-${line.to}-${index}`}
            className={styles.connection}
            data-line={line.kind}
            d={linePath(line, lens === "combined")}
            markerStart={line.kind === "rashi" ? `url(#${id}-rashi)` : undefined}
            markerEnd={`url(#${id}-${line.kind === "graha" ? "arrow" : line.kind})`}
          />
        ))}
      </g>
      {labelPositions.map(([x, y], index) => {
        const house = index + 1;
        const sign = SIGNS[signForHouse(chart.ascendantSign, house)];
        const occupants = chart.positions.filter((planet) => planet.house === house);
        const crowded = occupants.length > 2;
        const available = occupants.filter((planet) => planet.name !== selectedPlanet);
        const visible = crowded && selectedPlanet && occupants.some((planet) => planet.name === selectedPlanet)
          ? [reading.planet!, available[0]]
          : occupants.slice(0, 2);
        const slots = visible.length + Number(crowded);
        return (
          <g key={house} className={styles.cellLabels} data-current={reading.house === house} data-linked={linkedHouses.has(house)}>
            <text x={x} y={y - 4.4} className={styles.houseLabel} data-current={reading.house === house}>
              {house === 1 ? "H1 · LAGNA" : `H${house}`}
            </text>
            <text x={x} y={y} className={styles.signLabel}>{sign}</text>
            {visible.map((planet, planetIndex) => {
              const chipX = x + (planetIndex - (slots - 1) / 2) * 7.45;
              const isActive = selectedPlanet === planet.name;
              const relation = showRelations && selectedPlanet ? relationshipTo(selectedPlanet, planet.name) : undefined;
              return (
                <g
                  key={planet.name} className={styles.planetChip}
                  role="button" tabIndex={0} aria-pressed={isActive}
                  aria-label={`Select ${planet.name}, House ${house}, ${sign}${relation && relation !== "self" ? `, natural ${relation}` : ""}`}
                  data-active={isActive}
                  data-lord={showRelations && reading.lord.name === planet.name}
                  data-relation={relation}
                  onClick={() => onSelect(planetFocus(planet.name))}
                  onKeyDown={(event) => selectWithKeyboard(event, () => onSelect(planetFocus(planet.name)))}
                >
                  <title>{planet.name}</title>
                  <rect x={chipX - 3.2} y={y + 1.2} rx="1.2" width="6.4" height="5.3" />
                  <text x={chipX} y={y + 4.96}>{planetLabels[planet.name]}</text>
                </g>
              );
            })}
            {crowded && (
              <text x={x + 7.45} y={y + 4.95} className={styles.clusterLabel} aria-hidden="true">+{occupants.length - 2}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
