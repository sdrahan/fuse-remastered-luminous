// Installation is optional. Saves remain independent of the worker cache.
type InstallPrompt = Event & { prompt(): Promise<unknown> };
let install: InstallPrompt | undefined;
let status = import.meta.env.PROD
  ? "Offline play unavailable"
  : "Development build";
function update() {
  const state = document.getElementById("offline-state");
  if (state) state.textContent = status;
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
  status = "Preparing offline play…";
  try {
    const registration = await navigator.serviceWorker.register("/sw.js", {
      updateViaCache: "none",
    });
    function checkUpdate() {
      if (registration.waiting && registration.active) {
        status = "Update ready on next launch";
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
          status = "Offline download incomplete";
          update();
        }
      });
    }
    await navigator.serviceWorker.ready;
    status = "Ready offline";
    checkUpdate();
  } catch {
    status = "Offline play unavailable";
  }
  update();
}

export function offlineInfo(saved: boolean) {
  const row = document.createElement("div");
  row.className = "availability";
  row.innerHTML = '<span id="offline-state"></span><span></span>';
  row.firstElementChild!.textContent = status;
  row.lastElementChild!.textContent = saved
    ? "Autosave on"
    : "Save unavailable";
  const button = document.createElement("button");
  button.id = "install";
  button.textContent = "Install Fuse";
  button.hidden = !install;
  button.onclick = async () => {
    const prompt = install;
    install = undefined;
    update();
    await prompt?.prompt().catch(() => {});
  };
  return [row, button];
}
