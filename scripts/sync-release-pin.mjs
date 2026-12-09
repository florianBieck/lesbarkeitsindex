#!/usr/bin/env node
// Writes the app version into the handover package, so deploy/ pins the release that
// `changeset version` just set. Run through `pnpm run version-packages`, not on its own.
import { readFileSync, writeFileSync } from 'node:fs';

const VERSION_SOURCE = 'apps/backend/package.json';
const COMPOSE_FILE = 'deploy/docker-compose.yml';
const README_FILE = 'deploy/README.md';
/** The two images a release publishes; the compose file pins both. */
const PINNED_IMAGES = ['backend', 'r-sidecar'];
const PIN_PATTERN = new RegExp(`(${PINNED_IMAGES.join('|')}):v\\d+\\.\\d+\\.\\d+`, 'g');
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

function readVersion() {
  const { version } = JSON.parse(readFileSync(VERSION_SOURCE, 'utf8'));
  if (typeof version !== 'string' || !VERSION_PATTERN.test(version)) {
    throw new Error(`${VERSION_SOURCE} has no release version (x.y.z): ${String(version)}`);
  }
  return version;
}

/** Returns the text with every pin set to the version, and how many pins it found. */
function pinTo(text, version) {
  const count = (text.match(PIN_PATTERN) ?? []).length;
  return { text: text.replace(PIN_PATTERN, `$1:v${version}`), count };
}

try {
  const version = readVersion();

  const compose = pinTo(readFileSync(COMPOSE_FILE, 'utf8'), version);
  if (compose.count !== PINNED_IMAGES.length) {
    throw new Error(
      `${COMPOSE_FILE} should pin ${PINNED_IMAGES.length} images, found ${compose.count}`,
    );
  }
  writeFileSync(COMPOSE_FILE, compose.text);

  // The README quotes the pins as an example of where the version stands.
  const readme = pinTo(readFileSync(README_FILE, 'utf8'), version);
  writeFileSync(README_FILE, readme.text);

  console.log(`deploy/ pins v${version}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
