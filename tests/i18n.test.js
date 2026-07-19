import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  getLanguage,
  hasTranslation,
  normalizeLanguage,
  resolveLanguage,
  setLanguage,
  t,
} from "../src/i18n.js";

test("language normalization accepts common Chinese and English tags", () => {
  assert.equal(normalizeLanguage("en-US"), "en");
  assert.equal(normalizeLanguage("zh-Hans-CN"), "zh-CN");
  assert.equal(normalizeLanguage("fr-FR"), null);
});

test("URL language takes precedence over storage and browser language", () => {
  assert.equal(
    resolveLanguage({
      search: "?lang=en",
      storedLanguage: "zh-CN",
      browserLanguage: "zh-CN",
    }),
    "en",
  );
  assert.equal(
    resolveLanguage({ storedLanguage: "en-US", browserLanguage: "zh-CN" }),
    "en",
  );
});

test("translations switch dynamic interface messages", () => {
  setLanguage("en", { persist: false });
  assert.equal(getLanguage(), "en");
  assert.equal(t("system.live"), "Live sync");
  assert.equal(t("location.custom"), "Custom observation point");

  setLanguage("zh-CN", { persist: false });
  assert.equal(t("system.live"), "实时同步");
});

test("every UI translation key exists in both languages", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  const keys = new Set();

  for (const match of html.matchAll(/data-i18n(?:-(?:aria-label|tooltip|text-node))?="([^"]+)"/g)) {
    keys.add(match[1]);
  }
  for (const match of main.matchAll(/\bt\("([^"]+)"/g)) keys.add(match[1]);

  for (const key of keys) {
    assert.equal(hasTranslation("zh-CN", key), true, `missing zh-CN translation: ${key}`);
    assert.equal(hasTranslation("en", key), true, `missing English translation: ${key}`);
  }
});
