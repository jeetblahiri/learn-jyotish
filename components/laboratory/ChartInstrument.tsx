"use client";
import {
  aspectsFrom,
  SIGNS,
  vargaSign,
  type JyotishChart,
  type PlanetName,
  type VargaId,
} from "@/lib/jyotish";
import { NorthIndianChart } from "@/components/jyotish/NorthIndianChart";
import CelestialScene, { PLANET_COLORS } from "./CelestialScene";
import styles from "./Laboratory.module.css";
export type ChartStyle = "north" | "south" | "circular" | "spatial" | "data";
export function ChartData({
  chart,
  selected,
  onSelect,
}: {
  chart: JyotishChart;
  selected: PlanetName;
  onSelect: (p: PlanetName) => void;
}) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.dataTable}>
        <caption>
          Sidereal chart · {SIGNS[chart.ascendantSign]} Lagna ·{" "}
          {chart.warnings.some((w) => w.code === "synthetic-experiment")
            ? "hypothetical scenario"
            : "astronomical model"}
        </caption>
        <thead>
          <tr>
            <th scope="col">Graha</th>
            <th scope="col">Longitude</th>
            <th scope="col">Rāśi</th>
            <th scope="col">House</th>
            <th scope="col">Nakṣatra / pāda</th>
            <th scope="col">D9</th>
            <th scope="col">Motion</th>
          </tr>
        </thead>
        <tbody>
          {chart.positions.map((p) => (
            <tr key={p.name} data-selected={selected === p.name}>
              <th scope="row">
                <button
                  onClick={() => onSelect(p.name)}
                  aria-pressed={selected === p.name}
                >
                  <i style={{ background: PLANET_COLORS[p.name] }} />
                  {p.name}
                </button>
              </th>
              <td>{p.longitude.toFixed(4)}°</td>
              <td>{SIGNS[p.sign]}</td>
              <td>H{p.house}</td>
              <td>
                {p.nakshatra.name} · {p.nakshatra.pada}
              </td>
              <td>{SIGNS[p.vargas.D9]}</td>
              <td>{p.retrograde ? "℞ Retrograde" : "Direct"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default function ChartInstrument({
  chart,
  selected,
  onSelect,
  style,
  varga = "D1",
  showAspects = true,
  onMove,
  onHouseSelect,
  compact = false,
}: {
  chart: JyotishChart;
  selected: PlanetName;
  onSelect: (p: PlanetName) => void;
  style: ChartStyle;
  varga?: VargaId;
  showAspects?: boolean;
  onMove?: (p: PlanetName, longitude: number) => void;
  onHouseSelect?: (house: number) => void;
  compact?: boolean;
}) {
  const asc =
    varga === "D1"
      ? chart.ascendantSign
      : vargaSign(chart.ascendantLongitude, varga);
  const positions = chart.positions.map((p) => ({
    ...p,
    sign: p.vargas[varga],
    house: ((p.vargas[varga] - asc + 12) % 12) + 1,
  }));
  const p = positions.find((p) => p.name === selected)!;
  const aspects = varga === "D1" && showAspects ? aspectsFrom(p, chart) : [];
  if (style === "data")
    return <ChartData chart={chart} selected={selected} onSelect={onSelect} />;
  if (style === "circular" || style === "spatial")
    return (
      <CelestialScene
        chart={chart}
        selected={selected}
        onSelect={onSelect}
        mode={style === "circular" ? "2d" : "3d"}
        layers={{ zodiac: true, nakshatras: false, grid: style === "spatial" }}
        showAspects={showAspects}
        onMove={onMove}
      />
    );
  if (style === "north")
    return (
      <div
        className={`${styles.northChart} ${compact ? styles.compactChart : ""}`}
      >
        <NorthIndianChart
          title={`${varga} · North Indian chart`}
          ascendantSign={asc}
          planets={positions.map((p) => ({
            ...p,
            id: p.name,
            shortLabel: p.name.slice(0, 2),
          }))}
          selectedPlanetId={selected}
          selectedHouse={p.house}
          onPlanetSelect={(p) => onSelect(p.name as PlanetName)}
          onHouseSelect={(house) => {
            if (onHouseSelect) onHouseSelect(house);
            else {
              const p = positions.find((p) => p.house === house);
              if (p) onSelect(p.name);
            }
          }}
          onSignSelect={(_, house) => {
            if (onHouseSelect) onHouseSelect(house);
            else {
              const p = positions.find((p) => p.house === house);
              if (p) onSelect(p.name);
            }
          }}
          aspects={aspects.map((a) => ({
            fromHouse: p.house,
            toHouse: a.targetHouse,
            label: `${selected}'s ${a.count}th aspect → H${a.targetHouse}`,
          }))}
          showTransits={false}
        />
      </div>
    );
  const signGrid = [11, 0, 1, 2, 10, -1, -1, 3, 9, -1, -1, 4, 8, 7, 6, 5];
  return (
    <div
      className={styles.southChart}
      role="group"
      aria-label={`${varga} South Indian chart. Signs remain fixed, beginning with Aries in the second top cell.`}
    >
      {signGrid.map((sign, i) =>
        sign < 0 ? null : (
          <section
            key={i}
            style={{ gridColumn: (i % 4) + 1, gridRow: Math.floor(i / 4) + 1 }}
            data-active={p.sign === sign}
            data-aspected={aspects.some(
              (a) => (asc + a.targetHouse - 1) % 12 === sign,
            )}
          >
            <span>
              {onHouseSelect ? (
                <button
                  className={styles.houseSelect}
                  onClick={() => onHouseSelect(((sign - asc + 12) % 12) + 1)}
                  aria-label={`Inspect house ${((sign - asc + 12) % 12) + 1}, ${SIGNS[sign]}`}
                >
                  {SIGNS[sign]} <small>H{((sign - asc + 12) % 12) + 1}</small>
                </button>
              ) : (
                <>
                  {SIGNS[sign]} <small>H{((sign - asc + 12) % 12) + 1}</small>
                </>
              )}
            </span>
            {sign === asc && <b className={styles.ascLabel}>ASC</b>}
            {positions
              .filter((p) => p.sign === sign)
              .map((p) => (
                <button
                  key={p.name}
                  aria-pressed={p.name === selected}
                  onClick={() => onSelect(p.name)}
                  style={{ color: PLANET_COLORS[p.name] }}
                >
                  {p.name.slice(0, 2)}
                  {p.retrograde ? " ℞" : ""}
                </button>
              ))}
          </section>
        ),
      )}
      <div className={styles.southCenter}>
        <span className={styles.eyebrow}>{varga}</span>
        <strong>{SIGNS[asc]}</strong>
        <small>Lagna · signs fixed</small>
      </div>
    </div>
  );
}
