import { lerp, smoothstep } from '../core/math';
import type { View } from './orbit';

/** Seconds without a touch until the title makes room for the scene. */
export const PATIENCE = 45;
/** Seconds that a view stays, and how long the camera needs to the next one. */
const STAY = 16;
const WAY = 6;
/** Even while it stays it goes slowly around, so nothing looks frozen. Radians per second. */
const DRIFT = 0.012;

/** Behind the sleigh, beside it, in front of the reindeer, and from far above. Always the shorter way from one to the next. */
const VIEWS: readonly View[] = [
  { turn: 0.3, lift: 0.3, far: 24 },
  { turn: -0.8, lift: 0.14, far: 14 },
  { turn: -2.4, lift: 0.16, far: 15 },
  { turn: -0.9, lift: 0.34, far: 28 },
  { turn: 0, lift: 0.5, far: 30 },
  { turn: 1.1, lift: 0.12, far: 16 },
  { turn: 2.3, lift: 0.18, far: 18 },
  { turn: 0.8, lift: 0.36, far: 30 },
];

/** Where the camera is after some seconds of looking on. `still`: people who asked for less motion keep one view. */
export const viewAt = (time: number, still = false): View => {
  if (still) return VIEWS[0]!;
  const n = Math.floor(time / STAY);
  const into = time - n * STAY;
  const [from, to] = [VIEWS[n % VIEWS.length]!, VIEWS[(n + 1) % VIEWS.length]!];
  const t = smoothstep(STAY - WAY, STAY, into);
  return {
    turn: lerp(from.turn + into * DRIFT, to.turn, t),
    lift: lerp(from.lift, to.lift, t),
    far: lerp(from.far, to.far, t),
  };
};
