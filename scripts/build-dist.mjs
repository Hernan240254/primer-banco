import { cpSync, rmSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "www");
const dest = join(root, "dist");

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const leftovers = [];
for (const file of walk(dest)) {
  if (!/\.(html|js|css|webmanifest|svg|json)$/i.test(file)) continue;
  const text = readFileSync(file, "utf8");
  if (text.includes("Primer banco")) leftovers.push(file);
}

if (leftovers.length) {
  console.error("Quedan referencias a «Primer banco»:");
  leftovers.forEach((f) => console.error(" -", f));
  process.exit(1);
}

console.log("dist listo desde www. Sin «Primer banco» visible.");
