"use client";

import { useMemo, useState } from "react";
import { SIGNS } from "@/lib/jyotish";
import {
  SKILL_TRACKS,
  generateDrill,
  type GeneratedDrill,
  type SkillTrackId,
} from "@/lib/academy/drills";
import {
  AcademyChart,
  type AcademyChartStyle,
  type AcademyLens,
  type ChartFocus,
} from "./AcademyChart";
import styles from "./Academy.module.css";

export interface DojoStats {
  streak: number;
  bestStreak: number;
  totalSolved: number;
  byTrack: Partial<Record<SkillTrackId, { attempts: number; correct: number }>>;
}

export const EMPTY_DOJO_STATS: DojoStats = {
  streak: 0,
  bestStreak: 0,
  totalSolved: 0,
  byTrack: {},
};

function isSameFocus(a: ChartFocus, b: ChartFocus): boolean {
  return a.kind === "house"
    ? b.kind === "house" && a.house === b.house
    : b.kind === "planet" && a.planet === b.planet;
}

function findWeakestTrack(stats: DojoStats): SkillTrackId {
  let worst: SkillTrackId = SKILL_TRACKS[0].id;
  let worstScore = Infinity;
  for (const t of SKILL_TRACKS) {
    const rec = stats.byTrack[t.id];
    const attempts = rec?.attempts ?? 0;
    const accuracy = attempts > 0 ? (rec!.correct / attempts) : 0;
    const score = attempts * 0.15 + accuracy;
    if (score < worstScore) {
      worstScore = score;
      worst = t.id;
    }
  }
  return worst;
}

export interface PracticeDojoProps {
  chartStyle: AcademyChartStyle;
  onChartStyleChange: (style: AcademyChartStyle) => void;
  stats: DojoStats;
  onRecordResult: (track: SkillTrackId, correct: boolean) => void;
}

export function PracticeDojo({
  chartStyle,
  onChartStyleChange,
  stats,
  onRecordResult,
}: PracticeDojoProps) {
  const [selectedTrack, setSelectedTrack] = useState<SkillTrackId | "adaptive">("adaptive");
  const [seed, setSeed] = useState(1);

  const weakest = useMemo(() => findWeakestTrack(stats), [stats]);
  const drill = useMemo(
    () => generateDrill(seed, selectedTrack, weakest),
    [seed, selectedTrack, weakest],
  );

  return (
    <div className={styles.dojoContainer}>
      <header className={styles.sectionBanner}>
        <div>
          <span className={styles.kickerBadge}>Procedural Tactical Trainer · Unlimited Charts</span>
          <h2>Practice Dojo: Build Instant Chart Fluency Without Memorization</h2>
          <p className={styles.subtleText}>
            Every drill generates a fresh chart configuration. Click houses or planets directly, or toggle{" "}
            <strong>Derive Visually</strong> anytime to see the geometric law instead of guessing.
          </p>
        </div>
        <div className={styles.streakBox} aria-label="Practice statistics">
          <div>
            <strong>{stats.streak}</strong>
            <span>Streak</span>
          </div>
          <div>
            <strong>{stats.bestStreak}</strong>
            <span>Best</span>
          </div>
          <div>
            <strong>{stats.totalSolved}</strong>
            <span>Mastered</span>
          </div>
        </div>
      </header>

      <div className={styles.trackBar} role="group" aria-label="Choose skill track">
        <button
          type="button"
          className={styles.filterPill}
          aria-pressed={selectedTrack === "adaptive"}
          onClick={() => {
            setSelectedTrack("adaptive");
            setSeed((s) => s + 1);
          }}
        >
          ★ Smart Adaptive Mix
        </button>
        {SKILL_TRACKS.map((t) => {
          const rec = stats.byTrack[t.id];
          const pct = rec && rec.attempts > 0 ? Math.round((rec.correct / rec.attempts) * 100) : null;
          return (
            <button
              key={t.id}
              type="button"
              className={styles.filterPill}
              aria-pressed={selectedTrack === t.id}
              onClick={() => {
                setSelectedTrack(t.id);
                setSeed((s) => s + 1);
              }}
            >
              {t.shortLabel}
              {pct !== null ? ` · ${pct}%` : ""}
            </button>
          );
        })}
      </div>

      <DrillBoard
        key={drill.id}
        drill={drill}
        chartStyle={chartStyle}
        onChartStyleChange={onChartStyleChange}
        onRecordResult={onRecordResult}
        onNext={() => setSeed((s) => s + 1)}
      />
    </div>
  );
}

function DrillBoard({
  drill,
  chartStyle,
  onChartStyleChange,
  onRecordResult,
  onNext,
}: {
  drill: GeneratedDrill;
  chartStyle: AcademyChartStyle;
  onChartStyleChange: (style: AcademyChartStyle) => void;
  onRecordResult: (track: SkillTrackId, correct: boolean) => void;
  onNext: () => void;
}) {
  const [focus, setFocus] = useState<ChartFocus>(drill.initialFocus);
  const [lens, setLens] = useState<AcademyLens>(drill.initialLens);
  const [pickedChart, setPickedChart] = useState(false);
  const [choiceIdx, setChoiceIdx] = useState<number>();
  const [status, setStatus] = useState<"correct" | "retry">();
  const [showProof, setShowProof] = useState(false);
  const [recorded, setRecorded] = useState(false);

  const trackMeta = SKILL_TRACKS.find((t) => t.id === drill.track)!;
  const activeLens = showProof ? drill.derivation.proofLens : lens;
  const activeHighlights = showProof ? drill.derivation.highlightHouses : [];
  const activeStepCounts = showProof && drill.derivation.showStepCounts;

  const checkAnswer = () => {
    const isCorrect =
      drill.answer.kind === "chart"
        ? isSameFocus(focus, drill.answer.target)
        : choiceIdx === drill.answer.correctIndex;

    if (!recorded) {
      onRecordResult(drill.track, isCorrect);
      setRecorded(true);
    }
    setStatus(isCorrect ? "correct" : "retry");
    if (isCorrect) {
      setShowProof(true);
      setFocus(drill.derivation.proofFocus);
    }
  };

  return (
    <div className={styles.workspaceGrid}>
      <section className={styles.chartPanel} aria-labelledby="dojo-chart-heading">
        <div className={styles.chartTopBar}>
          <div>
            <h3 id="dojo-chart-heading">
              {drill.varga} Chart · {SIGNS[drill.chart.ascendantSign]} Lagna
            </h3>
            <p className={styles.subtleText}>Drill #{drill.seed} · {drill.difficulty}</p>
          </div>
          <div className={styles.segmentedGroup} role="group" aria-label="Chart layout style">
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

        <div className={styles.pillRow} role="group" aria-label="Chart inspection layer">
          {(
            [
              ["placements", "Placements"],
              ["graha", "Planet Aspects"],
              ["rashi", "Sign Aspects"],
              ["lordship", "Lordship"],
              ["combined", "Combined"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={styles.lensPill}
              aria-pressed={activeLens === id}
              onClick={() => {
                setShowProof(false);
                setLens(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={styles.chartStageWrap}>
          <AcademyChart
            chart={drill.chart}
            varga={drill.varga}
            chartStyle={chartStyle}
            focus={focus}
            lens={activeLens}
            highlightHouses={activeHighlights}
            showStepCounts={activeStepCounts}
            onSelect={(next) => {
              setFocus(next);
              setPickedChart(true);
              if (status === "retry") setStatus(undefined);
            }}
          />
        </div>

        <p className={styles.zeroMemFooter}>
          <strong>Zero-Memory Key:</strong> {trackMeta.zeroMemoryHint}
        </p>
      </section>

      <section className={styles.lessonSidePanel} aria-labelledby="drill-title">
        <div className={styles.cardHeaderRow}>
          <span className={styles.kickerBadge}>{trackMeta.title}</span>
          <span className={styles.diffBadge}>{drill.difficulty}</span>
        </div>
        <h3 id="drill-title">{drill.title}</h3>
        <p className={styles.promptLead}>{drill.prompt}</p>

        {drill.answer.kind === "chart" ? (
          <div className={styles.selectionReadout}>
            <span>Your chart selection:</span>{" "}
            <strong>
              {pickedChart
                ? focus.kind === "house"
                  ? `House ${focus.house} (${SIGNS[(drill.chart.ascendantSign + focus.house - 1) % 12]})`
                  : `${focus.planet}`
                : "Click a house or planet chip on the chart"}
            </strong>
          </div>
        ) : (
          <fieldset className={styles.choiceFieldset} disabled={status === "correct"}>
            <legend className={styles.visuallyHidden}>Select the derived conclusion</legend>
            {drill.answer.options.map((opt, idx) => (
              <label key={opt} className={styles.choiceRow} data-checked={choiceIdx === idx || undefined}>
                <input
                  type="radio"
                  name={`drill-${drill.id}`}
                  checked={choiceIdx === idx}
                  onChange={() => {
                    setChoiceIdx(idx);
                    if (status === "retry") setStatus(undefined);
                  }}
                />
                <span>{opt}</span>
              </label>
            ))}
          </fieldset>
        )}

        <div role="status" aria-live="polite">
          {status === "retry" && (
            <p className={styles.retryBanner}>
              Not quite yet — click <strong>Derive Visually</strong> below to light up the exact geometric steps on the chart, then try again!
            </p>
          )}
          {status === "correct" && (
            <div className={styles.successBanner}>
              <strong>Spot on!</strong> Notice how the rule derives directly from chart structure without rote memorization.
            </div>
          )}
        </div>

        <div className={styles.actionRow}>
          {status === "correct" ? (
            <button type="button" className={styles.primaryBtn} onClick={onNext}>
              Next Procedural Drill →
            </button>
          ) : (
            <button
              type="button"
              className={styles.primaryBtn}
              disabled={drill.answer.kind === "chart" ? !pickedChart : choiceIdx === undefined}
              onClick={checkAnswer}
            >
              {drill.answer.kind === "chart" ? "Check Chart Selection" : "Verify Answer"}
            </button>
          )}
          <button
            type="button"
            className={styles.secondaryBtn}
            aria-expanded={showProof}
            onClick={() => {
              const next = !showProof;
              setShowProof(next);
              if (next) setFocus(drill.derivation.proofFocus);
            }}
          >
            {showProof ? "Hide Visual Proof" : "Derive Visually"}
          </button>
          <button type="button" className={styles.ghostBtn} onClick={onNext}>
            Skip ↻
          </button>
        </div>

        {showProof && (
          <div className={styles.derivationBox}>
            <h4>{drill.derivation.formulaTitle}</h4>
            <ol>
              {drill.derivation.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        )}
      </section>
    </div>
  );
}
