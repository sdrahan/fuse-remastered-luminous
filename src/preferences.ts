// Display preferences are separate from runs. Shared replays read the
// viewer's preferences without writing to their saved game.
const key = "fuse.luminous.display";
const system = matchMedia("(prefers-reduced-motion: reduce)");
let quiet = false,
  contrast = false;
try {
  const data = JSON.parse(localStorage.getItem(key) ?? "null");
  quiet = data?.quiet === true;
  contrast = data?.contrast === true;
} catch {}

export const motion = {
  get matches() {
    return quiet || system.matches;
  },
  get system() {
    return system.matches;
  },
};
export const strongSymbols = () => contrast;
function apply() {
  document.documentElement.classList.toggle("quiet", motion.matches);
  document.documentElement.classList.toggle("contrast", contrast);
  window.dispatchEvent(new Event("fuse-motion"));
}
export function setDisplay(reduce: boolean, strong: boolean) {
  if (!system.matches) quiet = reduce;
  contrast = strong;
  try {
    localStorage.setItem(key, JSON.stringify({ quiet, contrast }));
  } catch {}
  apply();
}
system.addEventListener("change", apply);
apply();
