# Drishti — a chart-first Jyotish learning lab

The home page teaches one chart-reading skill at a time on an interactive North Indian D1 chart. It starts with houses, rāśis and placements, then teaches planet aspects, sign aspects and directional natural relationships. The final lesson combines the house lord, occupants and incoming influences.

**Learn** uses a consistent illustrative chart with six exercises, hints, explanations and device-local progress. **Explore chart** applies the same layers to either practice chart or to a birth chart calculated on the device. Planet aspects in the learning lab use the seven classical planets as sources. The sign-aspect layer follows [Bṛhat Parāśara Horā Śāstra, chapter 8](https://www.siva.sh/brihat-parashara-hora-shastra/8/). **Advanced lab** opens the observatory, experiments, timing tools, original course and notebook at `/advanced`.

## Run

Node.js **22.13 or newer**, npm:

```bash
npm install
npm run dev
```

Open the Local URL printed by the server (normally `http://localhost:3000`; another port is chosen if occupied). No API key, account or database is needed for the laboratory.

```bash
npm run typecheck
npm run lint
npm test
```

`npm test` creates the production Vinext build, runs domain regressions and checks server-rendered controls for both workspaces. To run only domain tests: `npm run test:domain`.

For a production preview:

```bash
npm run build
npm start
```

The existing GitHub Pages export remains supported:

```bash
GITHUB_ACTIONS=true npm run build:pages -- --webpack
```

The Pages configuration uses `/learn-jyotish`. The existing deployment workflow is retained. A local rebuild does not publish changes automatically; an explicit deployment or push through the existing deployment workflow is a separate action.

## What is implemented

### The observatory

- Dark observatory shell, restrained celestial geometry, serif headings and shared design tokens.
- A geocentric **WebGL instrument** with an accessible SVG interaction layer. Geometry is projected from 3D coordinates; it redraws on interaction rather than running an idle animation loop. If WebGL is unavailable, the SVG geometry remains usable.
- Orbit and tilt by dragging or arrow keys, zoom with buttons or `+` / `−`, reset with Home.
- **3D / 2D / Data** modes; selectable bodies; zodiac, nakṣatra and sphere layers; isolation and a sampled ±36-day astronomical trajectory.
- Time scrubbing over ±180 days and explicit playback at hour/day/week steps; date, time, location, coordinates and approximate ayanamsha controls; a Now action.
- A central planet inspector connected to the chart and relationship controls.

### The chart and counterfactual engine

- North Indian, South Indian, circular, spatial and tabular representations share one selected planet and scenario. The original North Indian renderer is preserved. Circular mode supports dragging planets; equivalent sign/degree/longitude inputs work with keyboard and touch.
- Hypothetical Lagna, planetary longitude and retrograde edits. House assignments, nakṣatra/pāda, D9/D10, dispositors, dignities, aspects and candidate rules are recomputed from immutable source data. The lunar nodes remain 180° apart.
- Side-by-side original/experiment charts with actual differences and optional unchanged properties. Changes elsewhere in the chart are separately inspectable.
- **WHY** chains for longitude, whole-sign houses, the tenth lord, dignity, aspects, dispositors, nakṣatra/pāda, D9 and functional role. Empty houses can be inspected; their ownership remains meaningful.
- Knowledge / computation / interpretation tabs and a visible compiler chain connecting input to calculations, rules, timing and synthesis.
- Structured rules expose passed and failed conditions for Gajakesari angularity, Śaśa structure and selected Yogakāraka roles. They remain explicitly limited **structural candidates**, not complete judgments.

### Learning and research

- Five guided experiments, a calculation-and-reasoning gym, and the original twelve foundation modules and sixteen exercises.
- Case hypotheses entered before revealing authored model syntheses. Existing cases are labelled illustrative rather than authenticated historical records. One inconsistent Mars lordship example was corrected.
- A 27-mansion nakṣatra belt with “place Moon here” pāda actions and visible D1, D9 and birth-daśā consequences. Existing deity/symbol/śakti profiles retain their traditional/pedagogical status.
- A D1/D9/D10 varga lens showing each mathematical segment and the construction convention.
- Birth-time uncertainty: 21 samples in a configurable ±0–60 minute window, stable/unstable properties, Lagna/D9/D10 inspection and the first mahādaśā end range. These are samples, **not probabilities**.
- A typed knowledge graph with ownership, relationship, dependency and chart-context edges; structured search over entities, aliases and definitions; prerequisite traversal.
- A source catalogue distinguishes documented software/methods, unverified traditional conventions and classical texts awaiting verified editions. No Sanskrit verses, translations or verse citations are fabricated.
- Device-local experiment notebooks preserve the original inputs, overrides, selected planet and hypothesis. Export/import uses a validated versioned JSON format.
- The original chart archive, notebook, progress, glossary, synthesis and timing/transit tools remain accessible in the foundation library. The legacy workspace retains its own birth chart; it is not silently overwritten by a hypothetical experiment.

### Accessibility and performance

Keyboard-selectable charts, labelled controls, semantic tables, a skip link, native modal focus/escape behavior, reduced-motion CSS, mobile navigation, responsive workspaces and touch alternatives. Heavy secondary workspaces are lazy-loaded. Astronomy is memoized; uncertainty sampling is bounded; WebGL pixel ratio is capped at two. The laboratory requires no network requests for calculations or local notes.

## Architecture

```text
app/                         Route, metadata, shared visual tokens
components/laboratory/       Shell, celestial instrument, inspectors and experiments
components/learning/         Guided lessons, interactive D1 chart and chart reading
components/app/             Preserved course/workspaces, original notebook/place picker
components/jyotish/         Preserved reusable chart and evidence renderers
lib/jyotish/                Pure astronomy, chart, mapping, timing and synthesis engine
lib/laboratory/             Immutable overrides, diffs, provenance, uncertainty, storage
lib/knowledge/              Typed graph, prerequisites, source records, declarative rules
lib/content/                Existing authored course, cases, exercises and terminology
tests/                      Domain invariants, independent ephemeris fixture, SSR checks
docs/                       Audit, architecture and extension instructions
```

The computational modules do not import React. Rules do not depend on lessons. The source catalogue is independently queryable. New views consume the same computed chart rather than maintaining separate copies of the calculations.

See [the audit and architecture](docs/LABORATORY-ARCHITECTURE.md), [the extension guide](docs/EXTENDING-THE-LAB.md), and [the domain contract](lib/jyotish/README.md).

Cloudflare runtime declarations in `worker-runtime.d.ts` are generated from the installed Wrangler runtime. `worker/bindings.d.ts` describes the optional original D1 binding. No D1 resource is enabled in the hosting manifest. If platform types need regeneration, first build, then run:

```bash
WRANGLER_LOG_PATH=.wrangler/wrangler.log npx wrangler types worker-runtime.d.ts --config dist/server/wrangler.json --include-env false
```

## Computational limits

- Astronomy Engine computes tropical coordinates. The **Lahiri polynomial and Raman/KP offsets are educational approximations**. A small ephemeris regression set does not establish Swiss Ephemeris parity, universal accuracy or consultation-grade precision.
- Mean nodes only. The original engine explicitly warns when true nodes are requested but unavailable.
- Whole-sign houses only. Lagna uses a fixed obliquity approximation; polar latitudes carry a warning. Historical timezone ambiguity, nonexistent local times and inaccurate birth records need explicit handling. The new form rejects detected nonexistent local times; ambiguous repeated times should be entered as UTC.
- The celestial instrument projects ecliptic **longitude**. It omits latitude, uses equal illustrative radii, and is not a local horizon sky map. Stars are decorative; aspect lines are traditional mappings, not physical rays.
- Decimal display precision does not imply that the model is accurate to that precision. A hypothetical override is an experimental input, not an astronomical observation. Retrograde overrides flip the existing speed sign; they do not generate a physically consistent orbit.
- D1, D9 and D10 use named teaching conventions. Other vargas are unavailable; fine vargas are not approximated by a generic multiplier.
- Vimśottarī uses a 365.2425-day year. The inherited timing workspace supports mahā/antar periods. Pratyantar and alternate daśā systems are not implemented.
- Rule checks are deliberately partial. Full combustion, strength, cancellation and lineage-specific variants are not comprehensively evaluated. Node dignity and aspects are contested.
- The graph schema is extensible; the populated graph is foundational, not a comprehensive classical knowledge corpus. Search is structural/lexical, not an embedding-based semantic retrieval system.
- Written reasoning is self-reviewed against authored rubrics. No AI, automatic essay grades, invented mastery percentages or source-verified historical outcomes are simulated.
- Local browser storage is device-specific; export a backup. No cross-device account synchronization is implemented.

## Remaining roadmap

1. **Foundation refinement:** verified ephemeris service/fixtures across more epochs and locations, full celestial latitude/horizon geometry, East Indian chart layout and broader input reliability handling.
2. **Learning engine:** competency records backed by demonstrated reasoning, adaptive recommendations, richer manipulative exercises and a complete ten-level assessment framework.
3. **Advanced Jyotiṣa:** tested D2–D60 conventions, full yoga exceptions, avasthās, ṣaḍbala/bhāva bala, aṣṭakavarga and deeper timing overlays.
4. **Separate traditions:** Jaimini kārakas/arūḍha/rāśi dṛṣṭi, Praśna, Muhūrta and Varṣaphala with separate source sets and calculation contracts.
5. **Repository:** verified classical editions and translations, exact rule-to-verse provenance, disputed definitions, authenticated case charts/events and richer search.
6. **AI:** a source-grounded Socratic tutor, reasoning evaluator and research assistant with explicit citation and uncertainty constraints.

Unavailable systems are labelled **Coming soon** in the product.

## Learning philosophy

The learner operates an instrument, forms a hypothesis, changes a variable, inspects consequences and keeps a record. Calculated coordinates, traditional mappings and interpretive claims retain different epistemic labels. A good answer includes its derivation, counter-evidence and limits; memorization supports experimentation rather than replacing it.
