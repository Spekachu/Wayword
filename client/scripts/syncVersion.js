#!/usr/bin/env node
/**
 * Syncs APP_VERSION from client/src/version.js into client/public/sw.js
 * so updating client/src/version.js keeps both the UI and service worker cache in sync.
 */
const fs = require('fs');
const path = require('path');

const VERSION_PATH = path.resolve(__dirname, '../src/version.js');
const SW_PATH = path.resolve(__dirname, '../public/sw.js');

const versionSrc = fs.readFileSync(VERSION_PATH, 'utf8');
const match = versionSrc.match(/APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
if (!match) {
  console.error('Could not find APP_VERSION in src/version.js');
  process.exit(1);
}

const version = match[1];
const swSrc = fs.readFileSync(SW_PATH, 'utf8');
const nextSw = swSrc.replace(
  /const APP_CACHE\s*=\s*['"]wayword-app-v[^'"]+['"];/,
  `const APP_CACHE = 'wayword-app-v${version}';`
);

if (nextSw !== swSrc) {
  fs.writeFileSync(SW_PATH, nextSw);
  console.log(`Synced sw.js APP_CACHE -> wayword-app-v${version}`);
}
