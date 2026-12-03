/**
 * Loaded once by `bun test` before any test file (see `bunfig.toml`).
 *
 * `react-dom` decides when it is first loaded whether it is running in a
 * browser, and keeps the answer for the life of the process. Loaded without a
 * browser `document`, it stops listening for typing in text fields: a click
 * still reaches a component, a field's `onChange` never does. `bun test` runs
 * every test file in one process and in no fixed order, and only component
 * tests install a DOM (`testing.cjs`), so whenever a file that merely imports
 * a component ran first, every later test that types into a field waited out
 * its whole time limit (the two "save the address" tests of the dashboard
 * panel, on some CI machines and not others).
 *
 * Loading `react-dom` here, with the DOM in place, makes the order
 * irrelevant. The DOM is removed again so that test files without one start
 * as before; it is the same window the component tests install later.
 */
const { install, uninstall } = require("./testDom.cjs");

install();
try {
  require("react-dom");
} finally {
  uninstall();
}
