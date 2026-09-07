import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, symlinkSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import test from "node:test";
const output = mkdtempSync(join(tmpdir(), "drishti-lab-test-"));
symlinkSync(
  join(process.cwd(), "node_modules"),
  join(output, "node_modules"),
  "dir",
);
execFileSync(
  join(process.cwd(), "node_modules/.bin/tsc"),
  [
    "--outDir",
    output,
    "--rootDir",
    process.cwd(),
    "--target",
    "es2022",
    "--module",
    "commonjs",
    "--moduleResolution",
    "node",
    "--esModuleInterop",
    "--strict",
    "--skipLibCheck",
    "lib/laboratory/experiment.ts",
    "lib/laboratory/compiler.ts",
    "lib/laboratory/storage.ts",
    "lib/knowledge/graph.ts",
    "lib/knowledge/rules.ts",
  ],
  { stdio: "pipe" },
);
const require = createRequire(import.meta.url);
const j = require(join(output, "lib/jyotish/index.js"));
const lab = require(join(output, "lib/laboratory/experiment.js"));
const { compilePlanet } = require(join(output, "lib/laboratory/compiler.js"));
const graph = require(join(output, "lib/knowledge/graph.js"));
const { sources } = require(join(output, "lib/knowledge/sources.js"));
const { evaluateRules } = require(join(output, "lib/knowledge/rules.js"));
const storage = require(join(output, "lib/laboratory/storage.js"));
const input = {
  date: new Date("2000-01-01T12:00:00Z"),
  latitude: 22.5726,
  longitude: 88.3639,
};
const base = j.calculateChart(input);

test("all signs, whole-sign houses and lords obey cyclic boundaries", () => {
  for (let asc = 0; asc < 12; asc++) {
    const chart = lab.applyExperiment(base, {
      ascendantLongitude: asc * 30 + 15,
      planets: {},
    });
    for (let house = 1; house <= 12; house++)
      assert.equal(
        j.lordOfHouse(chart, house),
        j.SIGN_LORDS[(asc + house - 1) % 12],
      );
    for (let sign = 0; sign < 12; sign++) {
      const c = lab.applyExperiment(chart, {
        planets: { Saturn: { longitude: sign * 30 } },
      });
      const p = c.positions.find((p) => p.name === "Saturn");
      assert.equal(p.sign, sign);
      assert.equal(p.house, ((sign - asc + 12) % 12) + 1);
    }
  }
  assert.equal(j.normalizeDegrees(-0.1), 359.9);
  assert.equal(j.normalizeDegrees(360), 0);
});
test("all nakshatra and pada boundaries resolve to the correct interval", () => {
  for (let n = 0; n < 108; n++) {
    const boundary = (n * 10) / 3;
    const exact = j.nakshatraAt(boundary);
    assert.equal(exact.index, Math.floor(n / 4));
    assert.equal(exact.pada, (n % 4) + 1);
    const p = j.nakshatraAt(boundary + 1e-8);
    assert.equal(p.index, Math.floor(n / 4));
    assert.equal(p.pada, (n % 4) + 1);
    if (n > 0) {
      const before = j.nakshatraAt(boundary - 1e-8);
      assert.equal(before.index, Math.floor((n - 1) / 4));
      assert.equal(before.pada, ((n - 1) % 4) + 1);
    }
  }
  assert.equal(j.nakshatraAt(360).name, "Ashwini");
  assert.equal(j.nakshatraAt(-0.001).name, "Revati");
});
test("every D9 and D10 segment respects traditional starts and just-before boundaries", () => {
  for (let sign = 0; sign < 12; sign++)
    for (const [varga, n] of [
      ["D9", 9],
      ["D10", 10],
    ]) {
      const start =
        varga === "D9"
          ? sign % 3 === 0
            ? sign
            : sign % 3 === 1
              ? sign + 8
              : sign + 4
          : sign % 2 === 0
            ? sign
            : sign + 8;
      for (let division = 0; division < n; division++) {
        const boundary = sign * 30 + (division * 30) / n;
        assert.equal(j.vargaSign(boundary, varga), (start + division) % 12);
        assert.equal(
          j.vargaSign(boundary + 1e-8, varga),
          (start + division) % 12,
        );
        if (division > 0)
          assert.equal(
            j.vargaSign(boundary - 1e-8, varga),
            (start + division - 1) % 12,
          );
      }
    }
});
test("a Saturn Gemini-to-Cancer experiment updates dependencies and preserves ownership and input", () => {
  const original = lab.applyExperiment(base, {
    ascendantLongitude: 285,
    planets: { Saturn: { longitude: 77 } },
  });
  const saved = JSON.stringify(original);
  const edited = lab.applyExperiment(original, {
    planets: { Saturn: { longitude: 107 } },
  });
  const changes = lab
    .chartDifferences(original, edited)
    .filter((d) => d.entity === "Saturn");
  assert.equal(JSON.stringify(original), saved);
  for (const property of [
    "House",
    "Sign",
    "Aspects",
    "Dispositor",
    "Dignity",
    "Nakṣatra",
    "D9",
  ])
    assert.equal(
      changes.find((d) => d.property === property)?.changed,
      true,
      property,
    );
  assert.equal(changes.find((d) => d.property === "Lordship")?.changed, false);
  assert.deepEqual(j.housesRuled(edited, "Saturn"), [1, 2]);
  assert.equal(
    edited.positions.find((p) => p.name === "Saturn").tropicalLongitude,
    undefined,
  );
  assert.ok(edited.warnings.some((w) => w.code === "synthetic-experiment"));
});
test("planet and ascendant overrides recalculate vargas, and lunar nodes remain opposite", () => {
  for (const node of ["Rahu", "Ketu"]) {
    const c = lab.applyExperiment(base, {
      ascendantLongitude: 30,
      planets: { [node]: { longitude: 359.1 } },
    });
    assert.equal(c.ascendantSign, 1);
    const a = c.positions.find((p) => p.name === "Rahu"),
      b = c.positions.find((p) => p.name === "Ketu");
    assert.ok(
      Math.abs(Math.abs(j.signedAngularDelta(a.longitude, b.longitude)) - 180) <
        1e-9,
    );
    assert.ok(
      c.positions.every((p) => p.vargas.D9 === j.vargaSign(p.longitude, "D9")),
    );
  }
  assert.throws(
    () =>
      lab.applyExperiment(base, { planets: { Saturn: { longitude: NaN } } }),
    RangeError,
  );
});
test("full aspect traces wrap correctly from every source house", () => {
  for (const [planet, counts] of [
    ["Mars", [4, 7, 8]],
    ["Jupiter", [5, 7, 9]],
    ["Saturn", [3, 7, 10]],
  ])
    for (let house = 1; house <= 12; house++) {
      const c = lab.applyExperiment(base, {
        ascendantLongitude: 0,
        planets: { [planet]: { longitude: (house - 1) * 30 + 2 } },
      });
      const p = c.positions.find((p) => p.name === planet);
      assert.deepEqual(
        j.aspectsFrom(p, c).map((a) => a.targetHouse),
        counts.map((count) => ((house + count - 2) % 12) + 1),
      );
    }
});
test("dignity identifies exaltation, debilitation, own sign and contested nodes", () => {
  const c = lab.applyExperiment(base, {
    planets: {
      Saturn: { longitude: 200 },
      Venus: { longitude: 160 },
      Mars: { longitude: 10 },
      Rahu: { longitude: 45 },
    },
  });
  assert.equal(
    j.dignityOf(c.positions.find((p) => p.name === "Saturn")).label,
    "exalted",
  );
  assert.equal(
    j.dignityOf(c.positions.find((p) => p.name === "Venus")).label,
    "debilitated",
  );
  assert.equal(
    j.dignityOf(c.positions.find((p) => p.name === "Mars")).label,
    "moolatrikona",
  );
  assert.equal(
    j.dignityOf(c.positions.find((p) => p.name === "Rahu")).label,
    "tradition-dependent",
  );
});
test("WHY compiler traces Capricorn tenth lord to Venus and resolves its source references", () => {
  const c = lab.applyExperiment(base, { ascendantLongitude: 285, planets: {} }),
    steps = compilePlanet(c, "Venus");
  assert.equal(steps.find((s) => s.id === "lordship").value, "Venus");
  assert.deepEqual(
    steps.find((s) => s.id === "lordship").steps.map((s) => s.value),
    ["Capricorn", "Libra", "Venus", "Venus is the 10th lord"],
  );
  assert.equal(
    steps.find((s) => s.id === "functional").value,
    "Yogakāraka candidate",
  );
  assert.ok(
    steps.every((s) => sources.some((source) => source.id === s.sourceId)),
  );
});
test("rules expose failed conditions when a learner breaks angularity or ownership", () => {
  const c = lab.applyExperiment(base, {
    ascendantLongitude: 285,
    planets: {
      Moon: { longitude: 1 },
      Jupiter: { longitude: 91 },
      Saturn: { longitude: 280 },
    },
  });
  const state = evaluateRules(c);
  assert.ok(state.find((r) => r.rule.id === "gajakesari").fired);
  assert.ok(state.find((r) => r.rule.id === "sasa").fired);
  assert.ok(state.find((r) => r.rule.id === "yogakaraka-Venus").fired);
  const changed = lab.applyExperiment(c, {
    ascendantLongitude: 315,
    planets: { Jupiter: { longitude: 121 } },
  });
  const next = evaluateRules(changed);
  assert.equal(next.find((r) => r.rule.id === "gajakesari").fired, false);
  assert.equal(next.find((r) => r.rule.id === "yogakaraka-Venus").fired, true); // Aquarius Venus owns H4/H9.
  const aries = lab.applyExperiment(c, { ascendantLongitude: 15, planets: {} });
  assert.equal(
    evaluateRules(aries).find((r) => r.rule.id === "yogakaraka-Venus").fired,
    false,
  );
  assert.ok(
    next
      .find((r) => r.rule.id === "gajakesari")
      .conditions.some((c) => !c.passed),
  );
});
test("uncertainty includes endpoints, central time, changing Lagna and independent varga sampling", () => {
  const result = lab.sampleTimeUncertainty(base, 60);
  assert.equal(result.samples.length, 21);
  assert.equal(result.samples[0].offsetMinutes, -60);
  assert.equal(result.samples[20].offsetMinutes, 60);
  assert.equal(result.samples[10].chart.date.getTime(), base.date.getTime());
  assert.ok(result.properties.some((p) => !p.stable));
  assert.ok(result.dashaEndRange[0] < result.dashaEndRange[1]);
  const zero = lab.sampleTimeUncertainty(base, 0);
  assert.ok(zero.properties.every((p) => p.stable));
  assert.throws(() => lab.sampleTimeUncertainty(base, -1), RangeError);
  assert.throws(() => lab.sampleTimeUncertainty(base, 2, 20), RangeError);
});
test("Vimshottari remaining balance and period lengths derive from the Moon", () => {
  const c = lab.applyExperiment(base, {
    planets: { Moon: { longitude: 6 + 40 / 60 } },
  }); // Halfway through Ashwini.
  const first = j.vimshottariTimeline(c, 120)[0];
  assert.equal(first.lord, "Ketu");
  assert.ok(
    Math.abs((first.end - c.date) / (365.2425 * 86400000) - 3.5) < 1e-8,
  );
  const periods = j.vimshottariTimeline(c, 120);
  for (let i = 1; i < periods.length; i++)
    assert.equal(periods[i].start.getTime(), periods[i - 1].end.getTime());
});
test("knowledge graph edges resolve, dependencies are complete and structural queries discover concepts", () => {
  const ids = new Set(graph.entities.map((e) => e.id));
  assert.equal(ids.size, graph.entities.length);
  for (const edge of graph.graphForChart(base)) {
    assert.ok(ids.has(edge.from), edge.from);
    assert.ok(ids.has(edge.to), edge.to);
    assert.ok(sources.some((s) => s.id === edge.sourceId));
  }
  assert.deepEqual(
    new Set(graph.prerequisites("concept:yogakaraka").map((e) => e.id)),
    new Set([
      "concept:functional",
      "concept:lordship",
      "concept:kendra",
      "concept:trikona",
      "concept:house",
      "concept:lagna",
    ]),
  );
  assert.ok(
    graph.searchKnowledge("Saturn 7th").some((e) => e.id === "graha:Saturn"),
  );
  assert.ok(
    graph
      .searchKnowledge("Moon Rohini pada 3")
      .some((e) => e.label === "Rohini"),
  );
  assert.ok(
    graph
      .searchKnowledge("Why is Venus Yogakaraka for Capricorn?")
      .some((e) => e.id === "concept:yogakaraka"),
  );
  assert.ok(
    sources
      .filter((s) => s.kind === "classical-text")
      .every((s) => s.chapters.length === 0 && s.status === "awaiting-edition"),
  );
});
test("saved experiment exports round-trip and malformed payloads are rejected", () => {
  const entry = {
    id: "test",
    title: "Saturn moves",
    hypothesis: "Ownership remains fixed.",
    createdAt: "2026-09-07T00:00:00Z",
    input: {
      date: "2000-01-01T12:00:00Z",
      latitude: 22.5726,
      longitude: 88.3639,
      place: "Kolkata",
      ayanamsha: "lahiri",
    },
    overrides: { planets: { Saturn: { longitude: 107 } } },
    selected: "Saturn",
  };
  assert.deepEqual(
    storage.parseExperiments(storage.serializeExperiments([entry])),
    [entry],
  );
  for (const broken of [
    { ...entry, input: { ...entry.input, latitude: 999 } },
    { ...entry, overrides: { planets: { Pluto: { longitude: 3 } } } },
    { ...entry, overrides: { planets: { Saturn: { longitude: "oops" } } } },
    { ...entry, selected: "Pluto" },
  ])
    assert.throws(() =>
      storage.parseExperiments(
        JSON.stringify({ version: 1, experiments: [broken] }),
      ),
    );
});
test("astronomical tropical coordinates and ascendant agree with an independent Swiss Ephemeris fixture", () => {
  const fixture = JSON.parse(
    readFileSync(new URL("./fixtures/ephemeris.json", import.meta.url), "utf8"),
  );
  for (const row of fixture.samples) {
    const chart = j.calculateChart({
      date: new Date(row.date),
      latitude: row.latitude,
      longitude: row.longitude,
    });
    for (const planet of chart.positions.filter(
      (p) => p.name !== "Rahu" && p.name !== "Ketu",
    ))
      assert.ok(
        Math.abs(
          j.signedAngularDelta(
            planet.tropicalLongitude,
            row.tropical[planet.name],
          ),
        ) < 0.04,
        `${row.date} ${planet.name}`,
      );
    const tropicalAsc = j.normalizeDegrees(
      chart.ascendantLongitude + chart.ayanamshaDegrees,
    );
    assert.ok(
      Math.abs(j.signedAngularDelta(tropicalAsc, row.tropicalAscendant)) < 0.05,
      `${row.date} ascendant`,
    );
  }
});

test("D9 WHY division numbers agree with the computed map at every exact boundary", () => {
  for (let i = 0; i < 108; i++) {
    const chart = lab.applyExperiment(base, { planets: { Moon: { longitude: i * 10 / 3 } } });
    const trace = compilePlanet(chart, "Moon").find((step) => step.id === "varga");
    assert.equal(trace.steps.find((step) => step.label === "Division number").value, `${i % 9 + 1} of 9`);
  }
});
