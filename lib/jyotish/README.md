# Drishti Jyotish domain engine

This package separates calculated positions, traditional teaching rules, and interpretive hypotheses. Its public API is exported from `index.ts`.

## Calculation

- `calculateChart({ date, latitude, longitude, settings, fixedAscendantSign })`
- `utcFromZonedParts(parts, ianaTimeZone)`
- `ayanamshaDegrees(date, mode)` and `AYANAMSHA_METADATA`
- Settings support Lahiri by default plus explicitly approximate Raman/KP comparisons, mean nodes, and an explicit true-node fallback warning.
- Each position includes sidereal longitude, sign, whole-sign house, degrees, daily speed, retrograde state, nakshatra/pada, and D1/D9/D10 signs.

The ayanamsha models and node longitude are learning-grade approximations. Consumers must display `chart.warnings`; they should not silently present these values as consultation-grade ephemeris output.

## Transparent rules

- `lordOfSign`, `lordOfHouse`, `housesRuled`, `functionalRole`
- `dignityOf`, `aspectsFrom`, `aspectsHouse`, `conjunctions`
- `dispositorChain`, `detectYogaCandidates`

Node aspects/dignities and yoga detections are deliberately labelled as tradition-dependent candidates where appropriate.

## Timing and synthesis

- `vimshottariTimeline`, `activeDashaAt`
- `transitContacts`, `contactsForNatalHouse`
- `synthesizeChart`, `chartFunctionalRoles`

Synthesis returns supporting, modifying, and counter-evidence with provenance. It uses qualitative evidence labels, never fabricated probabilities, and always returns interpretive limits.

## Laboratory integration

The new `lib/laboratory` layer preserves the astronomical chart and applies explicit immutable synthetic overrides. Its differences, WHY compiler and uncertainty sampler consume these pure APIs. `lib/knowledge` supplies declarative condition traces and graph/source records independently of the UI.

Boundary handling avoids floating-point loss when normalizing already-positive longitudes. Nakṣatra/pāda and varga subdivision indices include a 1e-12 index tolerance for rational boundaries; this is far below displayed or ephemeris precision.

The regression suite includes 56 tropical planetary coordinates and eight ascendants from Swiss Ephemeris 2.10.03 in Moshier mode. The fixture generator is `scripts/generate-ephemeris-fixture.py`. Its finite sample does not validate sidereal ayanamsha parity. The runtime still uses Astronomy Engine, not Swiss Ephemeris.
