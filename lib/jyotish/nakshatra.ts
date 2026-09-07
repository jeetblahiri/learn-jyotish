import { NAKSHATRAS, VIMSHOTTARI_SEQUENCE } from "./constants";
import type { NakshatraPosition } from "./types";
import { normalizeDegrees } from "./vargas";

const SPAN = 360 / 27;

export function nakshatraAt(longitude: number): NakshatraPosition {
  const value = normalizeDegrees(longitude);
  // A tiny index tolerance absorbs floating-point error at rational 3°20′ boundaries.
  // It is many orders below displayed/ephemeris precision; no astronomical rounding.
  const padaIndex = Math.min(107, Math.floor(value / (SPAN / 4) + 1e-12));
  const index = Math.floor(padaIndex / 4);
  const degreeWithin = Math.max(0, value - index * SPAN);
  return {
    index,
    name: NAKSHATRAS[index],
    lord: VIMSHOTTARI_SEQUENCE[index % 9],
    pada: (padaIndex % 4 + 1) as 1 | 2 | 3 | 4,
    degreeWithin,
    fractionElapsed: degreeWithin / SPAN,
  };
}
