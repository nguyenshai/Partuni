// App coverage for the system tests. Active only with COVERAGE=1, for both Expo Web
// and this test run. Each page hands over window.__coverage__ before it unloads and
// at the end of its test; global teardown merges everything into coverage/.
import { randomUUID } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

const enabled = process.env.COVERAGE === '1';
const here = path.dirname(fileURLToPath(import.meta.url));
const mobile = path.resolve(here, '../../mobile');
const output = path.join(here, 'coverage');
const raw = path.join(output, 'raw');

function save(json) {
  if (json) writeFileSync(path.join(raw, `${randomUUID()}.json`), json);
}

async function collect(page) {
  if (!page.isClosed()) {
    save(await page.evaluate(() => window.__coverage__ && JSON.stringify(window.__coverage__)));
  }
}

// Returns a function that collects from every page still open in the context.
async function track(context) {
  await context.exposeBinding('partUniSaveCoverage', (_, json) => save(json));
  await context.addInitScript(() => {
    window.addEventListener('beforeunload', () => {
      if (window.__coverage__) window.partUniSaveCoverage(JSON.stringify(window.__coverage__));
    });
  });
  return async () => {
    for (const page of context.pages()) await collect(page);
  };
}

export const test = !enabled ? base : base.extend({
  // Every context goes through here: Playwright's own `context` fixture and the ones
  // tests open for a second user. Collect before each closes.
  browser: [async ({ browser }, use) => {
    const original = browser.newContext;
    browser.newContext = async (...args) => {
      const context = await original.apply(browser, args);
      const flush = await track(context);
      const close = context.close.bind(context);
      context.close = async (...options) => {
        await flush();
        return close(...options);
      };
      return context;
    };
    await use(browser);
    browser.newContext = original;
  }, { scope: 'worker' }],
});

export default function globalSetup() {
  if (!enabled) return undefined;
  rmSync(output, { recursive: true, force: true });
  mkdirSync(raw, { recursive: true });
  return report;
}

export function report() {
  // Babel and Istanbul come from the app's own node_modules (Jest already installs them).
  const require = createRequire(path.join(mobile, 'package.json'));
  const libCoverage = require('istanbul-lib-coverage');
  const libReport = require('istanbul-lib-report');
  const reports = require('istanbul-reports');
  const babel = require('@babel/core');
  const TestExclude = require('test-exclude');
  const config = require('./coverage.config.js');

  const files = readdirSync(raw);
  if (!files.length) {
    throw new Error('No coverage collected. Start Expo Web with COVERAGE=1 and --clear.');
  }
  const map = libCoverage.createCoverageMap({});
  for (const file of files) map.merge(JSON.parse(readFileSync(path.join(raw, file), 'utf8')));

  // Files no page ever evaluated (native-only, unused) still count, with zero hits.
  const seen = new Set(map.files().map(file => path.resolve(file).toLowerCase()));
  const exclude = new TestExclude(config);
  let unloaded = 0;
  for (const entry of readdirSync(mobile, { recursive: true })) {
    const file = path.join(mobile, entry);
    if (!/^(app|src)[\\/].*\.[jt]sx?$/.test(entry) || !exclude.shouldInstrument(file)) continue;
    if (seen.has(file.toLowerCase())) continue;
    const { metadata } = babel.transformFileSync(file, {
      cwd: mobile, babelrc: false, configFile: false, code: false,
      plugins: [
        ['@babel/plugin-syntax-typescript', { isTSX: file.endsWith('x') }],
        ['babel-plugin-istanbul', config],
      ],
    });
    if (!metadata.coverage) continue; // a types-only file has nothing to execute
    map.addFileCoverage(metadata.coverage);
    unloaded += 1;
  }

  const context = libReport.createContext({ dir: output, coverageMap: map });
  for (const name of ['text-summary', 'html', 'json-summary']) reports.create(name).execute(context);
  console.log(`Files: ${map.files().length}, never loaded: ${unloaded}. Report: ${output}`);
}
