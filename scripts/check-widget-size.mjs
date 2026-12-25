// Usage: node scripts/check-widget-size.mjs [path/to/widget.js]
// Fails (exit 1) if minified+gzip size is over the budget. Run in CI.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";

const file = resolve(process.argv[2] ?? "widget.js");
const BUDGET = 22 * 1024; // README promises "<22 KB gzip"

if (!existsSync(file)) {
  console.error(`File not found: ${file}\nPass the real path, e.g. node scripts/check-widget-size.mjs src/widget.js`);
  process.exit(2);
}

// Source goes in via stdin so esbuild never has to resolve a path.
const min = execFileSync("npx", ["--yes", "esbuild", "--minify", "--loader=js", "--log-level=error"], {
  input: readFileSync(file),
  maxBuffer: 1 << 28,
  shell: process.platform === "win32", // npx is npx.cmd on Windows
});
const gz = gzipSync(min, { level: 9 }).length;
const kb = (n) => (n / 1024).toFixed(1) + " KB";
console.log(`${file}: minified ${kb(min.length)}, gzip ${kb(gz)} (budget ${kb(BUDGET)})`);
if (gz >= BUDGET) {
  console.error("Over budget: trim widget.js or update the README claim.");
  process.exit(1);
}