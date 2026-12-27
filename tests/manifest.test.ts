import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

interface Picture { src: string; sizes: string; type: string }
const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as { icons: Picture[]; screenshots: Picture[]; shortcuts: { url: string; icons: Picture[] }[] };

/** Width and height from the header of a PNG or a JPEG. */
const sizeOf = (file: string): string => {
  const bytes = readFileSync(file);
  if (file.endsWith('.png')) return `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;
  let at = 2;
  // The frame of a JPEG holds its size; everything before it is skipped.
  while (![0xc0, 0xc1, 0xc2].includes(bytes[at + 1]!)) at += 2 + bytes.readUInt16BE(at + 2);
  return `${bytes.readUInt16BE(at + 7)}x${bytes.readUInt16BE(at + 5)}`;
};

test('every picture of the installed game is there and as large as it says', () => {
  for (const { src, sizes } of [...manifest.icons, ...manifest.screenshots, ...manifest.shortcuts.flatMap(({ icons }) => icons)]) {
    expect(existsSync(`public/${src}`), src).toBe(true);
    expect(sizeOf(`public/${src}`), src).toBe(sizes);
  }
});

test('shortcuts stay inside the game', () => {
  for (const { url } of manifest.shortcuts) expect(new URL(url, 'https://game.example/sleigh/').pathname).toBe('/sleigh/');
});
