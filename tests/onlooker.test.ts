import { expect, test } from 'vitest';
import { Flight } from '../src/game/flight';
import { landAt, quietNight } from '../src/game/nights';
import { autopilot } from '../src/game/pilot';
import { RULES } from '../src/game/rules';
import { viewAt } from '../src/ui/onlooker';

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
