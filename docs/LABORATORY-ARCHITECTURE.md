# Laboratory rebuild: audit and architecture

## Audit before implementation

The repository is a React 19 / TypeScript application with a Vinext (Vite / Cloudflare Worker) build and a separate Next.js static export for GitHub Pages. The existing application was started at localhost:3001 and returned HTTP 200. All six existing domain tests passed before editing.

The single home route currently mounts `DrishtiApp`. Its ten workspace sections cover learning, chart inspection, synthesis, timing, sky, cases, practice, notebook, glossary and settings. React local state coordinates selection. CSS Modules and shared tokens supply presentation. `NorthIndianChart` provides selectable houses/planets, aspects and an accessible table; `SkySphere` projects a rotatable teaching diagram. Twelve foundation lessons, sixteen exercises, six illustrative cases and terminology profiles live in `lib/content`. Chart settings, saved charts, notes and progress use device-local storage with export/import.

Useful domain modules already separate Astronomy Engine coordinates, approximate ayanamsha, whole-sign houses, lordship, dignity, graha aspects, dispositors, nakshatra/pada, D9/D10, candidate yogas, Vimshottari periods, transits and qualitative synthesis. Preserve these APIs and working workspaces. Existing cases are illustrative teaching narratives, not authenticated historical records.

Gaps: the interface is largely form-and-panel based; there is no immutable experiment model, downstream diff, general knowledge graph, inspectable compiler, uncertainty sampler or connected WHY interaction. Yoga detection hides failed conditions. Classical editions/verses are not verified. The sky's horizon is illustrative. The ayanamsha model is approximate and must never imply Swiss Ephemeris parity.

## Visual and interaction thesis

A dark observatory workbench: large longitude-faithful celestial instrument, fine pale blue geometry, quiet teal interactions, restrained warm planet highlights and editorial serif headings. The instrument and its controls occupy the first screen. Side rails expose only the current experiment's controls and consequences. Geometry communicates coordinates and relationships rather than decorative motion.

## Foundation architecture

- `lib/jyotish`: existing pure computational domain, retained and boundary-tested.
- `lib/laboratory`: immutable scenario overrides, compiler provenance, chart differences, sampled time uncertainty and serializable local experiment records. No React dependency.
- `lib/knowledge`: typed entities/edges, source records, prerequisites, structural search and declarative rules with condition traces. Unsupported systems remain explicitly coming soon.
- `components/laboratory`: application shell, shared experiment/selection state, celestial WebGL instrument with SVG interaction layer and fallback, chart representations, WHY inspector, comparison, guided experiments and research views.
- Existing workspace: retained as a lazy-loaded learning library, including original chart/timing/synthesis controls and notebook import/export. New experiments keep their own versioned device-local storage so older data remains intact.

Data flow: date/location/settings → astronomical chart → optional explicit synthetic overrides → derived relationships → traceable rule evaluation → visualization + comparison + notebook. Selection is shared by views; changing representation never recalculates or mutates source data. A hypothetical edit is never silently labelled an astronomical observation.

## Validation strategy

Run existing regressions and add deterministic tests for circular boundaries, all ascendant lordships, special aspects, dignity, varga boundaries, yoga condition failure, immutable overrides, node opposition, dependency changes, graph integrity, local record validation and uncertainty samples. Compare tropical coordinates against a recorded independent ephemeris fixture where available. Validate production SSR and accessible core controls. Preserve both Vinext and Next export paths.

## Deliberate phase boundary

Implement foundation and its concrete experiments first, reuse existing learning and advanced functionality, and establish extension contracts. Full shadbala/ashtakavarga, additional varga traditions, Jaimini/Praśna/Muhūrta/Varṣaphala, authenticated cases, verified classical verse ingestion, adaptive reasoning assessment and AI tutoring require later phases. Do not fabricate scores, life events, texts or model responses to suggest completion.

## Numerical verification results

The independent fixture in `tests/fixtures/ephemeris.json` was generated with the official Swiss Ephemeris 2.10.03 C library, in explicit Moshier mode, covering eight date/location pairs from 1900 to 2026. Across 56 tropical planetary longitudes, the observed maximum difference was 0.170 arcminutes; across eight tropical ascendants, 0.626 arcminutes. These figures apply only to that regression set. They do not validate the application's approximate ayanamsha, polar behavior or every historical epoch. The external reference library is not included in the web bundle.

Rational boundary tests exposed floating-point sensitivity in inherited nakṣatra/pāda and varga calculations. Normalization now avoids unnecessarily adding 360 to positive longitudes; subdivision indexing uses a tiny tolerance to keep exact mathematical boundaries in the next interval. Tests cover all 108 pāda boundaries and all D9/D10 segment boundaries, immediately before, exactly at and immediately after each boundary.

## Final implementation checks

- `npm run typecheck`: passed (including the retained Cloudflare runtime files).
- `npm run lint`: passed.
- `npm test`: production Vinext build and 24 automated tests passed.
- `GITHUB_ACTIONS=true npm run build:pages -- --webpack`: static export passed. The default Turbopack run stalled in the local sandbox; Webpack completed successfully without changing the existing deployment workflow.
- Final local route request: HTTP 200.
- Browser interaction/screenshot QA was not performed; validation covers calculations, persistence contracts, production rendering and accessible markup. Responsive CSS, keyboard handlers and native dialogs are implemented, but cross-device visual QA remains a follow-up.

The build was kept local. No production deployment or Git push was performed as part of this repository rebuild.
