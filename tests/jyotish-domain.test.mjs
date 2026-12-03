import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import test from "node:test";

// Compile the TypeScript domain package in isolation so this test stays useful with Node's native runner.
const output = mkdtempSync(join(tmpdir(), "drishti-jyotish-test-"));
symlinkSync(join(process.cwd(), "node_modules"), join(output, "node_modules"), "dir");
execFileSync(join(process.cwd(), "node_modules", ".bin", "tsc"), [
  "--outDir", output, "--rootDir", process.cwd(), "--target", "es2022", "--module", "commonjs",
  "--moduleResolution", "node", "--esModuleInterop", "--strict", "--skipLibCheck", "lib/jyotish/index.ts",
], { cwd: process.cwd(), stdio: "pipe" });
const require = createRequire(import.meta.url);
const jyotish = require(join(output, "lib", "jyotish", "index.js"));

test("sign aspects follow modality, skip adjacent signs and are reciprocal", () => {
  assert.deepEqual(jyotish.signAspectsFrom(0), [4, 7, 10]);
  assert.deepEqual(jyotish.signAspectsFrom(1), [3, 6, 9]);
  assert.deepEqual(jyotish.signAspectsFrom(2), [5, 8, 11]);
  assert.deepEqual(jyotish.signAspectsFrom(9), [1, 4, 7]);
  for (let sign = 0; sign < 12; sign += 1) {
    const targets = jyotish.signAspectsFrom(sign);
    assert.equal(targets.length, 3);
    assert.ok(targets.every((target) => jyotish.signAspectsFrom(target).includes(sign)));
  }
});

test("natural relationship depends on the planet whose perspective is selected", () => {
  assert.equal(jyotish.naturalRelationship("Moon", "Mercury"), "friend");
  assert.equal(jyotish.naturalRelationship("Mercury", "Moon"), "enemy");
  assert.equal(jyotish.naturalRelationship("Jupiter", "Saturn"), "neutral");
  assert.equal(jyotish.naturalRelationship("Mars", "Mars"), "self");
});

test("nakshatra and pada boundaries are generative and deterministic", () => {
  assert.deepEqual(jyotish.nakshatraAt(0), {
    index: 0, name: "Ashwini", lord: "Ketu", pada: 1, degreeWithin: 0, fractionElapsed: 0,
  });
  assert.equal(jyotish.nakshatraAt(13 + 20 / 60 + 1e-8).name, "Bharani");
  assert.equal(jyotish.nakshatraAt(10).pada, 4);
  assert.equal(jyotish.nakshatraAt(359.999).name, "Revati");
});

test("D1, D9 and D10 mappings follow movable/fixed/dual and odd/even starts", () => {
  assert.equal(jyotish.vargaSign(1, "D9"), 0);       // Aries first navamsa -> Aries
  assert.equal(jyotish.vargaSign(31, "D9"), 9);      // Taurus first navamsa -> Capricorn
  assert.equal(jyotish.vargaSign(61, "D9"), 6);      // Gemini first navamsa -> Libra
  assert.equal(jyotish.vargaSign(1, "D10"), 0);      // Aries first dasamsa -> Aries
  assert.equal(jyotish.vargaSign(31, "D10"), 9);     // Taurus first dasamsa -> Capricorn
});

test("extended Parashari vargas (D2, D3, D4, D7, D12) and varga trajectory comparison obey classical rules", () => {
  // D2 Hora: Odd sign (Aries) 0-15 -> Leo(4), 15-30 -> Cancer(3); Even sign (Taurus) 0-15 -> Cancer(3), 15-30 -> Leo(4)
  assert.equal(jyotish.vargaSign(5, "D2"), 4);
  assert.equal(jyotish.vargaSign(20, "D2"), 3);
  assert.equal(jyotish.vargaSign(35, "D2"), 3);
  assert.equal(jyotish.vargaSign(50, "D2"), 4);
  // D3 Drekkana: Aries 0-10 -> Aries(0), 10-20 -> Leo(4), 20-30 -> Sagittarius(8)
  assert.equal(jyotish.vargaSign(2, "D3"), 0);
  assert.equal(jyotish.vargaSign(12, "D3"), 4);
  assert.equal(jyotish.vargaSign(22, "D3"), 8);
  // D4 Chaturthamsha: Aries -> Aries(0), Cancer(3), Libra(6), Capricorn(9)
  assert.equal(jyotish.vargaSign(1, "D4"), 0);
  assert.equal(jyotish.vargaSign(8, "D4"), 3);
  assert.equal(jyotish.vargaSign(16, "D4"), 6);
  assert.equal(jyotish.vargaSign(24, "D4"), 9);
  // D7 Saptamsha: Odd starts at self (Aries -> Aries=0); Even starts at 7th (Taurus -> Scorpio=7)
  assert.equal(jyotish.vargaSign(1, "D7"), 0);
  assert.equal(jyotish.vargaSign(31, "D7"), 7);
  // D12 Dwadashamsha: Taurus 0-2.5 -> Taurus(1), 2.5-5 -> Gemini(2)
  assert.equal(jyotish.vargaSign(31, "D12"), 1);
  assert.equal(jyotish.vargaSign(33, "D12"), 2);

  const chart = jyotish.calculateChart({ date: new Date("1992-07-14T05:02:00Z"), latitude: 22.5726, longitude: 88.3639 });
  const comparison = jyotish.compareChartWithVarga(chart, "D9");
  assert.equal(comparison.planets.length, 9);
  assert.ok(comparison.planets.every((item) => item.vargaHouse >= 1 && item.vargaHouse <= 12));
});

test("compound five-fold relationships (Panchadha Maitri), Digbala and combustion compute accurately", () => {
  const chart = jyotish.calculateChart({ date: new Date("2000-01-01T12:00:00Z"), latitude: 22.5726, longitude: 88.3639 });
  const rel = jyotish.compoundRelationship(chart, "Sun", "Mars");
  assert.equal(rel.natural, "friend");
  assert.ok(["great-friend", "neutral"].includes(rel.compound));
  const jup = chart.positions.find((p) => p.name === "Jupiter");
  const dig = jyotish.digbalaOf(jup);
  assert.equal(dig.peakHouse, 1);
  assert.equal(dig.zeroHouse, 7);
  assert.equal(jyotish.digbalaOf(chart.positions.find((p) => p.name === "Rahu")), undefined);
  const comb = jyotish.combustionOf(chart, "Mercury");
  assert.equal(typeof comb.combust, "boolean");
});

test("chart calculation returns complete sidereal records and explicit fallbacks", () => {
  const chart = jyotish.calculateChart({
    date: new Date("1992-07-14T05:02:00.000Z"), latitude: 22.5726, longitude: 88.3639,
    settings: { nodeMode: "true" },
  });
  assert.equal(chart.positions.length, 9);
  assert.ok(chart.ascendantSign >= 0 && chart.ascendantSign < 12);
  assert.ok(chart.positions.every((planet) => planet.house >= 1 && planet.house <= 12));
  assert.ok(chart.positions.every((planet) => planet.nakshatra.pada >= 1 && planet.nakshatra.pada <= 4));
  const rahu = chart.positions.find((planet) => planet.name === "Rahu");
  const ketu = chart.positions.find((planet) => planet.name === "Ketu");
  assert.ok(Math.abs(Math.abs(jyotish.signedAngularDelta(rahu.longitude, ketu.longitude)) - 180) < 1e-9);
  assert.ok(chart.warnings.some((warning) => warning.code === "true-node-fallback"));
});

test("lordship, aspects, conjunction separation and dispositors are inspectable", () => {
  const chart = jyotish.calculateChart({ date: new Date("2000-01-01T12:00:00Z"), latitude: 0, longitude: 0 });
  assert.equal(jyotish.lordOfSign(0), "Mars");
  assert.equal(jyotish.housesRuled(chart, "Mercury").length, 2);
  const mars = chart.positions.find((planet) => planet.name === "Mars");
  assert.deepEqual(jyotish.aspectsFrom(mars, chart).map((aspect) => aspect.count), [4, 7, 8]);
  assert.ok(jyotish.conjunctions(chart).every((pair) => pair.separation >= 0 && pair.separation <= 180));
  assert.ok(jyotish.dispositorChain(chart, "Moon").steps.length > 0);
});

test("Vimshottari timeline begins with the Moon's nakshatra lord and nests antardashas", () => {
  const chart = jyotish.calculateChart({ date: new Date("1992-07-14T05:02:00Z"), latitude: 22.5726, longitude: 88.3639 });
  const moon = chart.positions.find((planet) => planet.name === "Moon");
  const timeline = jyotish.vimshottariTimeline(chart, 40);
  assert.equal(timeline[0].lord, moon.nakshatra.lord);
  assert.equal(timeline[0].activeAtBirth, true);
  assert.ok(timeline[0].antardashas.length > 0);
  assert.equal(jyotish.activeDashaAt(timeline, chart.date).maha?.lord, moon.nakshatra.lord);
});

test("synthesis distinguishes evidence, interpretation and limits", () => {
  const natal = jyotish.calculateChart({ date: new Date("1992-07-14T05:02:00Z"), latitude: 22.5726, longitude: 88.3639 });
  const transit = jyotish.calculateChart({ date: new Date("2026-08-30T12:00:00Z"), latitude: 22.5726, longitude: 88.3639, fixedAscendantSign: natal.ascendantSign });
  const synthesis = jyotish.synthesizeChart(natal, { planet: "Saturn" });
  assert.ok(synthesis.supporting.length > 0);
  assert.ok(synthesis.supporting.every((evidence) => evidence.provenance.kind));
  assert.ok(synthesis.limits.some((limit) => limit.includes("not an empirical probability")));
  assert.ok(jyotish.transitContacts(natal, transit).some((contact) => contact.kind === "house-occupancy"));
  assert.ok(jyotish.detectYogaCandidates(natal).every((candidate) => candidate.cautions.length));
});
