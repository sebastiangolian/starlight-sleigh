import { lerp, smoothstep } from '../core/math';
import type { View } from './orbit';

/** Seconds without a touch until the title makes room for the scene. */
const PATIENCE = 45;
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

const swallow = (event: Event): void => {
  event.preventDefault();
  event.stopImmediatePropagation();
};

/**
 * Notices that nobody touches the title, and that somebody is there again.
 * The touch that wakes the game does nothing else, so nobody starts a night by accident.
 */
export class Onlooker {
  /** Seconds since the menu made room. */
  private watched: number | null = null;
  /** Seconds since anything was touched. */
  private untouched = 0;
  /** The event that still belongs to the touch which brought the menu back. */
  private rest = '';
  /** How far the mouse has gone without a stop, and when it moved last. */
  private readonly moved = { far: 0, at: 0 };

  /** `onWake`: `touched` is false when nobody has pressed anything, for example when the tab is hidden. */
  constructor(private readonly onWake: (touched: boolean) => void) {
    // Before everybody else.
    for (const type of ['pointerdown', 'keydown', 'keyup', 'click', 'wheel'] as const) window.addEventListener(type, (event) => this.wake(event), { capture: true });
    window.addEventListener('pointermove', (event) => this.move(event), { capture: true });
  }

  get isWatching(): boolean {
    return this.watched !== null;
  }

  /** Time goes by on the title. True when it has been left alone long enough. */
  wait(dt: number): boolean {
    if (this.watched !== null) this.watched += dt;
    else this.untouched += dt;
    return this.watched === null && this.untouched > PATIENCE;
  }

  start(): void {
    this.watched = 0;
    document.body.dataset.watching = '';
  }

  /** Another panel is open now. */
  stop(): void {
    this.watched = null;
    this.untouched = 0;
    delete document.body.dataset.watching;
  }

  /** Where the camera is meanwhile. */
  view(still: boolean): View | null {
    return this.watched === null ? null : viewAt(this.watched, still);
  }

  /** Somebody is there. True when that has ended the watching. */
  wake(event?: Event): boolean {
    this.untouched = 0;
    if (this.isRest(event)) {
      swallow(event!);
      return false;
    }
    if (this.watched === null) return false;
    const type = event?.type;
    // A click without a touch comes from a screen reader: whoever uses one has read the menu all the time and means the button.
    if (type === 'pointerdown' || type === 'keydown') swallow(event!);
    this.rest = type === 'pointerdown' ? 'click' : type === 'keydown' ? `key ${(event as KeyboardEvent).code}` : '';
    this.stop();
    this.onWake(type === 'pointerdown' || type === 'keydown' || type === 'click');
    return true;
  }

  /** Whether this still belongs to the touch or the key that brought the menu back: a key that is held presses buttons too, and Space does it when it goes up. */
  private isRest(event?: Event): boolean {
    const type = event?.type;
    if (type === 'pointermove' || type === 'wheel') return false;
    const { rest } = this;
    const isKey = (type === 'keydown' || type === 'keyup') && rest === `key ${(event as KeyboardEvent).code}`;
    if (isKey && type === 'keydown' && (event as KeyboardEvent).repeat) return true;
    // The end of it, or something new.
    if (type !== 'keyup' || isKey) this.rest = '';
    return (isKey && type === 'keyup') || (type === 'click' && rest === 'click');
  }

  /** A slow hand counts as well, but not a mouse that trembles because somebody walks by. */
  private move(event: PointerEvent): void {
    if (event.timeStamp - this.moved.at > 500) this.moved.far = 0;
    this.moved.at = event.timeStamp;
    this.moved.far += Math.abs(event.movementX) + Math.abs(event.movementY);
    if (this.moved.far > 8) this.wake(event);
  }
}
