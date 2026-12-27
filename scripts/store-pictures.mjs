// Takes the pictures that a phone or a browser shows before it installs the game.
// Start `npm run dev -- --port 5173` first, then run `node scripts/store-pictures.mjs`.
import { chromium } from '@playwright/test';

const port = process.argv[2] ?? 5173;
const WIDE = { viewport: { width: 1280, height: 720 } };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };
// Nights that were flown before, so the pictures show the game and not its first words of help.
const NIGHTS = Object.fromEntries(['hollow', 'pines', 'harbour', 'peaks', 'city', 'blizzard', 'candy'].map((id, i) => [id, { rating: i < 5 ? 3 : 2, score: 24000 + i * 3100 }]));

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const [name, device, night, seconds] of [
  ['wide-village', WIDE, 'hollow', 18.4],
  ['wide-candy', WIDE, 'candy', 24.6],
  ['phone-village', PHONE, 'hollow', 18.4],
  ['phone-candy', PHONE, 'candy', 24.6],
  ['phone-map', PHONE, null, 0],
]) {
  const context = await browser.newContext(device);
  await context.addInitScript((nights) => localStorage.setItem('starlight-sleigh', JSON.stringify({ nights })), NIGHTS);
  const page = await context.newPage();
  await page.goto(`http://localhost:${port}/?test&quality=high`);
  await page.waitForFunction(() => window.sleigh);
  if (night) {
    await page.evaluate(([id, time]) => {
      window.sleigh.auto = true;
      window.sleigh.start(id);
      window.sleigh.skip(time);
    }, [night, seconds]);
  } else await page.getByRole('button', { name: 'Start flying' }).click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `public/screens/${name}.jpg`, type: 'jpeg', quality: 74 });
  await context.close();
}
await browser.close();
