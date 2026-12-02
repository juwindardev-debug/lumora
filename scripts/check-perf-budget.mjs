/**
 * Performance-budget guardrail. Parses the Next.js build route table and fails
 * if any route's First Load JS exceeds the budget, or if shared JS is too big.
 * Run: pnpm build && node scripts/check-perf-budget.mjs
 */
import { execSync } from "node:child_process";

// Spec: "App shared JS budget < ~180 kB". Shared JS is what every page loads,
// so that's the hard budget. Per-route ceiling is looser (a page may carry its
// own feature JS) but still catches gross regressions — e.g. accidentally
// importing three/gsap into an app page would push it well past this.
const SHARED_BUDGET_KB = 180;
const ROUTE_BUDGET_KB = 230;

// Re-run a build to capture the table (next build prints it to stdout).
let out = "";
try {
  out = execSync("node node_modules/next/dist/bin/next build", { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
} catch {
  console.error("build failed");
  process.exit(1);
}

const rows = [];
for (const line of out.split("\n")) {
  // e.g. "├ ƒ /shop                       13.7 kB         173 kB"
  const m = line.match(/[┌├└]\s+[ƒ○●]\s+(\S+)\s+([\d.]+)\s*(B|kB|MB)\s+([\d.]+)\s*(B|kB|MB)/);
  if (m) {
    const firstLoad = toKb(parseFloat(m[4]), m[5]);
    rows.push({ route: m[1], firstLoad });
  }
}

function toKb(v, unit) {
  if (unit === "MB") return v * 1024;
  if (unit === "B") return v / 1024;
  return v;
}

const sharedMatch = out.match(/First Load JS shared by all\s+([\d.]+)\s*(B|kB|MB)/);
const shared = sharedMatch ? toKb(parseFloat(sharedMatch[1]), sharedMatch[2]) : null;

let failed = false;
if (shared !== null && shared > SHARED_BUDGET_KB) {
  console.error(`✗ shared JS ${shared.toFixed(1)} kB > ${SHARED_BUDGET_KB} kB budget`);
  failed = true;
}

const over = rows.filter((r) => r.firstLoad > ROUTE_BUDGET_KB);
for (const r of over) {
  console.error(`✗ route ${r.route} first-load ${r.firstLoad.toFixed(1)} kB > ${ROUTE_BUDGET_KB} kB`);
  failed = true;
}

if (failed) {
  process.exit(1);
}
const max = rows.reduce((a, r) => Math.max(a, r.firstLoad), 0);
console.log(`✓ perf budget OK — ${rows.length} routes, max route ${max.toFixed(1)} kB, shared ${shared?.toFixed(1)} kB (budget ${ROUTE_BUDGET_KB}/${SHARED_BUDGET_KB} kB)`);
