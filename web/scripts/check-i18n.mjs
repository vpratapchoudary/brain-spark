// Fails the build if any locale is missing a key, has an extra one, or loses a {placeholder}.
import { readdirSync, readFileSync } from "node:fs";

const dir = new URL("../src/i18n/locales/", import.meta.url);
const load = (file) => JSON.parse(readFileSync(new URL(file, dir), "utf8"));

function flatten(value, prefix = "", out = new Map()) {
  for (const [key, child] of Object.entries(value)) {
    if (child && typeof child === "object") flatten(child, `${prefix}${key}.`, out);
    else out.set(prefix + key, (String(child).match(/\{\w+\}/g) ?? []).sort().join());
  }
  return out;
}

const reference = flatten(load("en.json"));
const problems = [];
for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const keys = flatten(load(file));
  for (const [key, slots] of reference) {
    if (!keys.has(key)) problems.push(`${file}: missing ${key}`);
    else if (keys.get(key) !== slots) problems.push(`${file}: placeholders differ in ${key}`);
  }
  for (const key of keys.keys()) if (!reference.has(key)) problems.push(`${file}: unknown ${key}`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
