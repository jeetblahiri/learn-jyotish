import assert from "node:assert/strict";
import test from "node:test";
async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(
    new Request(new URL(path, "http://localhost"), { headers: { accept: "text/html" } }),
    {
      ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
    },
    { waitUntil() {}, passThroughOnException() {} },
  );
}
test("the home page opens on the unified First-Principles Vedic Jyotish Academy with interactive modules, dojo, studio and codex", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<title>Drishti — First-Principles Vedic Jyotish Academy<\/title>/i);
  assert.match(html, /8-Chapter Mastery Path/);
  assert.match(html, /1\. Mastery Path/);
  assert.match(html, /2\. Practice Dojo/);
  assert.match(html, /3\. Chart &amp; Varga Studio/);
  assert.match(html, /4\. Visual Codex/);
  assert.match(html, /Zero-Memorization Principle/);
  assert.match(html, /Select House 7, Libra/);
  assert.match(html, /Select Mars, House 10, Capricorn/);
  assert.match(html, /Planet Aspects/);
  assert.match(html, /Sign Aspects/);
  assert.match(html, /href="\.\/advanced\/"/);
  assert.doesNotMatch(html, /NaN°|undefined°|Invalid Date/);
});
test("server-renders the celestial laboratory and calculated instrument", async () => {
  const response = await render("/advanced");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(
    html,
    /<title>Drishti — The celestial Jyotiṣa laboratory<\/title>/i,
  );
  assert.match(html, /The celestial laboratory/);
  assert.match(html, /GEOCENTRIC VIEW/);
  assert.match(html, /Planet inspector/);
  assert.match(html, /Calculated position/);
  assert.match(html, /Traditional mapping/);
  assert.match(html, /Interpretive hypothesis/);
  assert.match(html, /Enter experiment mode/);
  assert.match(html, /Inspect the chart compiler/);
});
test("core instrument exposes keyboard controls, accessible planet selectors and labelled time controls", async () => {
  const html = await (await render("/advanced")).text();
  assert.match(html, /aria-label="Laboratory workspaces"/);
  assert.match(html, /Skip to laboratory/);
  assert.match(html, /aria-label="Astronomical time offset in days"/);
  assert.match(html, /aria-label="Play astronomical time"/);
  assert.match(html, /aria-label="Sky representation"/);
  for (const name of [
    "Sun",
    "Moon",
    "Mercury",
    "Venus",
    "Mars",
    "Jupiter",
    "Saturn",
    "Rahu",
    "Ketu",
  ])
    assert.ok(html.includes(`aria-label="Inspect ${name}"`));
  assert.match(html, /Arrow keys rotate/);
  assert.match(html, /aria-label="Why Dispositor/);
  assert.ok(html.includes("Lahiri") && html.includes("approximation"));
  assert.doesNotMatch(html, /NaN°|undefined°|Invalid Date/);
});
test("all preserved workspaces and new experiments are reachable from navigation", async () => {
  const html = await (await render("/advanced")).text();
  for (const label of [
    "Observatory",
    "Chart laboratory",
    "What if?",
    "Guided experiments",
    "Prediction gym",
    "Case laboratory",
    "Classical texts",
    "Research",
    "My notebook",
    "Nakṣatra lab",
    "Varga lens",
    "Yoga rules",
    "Time uncertainty",
    "Timing &amp; transits",
  ])
    assert.ok(html.includes(label), label);
  assert.match(html, /type="checkbox"/);
  assert.match(html, /data-open="false"/);
});
