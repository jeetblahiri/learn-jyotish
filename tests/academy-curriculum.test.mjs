import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import test from "node:test";

const output = mkdtempSync(join(tmpdir(), "drishti-academy-test-"));
symlinkSync(join(process.cwd(), "node_modules"), join(output, "node_modules"), "dir");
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
    "lib/academy/curriculum.ts",
    "lib/academy/drills.ts",
  ],
  { stdio: "pipe" },
);

const require = createRequire(import.meta.url);
const curriculum = require(join(output, "lib/academy/curriculum.js"));
const drills = require(join(output, "lib/academy/drills.js"));

test("8-module Mastery Curriculum and 24 checkpoints are complete, unique, and structurally valid", () => {
  assert.equal(curriculum.MASTERY_MODULES.length, 8);
  assert.equal(curriculum.TEACHING_CHARTS.length, 6);

  const checkpointIds = new Set();
  for (const mod of curriculum.MASTERY_MODULES) {
    assert.ok(mod.zeroMemoryKey.length > 20, mod.id);
    assert.equal(mod.concepts.length, 3, mod.id);
    assert.equal(mod.checkpoints.length, 3, mod.id);

    for (const cp of mod.checkpoints) {
      assert.ok(!checkpointIds.has(cp.id), `Duplicate checkpoint ${cp.id}`);
      checkpointIds.add(cp.id);
      const chart = curriculum.buildTeachingChart(cp.chartIndex);
      assert.equal(chart.positions.length, 9);

      if (cp.answer.kind === "chart") {
        if (cp.answer.target.kind === "house") {
          assert.ok(cp.answer.target.house >= 1 && cp.answer.target.house <= 12, cp.id);
        } else {
          assert.ok(
            chart.positions.some((p) => p.name === cp.answer.target.planet),
            cp.id,
          );
        }
      } else {
        assert.ok(cp.answer.options.length >= 3, cp.id);
        assert.ok(
          cp.answer.correctIndex >= 0 && cp.answer.correctIndex < cp.answer.options.length,
          cp.id,
        );
      }
    }
  }
  assert.equal(checkpointIds.size, 24);
});

test("Practice Dojo procedural generator produces valid deterministic drills across all 8 tracks", () => {
  assert.equal(drills.SKILL_TRACKS.length, 8);
  for (const track of [...drills.SKILL_TRACKS.map((t) => t.id), "adaptive"]) {
    for (let seed = 1; seed <= 10; seed += 1) {
      const d = drills.generateDrill(seed, track, "vargas");
      assert.ok(d.prompt.length > 20, `${track}-${seed}`);
      assert.equal(d.chart.positions.length, 9);
      assert.ok(d.derivation.steps.length >= 2);
      if (d.answer.kind === "chart") {
        if (d.answer.target.kind === "house") {
          assert.ok(d.answer.target.house >= 1 && d.answer.target.house <= 12);
        } else {
          assert.ok(d.chart.positions.some((p) => p.name === d.answer.target.planet));
        }
      } else {
        assert.equal(d.answer.options.length, 3);
        assert.ok(d.answer.correctIndex >= 0 && d.answer.correctIndex < 3);
      }
    }
  }
});
