"use client";
import { useState } from "react";
import type { Derivation } from "@/lib/laboratory/compiler";
import { entities, prerequisites } from "@/lib/knowledge/graph";
import { sourceById } from "@/lib/knowledge/sources";
import Dialog from "./Dialog";
import styles from "./Laboratory.module.css";
export default function WhyDialog({
  item,
  onClose,
  onResearch,
}: {
  item: Derivation;
  onClose: () => void;
  onResearch: (query: string) => void;
}) {
  const [tab, setTab] = useState<
    "knowledge" | "computation" | "interpretation"
  >("computation");
  const source = sourceById(item.sourceId),
    concept = entities.find((e) => e.id === item.conceptId),
    required = prerequisites(item.conceptId);
  return (
    <Dialog title={`Why? ${item.label}`} onClose={onClose}>
      <p className={styles.whyResult}>{item.value}</p>
      <span
        className={styles.badge}
        data-kind={
          item.status === "calculated"
            ? undefined
            : item.status === "inference"
              ? "hypothesis"
              : "rule"
        }
      >
        {item.status === "calculated"
          ? "Calculated fact"
          : `${item.status} mapping`}
      </span>
      <div className={styles.dialogTabs}>
        {(["knowledge", "computation", "interpretation"] as const).map((t) => (
          <button key={t} aria-pressed={t === tab} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      {tab === "computation" && (
        <ol className={styles.whyChain}>
          {item.steps.map((step, i) => (
            <li
              key={`${step.label}-${i}`}
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <span>{String(i + 1).padStart(2, "0")}</span>
              <div>
                <small>{step.label}</small>
                <strong>{step.value}</strong>
              </div>
            </li>
          ))}
        </ol>
      )}
      {tab === "knowledge" && (
        <div className={styles.prose}>
          <h3>{concept?.label ?? item.label}</h3>
          <p>{concept?.definition ?? item.note}</p>
          {required.length > 0 && (
            <>
              <h4>Build on these concepts</h4>
              <div className={styles.pills}>
                {required.map((e) => (
                  <button
                    className={styles.pill}
                    key={e.id}
                    onClick={() => onResearch(e.label)}
                  >
                    {e.label} ↗
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {tab === "interpretation" && (
        <div className={styles.prose}>
          <span className={styles.badge} data-kind="hypothesis">
            Interpretive boundary
          </span>
          <p>{item.note}</p>
          <p>
            A calculated relationship supplies evidence for a hypothesis. It
            does not determine a life event. Inspect ownership, condition,
            supporting factors and counter-evidence before synthesizing.
          </p>
        </div>
      )}
      <div className={styles.sourceNote}>
        <strong>{source?.title ?? "Teaching convention"}</strong>
        <p>{source?.note}</p>
        {source?.url && (
          <a href={source.url} target="_blank" rel="noreferrer">
            Read the source documentation ↗
          </a>
        )}
      </div>
    </Dialog>
  );
}
