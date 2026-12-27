import { NIGHTS } from '../../game/nights';
import type { Level } from '../../game/rules';
import { wishesOf } from '../../game/wishes';
import { suggested, totalCrowns, totalStars, type Progress } from '../../progress';

const number = new Intl.NumberFormat('en-US');

const isFull = (progress: Progress): boolean => totalStars(progress) === NIGHTS.length * 3;

/** "Zosia, 5" is somebody who writes, not a place in a table. */
export const writer = (from: string): string => from.replace(/, (\d+)$/, ' ($1)');

/** The first letter to this night that nobody has answered. */
const openLetter = (progress: Progress, id: string) => wishesOf(id).find((_, i) => !progress[id]?.wishes?.includes(i));

/** What a night still has for somebody who has a star on every one, as short as on its card. */
export const goalOn = (progress: Progress, id: string): string | null => {
  const { missing, wreaths } = progress[id] ?? {};
  if (missing) return `Only ${missing} more ${missing === 1 ? 'present' : 'presents'} for a star!`;
  if (!isFull(progress)) return null;
  const letter = openLetter(progress, id);
  return letter ? `${writer(letter.from)}: ${letter.text}` : wreaths ? null : 'Catch every wreath!';
};

/** One line for the title: where somebody who comes back goes on. Nothing for a new player. `dawn`: the furthest race against it, in metres. */
export const nextGoal = (progress: Progress, level: Level, dawn: number): string | null => {
  if (!totalStars(progress)) return null;
  const id = suggested(progress, level, null);
  const night = NIGHTS.find((one) => one.id === id);
  if (!night) return null;
  if (!progress[id]?.rating) return `Next on the journey: ${night.name}.`;
  if (level === 'daring' && !progress[id]?.crown) return `${night.name} still has a crown for you.`;
  const goal = level === 'daring' ? null : goalOn(progress, id);
  if (goal) return `${night.name}. ${goal}`;
  if (!isFull(progress)) return null;
  // Nothing is left on the usual journey. What comes then stands behind another button, and nobody finds it by chance.
  const crowns = NIGHTS.length - totalCrowns(progress);
  if (crowns) return `${crowns === 1 ? 'One crown waits' : `${crowns} crowns wait`} for you on Daring flights.`;
  return dawn ? `Race the dawn on Daring: can you get further than ${number.format(dawn)} metres?` : 'Race the dawn on Daring: how far can you get?';
};
