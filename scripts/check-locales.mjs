#!/usr/bin/env node
// Checks that every locale under locales/ has exactly the keys of locales/en.
// Plural keys follow each language's own plural forms (Intl.PluralRules), as
// i18next looks them up: "n_one"/"n_other" in English need "n_zero", "n_one",
// "n_two", "n_few", "n_many" and "n_other" in Arabic. A missing form would
// fall back to English.
// It also warns about values left identical to English (see ALLOWED_SAME).
// Usage: npm run i18n:check
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..", "locales");
const source = "en";

/** Flattens {"a": {"b": "x"}} into ["a.b"]. */
function keysOf(value, prefix = "") {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return [prefix];
  }
  return Object.entries(value).flatMap(([key, child]) =>
    keysOf(child, prefix ? `${prefix}.${key}` : key),
  );
}

const pluralSuffixes = ["zero", "one", "two", "few", "many", "other"];
const pluralPattern = new RegExp(`^(.*)_(${pluralSuffixes.join("|")})$`);

/** English's keys, with each plural key spread over the language's plural forms. */
function expectedKeys(sourceKeys, language) {
  const forms = new Intl.PluralRules(language).resolvedOptions().pluralCategories;
  const keys = new Set();
  for (const key of sourceKeys) {
    const match = key.match(pluralPattern);
    if (match && sourceKeys.has(`${match[1]}_other`)) {
      for (const form of forms) keys.add(`${match[1]}_${form}`);
    } else keys.add(key);
  }
  return keys;
}

/**
 * Values that may stay as in English: names of products, formats and keys,
 * and strings made only of placeholders and punctuation.
 */
const ALLOWED_SAME =
  /^(?:[\s\d{}()[\].,:;·/×%+\-–—…"'«»“”]|\{\{\w+\}\})*$|^(?:better-vault|Better Vault AI|Nib|ChatGPT|MCP|Pro|Max|Geist|DNA|PDF|CSV|TSV|JSON|XML|YAML|HTML|Markdown|Word|Excel|PowerPoint|model-id|meeting-notes|npx .*|.*\(\.\w+\))$/;

function flatten(value, prefix = "", out = {}) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    out[prefix] = value;
    return out;
  }
  for (const [key, child] of Object.entries(value))
    flatten(child, prefix ? `${prefix}.${key}` : key, out);
  return out;
}

function read(language, file) {
  return JSON.parse(readFileSync(join(root, language, file), "utf8"));
}

const sourceFiles = readdirSync(join(root, source)).filter((f) => f.endsWith(".json"));
const languages = readdirSync(root).filter(
  (entry) => entry !== source && statSync(join(root, entry)).isDirectory(),
);

let problems = 0;
let warnings = 0;
for (const language of languages) {
  for (const file of sourceFiles) {
    let target;
    try {
      target = read(language, file);
    } catch {
      console.error(`✗ ${language}/${file} is missing`);
      problems++;
      continue;
    }
    const expected = expectedKeys(new Set(keysOf(read(source, file))), language);
    const actual = new Set(keysOf(target));
    for (const key of expected) {
      if (!actual.has(key)) {
        console.error(`✗ ${language}/${file}: missing "${key}"`);
        problems++;
      }
    }
    for (const key of actual) {
      if (!expected.has(key)) {
        console.error(`✗ ${language}/${file}: extra "${key}" (not in ${source})`);
        problems++;
      }
    }
    const english = flatten(read(source, file));
    const translated = flatten(target);
    for (const [key, value] of Object.entries(translated)) {
      if (typeof value === "string" && value === english[key] && !ALLOWED_SAME.test(value)) {
        console.warn(`! ${language}/${file}: "${key}" is still in English: ${JSON.stringify(value)}`);
        warnings++;
      }
    }
  }
}

if (problems > 0) {
  console.error(`\n${problems} problem(s) found.`);
  process.exit(1);
}
console.log(
  `✓ ${languages.length + 1} locale(s) checked against "${source}" (${sourceFiles.length} namespaces).`,
);
if (warnings > 0) {
  console.warn(`${warnings} value(s) look untranslated. Translate them, or add real names to ALLOWED_SAME.`);
  if (process.argv.includes("--strict")) process.exit(1);
}
