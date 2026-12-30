import en from "./locales/en.ts";
import de from "./locales/de.ts";

const translations = { en, de } satisfies Record<string, typeof en>;
type Language = keyof typeof translations;
const key = "fuse.luminous.language";

export function resolveLanguage(
  choice: string | null,
  languages: readonly string[],
): Language {
  if (choice === "en" || choice === "de") return choice;
  for (const tag of languages) {
    const base = tag.toLowerCase().split("-")[0];
    if (base === "de" || base === "en") return base;
  }
  return "en";
}

export let preference = "auto";
export let tr = en;
let numbers = new Intl.NumberFormat("en-US");
export const fmt = (n: number) => numbers.format(n);

export function applyLanguage(value?: string) {
  try {
    if (value === undefined) value = localStorage.getItem(key) ?? "auto";
    else localStorage.setItem(key, value);
  } catch {}
  preference = value === "de" || value === "en" ? value : "auto";
  const lang = resolveLanguage(
    preference,
    navigator.languages.length ? navigator.languages : [navigator.language],
  );
  document.documentElement.lang = lang;
  tr = translations[lang];
  numbers = new Intl.NumberFormat(lang === "de" ? "de-DE" : "en-US");
  translateLabels(document);
}

type Label = Exclude<keyof typeof en, "colors">;
export function translateLabels(root: ParentNode) {
  for (const node of root.querySelectorAll<HTMLElement>("[data-text]"))
    node.textContent = tr[node.dataset.text as Label];
  for (const node of root.querySelectorAll<HTMLElement>("[data-label]")) {
    const label = tr[node.dataset.label as Label];
    node.setAttribute("aria-label", label);
    if (node.hasAttribute("title"))
      node.title = label + (node.dataset.suffix ?? "");
  }
}
