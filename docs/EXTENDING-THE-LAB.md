# Adding knowledge, rules and experiments

## Add a calculation

1. Put pure deterministic calculations in `lib/jyotish` or `lib/laboratory`, never inside a view.
2. State units, coordinate frame, indexing, time convention and domain of validity. Signs are zero-based, houses one-based, longitudes normalized to [0,360).
3. Return provenance and explicit limitations. Keep an astronomical input distinct from an experiment override.
4. Add tests at exact, immediately-before and immediately-after boundaries, plus independent fixtures where available.
5. Expose the calculation in `compilePlanet` (or another compiler function) as ordered input → transformation → output steps. Add a WHY action at its result.

Do not implement vargas with a generic longitude multiplier unless that construction is explicitly the chosen, documented rule for that varga. Add its type, construction and independent examples before exposing a selector.

## Add a declarative rule

`lib/knowledge/rules.ts` owns the `Condition` and `LabRule` contracts and evaluator. A rule has an ID, name, Sanskrit/transliteration, tradition, conditions, exceptions, modifiers, source ID, interpretation, confidence label, limits and related concepts.

The existing condition vocabulary supports relative angularity, angular house occupation, dignity matches and ownership of any house in a set. Add another discriminated condition kind and its pure evaluator when needed. Do not place opaque UI callbacks in rule data.

For example, the Yogakāraka role rule is represented as two ownership conditions:

```ts
conditions: [
  { kind: "owns", planet: "Venus", houses: [4, 7, 10] },
  { kind: "owns", planet: "Venus", houses: [5, 9] },
]
```

That is a structural role test, not a complete outcome prediction. Conditions must expose both successful and failed explanations. Keep absent coverage explicit: an empty exception list does not mean every possible cancellation was evaluated. Different traditions should use separate rule records with their own definitions and source IDs.

Add tests that make the rule fire, break one condition, trigger each implemented exception and verify each modifier. Where the original candidate detector remains in use for chart comparisons, keep the contracts distinct or deliberately reconcile them with migration tests; do not silently claim that both engines cover identical definitions.

## Add entities and relationships

`lib/knowledge/graph.ts` defines `KnowledgeEntity`, `KnowledgeEdge`, `EntityType` and `Relation`. Stable IDs use prefixes such as `graha:Saturn`, `rashi:9`, `bhava:10` and `concept:lordship`.

Every entity needs a useful definition, search aliases, epistemic status, source IDs and availability flag. Edges must resolve to existing entities and documented source IDs. Use `requires` for prerequisites. Keep that subgraph acyclic; `prerequisites()` performs transitive traversal.

The schema supports additional entity families (verse, case, event, bala, kāraka, arūḍha, etc.) without pretending those families are already populated. Add only verified or clearly labelled content. Dynamic occupation edges are generated from the current chart; synthetic charts must not acquire astronomical fact labels.

## Add a source or classical verse

`lib/knowledge/sources.ts` independently exposes source, chapter and verse records.

1. Identify the exact edition, translator, page and verse location and ensure the intended excerpt can be included.
2. Preserve the original wording and keep translation authorship explicit.
3. Verify that the cited passage actually supports the associated rule, including exceptions and scope.
4. Populate chapters/verses only after verification. Do not create guessed Sanskrit, verse numbers, translations or quotations.
5. Link rule IDs to the verified verse and entity graph. Distinguish classical, commentarial, traditional, modern, inferred and contested material.

Until this is done, keep a classical record in `awaiting-edition` status with no verses and display **Coming soon**. A bibliographic title is not a verified rule citation.

## Add a guided experiment

Add an authored prompt to `LearningPanels.tsx` and its scenario action to the shell. Build around:

- an observation the user can make;
- one explicit variable they can manipulate;
- a hypothesis entered before revealing the result;
- a comparison of changed and unchanged properties;
- a request for explanation and counter-evidence.

Use existing pure calculations for feedback. Do not invent competency scores or label authored responses as AI. Save the complete inputs and overrides with the learner's note.

## Persistence and compatibility

The existing `drishti.workspace.v2` format remains untouched. New experiments use `drishti.laboratory.v1`. Imports are validated before use and merge by stable ID. Changes to the stored shape require a versioned migration and malformed-input tests. Storage exceptions should surface an export/recovery path, not an optimistic “saved” message.

## Runtime types

`worker-runtime.d.ts` is generated by installed Wrangler, not handwritten. Keep application-specific optional bindings in `worker/bindings.d.ts`. The local laboratory does not require D1, an AI API key or a new account.
