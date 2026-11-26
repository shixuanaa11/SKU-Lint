/**
 * Test-only shim for restricted Windows sandboxes.
 *
 * Vite 7 calls `child_process.exec("net use")` on Windows to detect mapped
 * network drives. Under a strict file sandbox that spawn is denied with EPERM,
 * which aborts Vitest before any test loads. When DSH_SANDBOX_SHIM=1 we replace
 * `exec` with a callback error so Vite takes its documented fallback to
 * `fs.realpathSync` and the suite can run in-process.
 *
 * This file is never imported by the app; it is only used by
 * `pnpm test:sandbox`.
 */
if (process.env.DSH_SANDBOX_SHIM === "1") {
  const childProcess = require("node:child_process");
  childProcess.exec = function execShim(_command, options, callback) {
    const done = typeof options === "function" ? options : callback;
    if (typeof done === "function") {
      process.nextTick(() => done(new Error("spawn disabled by sandbox shim")));
    }
    return {
      stdout: { on() {} },
      stderr: { on() {} },
      on() {},
      kill() {},
    };
  };
}
