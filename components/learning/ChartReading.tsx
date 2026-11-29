import {
  AYANAMSHA_METADATA,
  dignityOf,
  housesRuled,
  HOUSE_TOPICS,
  SIGN_MODALITIES,
  signForHouse,
  SIGNS,
  type JyotishChart,
} from "@/lib/jyotish";
import {
  houseFocus,
  isClassicalPlanet,
  ordinal,
  planetFocus,
  planets,
  relationshipTo,
  signAspectSource,
  type AspectDirection,
  type ChartFocus,
  type ChartReading as Reading,
  type Lens,
} from "@/lib/content/chart-learning";
import { grahaById, signById } from "@/lib/content/profiles";
import Icon from "@/components/laboratory/Icon";
import styles from "./LearningLab.module.css";

const dignityLabels = {
  exalted: "Exalted",
  debilitated: "Debilitated",
  moolatrikona: "Mūlatrikoṇa",
  "own-sign": "Own sign",
  "friend-sign": "Friend’s sign",
  "enemy-sign": "Enemy’s sign",
  "neutral-sign": "Neutral sign",
  "tradition-dependent": "Varies by tradition",
};

export function ChartReading({
  reading, chart, lens, direction, onSelect, onDirection,
}: {
  reading: Reading;
  chart: JyotishChart;
  lens: Lens;
  direction: AspectDirection;
  onSelect: (focus: ChartFocus) => void;
  onDirection: (direction: AspectDirection) => void;
}) {
  const { house, sign, lord, occupants, planet, incoming, outgoing, signAspects } = reading;
  const signName = SIGNS[sign];
  const graha = planet && grahaById[planet.name.toLowerCase()];
  const inRelationshipMode = lens === "relationships" || lens === "combined";
  const showOutgoing = planet && direction === "from";
  const host = planet && relationshipTo(planet.name, lord.name);
  const signSanskrit = signById[signName.toLowerCase()].sanskrit;
  const owns = planet && isClassicalPlanet(planet.name) ? housesRuled(chart, planet.name) : [];

  return (
    <section className={`${styles.card} ${styles.reading}`} aria-labelledby="reading-heading">
      <div className={styles.cardKicker}><Icon name={planet ? "orbit" : "chart"} size={15} /> {planet ? "Selected planet" : "Selected house"}</div>
      <div aria-live="polite">
        <h2 id="reading-heading">{planet ? planet.name : `House ${house}`}</h2>
        <p className={styles.placement}>{planet ? `${signName} · House ${house}` : `${signName} · ${signSanskrit}`}</p>
      </div>
      <p className={styles.topics}>{graha ? graha.role : HOUSE_TOPICS[house - 1]}</p>

      <dl className={styles.facts}>
        {planet && lens === "placements" && (
          <div><dt>Position in sign</dt><dd>{Number(planet.degree.toFixed(1))}°{planet.retrograde ? " · Retrograde" : ""}</dd></div>
        )}
        <div><dt>{planet ? "Sign lord" : "House lord"}</dt><dd>
          <button type="button" className={styles.textButton} onClick={() => onSelect(planetFocus(lord.name))}>
            {lord.name} · H{lord.house}
          </button>
        </dd></div>
        {!planet && (
          <div><dt>Occupants</dt><dd>{occupants.length ? occupants.map((occupant) => (
            <button type="button" key={occupant.name} className={styles.textButton} onClick={() => onSelect(planetFocus(occupant.name))}>{occupant.name}</button>
          )) : "None"}</dd></div>
        )}
        {planet && inRelationshipMode && (
          <>
            <div><dt>Host relationship</dt><dd data-relation={host}>{host === "self" ? "Own sign" : host ? `Natural ${host}` : "Varies by tradition"}</dd></div>
            <div><dt>Dignity</dt><dd>{dignityLabels[dignityOf(planet).label]}</dd></div>
            {owns.length > 0 && <div><dt>Rules</dt><dd>{owns.map((ownedHouse) => (
              <button type="button" key={ownedHouse} className={styles.textButton} onClick={() => onSelect(houseFocus(ownedHouse))}>H{ownedHouse}</button>
            ))}</dd></div>}
          </>
        )}
      </dl>

      {(lens === "graha" || lens === "combined") && (
        <div className={styles.readingSection}>
          <h3><span className={styles.lineKey} data-line="graha" /> Planet aspects</h3>
          {planet && (
            <div className={styles.direction} role="group" aria-label="Planet aspect direction">
              <button type="button" aria-pressed={direction === "from"} onClick={() => onDirection("from")}>From {planet.name}</button>
              <button type="button" aria-pressed={direction === "to"} onClick={() => onDirection("to")}>To {planet.name}</button>
            </div>
          )}
          <ul className={styles.connectionList}>
            {showOutgoing ? outgoing.map((aspect) => (
              <li key={aspect.count}>
                <button type="button" className={styles.textButton} onClick={() => onSelect(houseFocus(aspect.targetHouse))}>
                  H{aspect.targetHouse} · {SIGNS[signForHouse(chart.ascendantSign, aspect.targetHouse)]}
                </button>
                <span>{ordinal(aspect.count)} aspect{aspect.targetPlanets.length > 0 && ` · ${aspect.targetPlanets.join(", ")}`}</span>
              </li>
            )) : incoming.map((aspect) => (
              <li key={aspect.source}>
                <button type="button" className={styles.textButton} onClick={() => onSelect(planetFocus(aspect.source))}>{aspect.source} · H{aspect.house}</button>
                <span>{ordinal(aspect.count)} aspect</span>
              </li>
            ))}
          </ul>
          {showOutgoing && !outgoing.length && <p>Rahu and Ketu’s planet-aspect rules vary by lineage. This layer uses the seven classical planets as sources.</p>}
          {!showOutgoing && !incoming.length && <p>No incoming planet aspects in this model.</p>}
        </div>
      )}

      {(lens === "rashi" || lens === "combined") && (
        <div className={styles.readingSection}>
          <h3><span className={styles.lineKey} data-line="rashi" /> Sign aspects</h3>
          <p>{signName} is a {SIGN_MODALITIES[sign % 3]} sign. These links run both ways and include the planets in each sign.</p>
          <ul className={styles.connectionList}>
            {signAspects.map((target) => (
              <li key={target.sign}>
                <button type="button" className={styles.textButton} onClick={() => onSelect(houseFocus(target.house))}>{SIGNS[target.sign]} · H{target.house}</button>
                <span>{target.occupants.map((occupant) => occupant.name).join(", ") || "Empty"}</span>
              </li>
            ))}
          </ul>
          {lens === "rashi" && <a className={styles.source} href={signAspectSource} target="_blank" rel="noreferrer">Source · Bṛhat Parāśara Horā Śāstra, ch. 8</a>}
        </div>
      )}

      {inRelationshipMode && planet && isClassicalPlanet(planet.name) && (
        <div className={styles.readingSection}>
          <h3>How {planet.name} regards each planet</h3>
          <dl className={styles.relationList}>
            {(["friend", "enemy", "neutral"] as const).map((relation) => {
              const matching = planets.filter((other) => relationshipTo(planet.name, other) === relation);
              return <div key={relation} data-relation={relation}>
                <dt>{relation === "neutral" ? "Neutral" : `${relation[0].toUpperCase()}${relation.slice(1)}s`}</dt>
                <dd>{matching.length ? matching.map((other) => (
                  <button type="button" key={other} className={styles.textButton} onClick={() => onSelect(planetFocus(other))}>{other}</button>
                )) : "None"}</dd>
              </div>;
            })}
          </dl>
        </div>
      )}
      {lens === "relationships" && !planet && <p className={styles.readingHint}>Select a planet to see its friends, enemies and neutral planets.</p>}
      {lens === "relationships" && planet && !isClassicalPlanet(planet.name) && <p className={styles.readingHint}>Natural friendship groups here cover the seven classical planets.</p>}
    </section>
  );
}

export function ChartMethod({ custom, chart }: { custom: boolean; chart: JyotishChart }) {
  return custom ? (
    <details className={styles.method}>
      <summary>Calculation details</summary>
      <p>Sidereal zodiac · Whole-sign houses · {AYANAMSHA_METADATA[chart.settings.ayanamsha].label} approximation · Mean nodes.</p>
      {chart.warnings.filter((warning) => warning.code !== "approximate-ayanamsha").map((warning) => <p key={warning.code}>{warning.message}</p>)}
    </details>
  ) : <span>Illustrative chart</span>;
}
