import { tr } from "./i18n";
// Installation is optional. Saves remain independent of the worker cache.
type InstallPrompt = Event & { prompt(): Promise<unknown> };
let install: InstallPrompt | undefined;
let status: Exclude<keyof typeof tr, "colors"> = import.meta.env.PROD
  ? "offlineMissing"
  : "dev";
function update() {
  const state = document.getElementById("offline-state");
  if (state) state.textContent = tr[status];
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
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  status = "preparing";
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
    status = "ready";
    checkUpdate();
  } catch {
    status = "offlineMissing";
  }
  update();
}

export function offlineInfo(saved: boolean) {
  const row = document.createElement("div");
  row.className = "availability";
  row.innerHTML = '<span id="offline-state"></span><span></span>';
  row.firstElementChild!.textContent = tr[status];
  row.lastElementChild!.textContent = saved ? tr.saving : tr.saveError;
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
