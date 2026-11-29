"use client";
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  calculateChart,
  SIGNS,
  dignityOf,
  lordOfSign,
  housesRuled,
  type PlanetName,
} from "@/lib/jyotish";
import {
  applyExperiment,
  chartDifferences,
  EMPTY_OVERRIDES,
  hasOverrides,
  type ExperimentOverrides,
} from "@/lib/laboratory/experiment";
import {
  compileHouse,
  compilePlanet,
  type Derivation,
} from "@/lib/laboratory/compiler";
import {
  readExperiments,
  writeExperiments,
  parseExperiments,
  serializeExperiments,
  type LabInput,
  type SavedExperiment,
} from "@/lib/laboratory/storage";
import type { WorkspaceSection } from "@/components/app/WorkspaceNav";
import CelestialScene, { PLANET_COLORS } from "./CelestialScene";
import ChartInstrument, { ChartData, type ChartStyle } from "./ChartInstrument";
import WhyDialog from "./WhyDialog";
import InputDialog from "./InputDialog";
import Dialog from "./Dialog";
import Icon, { type IconName } from "./Icon";
import styles from "./Laboratory.module.css";

const LearnPanel = lazy(() =>
  import("./LearningPanels").then((m) => ({ default: m.LearnPanel })),
);
const GymPanel = lazy(() =>
  import("./LearningPanels").then((m) => ({ default: m.GymPanel })),
);
const CasesPanel = lazy(() =>
  import("./LearningPanels").then((m) => ({ default: m.CasesPanel })),
);
const NotebookPanel = lazy(() =>
  import("./LearningPanels").then((m) => ({ default: m.NotebookPanel })),
);
const ResearchPanel = lazy(() =>
  import("./ResearchPanels").then((m) => ({ default: m.ResearchPanel })),
);
const TextsPanel = lazy(() =>
  import("./ResearchPanels").then((m) => ({ default: m.TextsPanel })),
);
const YogaPanel = lazy(() =>
  import("./ResearchPanels").then((m) => ({ default: m.YogaPanel })),
);
const RoadmapPanel = lazy(() =>
  import("./ResearchPanels").then((m) => ({ default: m.RoadmapPanel })),
);
const UncertaintyPanel = lazy(() =>
  import("./AdvancedPanels").then((m) => ({ default: m.UncertaintyPanel })),
);
const NakshatraPanel = lazy(() =>
  import("./AdvancedPanels").then((m) => ({ default: m.NakshatraPanel })),
);
const VargaPanel = lazy(() =>
  import("./AdvancedPanels").then((m) => ({ default: m.VargaPanel })),
);
const DrishtiApp = lazy(() => import("@/components/app/DrishtiApp"));
type Section =
  | "observatory"
  | "chart"
  | "experiment"
  | "learn"
  | "gym"
  | "cases"
  | "texts"
  | "research"
  | "notebook"
  | "uncertainty"
  | "nakshatra"
  | "varga"
  | "yoga"
  | "roadmap"
  | "library";
const NAV: { id: Section; label: string; icon: IconName; group: string }[] = [
  { id: "observatory", label: "Observatory", icon: "orbit", group: "Explore" },
  { id: "chart", label: "Chart laboratory", icon: "chart", group: "Explore" },
  { id: "experiment", label: "What if?", icon: "experiment", group: "Explore" },
  { id: "learn", label: "Guided experiments", icon: "book", group: "Explore" },
  {
    id: "gym",
    label: "Prediction gym",
    icon: "gym",
    group: "Study & discover",
  },
  {
    id: "cases",
    label: "Case laboratory",
    icon: "cases",
    group: "Study & discover",
  },
  {
    id: "texts",
    label: "Classical texts",
    icon: "texts",
    group: "Study & discover",
  },
  {
    id: "research",
    label: "Research",
    icon: "search",
    group: "Study & discover",
  },
  {
    id: "notebook",
    label: "My notebook",
    icon: "note",
    group: "Study & discover",
  },
  {
    id: "nakshatra",
    label: "Nakṣatra lab",
    icon: "orbit",
    group: "More instruments",
  },
  {
    id: "varga",
    label: "Varga lens",
    icon: "layers",
    group: "More instruments",
  },
  {
    id: "yoga",
    label: "Yoga rules",
    icon: "experiment",
    group: "More instruments",
  },
  {
    id: "uncertainty",
    label: "Time uncertainty",
    icon: "time",
    group: "More instruments",
  },
];
const TITLES: Record<Section, [string, string, string]> = {
  observatory: [
    "01 / ENTER THE LABORATORY",
    "The celestial laboratory",
    "The sky is your starting point. Curiosity is your instrument.",
  ],
  chart: [
    "02 / CHART LABORATORY",
    "A chart you can think with",
    "One universe. Different representations. Every relationship connected.",
  ],
  experiment: [
    "03 / COUNTERFACTUAL LAB",
    "Change one thing. Follow everything.",
    "Freeze the original. Test a hypothesis. Compare the consequences.",
  ],
  learn: [
    "04 / GUIDED EXPERIMENTS",
    "Learn by changing the world",
    "A path from first observation to independent reasoning.",
  ],
  gym: [
    "05 / PREDICTION GYM",
    "Train your reasoning",
    "Make your observations, calculations and uncertainty visible.",
  ],
  cases: [
    "06 / CASE LABORATORY",
    "Put an idea to the test",
    "A case is a question to investigate, not an outcome to memorize.",
  ],
  texts: [
    "07 / SOURCE REPOSITORY",
    "Return to the source",
    "Documented methods today. Verified classical editions as they are curated.",
  ],
  research: [
    "08 / RESEARCH",
    "Follow the connections",
    "Concept → calculation → chart → interpretation → source.",
  ],
  notebook: [
    "09 / PERSONAL NOTEBOOK",
    "Your questions. Your discoveries.",
    "A record of the worlds you changed and the reasoning you kept.",
  ],
  uncertainty: [
    "INSTRUMENT / TIME UNCERTAINTY",
    "The limits of a birth time",
    "Observe what remains stable when the input is uncertain.",
  ],
  nakshatra: [
    "INSTRUMENT / NAKṢATRA",
    "Explore the lunar mansions",
    "Move the Moon through a continuous belt of meaning and mathematics.",
  ],
  varga: [
    "INSTRUMENT / VARGA",
    "Look a little closer",
    "Discover how a longitude transforms into a divisional chart.",
  ],
  yoga: [
    "INSTRUMENT / RULE ENGINE",
    "Watch the conditions converge",
    "A rule is a testable structure. See why it fires — or fails.",
  ],
  roadmap: [
    "THE LIVING LABORATORY",
    "Built on careful foundations",
    "Implemented instruments and the work still ahead.",
  ],
  library: [
    "LEARNING LIBRARY / PRESERVED WORKSPACES",
    "The foundation library",
    "Your original course, chart tools, timing, synthesis and notebook.",
  ],
};
const INITIAL_INPUT: LabInput = {
  date: "2026-09-07T12:00:00.000Z",
  latitude: 22.5726,
  longitude: 88.3639,
  place: "Kolkata, India",
  ayanamsha: "lahiri",
};
const dateLabel = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);

export default function Laboratory() {
  const [section, setSection] = useState<Section>("observatory"),
    [menu, setMenu] = useState(false),
    [selected, setSelected] = useState<PlanetName>("Saturn");
  const [input, setInput] = useState<LabInput>(INITIAL_INPUT),
    [day, setDay] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1);
  const [overrides, setOverrides] =
      useState<ExperimentOverrides>(EMPTY_OVERRIDES),
    [mode, setMode] = useState<"3d" | "2d" | "data">("3d"),
    [chartStyle, setChartStyle] = useState<ChartStyle>("north");
  const [layers, setLayers] = useState({
      zodiac: true,
      nakshatras: true,
      grid: true,
    }),
    [showAspects, setShowAspects] = useState(false),
    [isolated, setIsolated] = useState(false),
    [showTrajectory, setShowTrajectory] = useState(false);
  const [why, setWhy] = useState<Derivation | null>(null),
    [inputOpen, setInputOpen] = useState(false),
    [saveOpen, setSaveOpen] = useState(false),
    [limitationsOpen, setLimitationsOpen] = useState(false);
  const [hypothesis, setHypothesis] = useState(""),
    [experimentTitle, setExperimentTitle] = useState(""),
    [experiments, setExperiments] = useState<SavedExperiment[]>([]),
    [loaded, setLoaded] = useState(false),
    [notice, setNotice] = useState("");
  const [query, setQuery] = useState(""),
    [showUnchanged, setShowUnchanged] = useState(false),
    [librarySection, setLibrarySection] = useState<WorkspaceSection>("learn"),
    [guide, setGuide] = useState<string | null>(null);
  const base = useMemo(
    () =>
      calculateChart({
        date: new Date(new Date(input.date).getTime() + day * 86400000),
        latitude: input.latitude,
        longitude: input.longitude,
        settings: { ayanamsha: input.ayanamsha },
      }),
    [input, day],
  );
  const chart = useMemo(
    () => applyExperiment(base, overrides),
    [base, overrides],
  );
  const synthetic = hasOverrides(overrides);
  const p = chart.positions.find((p) => p.name === selected)!;
  const derived = useMemo(
    () => compilePlanet(chart, selected),
    [chart, selected],
  );
  const differences = useMemo(
    () => chartDifferences(base, chart),
    [base, chart],
  );
  const selectedDiffs = differences.filter(
    (d) =>
      d.entity === selected ||
      d.entity === "Lagna" ||
      d.property.startsWith("Yoga:"),
  );
  const changed = differences.filter((d) => d.changed);
  const trajectory = useMemo(
    () =>
      showTrajectory
        ? Array.from({ length: 25 }, (_, i) => {
            const c = calculateChart({
              date: new Date(base.date.getTime() + (i - 12) * 3 * 86400000),
              latitude: input.latitude,
              longitude: input.longitude,
              settings: { ayanamsha: input.ayanamsha },
            });
            return c.positions.find((p) => p.name === selected)!.longitude;
          })
        : [],
    [showTrajectory, base, input, selected],
  );
  useEffect(() => {
    queueMicrotask(() => {
      setExperiments(readExperiments());
      setLoaded(true);
    });
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(
      () => setDay((d) => Math.min(180, d + speed)),
      700,
    );
    return () => window.clearInterval(timer);
  }, [playing, speed]);
  useEffect(() => {
    if (day >= 180 && playing) queueMicrotask(() => setPlaying(false));
  }, [day, playing]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSection("research");
        setPlaying(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  const navigate = (s: Section) => {
    setSection(s);
    setMenu(false);
    setPlaying(false);
  };
  const openLibrary = (s: WorkspaceSection) => {
    setLibrarySection(s);
    navigate("library");
  };
  const inspect = (id: string) => {
    const d = derived.find((d) => d.id === id);
    if (d) setWhy(d);
  };
  const persist = (next: SavedExperiment[]) => {
    try {
      writeExperiments(next);
      setExperiments(next);
      return true;
    } catch {
      setNotice(
        "Browser storage is unavailable or full. Export your notebook before clearing space.",
      );
      return false;
    }
  };
  const updatePlanet = (name: PlanetName, longitude: number) => {
    setPlaying(false);
    setSelected(name);
    setOverrides((current) => {
      const planets = { ...current.planets };
      if (name === "Rahu") delete planets.Ketu;
      if (name === "Ketu") delete planets.Rahu;
      planets[name] = { ...planets[name], longitude };
      return { ...current, planets };
    });
  };
  const resetExperiment = () => {
    setOverrides(EMPTY_OVERRIDES);
    setNotice(
      "Original astronomical chart restored. Your hypothesis is kept for comparison.",
    );
  };
  const freshInput = (next: LabInput) => {
    setInput(next);
    setDay(0);
    setPlaying(false);
    setOverrides(EMPTY_OVERRIDES);
    setInputOpen(false);
    setNotice(
      "New starting sky calculated. Experiment variables have been reset.",
    );
  };
  const startExperiment = () => {
    setPlaying(false);
    setSection("experiment");
    setMenu(false);
    setInput({ ...input, date: base.date.toISOString() });
    setDay(0);
  };
  const launchGuide = (id: string) => {
    setGuide(id);
    setPlaying(false);
    if (id === "sky") {
      setSelected("Sun");
      setMode("3d");
      navigate("observatory");
    } else if (id === "saturn") {
      setSelected("Saturn");
      startExperiment();
    } else if (id === "venus") {
      setSelected("Venus");
      setOverrides({ planets: {}, ascendantLongitude: 285 });
      navigate("chart");
      setChartStyle("north");
    } else if (id === "moon") {
      setSelected("Moon");
      navigate("nakshatra");
    } else navigate("uncertainty");
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    const experiment: SavedExperiment = {
      id: crypto.randomUUID(),
      title:
        experimentTitle.trim() || `${selected} · ${SIGNS[p.sign]} experiment`,
      hypothesis,
      createdAt: new Date().toISOString(),
      input: { ...input, date: base.date.toISOString() },
      overrides,
      selected,
    };
    if (persist([experiment, ...experiments])) {
      setSaveOpen(false);
      setNotice("Experiment and hypothesis saved to your local notebook.");
    }
  };
  const exportNotes = () => {
    const url = URL.createObjectURL(
      new Blob([serializeExperiments(experiments)], {
        type: "application/json",
      }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "drishti-laboratory.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importNotes = (text: string) => {
    try {
      const incoming = parseExperiments(text),
        ids = new Set(experiments.map((e) => e.id));
      const next = [...incoming.filter((e) => !ids.has(e.id)), ...experiments];
      if (persist(next))
        setNotice(
          `${next.length - experiments.length} experiments imported. Existing entries were preserved.`,
        );
    } catch (error) {
      setNotice(
        error instanceof Error ? error.message : "Could not import this file.",
      );
    }
  };
  const restored = (e: SavedExperiment) => {
    setInput(e.input);
    setDay(0);
    setOverrides(e.overrides);
    setSelected(e.selected);
    setHypothesis(e.hypothesis);
    setExperimentTitle(e.title);
    navigate("experiment");
    setNotice("Saved experiment restored, including its original inputs.");
  };
  const [eyebrow, title, subtitle] = TITLES[section];
  const skySection = section === "observatory" || section === "chart";
  const navButton = (item: (typeof NAV)[number]) => (
    <button
      key={item.id}
      className={styles.navItem}
      aria-label={item.label}
      aria-current={section === item.id ? "page" : undefined}
      onClick={() =>
        item.id === "experiment" ? startExperiment() : navigate(item.id)
      }
    >
      <Icon name={item.icon} size={18} />
      <span>{item.label}</span>
    </button>
  );
  const whyFact = (label: string, value: string, id: string, kind?: string) => (
    <div className={styles.factRow} key={label}>
      <span>{label}</span>
      <div>
        <strong>{value}</strong>
        <button
          className={styles.whyButton}
          onClick={() => inspect(id)}
          aria-label={`Why ${label}: ${value}?`}
          data-kind={kind}
        >
          WHY ↗
        </button>
      </div>
    </div>
  );
  const planetStrip = (
    <div
      className={styles.planetStrip}
      role="group"
      aria-label="Select a graha"
    >
      {chart.positions.map((planet) => (
        <button
          key={planet.name}
          aria-label={`Inspect ${planet.name}`}
          aria-pressed={planet.name === selected}
          onClick={() => setSelected(planet.name)}
        >
          <i style={{ background: PLANET_COLORS[planet.name] }} />
          {planet.name.slice(0, 2)}
        </button>
      ))}
    </div>
  );
  const controls = (
    <div className={styles.sandboxControls}>
      <p className={styles.panelCaption}>Manipulate the chart</p>
      <label className={styles.controlField}>
        Lagna / ascendant
        <select
          aria-label="Experiment ascendant sign"
          value={chart.ascendantSign}
          onChange={(e) => {
            setPlaying(false);
            setOverrides((o) => ({
              ...o,
              ascendantLongitude:
                Number(e.target.value) * 30 + (chart.ascendantLongitude % 30),
            }));
          }}
        >
          {SIGNS.map((s, i) => (
            <option key={s} value={i}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.twoFields}>
        <label className={styles.controlField}>
          {selected} sign
          <select
            aria-label={`${selected} experiment sign`}
            value={p.sign}
            onChange={(e) =>
              updatePlanet(selected, Number(e.target.value) * 30 + p.degree)
            }
          >
            {SIGNS.map((s, i) => (
              <option key={s} value={i}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.controlField}>
          Degree
          <input
            aria-label={`${selected} experiment degree`}
            type="number"
            min="0"
            max="29.9999"
            step="0.01"
            value={Number(p.degree.toFixed(4))}
            onChange={(e) => {
              const value = Number(e.target.value);
              if (
                e.target.value !== "" &&
                Number.isFinite(value) &&
                value >= 0 &&
                value < 30
              )
                updatePlanet(selected, p.sign * 30 + value);
            }}
          />
        </label>
      </div>
      <label className={styles.controlField}>
        Sidereal longitude · {p.longitude.toFixed(2)}°
        <input
          type="range"
          min="0"
          max="359.99"
          step=".01"
          aria-label={`${selected} sidereal longitude`}
          value={p.longitude}
          onChange={(e) => updatePlanet(selected, Number(e.target.value))}
        />
      </label>
      <div className={styles.headActions}>
        <button
          className={`${styles.button} ${styles.small}`}
          onClick={() => updatePlanet(selected, p.longitude + 30)}
        >
          Move one sign →
        </button>
        <button
          className={styles.quietButton}
          onClick={resetExperiment}
          aria-label="Reset all hypothetical edits"
        >
          <Icon name="reset" size={16} />
        </button>
      </div>
      {!["Sun", "Moon", "Rahu", "Ketu"].includes(selected) && (
        <label className={styles.checkLabel}>
          <input
            type="checkbox"
            checked={p.retrograde}
            onChange={(e) => {
              setPlaying(false);
              setOverrides((o) => ({
                ...o,
                planets: {
                  ...o.planets,
                  [selected]: {
                    ...o.planets[selected],
                    retrograde: e.target.checked,
                  },
                },
              }));
            }}
          />{" "}
          Hypothetical retrograde state
        </label>
      )}
      <p className={styles.finePrint}>
        Changing these controls creates a synthetic scenario. Nodes stay
        opposite. Degree and sign edits never alter the original.
      </p>
    </div>
  );
  const inspector = (
    <aside className={styles.inspector}>
      <p className={styles.panelCaption}>
        Planet inspector <Icon name="expand" size={15} />
      </p>
      <div className={styles.planetTitle}>
        <span
          className={styles.planetOrb}
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at 30% 25%,#eef2eb,${PLANET_COLORS[selected]} 28%,#182b40 85%)`,
          }}
        />
        <div>
          <h2>{selected}</h2>
          <p>
            {p.retrograde ? "℞ Retrograde" : "Direct motion"} ·{" "}
            {p.speed.toFixed(3)}°/day
          </p>
        </div>
      </div>
      <span
        className={styles.badge}
        data-kind={synthetic ? "hypothesis" : undefined}
      >
        {synthetic ? "Hypothetical scenario" : "Calculated position"}
      </span>
      <div className={styles.factRows}>
        {whyFact("Longitude", `${p.longitude.toFixed(2)}°`, "longitude")}
        {whyFact("Rāśi / sign", SIGNS[p.sign], "longitude")}
        {whyFact("Bhāva / house", `House ${p.house}`, "house")}
        {whyFact("Nakṣatra", p.nakshatra.name, "nakshatra")}
        {whyFact(
          "Pāda / D9",
          `${p.nakshatra.pada} · ${SIGNS[p.vargas.D9]}`,
          "varga",
        )}
      </div>
      <span className={styles.badge} data-kind="rule">
        Traditional mapping
      </span>
      {whyFact("Dispositor", lordOfSign(p.sign), "dispositor")}
      {whyFact("Dignity", dignityOf(p).label.replaceAll("-", " "), "dignity")}
      {whyFact(
        "10th lord",
        derived.find((d) => d.id === "lordship")?.value ?? "",
        "lordship",
      )}
      <div className={styles.related}>
        <p>{selected}’s relationships</p>
        <div className={styles.pills}>
          <button
            className={styles.pill}
            onClick={() => setSelected(lordOfSign(p.sign))}
          >
            Dispositor · {lordOfSign(p.sign)} ↗
          </button>
          <button
            className={styles.pill}
            onClick={() => {
              setShowAspects((v) => !v);
              if (!showAspects) inspect("aspects");
            }}
          >
            {showAspects ? "Hide" : "Show"} aspects
          </button>
          {selected !== "Rahu" && selected !== "Ketu" && (
            <button
              className={styles.pill}
              onClick={() => inspect("functional")}
            >
              Owns H{housesRuled(chart, selected).join(" · H")} ↗
            </button>
          )}
        </div>
      </div>
      {section === "chart" && controls}
    </aside>
  );
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#laboratory-main">
        Skip to laboratory
      </a>
      <header className={styles.topbar}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            className={`${styles.quietButton} ${styles.mobileMenu}`}
            aria-label="Toggle laboratory navigation"
            aria-expanded={menu}
            onClick={() => setMenu((v) => !v)}
          >
            <Icon name={menu ? "close" : "menu"} />
          </button>
          <button
            className={styles.brand}
            onClick={() => navigate("observatory")}
            aria-label="Drishti observatory"
          >
            <span className={styles.brandMark}>
              <Icon name="orbit" size={36} />
            </span>
            <span>
              <strong>dṛṣṭi</strong>
              <small>A Jyotiṣa laboratory</small>
            </span>
          </button>
        </div>
        <div className={styles.topContext}>
          <i /> OBSERVE. QUESTION. DISCOVER.
        </div>
        <div className={styles.topActions}>
          <a className={`${styles.quietButton} ${styles.learnHome}`} href="../" aria-label="Back to chart lessons">
            <Icon name="book" size={17} />
            <span>Chart lessons</span>
          </a>
          <button
            className={styles.quietButton}
            onClick={() => navigate("research")}
            aria-label="Search the knowledge repository"
          >
            <Icon name="search" size={18} />
            <span>
              Find a connection <kbd>⌘ K</kbd>
            </span>
          </button>
          <button
            className={styles.quietButton}
            onClick={() => setInputOpen(true)}
            aria-label="Change chart date, time and location"
          >
            <Icon name="pin" size={17} />
            <span>{input.place}</span>
          </button>
          <button
            className={styles.avatar}
            aria-label="Open local notebook"
            onClick={() => navigate("notebook")}
          >
            <Icon name="note" size={17} />
          </button>
        </div>
      </header>
      <div className={styles.body}>
        <aside className={styles.sidebar} data-open={menu}>
          <nav aria-label="Laboratory workspaces">
            {["Explore", "Study & discover"].map((group) => (
              <div className={styles.navGroup} key={group}>
                <span className={styles.navCaption}>{group}</span>
                {NAV.filter((n) => n.group === group).map(navButton)}
              </div>
            ))}
            <details className={styles.moreNav}>
              <summary>
                More instruments <span>+</span>
              </summary>
              {NAV.filter((n) => n.group === "More instruments").map(navButton)}
              <button
                className={styles.navItem}
                onClick={() => openLibrary("timing")}
                aria-label="Timing and transit laboratory"
              >
                <Icon name="time" size={18} />
                <span>Timing & transits</span>
              </button>
            </details>
          </nav>
          <div className={styles.sidebarBottom}>
            <span className={styles.badge}>FOUNDATION EDITION</span>
            <strong>Your own place to discover.</strong>
            <p>Begin with the sky. Change one variable. Follow the evidence.</p>
            <button
              className={styles.quietButton}
              onClick={() => navigate("roadmap")}
            >
              Inside the laboratory <Icon name="arrow" size={13} />
            </button>
          </div>
        </aside>
        <main className={styles.main} id="laboratory-main" tabIndex={-1}>
          <header className={styles.pageHead}>
            <div>
              <p className={styles.eyebrow}>
                <span>{eyebrow.split(" / ")[0]} /</span>{" "}
                {eyebrow.split(" / ")[1]}
              </p>
              <h1>{title}</h1>
              <p>{subtitle}</p>
            </div>
            <div className={styles.headActions}>
              {(skySection || section === "experiment") && (
                <>
                  <button
                    className={styles.button}
                    onClick={() => setInputOpen(true)}
                  >
                    <Icon name="settings" size={16} />
                    <span>Chart inputs</span>
                  </button>
                  <button
                    className={`${styles.button} ${styles.primary}`}
                    disabled={!loaded}
                    onClick={() => {
                      setPlaying(false);
                      setSaveOpen(true);
                    }}
                  >
                    <Icon name="note" size={16} />
                    <span>Save experiment</span>
                  </button>
                </>
              )}
            </div>
          </header>
          {guide && (
            <div className={styles.guideBar}>
              <Icon name="book" size={21} />
              <div>
                <strong>
                  {guide === "sky"
                    ? "Find the Sun. Then select the Moon."
                    : guide === "saturn"
                      ? "Predict: will moving Saturn change the houses it rules?"
                      : guide === "venus"
                        ? "Trace Venus: Capricorn → fifth and tenth houses → Taurus and Libra."
                        : guide === "moon"
                          ? "Select Rohini, then place the Moon in two adjacent pādas."
                          : "Compare the stable and sensitive properties before drawing a conclusion."}
                </strong>
                <p>
                  {guide === "sky"
                    ? "Switch to 2D. Scrub a few days. Which body moves faster?"
                    : guide === "saturn"
                      ? "Write your hypothesis, move one sign, and inspect changed and unchanged properties."
                      : guide === "venus"
                        ? "Use WHY beside the functional role. Then change Lagna and repeat the test."
                        : "Record what changes, what remains stable, and what you cannot conclude."}
                </p>
              </div>
              <button
                className={styles.quietButton}
                aria-label="Close guided prompt"
                onClick={() => setGuide(null)}
              >
                <Icon name="close" size={17} />
              </button>
            </div>
          )}
          {notice && (
            <div className={styles.notice} role="status">
              <span>{notice}</span>
              <button
                className={styles.quietButton}
                aria-label="Dismiss notification"
                onClick={() => setNotice("")}
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          )}
          <Suspense
            fallback={
              <div className={styles.loading} role="status">
                Opening the instrument…
              </div>
            }
          >
            {skySection && (
              <>
                <div className={styles.workspace}>
                  <section
                    className={styles.instrument}
                    aria-label="Celestial laboratory"
                  >
                    <header className={styles.instrumentHeader}>
                      <span>
                        <i className={styles.statusDot} />
                        {synthetic
                          ? "EXPERIMENTAL SKY"
                          : section === "chart"
                            ? "D1 · RĀŚI"
                            : "GEOCENTRIC VIEW"}
                      </span>
                      {section === "observatory" ? (
                        <div
                          className={styles.segmented}
                          aria-label="Sky representation"
                        >
                          {(["3d", "2d", "data"] as const).map((m) => (
                            <button
                              key={m}
                              aria-pressed={mode === m}
                              onClick={() => setMode(m)}
                            >
                              {m.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <select
                          className={styles.chartSelect}
                          aria-label="Chart representation"
                          value={chartStyle}
                          onChange={(e) =>
                            setChartStyle(e.target.value as ChartStyle)
                          }
                        >
                          <option value="north">North Indian</option>
                          <option value="south">South Indian</option>
                          <option value="circular">
                            Circular · drag planets
                          </option>
                          <option value="spatial">Spatial 3D</option>
                          <option value="data">Data table</option>
                          <option disabled>East Indian · coming soon</option>
                        </select>
                      )}
                    </header>
                    {section === "observatory" ? (
                      mode === "data" ? (
                        <ChartData
                          chart={chart}
                          selected={selected}
                          onSelect={setSelected}
                        />
                      ) : (
                        <CelestialScene
                          chart={chart}
                          selected={selected}
                          onSelect={setSelected}
                          mode={mode}
                          layers={layers}
                          showAspects={showAspects}
                          isolated={isolated}
                          comparison={synthetic ? base : undefined}
                          trajectory={trajectory}
                        />
                      )
                    ) : (
                      <ChartInstrument
                        chart={chart}
                        selected={selected}
                        onSelect={setSelected}
                        style={chartStyle}
                        showAspects={showAspects}
                        onMove={updatePlanet}
                        onHouseSelect={(house) =>
                          setWhy(compileHouse(chart, house))
                        }
                      />
                    )}
                    {planetStrip}
                    <footer className={styles.sceneFoot}>
                      <div className={styles.layerButtons}>
                        {section === "observatory" ? (
                          (["zodiac", "nakshatras", "grid"] as const).map(
                            (layer) => (
                              <label key={layer}>
                                <input
                                  type="checkbox"
                                  checked={layers[layer]}
                                  onChange={(e) =>
                                    setLayers((l) => ({
                                      ...l,
                                      [layer]: e.target.checked,
                                    }))
                                  }
                                />
                                {layer === "grid"
                                  ? "Sphere"
                                  : layer === "nakshatras"
                                    ? "Nakṣatras"
                                    : "Zodiac"}
                              </label>
                            ),
                          )
                        ) : (
                          <label className={styles.checkLabel}>
                            <input
                              type="checkbox"
                              checked={showAspects}
                              onChange={(e) => setShowAspects(e.target.checked)}
                            />{" "}
                            Aspect relationships
                          </label>
                        )}
                      </div>
                      <span>Equal radius · longitude projection</span>
                    </footer>
                    {section === "observatory" && (
                      <div className={styles.sceneFoot}>
                        <div className={styles.layerButtons}>
                          <label>
                            <input
                              type="checkbox"
                              checked={isolated}
                              onChange={(e) => setIsolated(e.target.checked)}
                            />{" "}
                            Isolate {selected}
                          </label>
                          <label>
                            <input
                              type="checkbox"
                              checked={showTrajectory}
                              onChange={(e) =>
                                setShowTrajectory(e.target.checked)
                              }
                            />{" "}
                            Astronomical ±36d trail
                          </label>
                        </div>
                        <button
                          className={styles.whyButton}
                          onClick={() => setLimitationsOpen(true)}
                        >
                          MODEL NOTES ↗
                        </button>
                      </div>
                    )}
                  </section>
                  {inspector}
                </div>
                <div className={styles.timeDock}>
                  <button
                    className={styles.play}
                    disabled={synthetic}
                    aria-label={
                      playing ? "Pause time" : "Play astronomical time"
                    }
                    onClick={() => setPlaying((v) => !v)}
                  >
                    <Icon name={playing ? "pause" : "play"} size={17} />
                  </button>
                  <div className={styles.timeReadout}>
                    <strong>{dateLabel(base.date)}</strong>
                    <span>
                      {base.date.toISOString().slice(11, 19)} UTC
                      {synthetic ? " · frozen experiment" : ""}
                    </span>
                  </div>
                  <label className={styles.scrubber}>
                    <input
                      type="range"
                      aria-label="Astronomical time offset in days"
                      min="-180"
                      max="180"
                      step=".125"
                      value={day}
                      disabled={synthetic}
                      onChange={(e) => {
                        setPlaying(false);
                        setDay(Number(e.target.value));
                      }}
                    />
                    <span className={styles.ticks}>
                      <span>−180 DAYS</span>
                      <span>
                        {day === 0
                          ? "STARTING SKY"
                          : `${day > 0 ? "+" : ""}${day.toFixed(1)} DAYS`}
                      </span>
                      <span>+180 DAYS</span>
                    </span>
                  </label>
                  <select
                    aria-label="Playback time step"
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                  >
                    <option value={1 / 24}>1 hr / step</option>
                    <option value={1}>1 day / step</option>
                    <option value={7}>7 days / step</option>
                  </select>
                  <button
                    className={styles.quietButton}
                    onClick={() =>
                      freshInput({ ...input, date: new Date().toISOString() })
                    }
                  >
                    Now
                  </button>
                  <button
                    className={styles.quietButton}
                    aria-label="Reset time to starting instant"
                    disabled={synthetic}
                    onClick={() => {
                      setPlaying(false);
                      setDay(0);
                    }}
                  >
                    <Icon name="reset" size={16} />
                  </button>
                </div>
                <div className={styles.experimentInvite}>
                  <div className={styles.inviteText}>
                    <span className={styles.inviteIcon}>
                      <Icon name="experiment" size={23} />
                    </span>
                    <div>
                      <h2>
                        What if {selected} moved to {SIGNS[(p.sign + 1) % 12]}?
                      </h2>
                      <p>
                        Change one variable. Discover which relationships move
                        with it.
                      </p>
                    </div>
                  </div>
                  <button className={styles.button} onClick={startExperiment}>
                    Enter experiment mode <Icon name="arrow" size={16} />
                  </button>
                </div>
                <details className={styles.compiler}>
                  <summary>
                    <Icon name="layers" size={16} /> Inspect the chart compiler{" "}
                    <span>Input → astronomy → mappings → evidence</span>
                  </summary>
                  <div className={styles.compilerChain}>
                    <button onClick={() => setInputOpen(true)}>
                      01 · Date & location
                    </button>
                    {derived.map((d, i) => (
                      <button key={d.id} onClick={() => setWhy(d)}>
                        <small>
                          {String(i + 2).padStart(2, "0")} · {d.label}
                        </small>
                        <strong>{d.value}</strong>
                        <span>WHY ↗</span>
                      </button>
                    ))}
                    <button onClick={() => navigate("yoga")}>
                      Rule candidates →
                    </button>
                    <button onClick={() => openLibrary("timing")}>
                      Daśā & transits →
                    </button>
                    <button onClick={() => openLibrary("synthesis")}>
                      Interpretive evidence →
                    </button>
                  </div>
                </details>
              </>
            )}
            {section === "experiment" && (
              <>
                <div className={styles.experimentWorkspace}>
                  <div className={styles.comparisonArea}>
                    <div className={styles.comparisonCharts}>
                      <section>
                        <header className={styles.comparisonHeader}>
                          <span>01 · ORIGINAL</span>
                          <small>
                            {dateLabel(base.date)} ·{" "}
                            {base.date.toISOString().slice(11, 16)} UTC
                          </small>
                        </header>
                        <ChartInstrument
                          compact
                          chart={base}
                          selected={selected}
                          onSelect={setSelected}
                          style="north"
                          showAspects={showAspects}
                        />
                      </section>
                      <section>
                        <header className={styles.comparisonHeader}>
                          <span>02 · EXPERIMENT</span>
                          <small>
                            {synthetic
                              ? "Hypothetical changes"
                              : "Ready for your first change"}
                          </small>
                        </header>
                        <ChartInstrument
                          compact
                          chart={chart}
                          selected={selected}
                          onSelect={setSelected}
                          style="north"
                          showAspects={showAspects}
                        />
                      </section>
                    </div>
                    {planetStrip}
                    <div className={styles.diffHeader}>
                      <strong>{changed.length} derived values changed</strong>
                      <label className={styles.checkLabel}>
                        <input
                          type="checkbox"
                          checked={showUnchanged}
                          onChange={(e) => setShowUnchanged(e.target.checked)}
                        />{" "}
                        Include unchanged
                      </label>
                    </div>
                    <div className={styles.diffTableWrap}>
                      <table className={styles.diffTable}>
                        <caption>
                          Downstream changes for {selected}; related yoga
                          conditions and Lagna are included.
                        </caption>
                        <thead>
                          <tr>
                            <th>Property</th>
                            <th>Original</th>
                            <th>Experiment</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedDiffs
                            .filter((d) => showUnchanged || d.changed)
                            .map((d) => (
                              <tr key={d.id} data-changed={d.changed}>
                                <th>
                                  {d.changed ? "↔" : "="}{" "}
                                  {d.entity !== selected
                                    ? `${d.entity} · `
                                    : ""}
                                  {d.property.startsWith("Yoga:")
                                    ? "Yoga condition"
                                    : d.property}
                                </th>
                                <td>{d.before}</td>
                                <td>{d.after}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                      {!selectedDiffs.some((d) => d.changed) &&
                        !showUnchanged && (
                          <p className={styles.emptyDiff}>
                            Move {selected} using the controls to expose the
                            consequences.
                          </p>
                        )}
                    </div>
                    {changed.some((d) => !selectedDiffs.includes(d)) && (
                      <details className={styles.details}>
                        <summary>
                          Inspect changes elsewhere in the chart
                        </summary>
                        {changed
                          .filter((d) => !selectedDiffs.includes(d))
                          .map((d) => (
                            <div className={styles.factRow} key={d.id}>
                              <span>
                                {d.entity} · {d.property}
                              </span>
                              <strong>
                                {d.before} → {d.after}
                              </strong>
                            </div>
                          ))}
                      </details>
                    )}
                  </div>
                  <aside className={styles.experimentControls}>
                    <div className={styles.planetTitle}>
                      <span
                        className={styles.planetOrb}
                        style={{
                          background: `radial-gradient(circle at 30% 25%,#eef2eb,${PLANET_COLORS[selected]} 28%,#182b40 85%)`,
                        }}
                      />
                      <div>
                        <h2>{selected}</h2>
                        <p>
                          {SIGNS[p.sign]} · H{p.house}
                        </p>
                      </div>
                    </div>
                    {controls}
                    <label className={styles.controlField}>
                      What do you think will happen?
                      <textarea
                        rows={5}
                        placeholder="I expect… because… A result that would challenge this idea is…"
                        value={hypothesis}
                        onChange={(e) => setHypothesis(e.target.value)}
                      />
                    </label>
                    <button
                      className={`${styles.button} ${styles.primary}`}
                      style={{ marginTop: 15, width: "100%" }}
                      disabled={!loaded}
                      onClick={() => {
                        setPlaying(false);
                        setSaveOpen(true);
                      }}
                    >
                      Save hypothesis & experiment
                    </button>
                    <button
                      className={styles.quietButton}
                      style={{ marginTop: 10, width: "100%" }}
                      onClick={() => {
                        setChartStyle("circular");
                        navigate("chart");
                      }}
                    >
                      Open a draggable circular chart ↗
                    </button>
                  </aside>
                </div>
              </>
            )}
            {section === "learn" && (
              <LearnPanel
                onExperiment={launchGuide}
                onLibrary={() => openLibrary("learn")}
              />
            )}
            {section === "gym" && (
              <GymPanel
                chart={chart}
                onExperiment={() => navigate("chart")}
                onPractice={() => openLibrary("practice")}
              />
            )}
            {section === "cases" && (
              <CasesPanel onLegacy={() => openLibrary("cases")} />
            )}
            {section === "texts" && <TextsPanel />}
            {section === "research" && (
              <ResearchPanel
                chart={chart}
                query={query}
                onQuery={setQuery}
                onExample={() => launchGuide("venus")}
              />
            )}
            {section === "notebook" && (
              <NotebookPanel
                experiments={experiments}
                onLoad={restored}
                onRemove={(id) => {
                  if (persist(experiments.filter((e) => e.id !== id)))
                    setNotice("Experiment removed from this notebook.");
                }}
                onExport={exportNotes}
                onImport={importNotes}
                onLegacy={() => openLibrary("notebook")}
              />
            )}
            {section === "uncertainty" && (
              <UncertaintyPanel
                base={base}
                selected={selected}
                onSelect={setSelected}
              />
            )}
            {section === "nakshatra" && (
              <NakshatraPanel
                chart={chart}
                onPlaceMoon={(longitude) => {
                  updatePlanet("Moon", longitude);
                  setNotice(
                    "Moon moved to this pāda midpoint. D1, D9 and the birth daśā have been recalculated.",
                  );
                }}
              />
            )}
            {section === "varga" && (
              <VargaPanel
                chart={chart}
                selected={selected}
                onSelect={setSelected}
                onMove={updatePlanet}
              />
            )}
            {section === "yoga" && (
              <YogaPanel chart={chart} onBreak={startExperiment} />
            )}
            {section === "roadmap" && <RoadmapPanel />}
            {section === "library" && (
              <div className={styles.legacyWorkspace}>
                <DrishtiApp
                  key={librarySection}
                  initialSection={librarySection}
                />
              </div>
            )}
          </Suspense>
          <footer className={styles.footer}>
            <div className={styles.trustLegend}>
              <span>
                <i />
                Calculated fact
              </span>
              <span>
                <i />
                Traditional rule
              </span>
              <span>
                <i />
                Interpretive hypothesis
              </span>
            </div>
            <button
              className={styles.footerModel}
              onClick={() => setLimitationsOpen(true)}
            >
              Sidereal ·{" "}
              {input.ayanamsha === "lahiri" ? "Lahiri" : input.ayanamsha}{" "}
              approximation · Whole sign ↗
            </button>
          </footer>
        </main>
      </div>
      {why && (
        <WhyDialog
          item={why}
          onClose={() => setWhy(null)}
          onResearch={(q) => {
            setWhy(null);
            setQuery(q);
            navigate("research");
          }}
        />
      )}
      {inputOpen && (
        <InputDialog
          input={{ ...input, date: base.date.toISOString() }}
          onApply={freshInput}
          onClose={() => setInputOpen(false)}
        />
      )}
      {saveOpen && (
        <Dialog title="Keep this experiment" onClose={() => setSaveOpen(false)}>
          <form className={styles.inputForm} onSubmit={save}>
            <label>
              Experiment title
              <input
                maxLength={160}
                value={experimentTitle}
                onChange={(e) => setExperimentTitle(e.target.value)}
                placeholder={`${selected} · ${SIGNS[p.sign]} experiment`}
              />
            </label>
            <label>
              Hypothesis, observation or question
              <textarea
                rows={5}
                value={hypothesis}
                onChange={(e) => setHypothesis(e.target.value)}
                placeholder="What changed? What stayed the same? What should you test next?"
              />
            </label>
            <p className={styles.finePrint}>
              Saves the original date/location, settings, selected planet and
              all hypothetical edits locally on this device.
            </p>
            <button
              className={`${styles.button} ${styles.primary}`}
              type="submit"
            >
              Save to my notebook
            </button>
          </form>
        </Dialog>
      )}
      {limitationsOpen && (
        <Dialog
          title="Know your instrument"
          onClose={() => setLimitationsOpen(false)}
        >
          <div className={styles.prose}>
            <span className={styles.badge}>Astronomy & model boundaries</span>
            <p>
              Planetary tropical coordinates come from Astronomy Engine. The
              sidereal conversion uses an educational ayanamsha approximation,
              mean lunar nodes, and a whole-sign house model.
            </p>
            <ul>
              {chart.warnings.map((w) => (
                <li key={w.code}>{w.message}</li>
              ))}
            </ul>
            <p>
              The celestial instrument is an ecliptic-longitude projection:
              planetary latitude is omitted, radial distances are illustrative,
              and background stars are decorative. It is not a local horizon sky
              map. Aspect lines show traditional relationships.
            </p>
            <p>
              The Lagna model uses a fixed obliquity approximation. Polar
              latitudes and historical time-zone ambiguity require extra care.
              Displayed decimals indicate numerical resolution, not verified
              accuracy.
            </p>
            <p>
              Uncertainty bands sample nearby times; they are not probability
              estimates. D9 and D10 are supported. Full bala, aṣṭakavarga, other
              vargas and an AI tutor are coming soon.
            </p>
            <p>
              Traditional rules, authored interpretations and synthetic
              scenarios are labelled separately. No classical verse is quoted
              without a verified edition.
            </p>
            <a
              href="https://github.com/cosinekitty/astronomy"
              target="_blank"
              rel="noreferrer"
            >
              Astronomy Engine documentation ↗
            </a>
          </div>
        </Dialog>
      )}
    </div>
  );
}
