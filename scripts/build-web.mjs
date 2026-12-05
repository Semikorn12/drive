/**
 * Builds the browser preview for GitHub Pages into ./dist-web
 *   npm run build:web
 * The site is served at https://<user>.github.io/drive/ → base URL /drive.
 */
import { execSync } from 'node:child_process';
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const OUT = 'dist-web';
const BASE = process.env.EXPO_BASE_URL ?? '/drive';
// Unique id per build. The app compares it with version.json to notice a newer deploy
// (GitHub Pages lets browsers cache index.html for 10 minutes).
let sha = 'local';
try {
  sha = execSync('git rev-parse --short HEAD').toString().trim();
} catch {
  // not a git checkout – fine
}
const BUILD_ID = `${sha}-${Date.now().toString(36)}`;

rmSync(OUT, { recursive: true, force: true });
execSync(`npx expo export --platform web --output-dir ${OUT} --clear`, {
  stdio: 'inherit',
  env: { ...process.env, EXPO_BASE_URL: BASE, EXPO_PUBLIC_BASE_URL: BASE, EXPO_PUBLIC_BUILD_ID: BUILD_ID },
});
writeFileSync(`${OUT}/version.json`, JSON.stringify({ build: BUILD_ID }));
// Feel like an app on the iPhone: light browser bars matching the app, and full screen (no Safari bars)
// when started from the home screen ("Zum Home-Bildschirm").
const head = [
  '<meta name="theme-color" content="#070F2B">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
  '<meta name="apple-mobile-web-app-title" content="Dr!ve">',
  `<link rel="apple-touch-icon" href="${BASE}/apple-touch-icon.png">`,
  `<link rel="manifest" href="${BASE}/manifest.webmanifest">`,
  // #root pinned to all four screen edges: on the iPhone home screen a 100% height ends above the
  // home indicator and leaves a grey strip under the tab bar.
  '<style>html,body{background:#070F2B;overscroll-behavior:none;margin:0}#root{position:fixed;top:0;right:0;bottom:0;left:0}</style>',
].join('');
let html = readFileSync(`${OUT}/index.html`, 'utf8');
html = html.replace(/<meta name="viewport" content="([^"]*)"/, (_m, c) =>
  `<meta name="viewport" content="${c.includes('viewport-fit') ? c : c + ', viewport-fit=cover'}"`,
);
html = html.replace('</head>', `${head}</head>`);
writeFileSync(`${OUT}/index.html`, html);

// GitHub Pages: don't run Jekyll (it would hide the "_expo" folder) …
writeFileSync(`${OUT}/.nojekyll`, '');
// … and serve the app for every path (single-page app).
copyFileSync(`${OUT}/index.html`, `${OUT}/404.html`);
console.log(`\n✓ Web preview built in ${OUT}/`);
