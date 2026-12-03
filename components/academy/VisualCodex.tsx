"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import {
  ASPECT_COUNTS,
  DIGBALA_HOUSES,
  NATURAL_ENEMIES,
  NATURAL_FRIENDS,
  SUPPORTED_VARGAS,
  VARGA_METADATA,
  VIMSHOTTARI_YEARS,
  type ClassicalPlanet,
  type PlanetName,
} from "@/lib/jyotish";
import {
  grahaProfiles,
  houseProfiles,
  nakshatraProfiles,
  signProfiles,
} from "@/lib/content/profiles";
import { glossary } from "@/lib/content/glossary";
import styles from "./Academy.module.css";

type CodexTab = "grahas" | "rashis" | "bhavas" | "vargas" | "nakshatras" | "glossary";

const CODEX_TABS: Array<{ id: CodexTab; label: string }> = [
  { id: "grahas", label: "9 Grahas" },
  { id: "rashis", label: "12 Rāśis" },
  { id: "bhavas", label: "12 Bhāvas" },
  { id: "vargas", label: "8 Vargas (D1–D12)" },
  { id: "nakshatras", label: "27 Nakṣatras" },
  { id: "glossary", label: "Sanskrit Glossary" },
];

export function VisualCodex() {
  const [tab, setTab] = useState<CodexTab>("grahas");
  const [query, setQuery] = useState("");
  const tabListRef = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase();

  const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIdx = CODEX_TABS.findIndex((item) => item.id === tab);
    let nextIdx = -1;
    if (event.key === "ArrowRight") nextIdx = (currentIdx + 1) % CODEX_TABS.length;
    else if (event.key === "ArrowLeft") nextIdx = (currentIdx - 1 + CODEX_TABS.length) % CODEX_TABS.length;
    else if (event.key === "Home") nextIdx = 0;
    else if (event.key === "End") nextIdx = CODEX_TABS.length - 1;
    if (nextIdx >= 0) {
      event.preventDefault();
      const nextId = CODEX_TABS[nextIdx].id;
      setTab(nextId);
      const btn = tabListRef.current?.querySelector<HTMLButtonElement>(`#codex-tab-${nextId}`);
      btn?.focus();
      btn?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };

  return (
    <div className={styles.codexContainer}>
      <header className={styles.sectionBanner}>
        <div>
          <span className={styles.kickerBadge}>Consolidated Reference · Zero Scattered Notes</span>
          <h2>Visual Jyotish Codex: Everything in One Searchable Atlas</h2>
          <p className={styles.subtleText}>
            Every planet, sign, house, divisional chart, lunar mansion, and Sanskrit term organized by structural rules rather than rote lists.
          </p>
        </div>
        <search className={styles.codexSearch}>
          <label htmlFor="codex-search-input">Filter Codex</label>
          <input
            id="codex-search-input"
            type="search"
            placeholder="e.g. Saturn, Libra, D10, Rohini, Yogakaraka…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </search>
      </header>

      <div
        ref={tabListRef}
        className={styles.subTabList}
        role="tablist"
        aria-label="Codex categories"
        onKeyDown={handleTabKeyDown}
      >
        {CODEX_TABS.map((item) => (
          <button
            key={item.id}
            id={`codex-tab-${item.id}`}
            type="button"
            role="tab"
            tabIndex={tab === item.id ? 0 : -1}
            aria-selected={tab === item.id}
            className={styles.subTabBtn}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" aria-labelledby={`codex-tab-${tab}`}>
        {tab === "grahas" && (
          <div className={styles.codexGrid}>
            {grahaProfiles
              .filter(
                (g) =>
                  !q ||
                  `${g.name} ${g.sanskrit} ${g.role} ${g.owns.join(" ")} ${g.exalted} ${g.debilitated} ${g.significations.join(" ")}`
                    .toLowerCase()
                    .includes(q),
              )
              .map((g) => {
                const name = g.name as PlanetName;
                const classical = name !== "Rahu" && name !== "Ketu" ? (name as ClassicalPlanet) : undefined;
                return (
                  <article key={g.id} className={styles.codexCard}>
                    <div className={styles.cardHeaderRow}>
                      <span className={styles.kickerBadge}>
                        {g.glyph} {g.sanskrit}
                      </span>
                      <span className={styles.diffBadge}>{g.naturalClass}</span>
                    </div>
                    <h3>{g.name}</h3>
                    <p className={styles.subtleText}>{g.role}</p>
                    <dl className={styles.miniDl}>
                      <div>
                        <dt>Rules</dt>
                        <dd>{g.owns.join(" & ") || "Co-tenant / Dispositor axis"}</dd>
                      </div>
                      <div>
                        <dt>Exalted ↑ / Debil. ↓</dt>
                        <dd>
                          {g.exalted} / {g.debilitated}
                        </dd>
                      </div>
                      <div>
                        <dt>Full Aspects</dt>
                        <dd>{ASPECT_COUNTS[name].map((c) => `${c}th`).join(", ")}</dd>
                      </div>
                      {classical && (
                        <>
                          <div>
                            <dt>Digbala Peak</dt>
                            <dd>House {DIGBALA_HOUSES[classical]}</dd>
                          </div>
                          <div>
                            <dt>Natural Friends</dt>
                            <dd>{NATURAL_FRIENDS[classical].join(", ") || "None"}</dd>
                          </div>
                          <div>
                            <dt>Natural Enemies</dt>
                            <dd>{NATURAL_ENEMIES[classical].join(", ") || "None (Moon hates none!)"}</dd>
                          </div>
                        </>
                      )}
                      <div>
                        <dt>Vimśottarī Years</dt>
                        <dd>{VIMSHOTTARI_YEARS[name]} years</dd>
                      </div>
                    </dl>
                    <p className={styles.codexHook}>{g.teachingHook}</p>
                  </article>
                );
              })}
          </div>
        )}

        {tab === "rashis" && (
          <div className={styles.codexGrid}>
            {signProfiles
              .filter(
                (s) =>
                  !q ||
                  `${s.name} ${s.sanskrit} ${s.ruler} ${s.element} ${s.modality} ${s.style}`
                    .toLowerCase()
                    .includes(q),
              )
              .map((s) => (
                <article key={s.id} className={styles.codexCard}>
                  <div className={styles.cardHeaderRow}>
                    <span className={styles.kickerBadge}>
                      Sign #{s.number} · {s.sanskrit}
                    </span>
                    <span className={styles.diffBadge}>
                      {s.element} · {s.modality}
                    </span>
                  </div>
                  <h3>
                    {s.name} — Ruled by {s.ruler}
                  </h3>
                  <p className={styles.subtleText}>{s.style}</p>
                  <dl className={styles.miniDl}>
                    <div>
                      <dt>Polarity / Guṇa</dt>
                      <dd>
                        {s.polarity} ({s.number % 2 === 1 ? "Odd" : "Even"}) · {s.guna}
                      </dd>
                    </div>
                    <div>
                      <dt>Constructive</dt>
                      <dd>{s.constructive.join(", ")}</dd>
                    </div>
                    <div>
                      <dt>Strained</dt>
                      <dd>{s.distorted.join(", ")}</dd>
                    </div>
                  </dl>
                </article>
              ))}
          </div>
        )}

        {tab === "bhavas" && (
          <div className={styles.codexGrid}>
            {houseProfiles
              .filter(
                (h) =>
                  !q ||
                  `house ${h.number} h${h.number} ${h.sanskrit} ${h.title} ${h.concrete.join(" ")} ${h.classifications.join(" ")}`
                    .toLowerCase()
                    .includes(q),
              )
              .map((h) => (
                <article key={h.number} className={styles.codexCard}>
                  <div className={styles.cardHeaderRow}>
                    <span className={styles.kickerBadge}>
                      House {h.number} · {h.sanskrit} Bhāva
                    </span>
                    <span className={styles.diffBadge}>{h.classifications.join(" · ")}</span>
                  </div>
                  <h3>{h.title}</h3>
                  <dl className={styles.miniDl}>
                    <div>
                      <dt>Outer Arena</dt>
                      <dd>{h.concrete.join(", ")}</dd>
                    </div>
                    <div>
                      <dt>Inner Meaning</dt>
                      <dd>{h.inner.join(", ")}</dd>
                    </div>
                    <div>
                      <dt>People</dt>
                      <dd>{h.people.join(", ")}</dd>
                    </div>
                  </dl>
                  <p className={styles.codexHook}>
                    <em>Core Question:</em> {h.developmentalQuestion}
                  </p>
                </article>
              ))}
          </div>
        )}

        {tab === "vargas" && (
          <div className={styles.codexGrid}>
            {SUPPORTED_VARGAS.map((v) => VARGA_METADATA[v])
              .filter(
                (v) =>
                  !q ||
                  `${v.id} ${v.sanskrit} ${v.title} ${v.lifeDomain} ${v.zeroMemoryFormula}`
                    .toLowerCase()
                    .includes(q),
              )
              .map((v) => (
                <article key={v.id} className={styles.codexCard}>
                  <div className={styles.cardHeaderRow}>
                    <span className={styles.kickerBadge}>
                      {v.id} · {v.sanskrit}
                    </span>
                    <span className={styles.diffBadge}>
                      {v.divisions} × {v.segmentText}
                    </span>
                  </div>
                  <h3>{v.title}</h3>
                  <p className={styles.subtleText}>{v.lifeDomain}</p>
                  <dl className={styles.miniDl}>
                    <div>
                      <dt>Root House & Kārakas</dt>
                      <dd>
                        H{v.rootHouse} · {v.karakas.join(", ")}
                      </dd>
                    </div>
                    <div>
                      <dt>Zero-Memory Construction</dt>
                      <dd>{v.zeroMemoryFormula}</dd>
                    </div>
                  </dl>
                  <p className={styles.codexHook}>
                    <strong>How to Read:</strong> {v.readingRule}
                  </p>
                </article>
              ))}
          </div>
        )}

        {tab === "nakshatras" && (
          <div className={styles.codexGrid}>
            {nakshatraProfiles
              .filter(
                (n) =>
                  !q ||
                  `${n.name} ${n.lord} ${n.deity} ${n.symbol} ${n.shakti} ${n.span}`
                    .toLowerCase()
                    .includes(q),
              )
              .map((n) => (
                <article key={n.id} className={styles.codexCard}>
                  <div className={styles.cardHeaderRow}>
                    <span className={styles.kickerBadge}>
                      #{n.number} · {n.lord} ({VIMSHOTTARI_YEARS[n.lord as PlanetName]}y)
                    </span>
                    <span className={styles.diffBadge}>{n.motivation}</span>
                  </div>
                  <h3>{n.name}</h3>
                  <p className={styles.subtleText}>{n.span}</p>
                  <dl className={styles.miniDl}>
                    <div>
                      <dt>Deity & Symbol</dt>
                      <dd>
                        {n.deity} · {n.symbol}
                      </dd>
                    </div>
                    <div>
                      <dt>Śakti (Power)</dt>
                      <dd>{n.shakti}</dd>
                    </div>
                    <div>
                      <dt>4 Pādas → D9</dt>
                      <dd>{n.padas.map((p) => `P${p.pada}:${p.navamsha.slice(0, 3)}`).join(" · ")}</dd>
                    </div>
                  </dl>
                  <p className={styles.codexHook}>{n.teachingHook}</p>
                </article>
              ))}
          </div>
        )}

        {tab === "glossary" && (
          <div className={styles.codexGrid}>
            {glossary
              .filter(
                (entry) =>
                  !q ||
                  `${entry.term} ${entry.transliteration} ${entry.plainEnglish} ${entry.category}`
                    .toLowerCase()
                    .includes(q),
              )
              .map((entry) => (
                <article key={entry.term} className={styles.codexCard}>
                  <div className={styles.cardHeaderRow}>
                    <span className={styles.kickerBadge}>
                      {entry.transliteration}
                      {entry.devanagari ? ` · ${entry.devanagari}` : ""}
                    </span>
                    <span className={styles.diffBadge}>{entry.category}</span>
                  </div>
                  <h3>{entry.term}</h3>
                  <p>{entry.plainEnglish}</p>
                  {entry.related.length > 0 && (
                    <p className={styles.subtleText}>
                      Related: {entry.related.join(", ")}
                    </p>
                  )}
                </article>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
