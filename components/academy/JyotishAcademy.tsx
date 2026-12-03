"use client";

import { useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import Icon from "@/components/laboratory/Icon";
import {
  HOUSE_TOPICS,
  SIGNS,
  SUPPORTED_VARGAS,
  VARGA_METADATA,
  aspectsFrom,
  dignityOf,
  housesRuled,
  lordOfHouse,
  signAspectsFrom,
  signForHouse,
  type JyotishChart,
  type VargaId,
} from "@/lib/jyotish";
import {
  MASTERY_MODULES,
  TEACHING_CHARTS,
  buildTeachingChart,
  type CurriculumCheckpoint,
  type MasteryModule,
} from "@/lib/academy/curriculum";
import type { SkillTrackId } from "@/lib/academy/drills";
import {
  AcademyChart,
  type AcademyChartStyle,
  type AcademyLens,
  type AspectDirection,
  type ChartFocus,
  isClassical,
  planetFocus,
} from "./AcademyChart";
import { ChartVargaStudio } from "./ChartVargaStudio";
import { IntuitionWidget } from "./IntuitionWidgets";
import { EMPTY_DOJO_STATS, PracticeDojo, type DojoStats } from "./PracticeDojo";
import { VisualCodex } from "./VisualCodex";
import styles from "./Academy.module.css";

type WorkspaceTab = "path" | "dojo" | "studio" | "codex";

interface SavedAcademyState {
  completedCheckpoints: string[];
  dojo: DojoStats;
}

const STORAGE_KEY = "drishti-unified-academy-v1";
let memoryFallback: string | undefined;

function readRawSnapshot(): string {
  if (memoryFallback !== undefined) return memoryFallback;
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function subscribeAcademy(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(STORAGE_KEY, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(STORAGE_KEY, listener);
  };
}

function parseAcademyState(raw: string): SavedAcademyState {
  if (!raw) return { completedCheckpoints: [], dojo: EMPTY_DOJO_STATS };
  try {
    const parsed = JSON.parse(raw) as Partial<SavedAcademyState>;
    return {
      completedCheckpoints: Array.isArray(parsed.completedCheckpoints)
        ? parsed.completedCheckpoints.filter((x): x is string => typeof x === "string")
        : [],
      dojo: parsed.dojo && typeof parsed.dojo === "object"
        ? {
            streak: Number(parsed.dojo.streak) || 0,
            bestStreak: Number(parsed.dojo.bestStreak) || 0,
            totalSolved: Number(parsed.dojo.totalSolved) || 0,
            byTrack: parsed.dojo.byTrack ?? {},
          }
        : EMPTY_DOJO_STATS,
    };
  } catch {
    return { completedCheckpoints: [], dojo: EMPTY_DOJO_STATS };
  }
}

function saveAcademyState(next: SavedAcademyState) {
  const serialized = JSON.stringify(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
    memoryFallback = undefined;
  } catch {
    memoryFallback = serialized;
  }
  window.dispatchEvent(new Event(STORAGE_KEY));
}

function isSameFocus(a: ChartFocus, b: ChartFocus): boolean {
  return a.kind === "house"
    ? b.kind === "house" && a.house === b.house
    : b.kind === "planet" && a.planet === b.planet;
}

const TOTAL_CHECKPOINTS = MASTERY_MODULES.reduce(
  (sum, mod) => sum + mod.checkpoints.length,
  0,
);

const WORKSPACE_ORDER: WorkspaceTab[] = ["path", "dojo", "studio", "codex"];

export default function JyotishAcademy() {
  const [workspace, setWorkspace] = useState<WorkspaceTab>("path");
  const [chartStyle, setChartStyle] = useState<AcademyChartStyle>("north");
  const [moduleIndex, setModuleIndex] = useState(0);
  const [checkpointIndex, setCheckpointIndex] = useState(0);
  const tabListRef = useRef<HTMLDivElement>(null);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIdx = WORKSPACE_ORDER.indexOf(workspace);
    let nextIdx = -1;
    if (event.key === "ArrowRight") nextIdx = (currentIdx + 1) % WORKSPACE_ORDER.length;
    else if (event.key === "ArrowLeft") nextIdx = (currentIdx - 1 + WORKSPACE_ORDER.length) % WORKSPACE_ORDER.length;
    else if (event.key === "Home") nextIdx = 0;
    else if (event.key === "End") nextIdx = WORKSPACE_ORDER.length - 1;
    if (nextIdx >= 0) {
      event.preventDefault();
      const nextTab = WORKSPACE_ORDER[nextIdx];
      setWorkspace(nextTab);
      const btn = tabListRef.current?.querySelector<HTMLButtonElement>(`#tab-${nextTab}`);
      btn?.focus();
      btn?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };

  const rawSaved = useSyncExternalStore(subscribeAcademy, readRawSnapshot, () => "");
  const saved = useMemo(() => parseAcademyState(rawSaved), [rawSaved]);
  const completedSet = useMemo(
    () => new Set(saved.completedCheckpoints),
    [saved.completedCheckpoints],
  );

  const markCheckpointComplete = (checkpointId: string) => {
    if (completedSet.has(checkpointId)) return;
    saveAcademyState({
      ...saved,
      completedCheckpoints: [...saved.completedCheckpoints, checkpointId],
    });
  };

  const recordDojoResult = (track: SkillTrackId, correct: boolean) => {
    const prevDojo = saved.dojo;
    const prevTrack = prevDojo.byTrack[track] ?? { attempts: 0, correct: 0 };
    const nextStreak = correct ? prevDojo.streak + 1 : 0;
    saveAcademyState({
      ...saved,
      dojo: {
        streak: nextStreak,
        bestStreak: Math.max(prevDojo.bestStreak, nextStreak),
        totalSolved: prevDojo.totalSolved + (correct ? 1 : 0),
        byTrack: {
          ...prevDojo.byTrack,
          [track]: {
            attempts: prevTrack.attempts + 1,
            correct: prevTrack.correct + (correct ? 1 : 0),
          },
        },
      },
    });
  };

  const activeModule = MASTERY_MODULES[moduleIndex] ?? MASTERY_MODULES[0];
  const activeCheckpoint =
    activeModule.checkpoints[checkpointIndex] ?? activeModule.checkpoints[0];

  const selectModule = (idx: number) => {
    setModuleIndex(idx);
    const mod = MASTERY_MODULES[idx];
    const firstPending = mod.checkpoints.findIndex((c) => !completedSet.has(c.id));
    setCheckpointIndex(firstPending >= 0 ? firstPending : 0);
  };

  return (
    <div className={styles.academyShell}>
      <a className={styles.skipLink} href="#academy-main-heading">
        Skip to main learning workspace
      </a>

      <header className={styles.topHeader}>
        <div className={styles.topHeaderInner}>
          <button
            type="button"
            className={styles.brandBtn}
            onClick={() => setWorkspace("path")}
            aria-label="Drishti Vedic Jyotish Academy home"
          >
            <span className={styles.brandMark} aria-hidden="true">
              <Icon name="chart" size={20} />
            </span>
            <span className={styles.brandText}>
              <strong>Drishti</strong>
              <small>First-Principles Jyotish</small>
            </span>
          </button>

          <div
            ref={tabListRef}
            className={styles.primaryTabList}
            role="tablist"
            aria-label="Jyotish learning workspaces"
            onKeyDown={handleTabKeyDown}
          >
            <button
              id="tab-path"
              type="button"
              role="tab"
              tabIndex={workspace === "path" ? 0 : -1}
              aria-selected={workspace === "path"}
              className={styles.primaryTab}
              onClick={() => setWorkspace("path")}
            >
              <Icon name="book" size={16} />
              <span>1. Mastery Path</span>
            </button>
            <button
              id="tab-dojo"
              type="button"
              role="tab"
              tabIndex={workspace === "dojo" ? 0 : -1}
              aria-selected={workspace === "dojo"}
              className={styles.primaryTab}
              onClick={() => setWorkspace("dojo")}
            >
              <Icon name="gym" size={16} />
              <span>2. Practice Dojo</span>
            </button>
            <button
              id="tab-studio"
              type="button"
              role="tab"
              tabIndex={workspace === "studio" ? 0 : -1}
              aria-selected={workspace === "studio"}
              className={styles.primaryTab}
              onClick={() => setWorkspace("studio")}
            >
              <Icon name="layers" size={16} />
              <span>3. Chart & Varga Studio</span>
            </button>
            <button
              id="tab-codex"
              type="button"
              role="tab"
              tabIndex={workspace === "codex" ? 0 : -1}
              aria-selected={workspace === "codex"}
              className={styles.primaryTab}
              onClick={() => setWorkspace("codex")}
            >
              <Icon name="search" size={16} />
              <span>4. Visual Codex</span>
            </button>
          </div>

          <div className={styles.headerRight}>
            <span className={styles.progressBadge}>
              {completedSet.size}/{TOTAL_CHECKPOINTS} steps · {saved.dojo.totalSolved} drills
            </span>
            <a className={styles.observatoryLink} href="./advanced/">
              <Icon name="orbit" size={16} />
              <span>3D Observatory</span>
            </a>
          </div>
        </div>
      </header>

      <main className={styles.mainContainer}>
        <div className={styles.heroIntro}>
          <h1 id="academy-main-heading" tabIndex={-1}>
            Master Vedic Jyotish by Understanding<span>,</span> Not Memorizing<span>.</span>
          </h1>
          <p>
            One consolidated system from Lagna, Rāśi orbital symmetry, Graha aspects, and Yogakāraka logic all the way to reading D9 Navāṃśa, D10 Daśāṃśa, and Daśā timing.
          </p>
        </div>

        <div
          role="tabpanel"
          aria-labelledby={`tab-${workspace}`}
        >
          {workspace === "path" && (
            <div className={styles.masteryLayout}>
              <aside className={styles.moduleSidebar} aria-label="8-chapter Jyotish mastery curriculum">
                <div className={styles.sidebarHead}>
                  <h2>8-Chapter Mastery Path</h2>
                  <div className={styles.sidebarProgressMeta}>
                    <span>{completedSet.size} of {TOTAL_CHECKPOINTS} checkpoints</span>
                  </div>
                  <progress
                    aria-label="Overall curriculum completion"
                    max={TOTAL_CHECKPOINTS}
                    value={completedSet.size}
                  />
                </div>

                <ol className={styles.moduleNavList}>
                  {MASTERY_MODULES.map((mod, idx) => {
                    const doneCount = mod.checkpoints.filter((c) => completedSet.has(c.id)).length;
                    const allDone = doneCount === mod.checkpoints.length;
                    return (
                      <li key={mod.id}>
                        <button
                          type="button"
                          className={styles.moduleNavBtn}
                          aria-current={idx === moduleIndex ? "step" : undefined}
                          onClick={() => selectModule(idx)}
                        >
                          <span className={styles.moduleStepCircle} data-done={allDone || undefined}>
                            {allDone ? <Icon name="check" size={13} /> : mod.number}
                          </span>
                          <span className={styles.moduleNavCopy}>
                            <strong>{mod.shortTitle}</strong>
                            <small>{doneCount}/{mod.checkpoints.length} practiced</small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </aside>

              <ModuleWorkspace
                key={`${activeModule.id}-${activeCheckpoint.id}`}
                module={activeModule}
                checkpoint={activeCheckpoint}
                checkpointIndex={checkpointIndex}
                completedSet={completedSet}
                chartStyle={chartStyle}
                onChartStyleChange={setChartStyle}
                onSelectCheckpoint={setCheckpointIndex}
                onCompleteCheckpoint={() => markCheckpointComplete(activeCheckpoint.id)}
                onAdvance={() => {
                  if (checkpointIndex < activeModule.checkpoints.length - 1) {
                    setCheckpointIndex(checkpointIndex + 1);
                  } else if (moduleIndex < MASTERY_MODULES.length - 1) {
                    selectModule(moduleIndex + 1);
                  } else {
                    setWorkspace("dojo");
                  }
                }}
                onOpenDojo={() => setWorkspace("dojo")}
              />
            </div>
          )}

          {workspace === "dojo" && (
            <PracticeDojo
              chartStyle={chartStyle}
              onChartStyleChange={setChartStyle}
              stats={saved.dojo}
              onRecordResult={recordDojoResult}
            />
          )}

          {workspace === "studio" && (
            <ChartVargaStudio
              chartStyle={chartStyle}
              onChartStyleChange={setChartStyle}
            />
          )}

          {workspace === "codex" && <VisualCodex />}
        </div>
      </main>
    </div>
  );
}

function ModuleWorkspace({
  module,
  checkpoint,
  checkpointIndex,
  completedSet,
  chartStyle,
  onChartStyleChange,
  onSelectCheckpoint,
  onCompleteCheckpoint,
  onAdvance,
  onOpenDojo,
}: {
  module: MasteryModule;
  checkpoint: CurriculumCheckpoint;
  checkpointIndex: number;
  completedSet: Set<string>;
  chartStyle: AcademyChartStyle;
  onChartStyleChange: (style: AcademyChartStyle) => void;
  onSelectCheckpoint: (idx: number) => void;
  onCompleteCheckpoint: () => void;
  onAdvance: () => void;
  onOpenDojo: () => void;
}) {
  const [chartIdx, setChartIdx] = useState(checkpoint.chartIndex);
  const [varga, setVarga] = useState<VargaId>(checkpoint.varga ?? module.defaultVarga ?? "D1");
  const [lens, setLens] = useState<AcademyLens>(checkpoint.lens);
  const [direction, setDirection] = useState<AspectDirection>("from");
  const [focus, setFocus] = useState<ChartFocus>(checkpoint.initialFocus);
  const [highlightHouses, setHighlightHouses] = useState<number[]>(checkpoint.highlightHouses ?? []);
  const [showStepCounts, setShowStepCounts] = useState(false);

  const [pickedChart, setPickedChart] = useState(false);
  const [choiceIdx, setChoiceIdx] = useState<number>();
  const [showHint, setShowHint] = useState(false);
  const [status, setStatus] = useState<"correct" | "retry">(
    completedSet.has(checkpoint.id) ? "correct" : undefined!,
  );

  const chart = useMemo(() => buildTeachingChart(chartIdx), [chartIdx]);

  const verifyCheckpoint = () => {
    // Ensure learner is evaluating against the checkpoint's target chart/varga
    const expectedVarga = checkpoint.varga ?? "D1";
    if (chartIdx !== checkpoint.chartIndex || varga !== expectedVarga) {
      setChartIdx(checkpoint.chartIndex);
      setVarga(expectedVarga);
    }
    const correct =
      checkpoint.answer.kind === "chart"
        ? chartIdx === checkpoint.chartIndex &&
          varga === expectedVarga &&
          isSameFocus(focus, checkpoint.answer.target)
        : choiceIdx === checkpoint.answer.correctIndex;

    setStatus(correct ? "correct" : "retry");
    if (correct) onCompleteCheckpoint();
  };

  return (
    <div className={styles.moduleContentStack}>
      {/* Module Concept Header + Zero-Memorization Key */}
      <section className={styles.moduleHeroCard} aria-labelledby="module-title">
        <div className={styles.cardHeaderRow}>
          <span className={styles.kickerBadge}>
            Chapter {module.number} of {MASTERY_MODULES.length} · {module.sanskritSubtitle}
          </span>
          <button type="button" className={styles.ghostPill} onClick={onOpenDojo}>
            Drill this in Practice Dojo →
          </button>
        </div>
        <h2 id="module-title">{module.title}</h2>
        <p className={styles.moduleSummary}>{module.summary}</p>

        <div className={styles.goldenKeyBanner}>
          <strong>Zero-Memorization Principle:</strong> {module.zeroMemoryKey}
        </div>

        <div className={styles.threeColCards}>
          {module.concepts.map((card) => (
            <article key={card.heading} className={styles.conceptCard}>
              <h3>{card.heading}</h3>
              <p className={styles.conceptKey}>{card.keyInsight}</p>
              <p className={styles.subtleText}>{card.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Interactive First-Principles Visual Intuition Widget */}
      <IntuitionWidget
        widget={module.widget}
        chart={chart}
        showStepCounts={showStepCounts}
        onHighlightHouses={setHighlightHouses}
        onSelectFocus={(next) => {
          setFocus(next);
          setPickedChart(true);
        }}
        onSetLens={setLens}
        onToggleStepCounts={setShowStepCounts}
      />

      {/* Interactive Chart + Hands-on Checkpoints + Quick Reading Card */}
      <div className={styles.workspaceGrid}>
        <section className={styles.chartPanel} aria-labelledby="lesson-chart-heading">
          <div className={styles.chartTopBar}>
            <div>
              <h3 id="lesson-chart-heading">
                {varga} ({VARGA_METADATA[varga].sanskrit}) · {TEACHING_CHARTS[chartIdx].label.split("·")[1]?.trim()}
              </h3>
              <p className={styles.subtleText}>{TEACHING_CHARTS[chartIdx].subtitle}</p>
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

          <div className={styles.chartSwitcherRow}>
            <div className={styles.pillRow} role="group" aria-label="Chart layer">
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
                  aria-pressed={lens === id}
                  onClick={() => setLens(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className={styles.inlineMiniSelects}>
              <label htmlFor="module-varga-select" className={styles.visuallyHidden}>
                Divisional chart
              </label>
              <select
                id="module-varga-select"
                value={varga}
                onChange={(e) => setVarga(e.target.value as VargaId)}
              >
                {SUPPORTED_VARGAS.map((v) => (
                  <option key={v} value={v}>
                    {v} · {VARGA_METADATA[v].sanskrit}
                  </option>
                ))}
              </select>

              <label htmlFor="module-preset-select" className={styles.visuallyHidden}>
                Teaching chart preset
              </label>
              <select
                id="module-preset-select"
                value={chartIdx}
                onChange={(e) => setChartIdx(Number(e.target.value))}
              >
                {TEACHING_CHARTS.map((c, idx) => (
                  <option key={c.id} value={idx}>
                    {c.label.split("(")[0].trim()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.chartStageWrap}>
            <AcademyChart
              chart={chart}
              varga={varga}
              chartStyle={chartStyle}
              focus={focus}
              lens={lens}
              direction={direction}
              highlightHouses={highlightHouses}
              showStepCounts={showStepCounts}
              onSelect={(next) => {
                setFocus(next);
                setPickedChart(true);
                if (status === "retry") setStatus(undefined!);
              }}
            />
          </div>

          <div className={styles.legendRow}>
            <span><i className={styles.legendSwatch} data-swatch="graha" /> Graha Dṛṣṭi</span>
            <span><i className={styles.legendSwatch} data-swatch="rashi" /> Rāśi Dṛṣṭi</span>
            <span><i className={styles.legendSwatch} data-swatch="lord" /> House Lord</span>
            <span>↑ Exalted · ↓ Debil. · ● Own · ★ Vargottama</span>
          </div>
        </section>

        <div className={styles.sideColumnStack}>
          {/* Interactive Checkpoint Card */}
          <section className={styles.lessonSidePanel} aria-labelledby="checkpoint-heading">
            <div className={styles.checkpointTabs} role="group" aria-label="Chapter practice checkpoints">
              {module.checkpoints.map((cp, idx) => {
                const isDone = completedSet.has(cp.id);
                return (
                  <button
                    key={cp.id}
                    type="button"
                    className={styles.cpStepBtn}
                    aria-pressed={idx === checkpointIndex}
                    onClick={() => onSelectCheckpoint(idx)}
                  >
                    {isDone ? "✓ " : ""}Practice {idx + 1}
                  </button>
                );
              })}
            </div>

            <h3 id="checkpoint-heading">{checkpoint.title}</h3>
            <p className={styles.promptLead}>{checkpoint.prompt}</p>

            {checkpoint.answer.kind === "chart" ? (
              <div className={styles.selectionReadout}>
                <span>Selected on chart:</span>{" "}
                <strong>
                  {pickedChart || status === "correct"
                    ? focus.kind === "house"
                      ? `House ${focus.house}`
                      : focus.planet
                    : "Click a house or planet chip on the chart"}
                </strong>
              </div>
            ) : (
              <fieldset className={styles.choiceFieldset} disabled={status === "correct"}>
                <legend className={styles.visuallyHidden}>Choose the answer</legend>
                {checkpoint.answer.options.map((option, idx) => (
                  <label
                    key={option}
                    className={styles.choiceRow}
                    data-checked={choiceIdx === idx || undefined}
                  >
                    <input
                      type="radio"
                      name={`cp-${checkpoint.id}`}
                      checked={choiceIdx === idx}
                      onChange={() => {
                        setChoiceIdx(idx);
                        if (status === "retry") setStatus(undefined!);
                      }}
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </fieldset>
            )}

            {showHint && status !== "correct" && (
              <p className={styles.hintBanner}>{checkpoint.hint}</p>
            )}

            <div role="status" aria-live="polite">
              {status === "retry" && (
                <p className={styles.retryBanner}>
                  Not quite yet — check the hint or trace the arrows on{" "}
                  {TEACHING_CHARTS[checkpoint.chartIndex].label.split("·")[0].trim()} ({checkpoint.varga ?? "D1"}).
                </p>
              )}
              {status === "correct" && (
                <div className={styles.successBanner}>
                  <strong>Insight unlocked!</strong> {checkpoint.explanation}
                </div>
              )}
            </div>

            <div className={styles.actionRow}>
              {status === "correct" ? (
                <button type="button" className={styles.primaryBtn} onClick={onAdvance}>
                  {checkpointIndex < module.checkpoints.length - 1
                    ? "Next Practice Step →"
                    : module.number < MASTERY_MODULES.length
                      ? `Continue to Chapter ${module.number + 1} →`
                      : "Enter Practice Dojo →"}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    disabled={checkpoint.answer.kind === "chart" ? !pickedChart : choiceIdx === undefined}
                    onClick={verifyCheckpoint}
                  >
                    {checkpoint.answer.kind === "chart" ? "Verify Chart Selection" : "Check Answer"}
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    aria-expanded={showHint}
                    onClick={() => setShowHint(!showHint)}
                  >
                    {showHint ? "Hide Hint" : "Show Hint"}
                  </button>
                </>
              )}
            </div>
          </section>

          {/* Compact Live Selection Breakdown */}
          <QuickFocusInspector
            chart={chart}
            focus={focus}
            direction={direction}
            onDirectionChange={setDirection}
            onSelect={setFocus}
          />
        </div>
      </div>
    </div>
  );
}

function QuickFocusInspector({
  chart,
  focus,
  direction,
  onDirectionChange,
  onSelect,
}: {
  chart: JyotishChart;
  focus: ChartFocus;
  direction: AspectDirection;
  onDirectionChange: (d: AspectDirection) => void;
  onSelect: (f: ChartFocus) => void;
}) {
  const planetPos =
    focus.kind === "planet"
      ? chart.positions.find((p) => p.name === focus.planet)
      : undefined;
  const house = planetPos ? planetPos.house : focus.kind === "house" ? focus.house : 1;
  const sign = signForHouse(chart.ascendantSign, house);
  const lord = lordOfHouse(chart, house);
  const lordPos = chart.positions.find((p) => p.name === lord)!;

  return (
    <section className={styles.quickInspector} aria-label="Live selection summary">
      <div className={styles.cardHeaderRow}>
        <span className={styles.kickerBadge}>Live Chart Inspector</span>
        {planetPos && (
          <button
            type="button"
            className={styles.ghostPill}
            onClick={() => onDirectionChange(direction === "from" ? "to" : "from")}
          >
            Aspects: {direction === "from" ? `From ${planetPos.name}` : `Into H${house}`}
          </button>
        )}
      </div>

      <h3>
        {planetPos
          ? `${planetPos.name} · ${planetPos.degree.toFixed(1)}° ${SIGNS[planetPos.sign]} (H${house})`
          : `House ${house} · ${SIGNS[sign]} (${HOUSE_TOPICS[house - 1]})`}
      </h3>

      <dl className={styles.miniDl}>
        <div>
          <dt>{planetPos ? "Sign Host (Lord)" : "House Lord"}</dt>
          <dd>
            <button
              type="button"
              className={styles.inlineLinkBtn}
              onClick={() => onSelect(planetFocus(lord))}
            >
              {lord} in H{lordPos.house} ({SIGNS[lordPos.sign]})
            </button>
          </dd>
        </div>
        {planetPos ? (
          <>
            <div>
              <dt>D1 Dignity & D9 Fruit</dt>
              <dd>
                {dignityOf(planetPos).label.replace("-", " ")} · D9 {SIGNS[planetPos.vargas.D9]}
                {planetPos.sign === planetPos.vargas.D9 ? " (★ Vargottama)" : ""}
              </dd>
            </div>
            {isClassical(planetPos.name) && (
              <div>
                <dt>Houses Owned & Aspects Cast</dt>
                <dd>
                  Rules {housesRuled(chart, planetPos.name).map((h) => `H${h}`).join(", ")} · Aspects{" "}
                  {aspectsFrom(planetPos, chart)
                    .map((a) => `H${a.targetHouse} (${a.count}th)`)
                    .join(", ")}
                </dd>
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <dt>Occupants</dt>
              <dd>
                {chart.positions.filter((p) => p.house === house).length > 0
                  ? chart.positions
                      .filter((p) => p.house === house)
                      .map((p) => (
                        <button
                          key={p.name}
                          type="button"
                          className={styles.inlineLinkBtn}
                          style={{ marginRight: "0.45rem" }}
                          onClick={() => onSelect(planetFocus(p.name))}
                        >
                          {p.name}
                        </button>
                      ))
                  : "Unoccupied (read via lord & aspects)"}
              </dd>
            </div>
            <div>
              <dt>Rāśi Dṛṣṭi Links</dt>
              <dd>
                {signAspectsFrom(sign)
                  .map((t) => `${SIGNS[t].slice(0, 3)} (H${((t - chart.ascendantSign + 12) % 12) + 1})`)
                  .join(" · ")}
              </dd>
            </div>
          </>
        )}
      </dl>
    </section>
  );
}
