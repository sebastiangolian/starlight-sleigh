import { afterEach, expect, test, vi } from 'vitest';
import { Flight } from '../src/game/flight';
import { landAt, quietNight } from '../src/game/nights';
import { autopilot } from '../src/game/pilot';
import { RULES } from '../src/game/rules';
import { Onlooker, viewAt } from '../src/ui/onlooker';

test('whoever looks on sees many lands and hardly ever a hit', () => {
  const lands = new Set<string>();
  let hits = 0;
  for (const seed of [1, 2, 3]) {
    const flight = new Flight(quietNight(seed), seed, RULES.gentle);
    for (let i = 0; i < 10 * 60 * 30; i++) {
      flight.step(autopilot(flight), 1 / 30);
      flight.hearts = flight.rules.hearts;
      lands.add(landAt(flight.night, flight.s).land);
      hits += flight.drainEvents().filter(({ type }) => type === 'hit').length;
    }
    expect(flight.phase).toBe('flying');
  }
  expect(lands.size).toBeGreaterThanOrEqual(6);
  expect(hits).toBeLessThan(10);
});

test('the camera of an onlooker never jumps and stays where the picture is good', () => {
  let last = viewAt(0);
  for (let time = 0; time < 400; time += 1 / 30) {
    const view = viewAt(time);
    expect(Math.abs(view.turn - last.turn)).toBeLessThan(0.03);
    expect(Math.abs(view.lift - last.lift)).toBeLessThan(0.01);
    expect(Math.abs(view.far - last.far)).toBeLessThan(0.3);
    expect(view.far).toBeGreaterThanOrEqual(12);
    last = view;
  }
});

test('with less motion the camera stays where it is', () => {
  expect(viewAt(0, true)).toEqual(viewAt(123, true));
});

/** An onlooker in a page without anything else, and what reaches the page after it. */
const page = () => {
  const target = new EventTarget();
  vi.stubGlobal('window', target);
  vi.stubGlobal('document', { body: { dataset: {} } });
  const woken: boolean[] = [];
  const onlooker = new Onlooker((touched) => woken.push(touched));
  const heard: string[] = [];
  for (const type of ['pointerdown', 'keydown', 'keyup', 'click']) target.addEventListener(type, () => heard.push(type));
  const send = (type: string, more: object = {}) => target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), more));
  return { onlooker, woken, heard, send };
};

afterEach(() => vi.unstubAllGlobals());

test('only a title that nobody touches makes room', () => {
  const { onlooker, send } = page();
  expect(onlooker.wait(40)).toBe(false);
  send('keydown');
  expect(onlooker.wait(40)).toBe(false);
  expect(onlooker.wait(10)).toBe(true);
});

test('the touch that wakes the game does nothing else, the next one does', () => {
  const { onlooker, woken, heard, send } = page();
  onlooker.start();
  send('pointerdown');
  send('click');
  expect(heard).toEqual([]);
  expect(onlooker.isWatching).toBe(false);
  onlooker.start();
  send('keydown');
  send('keyup');
  expect(heard).toEqual([]);
  expect(woken).toEqual([true, true]);
  send('keydown');
  send('click');
  send('keyup');
  expect(heard).toEqual(['keydown', 'click', 'keyup']);
});

test('a touch that became a swipe takes nothing from the next key', () => {
  const { onlooker, heard, send } = page();
  onlooker.start();
  send('pointerdown');
  send('keydown');
  send('click');
  expect(heard).toEqual(['keydown', 'click']);
});

test('a key that is held does nothing until it is pressed again', () => {
  const { onlooker, heard, send } = page();
  onlooker.start();
  send('keydown', { code: 'Enter' });
  send('keydown', { code: 'Enter', repeat: true });
  send('keydown', { code: 'Enter', repeat: true });
  send('keyup', { code: 'Enter' });
  expect(heard).toEqual([]);
  send('keydown', { code: 'Enter' });
  expect(heard).toEqual(['keydown']);
});

test('the button that a screen reader presses is meant', () => {
  const { onlooker, woken, heard, send } = page();
  onlooker.start();
  send('click');
  expect(heard).toEqual(['click']);
  expect(woken).toEqual([true]);
});

test('a slow mouse wakes it, one that only trembles does not', () => {
  const { onlooker, send } = page();
  onlooker.start();
  for (let i = 0; i < 20; i++) send('pointermove', { movementX: 1, movementY: 0 });
  expect(onlooker.isWatching).toBe(false);
  const other = page();
  other.onlooker.start();
  const now = vi.spyOn(Event.prototype, 'timeStamp', 'get');
  for (let i = 1; i <= 20; i++) {
    now.mockReturnValue(i * 1000);
    other.send('pointermove', { movementX: 1, movementY: 0 });
  }
  now.mockRestore();
  expect(other.onlooker.isWatching).toBe(true);
});

test('a gamepad after a swipe loses no press', () => {
  const { onlooker, heard, send } = page();
  onlooker.start();
  send('pointerdown');
  onlooker.wake();
  send('click');
  expect(heard).toEqual(['click']);
});

test('a hidden tab wakes it without a touch', () => {
  const { onlooker, woken } = page();
  expect(onlooker.wake()).toBe(false);
  onlooker.start();
  expect(onlooker.view(false)).not.toBeNull();
  expect(onlooker.wake()).toBe(true);
  expect(onlooker.view(false)).toBeNull();
  expect(woken).toEqual([false]);
});
