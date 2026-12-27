import { expect, test } from 'vitest';
import type { Settings } from '../src/store';
import { Visit } from '../src/visit';

const start = (own: Partial<Settings> = {}) => {
  const saved = { settings: { music: 3, effects: 3, picture: 'auto', level: 'classic', pair: false, single: false, ...own } as Settings };
  return { saved, visit: new Visit(saved) };
};

test('an offer counts until the title and never changes the own choice', () => {
  for (const [offer, level, pair] of [['dare', 'daring', false], ['two', 'gentle', true], ['child', 'gentle', false]] as const) {
    const { saved, visit } = start();
    visit.take(offer);
    expect(visit.settings).toMatchObject({ level, pair });
    expect(saved.settings).toMatchObject({ level: 'classic', pair: false });
    visit.end();
    expect(visit.settings).toEqual(saved.settings);
  }
});

test('the usual kind is an offer only for those who fly daring', () => {
  const { visit } = start({ level: 'gentle' });
  visit.take('usual');
  expect(visit.settings.level).toBe('gentle');
  const daring = start({ level: 'daring' }).visit;
  daring.take('usual');
  expect(daring.settings.level).toBe('classic');
});

test('what is chosen in a menu stays', () => {
  const { saved, visit } = start();
  visit.take('dare');
  visit.choose('level', 'gentle');
  visit.choose('pair');
  expect(saved.settings).toMatchObject({ level: 'gentle', pair: true });
  // One helps the other out.
  visit.choose('single');
  expect(saved.settings).toMatchObject({ pair: false, single: true });
  visit.end();
  expect(visit.settings).toMatchObject({ level: 'gentle', pair: false, single: true });
});

test('a child with the phone for a while chooses only for itself', () => {
  const { saved, visit } = start({ level: 'daring' });
  visit.take('child');
  expect(visit.isNew).toBe(true);
  expect(visit.choose('single')).toMatchObject({ level: 'gentle', single: true });
  expect(visit.settings).toMatchObject({ level: 'gentle', single: true });
  visit.choose('level', 'classic');
  expect(visit.settings.level).toBe('classic');
  expect(saved.settings).toMatchObject({ level: 'daring', single: false });
  visit.end();
  expect(visit.isNew).toBe(false);
  expect(visit.settings.level).toBe('daring');
});

test('another tab may bring other settings', () => {
  const { saved, visit } = start();
  saved.settings = { ...saved.settings, level: 'daring' };
  expect(visit.settings.level).toBe('daring');
});

test('help that a child asks for is not for the grown-up', () => {
  const { saved, visit } = start();
  visit.take('child');
  visit.choose('level', 'classic');
  visit.help();
  expect(visit.settings.level).toBe('gentle');
  expect(saved.settings.level).toBe('classic');
  visit.end();
  visit.help();
  expect(saved.settings.level).toBe('gentle');
});
