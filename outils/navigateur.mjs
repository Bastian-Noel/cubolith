/** Ouvre Chromium avec la carte graphique. CHROMIUM=<chemin> choisit un autre navigateur que le Chrome installé. */
import { chromium } from 'playwright-core';

export function lancer() {
  const { CHROMIUM } = process.env;
  return chromium.launch({
    ...(CHROMIUM ? { executablePath: CHROMIUM } : { channel: 'chrome' }),
    headless: true,
    args: ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])],
  });
}
