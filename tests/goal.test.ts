import { expect, test } from 'vitest';
import { NIGHTS } from '../src/game/nights';
import { isThrown, wishesOf } from '../src/game/wishes';
import { stillOpen, type Progress } from '../src/progress';
import { nextGoal, throwsOnly } from '../src/ui/panels/goal';

const full = (): Progress => Object.fromEntries(NIGHTS.map(({ id }) => [id, { rating: 3, score: 1, wishes: [] as number[] }]));

test('with One button only what is thrown is a goal', () => {
  const progress = full();
  for (;;) {
    const open = stillOpen(progress, null, true);
    if (!open) break;
    const goal = nextGoal(progress, 'gentle', 0, true)!;
    const wish = wishesOf(open.id).findIndex(({ text }) => goal.endsWith(text));
    expect(wish, goal).toBeGreaterThanOrEqual(0);
    expect(isThrown(wishesOf(open.id)[wish]!), goal).toBe(true);
    progress[open.id]!.wishes!.push(wish);
  }
  // Steered letters are left, and wreaths. Another kind of flight can still have them.
  expect(nextGoal(progress, 'gentle', 0, true)).toBeNull();
  expect(nextGoal(progress, 'gentle', 0)).not.toBeNull();
});

test('One button counts only on gentle flights', () => {
  expect(throwsOnly({ level: 'gentle', single: true })).toBe(true);
  expect(throwsOnly({ level: 'classic', single: true })).toBe(false);
});
