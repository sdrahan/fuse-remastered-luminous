import { tr } from "./i18n";
// Installation is optional. Saves remain independent of the worker cache.
type InstallPrompt = Event & { prompt(): Promise<unknown> };
let install: InstallPrompt | undefined;
let status: "offlineMissing" | "update" | "incomplete" | undefined;
function showWarnings(row: HTMLElement) {
  const warnings = [
    status && tr[status],
    row.dataset.saveError && tr.saveError,
  ].filter(Boolean);
  row.textContent = warnings.join(" · ");
  row.hidden = !warnings.length;
}
function update() {
  const state = document.getElementById("offline-state");
  if (state) showWarnings(state);
  const button = document.getElementById("install");
  if (button) button.hidden = !install;
}
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  install = event as InstallPrompt;
  update();
});
window.addEventListener("appinstalled", () => {
  install = undefined;
  update();
});
export async function prepareOffline() {
  if (!import.meta.env.PROD) return;
  if (!("serviceWorker" in navigator)) {
    status = "offlineMissing";
    update();
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      updateViaCache: "none",
    });
    function checkUpdate() {
      if (registration.waiting && registration.active) {
        status = "update";
        update();
      }
    }
    function followInstall() {
      registration.installing?.addEventListener("statechange", checkUpdate);
    }
    registration.addEventListener("updatefound", followInstall);
    followInstall();
    const worker = registration.installing;
    if (worker && !registration.active) {
      worker.addEventListener("statechange", () => {
        if (worker.state === "redundant" && !registration.active) {
          status = "incomplete";
          update();
        }
      });
    }
    await navigator.serviceWorker.ready;
    status = undefined;
    checkUpdate();
  } catch {
    status = "offlineMissing";
  }
  update();
}

export function offlineInfo(saved: boolean) {
  const row = document.createElement("div");
  row.className = "availability";
  row.id = "offline-state";
  if (!saved) row.dataset.saveError = "true";
  showWarnings(row);
  const button = document.createElement("button");
  button.id = "install";
  button.textContent = tr.install;
  button.hidden = !install;
  button.onclick = async () => {
    const prompt = install;
    install = undefined;
    update();
    await prompt?.prompt().catch(() => {});
  };
  return [row, button];
}
