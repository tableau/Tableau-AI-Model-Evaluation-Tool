/**
 * `@testing-library/react` with a browser DOM, for the frontend's
 * component tests under `bun test`, providing the DOM before test imports.
 *
 * A component test imports from here instead of from `@testing-library/react`.
 * Bun evaluates a test file's CommonJS dependencies before the file's own
 * imports run, so registering the DOM from a separate side-effect import is
 * too late: testing-library's `screen` binds to `document.body` when it loads.
 * Requiring it from here, after the DOM is installed, gets the order right.
 *
 * The DOM is removed after the importing file's tests: `bun test` runs every
 * package's tests in one process, and happy-dom replaces globals (`fetch`,
 * `Response`, ...) that the server tests rely on. One happy-dom window is
 * created for the whole process and only its globals are installed and
 * removed, so the `screen` testing-library bound on first load stays valid.
 * This module drops itself from the require cache after each file, so the
 * next component test file to import it installs the DOM again.
 */
const { afterAll, afterEach } = require('bun:test');
const { install, uninstall } = require('./testDom.cjs');

install();
// React's act() warns unless the environment says it is a test environment.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const rtl = require('@testing-library/react');

// testing-library registers its auto-cleanup once, when it first loads, so a
// later test file has to unmount its own renders.
afterEach(async () => {
  try {
    const { message } = await import('./ui/overlays.tsx');
    rtl.act(() => message.destroy());
  } finally {
    try {
      rtl.cleanup();
    } finally {
      // Unmount first so effects can clean up; then cancel leftover browser work.
      await window.happyDOM.abort();
    }
  }
});

afterAll(async () => {
  try {
    await window.happyDOM.abort();
  } finally {
    uninstall();
    delete require.cache[__filename];
  }
});

module.exports = rtl;
