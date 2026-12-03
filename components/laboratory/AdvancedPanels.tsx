"use client";
import { useMemo, useState } from "react";
import {
  NAKSHATRAS,
  SIGNS,
  SUPPORTED_VARGAS,
  VARGA_METADATA,
  VIMSHOTTARI_SEQUENCE,
  VIMSHOTTARI_YEARS,
  vargaSign,
  vimshottariTimeline,
  type JyotishChart,
  type PlanetName,
  type VargaId,
} from "@/lib/jyotish";
import { sampleTimeUncertainty } from "@/lib/laboratory/experiment";
import { nakshatraProfiles } from "@/lib/content";
import ChartInstrument from "./ChartInstrument";
import styles from "./Laboratory.module.css";
export function UncertaintyPanel({
  base,
  selected,
  onSelect,
}: {
  base: JyotishChart;
  selected: PlanetName;
  onSelect: (p: PlanetName) => void;
}) {
  const [minutes, setMinutes] = useState(2),
    [index, setIndex] = useState(10);
  const result = useMemo(
    () => sampleTimeUncertainty(base, minutes),
    [base, minutes],
  );
  const sample = result.samples[index];
  const unstable = result.properties.filter((p) => !p.stable);
  return (
    <section className={styles.contentSurface}>
      <div className={styles.panelHeading}>
        <div>
          <span className={styles.badge}>Sampled calculations</span>
          <h2>How much does two minutes matter?</h2>
          <p>
            A conclusion cannot be more precise than the data that produced it.
          </p>
        </div>
        <label className={styles.controlField}>
          Time uncertainty: ±{minutes} minutes
          <input
            aria-label="Birth-time uncertainty in minutes"
            type="range"
            min="0"
            max="60"
            step=".5"
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          />
        </label>
      </div>
      <div className={styles.uncertaintyBand}>
        {result.samples.map((s, i) => (
          <button
            key={i}
            aria-pressed={index === i}
            aria-label={`Inspect sample ${s.offsetMinutes.toFixed(2)} minutes from birth, ${SIGNS[s.chart.ascendantSign]} Lagna`}
            onClick={() => setIndex(i)}
            style={{
              background: `hsl(${170 + s.chart.ascendantSign * 12} 23% ${index === i ? 40 : 22}%)`,
            }}
          >
            <i />
            <span>
              {i % 5 === 0
                ? `${s.offsetMinutes > 0 ? "+" : ""}${s.offsetMinutes.toFixed(1)}m`
                : ""}
            </span>
          </button>
        ))}
      </div>
      <p className={styles.finePrint}>
        21 equally spaced time samples · frequencies are not probabilities.
        Small intervals between samples may contain further transitions. This
        tests the astronomical starting chart, without hypothetical edits.
      </p>
      <div className={styles.twoColumns}>
        <div>
          <h3 className={styles.serifHeading}>
            {sample.chart.date.toISOString().replace("T", " · ").slice(0, 22)}{" "}
            UTC
          </h3>
          <ChartInstrument
            compact
            chart={sample.chart}
            selected={selected}
            onSelect={onSelect}
            style="north"
          />
        </div>
        <div>
          <div className={styles.statLine}>
            <strong>{result.properties.length - unstable.length}</strong>
            <span>properties stable across samples</span>
            <strong>{unstable.length}</strong>
            <span>properties change</span>
          </div>
          <h3 className={styles.serifHeading}>Sensitive properties</h3>
          {unstable.length ? (
            unstable.map((p) => (
              <div className={styles.factRow} key={p.id}>
                <span>{p.label}</span>
                <strong>{p.values.join(" ↔ ")}</strong>
              </div>
            ))
          ) : (
            <p className={styles.finePrint}>
              The sampled sign, house, nakṣatra/pāda and varga properties are
              stable in this interval. This does not make birth data exact.
            </p>
          )}
          <details className={styles.details}>
            <summary>
              Inspect all {result.properties.length} sampled properties
            </summary>
            {result.properties.map((p) => (
              <div className={styles.factRow} key={p.id}>
                <span>
                  {p.stable ? "✓" : "↔"} {p.label}
                </span>
                <strong>{p.values.join(" / ")}</strong>
              </div>
            ))}
          </details>
          <div className={styles.sourceNote}>
            <strong>First mahādaśā end · sampled range</strong>
            <p>
              {result.dashaEndRange[0].toISOString().slice(0, 16)} UTC
              <br />
              to {result.dashaEndRange[1].toISOString().slice(0, 16)} UTC
            </p>
            <p>
              Computed using a 365.2425-day year. D60 and other unsupported
              vargas are coming soon.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
export function NakshatraPanel({
  chart,
  onPlaceMoon,
}: {
  chart: JyotishChart;
  onPlaceMoon: (longitude: number) => void;
}) {
  const moon = chart.positions.find((p) => p.name === "Moon")!;
  const [index, setIndex] = useState(moon.nakshatra.index);
  const profile = nakshatraProfiles[index],
    lord = VIMSHOTTARI_SEQUENCE[index % 9];
  const timing = vimshottariTimeline(chart, 1)[0];
  return (
    <section className={styles.contentSurface}>
      <p className={styles.sectionIntro}>
        Twenty-seven equal windows onto the zodiac. Four pādas in each. One
        continuous longitude.
      </p>
      <div
        className={styles.nakshatraBelt}
        role="group"
        aria-label="27 nakshatra belt"
      >
        {NAKSHATRAS.map((name, i) => (
          <button
            key={name}
            onClick={() => setIndex(i)}
            aria-pressed={index === i}
            data-moon={moon.nakshatra.index === i}
          >
            <span>
              {String(i + 1).padStart(2, "0")}
              {moon.nakshatra.index === i ? " · MOON" : ""}
            </span>
            <strong>{name}</strong>
            <small>{((i * 360) / 27).toFixed(2)}°</small>
          </button>
        ))}
      </div>
      <div className={styles.twoColumns}>
        <article className={styles.nakDetail}>
          <span className={styles.badge} data-kind="rule">
            Traditional profile · unverified edition
          </span>
          <h2>{NAKSHATRAS[index]}</h2>
          <p>{profile.span}</p>
          <div className={styles.factRow}>
            <span>Vimśottarī lord</span>
            <strong>
              {lord} · {VIMSHOTTARI_YEARS[lord]} years
            </strong>
          </div>
          <div className={styles.factRow}>
            <span>Deity</span>
            <strong>{profile.deity}</strong>
          </div>
          <div className={styles.factRow}>
            <span>Symbol</span>
            <strong>{profile.symbol}</strong>
          </div>
          <div className={styles.factRow}>
            <span>Śakti / motif</span>
            <strong>{profile.shakti}</strong>
          </div>
          <p className={styles.finePrint}>
            Deity, symbol and śakti labels are inherited traditional teaching
            material. Psychological wording is modern pedagogy. Edition-level
            references and additional attributes are coming soon.
          </p>
        </article>
        <article>
          <h3 className={styles.serifHeading}>
            Place the Moon. Follow the consequence.
          </h3>
          <div className={styles.padaGrid}>
            {[0, 1, 2, 3].map((pada) => {
              const longitude = (index * 360) / 27 + ((pada + 0.5) * 360) / 108;
              return (
                <button key={pada} onClick={() => onPlaceMoon(longitude)}>
                  <span>PĀDA {pada + 1}</span>
                  <strong>{SIGNS[vargaSign(longitude, "D9")]}</strong>
                  <small>{longitude.toFixed(4)}° · D9</small>
                  <b>Place Moon here ↗</b>
                </button>
              );
            })}
          </div>
          <p className={styles.finePrint}>
            Places the Moon at a pāda’s midpoint as a hypothetical input.
          </p>
          <div className={styles.sourceNote}>
            <strong>Current Moon experiment</strong>
            <p>
              {moon.nakshatra.name}, pāda {moon.nakshatra.pada} → D1{" "}
              {SIGNS[moon.sign]} → D9 {SIGNS[moon.vargas.D9]}
            </p>
            <p>
              Birth mahādaśā: {timing.lord}. Remaining until{" "}
              {timing.end.toISOString().slice(0, 10)}.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
export function VargaPanel({
  chart,
  selected,
  onSelect,
  onMove,
}: {
  chart: JyotishChart;
  selected: PlanetName;
  onSelect: (p: PlanetName) => void;
  onMove: (p: PlanetName, longitude: number) => void;
}) {
  const [varga, setVarga] = useState<VargaId>("D9");
  const p = chart.positions.find((p) => p.name === selected)!;
  const divisions = VARGA_METADATA[varga].divisions;
  const width = 30 / divisions;
  const division = Math.min(divisions - 1, Math.floor(p.degree / width + 1e-12));
  return (
    <section className={styles.contentSurface}>
      <div className={styles.panelHeading}>
        <div>
          <span className={styles.badge} data-kind="rule">
            A mathematical zoom lens
          </span>
          <h2>One longitude. Different resolutions.</h2>
        </div>
        <div className={styles.segmented}>
          {SUPPORTED_VARGAS.map((v) => (
            <button
              key={v}
              aria-pressed={v === varga}
              onClick={() => setVarga(v)}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      <label className={styles.controlField}>
        Selected graha
        <select
          value={selected}
          onChange={(e) => onSelect(e.target.value as PlanetName)}
        >
          {chart.positions.map((p) => (
            <option key={p.name}>{p.name}</option>
          ))}
        </select>
      </label>
      <div className={styles.vargaLens}>
        {Array.from({ length: divisions }, (_, i) => {
          const longitude = p.sign * 30 + (i + 0.5) * width;
          return (
            <button
              key={i}
              aria-pressed={division === i}
              onClick={() => onMove(selected, longitude)}
            >
              <small>{(i * width).toFixed(2)}°</small>
              <strong>{SIGNS[vargaSign(longitude, varga)].slice(0, 3)}</strong>
              <span>{i + 1}</span>
            </button>
          );
        })}
      </div>
      <p className={styles.finePrint}>
        Each segment is {width.toFixed(4)}°. Select a segment to move the planet
        to its midpoint.{" "}
        {varga === "D9"
          ? "Movable signs begin with themselves; fixed signs from the ninth; dual signs from the fifth."
          : varga === "D10"
            ? "Odd zodiac signs start from themselves, even signs from the ninth."
            : "D1 preserves the original sign."}
      </p>
      <div className={styles.twoColumns}>
        <div>
          <p className={styles.panelCaption}>
            D1 · {selected} at {p.degree.toFixed(4)}° {SIGNS[p.sign]}
          </p>
          <ChartInstrument
            compact
            chart={chart}
            selected={selected}
            onSelect={onSelect}
            style="north"
          />
        </div>
        <div>
          <p className={styles.panelCaption}>
            {varga} · {SIGNS[p.vargas[varga]]} · division {division + 1}
          </p>
          <ChartInstrument
            compact
            chart={chart}
            selected={selected}
            onSelect={onSelect}
            style="north"
            varga={varga}
          />
        </div>
      </div>
      <div className={styles.sourceNote}>
        <strong>Traditional significance is a separate layer</strong>
        <p>
          D9 is used in traditional discussions of dharma and partnership; D10
          for professional activity. These are interpretive conventions, not
          astronomical measurements. The mapping is inspectable above;
          edition-level citations remain unverified.
        </p>
        <p>
          Coming soon: D2, D3, D4, D7, D12, D16, D20, D24, D27, D30, D40, D45
          and D60. Their distinct construction rules will be added with tests,
          not approximated by multiplying longitude.
        </p>
      </div>
    </section>
  );
}
