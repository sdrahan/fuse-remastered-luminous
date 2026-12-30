import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolveLanguage } from "../src/i18n.ts";
import en from "../src/locales/en.ts";
import de from "../src/locales/de.ts";
import { hintFor } from "../src/intro.ts";

test("explicit language wins, automatic follows browser order with English fallback", () => {
  assert.equal(resolveLanguage("en", ["de"]), "en");
  assert.equal(resolveLanguage("de", ["en-US"]), "de");
  assert.equal(resolveLanguage(null, ["de-CH", "en"]), "de");
  assert.equal(resolveLanguage("auto", ["fr", "de-AT"]), "de");
  assert.equal(resolveLanguage("auto", ["en-GB", "de-DE"]), "en");
  assert.equal(resolveLanguage("invalid", ["pt-BR"]), "en");
  assert.equal(resolveLanguage(null, []), "en");
});
test("both translations cover every interface label, setting and color", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.deepEqual(Object.keys(en).sort(), Object.keys(de).sort());
  for (const messages of [en, de]) {
    for (const [, key] of html.matchAll(/data-(?:label|text)="(\w+)"/g))
      assert.ok(messages[key]?.trim(), key);
    assert.equal(new Set(messages.colors).size, 10);
  }
});
test("German tutorial hints follow input and the actual fusion size", () => {
  assert.match(
    hintFor({ step: "drop", rotated: false }, "touch", de).action,
    /wischen/,
  );
  const second = hintFor({ step: "rotate", count: 6 }, "keyboard", de);
  assert.match(second.title, /6 korallrote/);
  assert.match(second.action, /Drehen/);
});
