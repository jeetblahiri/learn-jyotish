"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Icon from "@/components/laboratory/Icon";
import InputDialog from "@/components/laboratory/InputDialog";
import { calculateChart, SIGNS, type JyotishChart } from "@/lib/jyotish";
import type { LabInput } from "@/lib/laboratory/storage";
import {
  houseFocus,
  lenses,
  lessons,
  practiceChart,
  readFocus,
  sampleNames,
  type AspectDirection,
  type ChartFocus,
  type Lens,
} from "@/lib/content/chart-learning";
import { ChartMethod, ChartReading } from "./ChartReading";
import { LearningChart } from "./LearningChart";
import styles from "./LearningLab.module.css";

type Lesson = (typeof lessons)[number];
type Mode = "learn" | "explore";

const progressKey = "drishti-chart-lessons-v1";
let sessionProgress: string | undefined;

function progressSnapshot() {
  if (sessionProgress !== undefined) return sessionProgress;
  try { return window.localStorage.getItem(progressKey) ?? ""; }
  catch { return ""; }
}

function subscribeToProgress(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(progressKey, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(progressKey, listener);
  };
}

function readProgress(value: string) {
  try {
    const saved: unknown = JSON.parse(value);
    return Array.isArray(saved) ? lessons.filter((lesson) => saved.includes(lesson.id)).map((lesson) => lesson.id) : [];
  } catch {
    return [];
  }
}

function completeLesson(id: string) {
  const completed = new Set([...readProgress(progressSnapshot()), id]);
  const serialized = JSON.stringify([...completed]);
  try {
    window.localStorage.setItem(progressKey, serialized);
    sessionProgress = undefined;
  } catch {
    sessionProgress = serialized;
  }
  window.dispatchEvent(new Event(progressKey));
}

const defaultBirthInput: LabInput = {
  date: "2000-01-01T06:30:00.000Z",
  latitude: 22.5726,
  longitude: 88.3639,
  place: "Kolkata, India",
  ayanamsha: "lahiri",
};

export default function LearningLab() {
  const [mode, setMode] = useState<Mode>("learn");
  const [lessonChoice, setLessonChoice] = useState<number>();
  const [sample, setSample] = useState<number | "custom">(0);
  const [birthInput, setBirthInput] = useState<LabInput>();
  const [showBirthInput, setShowBirthInput] = useState(false);
  const moveFocus = useRef(false);
  const saved = useSyncExternalStore(subscribeToProgress, progressSnapshot, () => "");
  const completed = readProgress(saved);
  const nextIncomplete = lessons.findIndex((item) => !completed.includes(item.id));
  const lessonIndex = lessonChoice ?? (nextIncomplete < 0 ? lessons.length - 1 : nextIncomplete);
  const lesson = lessons[lessonIndex];
  const isLearning = mode === "learn";
  const isCustom = !isLearning && sample === "custom" && !!birthInput;

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    document.getElementById(isLearning ? "lesson-heading" : "chart-heading")?.focus();
  }, [isLearning, lessonIndex]);

  const chart = useMemo(() => isCustom
    ? calculateChart({
        date: new Date(birthInput.date),
        latitude: birthInput.latitude,
        longitude: birthInput.longitude,
        settings: { ayanamsha: birthInput.ayanamsha },
      })
    : practiceChart(isLearning || sample === "custom" ? 0 : sample),
  [birthInput, isCustom, isLearning, sample]);

  const selectLesson = (index: number) => {
    setMode("learn");
    setLessonChoice(index);
  };

  return (
    <div className={styles.lab}>
      <a className={styles.skip} href="#chart-workspace">Skip to the chart</a>
      <header className={styles.topBar}>
        <div className={styles.topInner}>
          <button className={styles.brand} type="button" onClick={() => setMode("learn")} aria-label="Drishti learning home">
            <span className={styles.brandMark}><Icon name="chart" size={21} /></span>
            <span>Drishti</span>
          </button>
          <nav className={styles.topNav} aria-label="Learning lab">
            <button type="button" aria-current={isLearning ? "page" : undefined} onClick={() => setMode("learn")}><Icon name="book" size={17} /> Learn</button>
            <button type="button" aria-current={!isLearning ? "page" : undefined} onClick={() => setMode("explore")}><Icon name="chart" size={17} /> Explore chart</button>
          </nav>
          <a className={styles.advanced} href="./advanced/"><Icon name="experiment" size={17} /> Advanced lab</a>
        </div>
      </header>
      <main className={styles.main}>
        <header className={styles.intro}>
          <h1>{isLearning ? <>Read a Jyotish chart<span>.</span></> : <>Explore the chart<span>.</span></>}</h1>
          <p>{isLearning ? "Six short lessons. Learn one layer, then bring them together." : "Choose a chart and follow the connections that interest you."}</p>
        </header>

        <div className={`${styles.layout} ${!isLearning ? styles.exploreLayout : ""}`}>
          {isLearning && (
            <aside className={styles.path} aria-label="Lesson path">
              <div className={styles.pathHeader}>
                <h2><Icon name="book" size={17} /> Learning path</h2>
                <div className={styles.progressLabel}>{completed.length} of {lessons.length} complete</div>
                <progress aria-label="Lesson progress" max={lessons.length} value={completed.length} />
              </div>
              <ol className={styles.lessonList}>
                {lessons.map((item, index) => {
                  const done = completed.includes(item.id);
                  return (
                    <li key={item.id}>
                      <button type="button" aria-current={index === lessonIndex ? "step" : undefined} onClick={() => selectLesson(index)}>
                        <span className={styles.step} data-done={done}>{done ? <Icon name="check" size={14} /> : index + 1}</span>
                        <span>{item.label}{done && <span className={styles.srOnly}>, completed</span>}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
              <label className={styles.mobileLesson}>
                <span className={styles.srOnly}>Choose lesson</span>
                <select className={styles.select} value={lessonIndex} onChange={(event) => selectLesson(Number(event.target.value))}>
                  {lessons.map((item, index) => <option key={item.id} value={index}>{index + 1}. {item.label}{completed.includes(item.id) ? " ✓" : ""}</option>)}
                </select>
              </label>
            </aside>
          )}

          <Workspace
            key={isLearning ? lesson.id : `explore-${sample}`}
            chart={chart}
            chartName={isCustom && birthInput ? birthInput.place : sampleNames[isLearning || sample === "custom" ? 0 : sample]}
            custom={isCustom}
            lesson={isLearning ? lesson : undefined}
            lessonIndex={lessonIndex}
            onComplete={() => {
              setLessonChoice(lessonIndex);
              completeLesson(lesson.id);
            }}
            onContinue={() => {
              moveFocus.current = true;
              if (lessonIndex < lessons.length - 1) selectLesson(lessonIndex + 1);
              else setMode("explore");
            }}
            exploreControls={!isLearning && (
              <div className={styles.chartControls}>
                <select className={styles.select} aria-label="Choose a chart" value={sample} onChange={(event) => setSample(event.target.value === "custom" ? "custom" : Number(event.target.value))}>
                  {sampleNames.map((name, index) => <option key={name} value={index}>{name}</option>)}
                  {birthInput && <option value="custom">My birth chart</option>}
                </select>
                <button type="button" className={styles.secondary} onClick={() => setShowBirthInput(true)}>{isCustom ? "Edit birth data" : "Use birth data"}</button>
              </div>
            )}
          />
        </div>
      </main>
      {showBirthInput && (
        <InputDialog
          learning
          input={birthInput ?? defaultBirthInput}
          onApply={(input) => {
            setBirthInput(input);
            setSample("custom");
            setShowBirthInput(false);
          }}
          onClose={() => setShowBirthInput(false)}
        />
      )}
    </div>
  );
}

function isSameFocus(first: ChartFocus, second: ChartFocus) {
  return first.kind === "house"
    ? second.kind === "house" && first.house === second.house
    : second.kind === "planet" && first.planet === second.planet;
}

function Workspace({
  chart, chartName, custom, lesson, lessonIndex, onComplete, onContinue, exploreControls,
}: {
  chart: JyotishChart;
  chartName: string;
  custom: boolean;
  lesson?: Lesson;
  lessonIndex: number;
  onComplete: () => void;
  onContinue: () => void;
  exploreControls: ReactNode;
}) {
  const [focus, setFocus] = useState(lesson?.focus ?? houseFocus(1));
  const [lens, setLens] = useState<Lens>(lesson?.lens ?? "placements");
  const [direction, setDirection] = useState<AspectDirection>("from");
  const [pickedChart, setPickedChart] = useState(false);
  const reading = readFocus(chart, focus);

  const select = (selection: ChartFocus) => {
    setFocus(selection);
    setDirection("from");
    setPickedChart(true);
  };

  return (
    <>
      <section className={`${styles.card} ${styles.chartCard}`} id="chart-workspace" tabIndex={-1} aria-labelledby="chart-heading">
        <div className={styles.chartHeader}>
          <div>
            <h2 id="chart-heading" tabIndex={-1}>D1 rāśi chart</h2>
            <p>{chartName}{custom && ` · ${SIGNS[chart.ascendantSign]} rising`}</p>
          </div>
          {exploreControls || <span className={styles.chartBadge}>Practice chart</span>}
        </div>
        <div className={styles.lensBar} role="group" aria-label="Chart layer">
          {lenses.map((item) => <button key={item.id} type="button" aria-pressed={lens === item.id} onClick={() => setLens(item.id)}>{item.label}</button>)}
        </div>
        <div className={styles.chartStage}>
          <LearningChart chart={chart} focus={focus} reading={reading} lens={lens} direction={direction} onSelect={select} />
        </div>
        <div className={styles.chartLegend}>
          {lens === "placements" && <span><i className={styles.selectionKey} /> Selection</span>}
          {(lens === "graha" || lens === "combined") && <span><i className={styles.lineKey} data-line="graha" /> Planet aspect</span>}
          {(lens === "rashi" || lens === "combined") && <span><i className={styles.lineKey} data-line="rashi" /> Sign aspect</span>}
          {(lens === "relationships" || lens === "combined") && <span><i className={styles.lineKey} data-line="lord" /> Lord’s location</span>}
          {reading.planet && (lens === "relationships" || lens === "combined") && (
            <>
              <span><i className={styles.relationKey} data-relation="friend" /> Friend</span>
              <span><i className={styles.relationKey} data-relation="enemy" /> Enemy</span>
              <span><i className={styles.relationKey} data-relation="neutral" /> Neutral</span>
            </>
          )}
        </div>
        <footer className={styles.chartFooter}>
          <span className={styles.footerHint}>Select a house or planet to inspect it.</span>
          {lesson && <a className={styles.exerciseJump} href="#lesson-heading">Go to exercise</a>}
          <ChartMethod custom={custom} chart={chart} />
        </footer>
      </section>

      <div className={styles.side}>
        {lesson && (
          <LessonCard lesson={lesson} index={lessonIndex} focus={focus} pickedChart={pickedChart} onComplete={onComplete} onContinue={onContinue} />
        )}
        <ChartReading chart={chart} reading={reading} lens={lens} direction={direction} onDirection={setDirection} onSelect={select} />
      </div>
    </>
  );
}

function LessonCard({
  lesson, index, focus, pickedChart, onComplete, onContinue,
}: {
  lesson: Lesson;
  index: number;
  focus: ChartFocus;
  pickedChart: boolean;
  onComplete: () => void;
  onContinue: () => void;
}) {
  const [choice, setChoice] = useState<number>();
  const [showHint, setShowHint] = useState(false);
  const [result, setResult] = useState<"correct" | "retry">();
  const { exercise } = lesson;
  const isChartExercise = exercise.kind === "chart";
  const check = () => {
    const correct = isChartExercise ? isSameFocus(focus, exercise.answer) : choice === exercise.answer;
    setResult(correct ? "correct" : "retry");
    if (correct) onComplete();
  };

  return (
    <section className={`${styles.card} ${styles.lessonCard}`} aria-labelledby="lesson-heading">
      <div className={styles.cardKicker}><Icon name="book" size={15} /> Lesson {index + 1} of {lessons.length}</div>
      <h2 id="lesson-heading" tabIndex={-1}>{lesson.title}</h2>
      <p className={styles.lessonDescription}>{lesson.description}</p>
      <div className={styles.exercise}>
        {isChartExercise ? (
          <>
            <h3>Try it on the chart</h3>
            <p className={styles.prompt}>{lesson.prompt}</p>
            {pickedChart && result !== "correct" && <p className={styles.picked}>Selected {focus.kind === "house" ? `House ${focus.house}` : focus.planet}</p>}
          </>
        ) : (
          <fieldset disabled={result === "correct"}>
            <legend>{lesson.prompt}</legend>
            {exercise.options.map((option, optionIndex) => (
              <label key={option} className={styles.option}>
                <input type="radio" name="lesson-answer" checked={choice === optionIndex} onChange={() => {
                  setChoice(optionIndex);
                  setResult(undefined);
                }} />
                <span>{option}</span>
              </label>
            ))}
          </fieldset>
        )}
        {result !== "correct" && showHint && <p className={styles.hint} id="lesson-hint">{lesson.hint}</p>}
        <div role="status">
          {result === "retry" && <p className={styles.retry}>Try again. {showHint ? "Use the hint to trace it." : "Open the hint for a starting point."}</p>}
          {result === "correct" && <p className={styles.success}><Icon name="check" size={17} /><span><strong>Correct.</strong> {lesson.explanation}</span></p>}
        </div>
        {result === "correct" ? (
          <button className={styles.primary} type="button" onClick={onContinue}>{index === lessons.length - 1 ? "Explore a chart" : "Next lesson"}</button>
        ) : (
          <div className={styles.exerciseActions}>
            <button className={styles.primary} type="button" disabled={isChartExercise ? !pickedChart : choice === undefined} onClick={check}>{isChartExercise ? "Check selection" : "Check answer"}</button>
            <button className={styles.hintButton} type="button" aria-expanded={showHint} onClick={() => setShowHint(!showHint)}>{showHint ? "Hide hint" : "Hint"}</button>
          </div>
        )}
      </div>
    </section>
  );
}
