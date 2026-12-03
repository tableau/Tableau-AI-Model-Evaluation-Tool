/**
 * The browser DOM for the frontend's component tests: one happy-dom window
 * for the whole `bun test` process, whose globals are installed and removed
 * around the code that needs them. Used by `testing.cjs` (each component test
 * file) and by `testPreload.ts` (once, before any test file).
 */
const { GlobalRegistrator } = require('@happy-dom/global-registrator');

const STASH = Symbol.for('tableau-ai-eval.testing.happyDomGlobals');

function install() {
  const stash = globalThis[STASH];
  if (!stash) {
    const before = new Map();
    for (const key of Reflect.ownKeys(globalThis)) {
      before.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    }
    // jsdom never fetches external scripts; happy-dom logs an error for each
    // one it refuses (the dashboard panel's Tableau Embedding API script).
    GlobalRegistrator.register({
      url: 'http://localhost/',
      settings: {
        handleDisabledFileLoadingAsSuccess: true,
        // Browser-style catch-and-log hides runtime exceptions from bun test.
        disableErrorCapturing: true,
      },
    });
    const dom = new Map();
    const original = new Map();
    for (const key of Reflect.ownKeys(globalThis)) {
      const now = Object.getOwnPropertyDescriptor(globalThis, key);
      const was = before.get(key);
      if (!was || was.value !== now.value || was.get !== now.get) {
        dom.set(key, now);
        original.set(key, was);
      }
    }
    globalThis[STASH] = { dom, original, installed: true };
    return;
  }
  if (stash.installed) return;
  for (const [key, desc] of stash.dom) Object.defineProperty(globalThis, key, desc);
  stash.installed = true;
}

function uninstall() {
  const stash = globalThis[STASH];
  if (!stash || !stash.installed) return;
  for (const [key, desc] of stash.original) {
    if (desc) Object.defineProperty(globalThis, key, desc);
    else delete globalThis[key];
  }
  stash.installed = false;
}

module.exports = { install, uninstall };
