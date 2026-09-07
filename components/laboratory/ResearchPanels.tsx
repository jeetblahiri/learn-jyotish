"use client";
import { useMemo, useState } from "react";
import {
  entities,
  graphForChart,
  prerequisites,
  searchKnowledge,
} from "@/lib/knowledge/graph";
import { sources } from "@/lib/knowledge/sources";
import { evaluateRules } from "@/lib/knowledge/rules";
import type { JyotishChart } from "@/lib/jyotish";
import Icon from "./Icon";
import styles from "./Laboratory.module.css";
export function ResearchPanel({
  chart,
  query,
  onQuery,
  onExample,
}: {
  chart: JyotishChart;
  query: string;
  onQuery: (q: string) => void;
  onExample: () => void;
}) {
  const [selected, setSelected] = useState("concept:yogakaraka");
  const results = useMemo(() => searchKnowledge(query), [query]);
  const entity = entities.find((e) => e.id === selected)!;
  const edges = useMemo(() => graphForChart(chart), [chart]);
  const related = edges
    .filter((e) => e.from === entity.id || e.to === entity.id)
    .slice(0, 14);
  const required = prerequisites(entity.id);
  return (
    <div className={styles.researchLayout}>
      <section className={styles.researchResults}>
        <label className={styles.searchInput}>
          <Icon name="search" />
          <input
            aria-label="Search concepts and relationships"
            placeholder="Saturn 7th · Moon Rohini · Yogakaraka"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
          />
        </label>
        <p className={styles.finePrint}>
          Structural search across concepts, definitions and aliases.
        </p>
        <div className={styles.searchResults}>
          {results.length ? (
            results.map((e) => (
              <button
                key={e.id}
                aria-pressed={selected === e.id}
                onClick={() => setSelected(e.id)}
              >
                <span>
                  {e.type} · {e.available ? e.status : "Coming soon"}
                </span>
                <strong>{e.label}</strong>
                <p>{e.definition}</p>
              </button>
            ))
          ) : (
            <p>
              No matching concept yet. Try a planet, house, nakṣatra or
              lordship.
            </p>
          )}
        </div>
      </section>
      <article className={styles.researchDetail}>
        <span
          className={styles.badge}
          data-kind={entity.status === "calculated" ? undefined : "rule"}
        >
          {entity.status}
        </span>
        <h2>{entity.label}</h2>
        <p>{entity.definition}</p>
        {entity.id === "concept:yogakaraka" && (
          <button
            className={`${styles.button} ${styles.primary}`}
            onClick={onExample}
          >
            Test Venus for Capricorn Lagna <Icon name="arrow" size={16} />
          </button>
        )}
        {required.length > 0 && (
          <>
            <h3>What this depends on</h3>
            <div className={styles.pills}>
              {required.map((e) => (
                <button
                  key={e.id}
                  className={styles.pill}
                  onClick={() => setSelected(e.id)}
                >
                  {e.label}
                </button>
              ))}
            </div>
          </>
        )}
        <h3>Connected knowledge</h3>
        <div className={styles.edgeList}>
          {related.length ? (
            related.map((edge, i) => {
              const a = entities.find((e) => e.id === edge.from),
                b = entities.find((e) => e.id === edge.to);
              return (
                <button
                  key={i}
                  onClick={() =>
                    setSelected(edge.from === selected ? edge.to : edge.from)
                  }
                >
                  <strong>{a?.label}</strong>
                  <span>{edge.relation.replaceAll("_", " ")} →</span>
                  <strong>{b?.label}</strong>
                </button>
              );
            })
          ) : (
            <p className={styles.finePrint}>
              No further relationships have been curated for this entity.
            </p>
          )}
        </div>
        <div className={styles.sourceNote}>
          <strong>Source status</strong>
          {entity.sourceIds.map((id) => {
            const s = sources.find((s) => s.id === id);
            return (
              <p key={id}>
                {s?.title}: {s?.note}
                {s?.url && (
                  <>
                    {" "}
                    <a href={s.url} target="_blank" rel="noreferrer">
                      Documentation ↗
                    </a>
                  </>
                )}
              </p>
            );
          })}
        </div>
      </article>
    </div>
  );
}
export function TextsPanel() {
  const [filter, setFilter] = useState("");
  return (
    <section className={styles.contentSurface}>
      <p className={styles.sectionIntro}>
        A rule should lead back to a source. A source should lead to an edition
        you can inspect.
      </p>
      <label className={styles.searchInput}>
        <Icon name="search" />
        <input
          aria-label="Filter source repository"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Find a text or documented method…"
        />
      </label>
      <div className={styles.textList}>
        {sources
          .filter((s) => s.title.toLowerCase().includes(filter.toLowerCase()))
          .map((s, i) => (
            <article key={s.id}>
              <span className={styles.textNumber}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <span className={styles.badge} data-kind="rule">
                  {s.status === "awaiting-edition"
                    ? "Coming soon"
                    : s.status === "documented"
                      ? "Documented method"
                      : "Traditional convention"}
                </span>
                <h2>{s.title}</h2>
                <p>{s.note}</p>
                {s.url && (
                  <a href={s.url} target="_blank" rel="noreferrer">
                    Open primary documentation ↗
                  </a>
                )}
              </div>
              <Icon name="texts" size={28} />
            </article>
          ))}
      </div>
      <div className={styles.sourceNote}>
        <strong>No invented verses, translations or citations.</strong>
        <p>
          The repository supports text → chapter → verified verse → translation
          → rule → application. Classical records remain unavailable until their
          edition and exact locations have been checked. A traditional
          convention is never presented as a verified quotation.
        </p>
      </div>
    </section>
  );
}
export function YogaPanel({
  chart,
  onBreak,
}: {
  chart: JyotishChart;
  onBreak: () => void;
}) {
  const evaluations = evaluateRules(chart);
  return (
    <section className={styles.contentSurface}>
      <p className={styles.sectionIntro}>
        Conditions are visible even when they fail. Change the chart to test
        what makes a rule fire.
      </p>
      <div className={styles.ruleList}>
        {evaluations.map(({ rule, conditions, modifiers, fired }) => (
          <article key={rule.id} className={styles.ruleArticle}>
            <header>
              <div>
                <span className={styles.badge} data-kind="rule">
                  Traditional · structural test
                </span>
                <h2>{rule.name}</h2>
              </div>
              <span className={styles.ruleState} data-fired={fired}>
                {fired ? "✓ Candidate detected" : "○ Conditions not met"}
              </span>
            </header>
            <ul className={styles.conditionList}>
              {conditions.map((c, i) => (
                <li key={i} data-pass={c.passed}>
                  <span>{c.passed ? "✓" : "×"}</span>
                  {c.explanation}
                </li>
              ))}
            </ul>
            {modifiers.length > 0 && (
              <details>
                <summary>Inspect strength modifiers</summary>
                {modifiers.map((c, i) => (
                  <p key={i} className={styles.finePrint}>
                    {c.passed ? "Modifier present" : "Modifier absent"}:{" "}
                    {c.explanation}
                  </p>
                ))}
              </details>
            )}
            <p>{rule.interpretation}</p>
            <p className={styles.finePrint}>
              {rule.limits} Cancellation coverage: not complete.
            </p>
          </article>
        ))}
      </div>
      <button
        className={`${styles.button} ${styles.primary}`}
        onClick={onBreak}
      >
        Change a condition in the sandbox →
      </button>
    </section>
  );
}
export function RoadmapPanel() {
  return (
    <section className={styles.contentSurface}>
      <p className={styles.sectionIntro}>
        A living laboratory, built one tested layer at a time.
      </p>
      <div className={styles.roadmapList}>
        {[
          [
            "01",
            "Foundation",
            "Available",
            "Celestial 3D / 2D / data, astronomical inputs, chart manipulation, house ownership, aspects, dignity, dispositors, WHY chains, comparisons and uncertainty sampling.",
          ],
          [
            "02",
            "Learning engine",
            "Foundation available",
            "Guided experiments, the preserved 12-module course, practice, cases and local notebooks. Adaptive reasoning assessment and competency-based recommendations are coming soon.",
          ],
          [
            "03",
            "Advanced Jyotiṣa",
            "Partial",
            "Nakṣatra / pāda, D9 / D10, candidate rules and Vimśottarī timing are available. Other vargas, avasthās, full bala and aṣṭakavarga are coming soon.",
          ],
          [
            "04",
            "Separate traditions",
            "Coming soon",
            "Jaimini, Praśna, Muhūrta and Varṣaphala require their own rule conventions, source sets and regression fixtures. They are not mixed into the Parāśari engine.",
          ],
          [
            "05",
            "Knowledge repository",
            "Foundation available",
            "Typed entities, relationships, prerequisites and structural search. Verified classical editions, authenticated historical cases, and source-by-source disagreement comparison are coming soon.",
          ],
          [
            "06",
            "Socratic AI",
            "Coming soon",
            "A source-grounded tutor, reasoning evaluator and research assistant. Current prompts are authored exercises; no simulated AI or fabricated mastery scores.",
          ],
        ].map(([number, title, status, body]) => (
          <article key={number}>
            <span>{number}</span>
            <div>
              <span
                className={styles.badge}
                data-kind={status === "Coming soon" ? "hypothesis" : "rule"}
              >
                {status}
              </span>
              <h2>{title}</h2>
              <p>{body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
