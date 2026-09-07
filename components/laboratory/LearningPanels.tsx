"use client";
import { useState } from "react";
import { caseStudies, foundationModules } from "@/lib/content";
import { lordOfHouse, SIGNS, type JyotishChart } from "@/lib/jyotish";
import type { SavedExperiment } from "@/lib/laboratory/storage";
import Icon from "./Icon";
import styles from "./Laboratory.module.css";
export function LearnPanel({
  onExperiment,
  onLibrary,
}: {
  onExperiment: (id: string) => void;
  onLibrary: () => void;
}) {
  return (
    <section className={styles.contentSurface}>
      <div className={styles.learningHero}>
        <span className={styles.eyebrow}>LET’S BUILD YOUR FIRST UNIVERSE</span>
        <h2>Begin with a question.</h2>
        <p>
          Observe something. Predict what a change will do. Try it. Explain what
          surprised you.
        </p>
        <div className={styles.learningLoop}>
          {["Observe", "Manipulate", "Hypothesize", "Compare", "Explain"].map(
            (s, i) => (
              <span key={s}>
                <small>0{i + 1}</small>
                {s}
                {i < 4 && <Icon name="arrow" size={14} />}
              </span>
            ),
          )}
        </div>
      </div>
      <div className={styles.experimentList}>
        {[
          [
            "sky",
            "01",
            "Find your bearings",
            "Find the Sun, then the Moon. Switch between 3D and 2D. Notice which relationships survive the change in view.",
            "Astronomy · 3 minutes",
          ],
          [
            "saturn",
            "02",
            "What actually changes?",
            "Move Saturn into the next sign. Before you do, predict whether its house ownership changes. Compare the result with your hypothesis.",
            "Placement & lordship · 5 minutes",
          ],
          [
            "venus",
            "03",
            "Reconstruct a Yogakāraka",
            "Set Capricorn Lagna. Find the fifth and tenth houses. Trace both signs to their ruler, then change the Lagna and test again.",
            "Dependencies & reasoning · 5 minutes",
          ],
          [
            "moon",
            "04",
            "Cross a tiny boundary",
            "Place the Moon in adjacent pādas of Rohini. Follow the longitude into D9 and the first Vimśottarī period.",
            "Nakṣatra & vargas · 5 minutes",
          ],
          [
            "time",
            "05",
            "Question your precision",
            "Give the birth time an uncertainty window. Find which properties remain stable, and which need a more cautious conclusion.",
            "Uncertainty · 4 minutes",
          ],
        ].map(([id, n, title, body, meta]) => (
          <button key={id} onClick={() => onExperiment(id)}>
            <span className={styles.experimentNumber}>{n}</span>
            <div>
              <small>{meta}</small>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
            <Icon name="arrow" />
          </button>
        ))}
      </div>
      <div className={styles.sourceNote}>
        <strong>
          {foundationModules.length} existing foundation modules are preserved.
        </strong>
        <p>
          Use the original course for definitions, worked examples, glossary and
          progress. Return to the instrument to test what you learn.
        </p>
        <button className={styles.button} onClick={onLibrary}>
          Open the foundation library →
        </button>
      </div>
    </section>
  );
}
export function GymPanel({
  chart,
  onExperiment,
  onPractice,
}: {
  chart: JyotishChart;
  onExperiment: () => void;
  onPractice: () => void;
}) {
  const [answer, setAnswer] = useState(""),
    [reasoning, setReasoning] = useState(""),
    [review, setReview] = useState(false);
  const correct = lordOfHouse(chart, 10);
  return (
    <section className={styles.contentSurface}>
      <span className={styles.badge} data-kind="hypothesis">
        Level 2 · calculate and explain
      </span>
      <h2 className={styles.largeHeading}>
        Show the path, not just the answer.
      </h2>
      <p className={styles.sectionIntro}>
        For the current {SIGNS[chart.ascendantSign]} Lagna, find the tenth lord.
        Use the chart, then explain how you know.
      </p>
      <div className={styles.twoColumns}>
        <div className={styles.inputForm}>
          <label>
            Your tenth lord
            <select
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                setReview(false);
              }}
            >
              <option value="">Choose a graha</option>
              {[
                "Sun",
                "Moon",
                "Mercury",
                "Venus",
                "Mars",
                "Jupiter",
                "Saturn",
              ].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Your reasoning
            <textarea
              rows={5}
              value={reasoning}
              onChange={(e) => setReasoning(e.target.value)}
              placeholder="Lagna → tenth-house sign → sign ruler → conclusion. What does this alone not tell you?"
            />
          </label>
          <button
            className={`${styles.button} ${styles.primary}`}
            disabled={!answer || !reasoning.trim()}
            onClick={() => setReview(true)}
          >
            Compare with the reasoning rubric
          </button>
        </div>
        <div>
          <h3 className={styles.serifHeading}>Investigate before you answer</h3>
          <p className={styles.finePrint}>
            The chart is a tool, not a forbidden hint. Test the dependency chain
            in the laboratory.
          </p>
          <button className={styles.button} onClick={onExperiment}>
            Open the chart instrument →
          </button>
          {review && (
            <div className={styles.rubric} role="status">
              <strong>
                {answer === correct
                  ? "Your calculation is correct."
                  : "Revisit the sign ownership."}
              </strong>
              <ol>
                <li>Lagna: {SIGNS[chart.ascendantSign]}.</li>
                <li>
                  Count ten houses inclusively:{" "}
                  {SIGNS[(chart.ascendantSign + 9) % 12]}.
                </li>
                <li>Its lord is {correct}.</li>
                <li>
                  Lordship is a traditional structural mapping, not a career
                  prediction.
                </li>
              </ol>
              <p>
                Your written explanation is for self-review against these steps.
                It has not been scored by an AI.
              </p>
            </div>
          )}
        </div>
      </div>
      <div className={styles.sourceNote}>
        <strong>A growing prediction gym</strong>
        <p>
          The original exercises cover identification, evidence, synthesis,
          timing, contradictions and overclaiming. Adaptive grading across ten
          levels and evaluation of free-form reasoning are coming soon.
        </p>
        <button className={styles.button} onClick={onPractice}>
          Open all existing exercises →
        </button>
      </div>
    </section>
  );
}
export function CasesPanel({ onLegacy }: { onLegacy: () => void }) {
  const [index, setIndex] = useState(0),
    [hypothesis, setHypothesis] = useState(""),
    [revealed, setRevealed] = useState(false);
  const c = caseStudies[index];
  return (
    <section className={styles.contentSurface}>
      <p className={styles.sectionIntro}>
        Investigate a teaching case. Record a hypothesis before revealing the
        model synthesis.
      </p>
      <div className={styles.caseTabs}>
        {caseStudies.map((c, i) => (
          <button
            key={c.id}
            aria-pressed={i === index}
            onClick={() => {
              setIndex(i);
              setRevealed(false);
              setHypothesis("");
            }}
          >
            {String(i + 1).padStart(2, "0")} · {c.title}
          </button>
        ))}
      </div>
      <div className={styles.twoColumns}>
        <article className={styles.caseContent}>
          <span className={styles.badge} data-kind="hypothesis">
            Illustrative case · {c.level}
          </span>
          <h2>{c.title}</h2>
          <p>{c.context}</p>
          <h3>Given mechanisms</h3>
          <ul>
            {c.placements.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <h3>Questions to investigate</h3>
          <ol>
            {c.prompts.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
          <p className={styles.finePrint}>
            This is an authored teaching vignette, not an authenticated natal
            chart or a documented historical outcome.
          </p>
        </article>
        <article>
          <label className={styles.controlField}>
            Your hypothesis
            <textarea
              rows={6}
              value={hypothesis}
              onChange={(e) => setHypothesis(e.target.value)}
              placeholder="State the mechanism, a plausible expression, an alternative, and what evidence is missing."
            />
          </label>
          <button
            className={`${styles.button} ${styles.primary}`}
            style={{ marginTop: 16 }}
            disabled={!hypothesis.trim()}
            onClick={() => setRevealed(true)}
          >
            {revealed
              ? "Model synthesis revealed"
              : "Reveal the model synthesis"}
          </button>
          {revealed && (
            <div className={styles.rubric}>
              <span className={styles.badge} data-kind="hypothesis">
                Authored interpretation
              </span>
              <p>{c.modelSynthesis}</p>
              {c.evidence.map((e, i) => (
                <p className={styles.finePrint} key={i}>
                  <strong>{e.direction}: </strong>
                  {e.statement}
                </p>
              ))}
              <p className={styles.finePrint}>{c.timingCaution}</p>
            </div>
          )}
        </article>
      </div>
      <div className={styles.sourceNote}>
        <button className={styles.button} onClick={onLegacy}>
          Open the original case workspace →
        </button>
        <p>
          Verified birth data, full charts and documented events are a later
          phase. No fictional events are presented as actual outcomes.
        </p>
      </div>
    </section>
  );
}
export function NotebookPanel({
  experiments,
  onLoad,
  onRemove,
  onExport,
  onImport,
  onLegacy,
}: {
  experiments: SavedExperiment[];
  onLoad: (e: SavedExperiment) => void;
  onRemove: (id: string) => void;
  onExport: () => void;
  onImport: (text: string) => void;
  onLegacy: () => void;
}) {
  return (
    <section className={styles.contentSurface}>
      <div className={styles.panelHeading}>
        <div>
          <span className={styles.badge}>Device-local notebook</span>
          <h2>Keep the questions worth returning to.</h2>
          <p>
            Saved charts, altered variables and your hypotheses travel together.
          </p>
        </div>
        <div className={styles.headActions}>
          <button
            className={styles.button}
            disabled={!experiments.length}
            onClick={onExport}
          >
            Export JSON
          </button>
          <label className={`${styles.button} ${styles.fileButton}`}>
            Import JSON
            <input
              type="file"
              accept="application/json,.json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImport(await file.text());
                  e.target.value = "";
                }
              }}
            />
          </label>
        </div>
      </div>
      {experiments.length ? (
        <div className={styles.notebookEntries}>
          {experiments.map((e) => (
            <article key={e.id}>
              <div>
                <small>
                  {new Date(e.createdAt).toLocaleDateString("en-GB")} ·{" "}
                  {e.input.place}
                </small>
                <h3>{e.title}</h3>
                <p>{e.hypothesis || "No hypothesis recorded."}</p>
                <span className={styles.finePrint}>
                  {e.selected} selected ·{" "}
                  {Object.keys(e.overrides.planets).length} planetary overrides
                  {e.overrides.ascendantLongitude !== undefined
                    ? " · Lagna changed"
                    : ""}
                </span>
              </div>
              <div className={styles.headActions}>
                <button className={styles.button} onClick={() => onLoad(e)}>
                  Resume experiment ↗
                </button>
                <button
                  className={styles.quietButton}
                  onClick={() => onRemove(e.id)}
                  aria-label={`Remove ${e.title}`}
                >
                  <Icon name="close" size={17} />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className={styles.emptyNotebook}>
          <Icon name="note" size={42} />
          <h3>Your first question belongs here.</h3>
          <p>
            In the laboratory, write a hypothesis and choose “Save experiment”.
            The original chart and all your changes are saved with it.
          </p>
        </div>
      )}
      <div className={styles.sourceNote}>
        <strong>Private to this browser</strong>
        <p>
          Clearing site data removes local work. Export a copy for backup or
          transfer. The existing notebook, saved charts, settings and course
          progress remain available.
        </p>
        <button className={styles.button} onClick={onLegacy}>
          Open existing notes & chart archive →
        </button>
      </div>
    </section>
  );
}
