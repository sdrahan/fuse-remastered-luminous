import { motionButton, setPanorama } from "./landscape";
import { offlineInfo, prepareOffline } from "./offline";
import {
  initialRecords,
  initialRun,
  type Run,
  recordTurn,
  type Records,
  type Highlight,
} from "./records";
import { mix, wake, rotateCue, landingCue } from "./audio";
import { gesture } from "./gesture";
import "@fontsource-variable/outfit/index.css";
import "./style.css";
import {
  center,
  drop,
  move,
  rotate,
  start,
  type Game,
  type Aim,
} from "./engine";
import { eclipseDemo } from "./eclipse";
import {
  spectrum,
  instructions,
  recordSheet,
  runSheet,
  celebrateBest,
  display,
  el,
  fall,
  fuse,
  preview,
  spawn,
  stats,
} from "./view";

type Session = {
  game: Game;
  best: number;
  aim: Aim;
  sound: boolean;
  music?: boolean;
  records?: Records;
  run?: Run;
};
const key = "fuse.luminous.v1";
const fresh = (intro = false) =>
  start(crypto.getRandomValues(new Uint32Array(1))[0], intro);
function load(): Session {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    if (data?.game?.blocks && data.aim && data.game.next?.length === 2)
      return data;
  } catch {}
  return { game: fresh(true), best: 0, aim: center, sound: true };
}
let {
  game,
  best,
  aim,
  sound,
  music = sound,
  records = initialRecords(game),
  run = initialRun(game, best),
} = load();
let surpassedBest = game.score > 0 && game.score === best;
let saved = false;
function save() {
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ game, best, aim, sound, music, records, run }),
    );
    saved = true;
  } catch {
    saved = false;
  }
}
const dialog = document.querySelector("dialog")!;
let busy = false;
const back = el("return");
const board = document.querySelector("main")!;
function watchLake() {
  if (busy) return;
  wake();
  if (dialog.open) dialog.close("lake");
  board.inert = true;
  back.hidden = false;
  document.body.classList.add("panorama");
  setPanorama(true);
  back.focus();
}
el("watch").onclick = watchLake;
back.onclick = () => {
  back.hidden = true;
  board.inert = false;
  document.body.classList.remove("panorama");
  setPanorama(false);
  if (game.over) modal("over");
};
function modal(mode: "help" | "over" | "restart") {
  dialog.className = "";
  el("confirm").setAttribute("value", "new");
  const help = mode === "help",
    lost = mode === "over";
  el("title").textContent = help
    ? "How to play"
    : lost
      ? "Game over"
      : "Restart game?";
  if (help) {
    dialog.className = "help";
    el("copy").replaceChildren(instructions(), ...offlineInfo(saved));
  } else if (lost) {
    dialog.className = "finale";
    el("copy").replaceChildren(
      runSheet(run, game.score, best, () => {
        wake();
        dialog.close("runReplay");
      }),
    );
  } else {
    el("copy").textContent =
      "Your current run will end. Your best score will stay.";
  }
  if (lost) {
    const button = document.createElement("button");
    button.className = "summary";
    button.textContent = "Personal records  ›";
    button.onclick = showRecords;
    el("copy").append(button);
  }
  if (help || lost) {
    const watch = document.createElement("button");
    watch.className = "summary";
    watch.textContent = "Watch the lake  ›";
    watch.onclick = watchLake;
    el("copy").append(watch);
    if (help) el("copy").append(motionButton());
  }
  el("cancel").hidden = lost;
  el("cancel").textContent = help ? "Got it" : "Cancel";
  el("confirm").hidden = help;
  el("confirm").textContent = lost ? "Play again" : "Restart";
  dialog.returnValue = "";
  dialog.showModal();
}
dialog.oncancel = (e) => {
  if (game.over && dialog.className !== "records") e.preventDefault();
};
dialog.onclose = () => {
  if (dialog.returnValue === "runReplay" && run.stats.highlight) {
    void demonstrate(run.stats.highlight);
    return;
  }
  if (dialog.returnValue === "replay" && records.highlight) {
    void demonstrate(records.highlight);
    return;
  }
  if (game.over && dialog.className === "records") {
    modal("over");
    return;
  }
  if (dialog.returnValue === "preview") void demonstrate();
  if (dialog.returnValue === "new") {
    game = fresh();
    run = initialRun(game, best);
    surpassedBest = false;
    aim = center;
    display(game, aim, best);
    save();
  }
};
el("help").onclick = () => {
  if (!busy) modal("help");
};
el("restart").onclick = () => {
  if (!busy) modal("restart");
};
function syncAudio() {
  el("music").setAttribute("aria-pressed", String(music));
  el("sound").setAttribute("aria-pressed", String(sound));
  mix(music, sound);
}
syncAudio();
el("music").onclick = () => {
  music = !music;
  syncAudio();
  wake();
  save();
};
el("sound").onclick = () => {
  sound = !sound;
  syncAudio();
  wake();
  rotateCue();
  save();
};
function showRecords() {
  if (busy) return;
  dialog.className = "records";
  el("title").textContent = "Personal records";
  el("copy").replaceChildren(recordSheet(records, best));
  el("confirm").hidden = !records.highlight;
  el("confirm").textContent = "Replay chain";
  el("confirm").setAttribute("value", "replay");
  el("cancel").hidden = false;
  el("cancel").textContent = "Back";
  dialog.returnValue = "";
  if (!dialog.open) dialog.showModal();
  else el("cancel").focus();
}
el("records").onclick = showRecords;
el("guide").onclick = () => {
  if (busy) return;
  dialog.className = "guide";
  el("confirm").setAttribute("value", "preview");
  el("title").textContent = "Color chain";
  el("copy").innerHTML =
    "<p>Add up the matching blocks. On each drop, the first wave pays 2×, the next pays 3×, then 4× and so on.</p>";
  el("copy").append(spectrum());
  const hint = document.createElement("p");
  hint.textContent =
    "Match three black blocks to draw the board into one spark. This preview keeps your game intact.";
  el("copy").append(hint);
  el("cancel").hidden = false;
  el("cancel").textContent = "Back";
  el("confirm").hidden = false;
  el("confirm").textContent = "Watch eclipse";
  dialog.returnValue = "";
  dialog.showModal();
};
el("confirm").onclick = () => {
  if (dialog.className === "guide" || dialog.className === "records") wake();
};
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function demonstrate(clip?: Highlight) {
  busy = true;
  const { game: example, turn } = clip
    ? { game: clip.before, turn: drop(clip.before, clip.aim) }
    : eclipseDemo();
  const marker = el("demo");
  marker.textContent = clip
    ? "Replay · +" + clip.gain.toLocaleString("en-US")
    : "Preview · Eclipse";
  marker.hidden = false;
  document.body.classList.add("watching");
  try {
    display(example, clip?.aim ?? center, best);
    await pause(900);
    await resolveTurn(
      turn,
      example.unlocked,
      best,
      clip ? "Replay" : "Preview",
    );
    if (clip)
      marker.textContent = "Replay · +" + clip.gain.toLocaleString("en-US");
    await pause(1200);
  } finally {
    display(game, aim, best);
    document.body.classList.remove("watching");
    el("demo").hidden = true;
    busy = false;
    if (game.over) modal("over");
  }
}
let mouseColumn: number | undefined;
async function resolveTurn(
  turn: ReturnType<typeof drop>,
  unlocked: number,
  prior: number,
  demo?: "Replay" | "Preview",
) {
  await fall(turn.landed);
  landingCue();
  for (const [i, wave] of turn.waves.entries()) {
    if (demo) {
      const gain = wave.merges.reduce((total, m) => total + m.gain, 0);
      el("demo").textContent =
        demo +
        " · " +
        (i + 1) +
        " / " +
        turn.waves.length +
        " · +" +
        gain.toLocaleString("en-US");
    }
    await fuse(wave, i + 1, unlocked);
    unlocked = wave.unlocked;
    stats(wave, demo ? prior : Math.max(prior, wave.score));
    if (demo) await pause(360);
  }
}
async function play() {
  busy = true;
  const unlocked = game.unlocked;
  const turn = drop(game, aim);
  records = recordTurn(records, game, aim, turn);
  run.stats = recordTurn(run.stats, game, aim, turn);
  game = turn.game;
  const prior = best;
  best = Math.max(best, game.score);
  aim = center;
  save();
  await resolveTurn(turn, unlocked, prior);
  if (!surpassedBest && best > prior) {
    surpassedBest = true;
    if (prior > 0) celebrateBest();
  }
  if (game.over) modal("over");
  else {
    if (mouseColumn !== undefined) aim = move(center, mouseColumn - 1);
    spawn(game, aim);
    save();
  }
  busy = false;
}
function action(key: string, x?: number) {
  if (busy || dialog.open || game.over) return;
  if (key !== "aim") wake();
  const old = aim;
  if (key === "ArrowDown" || key === " ") {
    void play();
    return;
  }
  if (key === "ArrowUp") {
    aim = rotate(aim);
    rotateCue();
  } else aim = move(aim, x ?? aim.x + (key === "ArrowLeft" ? -1 : 1));
  if (old.x === aim.x && old.rotation === aim.rotation) return;
  preview(game, aim, old);
  save();
}
// Pointer taps should not leave Space bound to a previously clicked control.
document.addEventListener("click", (event) => {
  if (event.detail && event.target instanceof Element)
    event.target.closest("button")?.blur();
});
window.onkeydown = (e) => {
  const lakeKey =
    e.key.toLowerCase() === "l" && !e.ctrlKey && !e.metaKey && !e.altKey;
  if (!back.hidden) {
    if (lakeKey || e.key === "Escape") {
      e.preventDefault();
      if (!e.repeat) back.click();
    }
    return;
  }
  if (lakeKey && !dialog.open && !e.repeat) watchLake();

  if (
    dialog.open ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    !["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " "].includes(e.key)
  )
    return;
  if (e.key === " " && document.activeElement?.matches("button:focus-visible"))
    return;
  e.preventDefault();
  if (e.repeat && !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  if (document.activeElement instanceof HTMLButtonElement)
    document.activeElement.blur();
  mouseColumn = undefined;
  action(e.key);
};
document
  .querySelectorAll<HTMLButtonElement>("[data-action]")
  .forEach((button) => {
    button.onclick = () => {
      mouseColumn = undefined;
      action(button.dataset.action!);
    };
  });
const field = el("play");
let touch: { id: number; input: ReturnType<typeof gesture> } | undefined;
function track(e: PointerEvent) {
  const rect = field.getBoundingClientRect();
  mouseColumn = Math.floor((6 * (e.clientX - rect.left)) / rect.width);
  action("aim", mouseColumn - (aim.rotation % 2 ? 0 : 1));
}
field.oncontextmenu = (e) => e.preventDefault();
field.onpointerdown = (e) => {
  if (!e.isPrimary || busy) return;
  if (e.pointerType === "mouse") {
    if (e.button === 2) action("ArrowUp");
    else if (e.button === 0) {
      track(e);
      action("ArrowDown");
    }
  } else {
    mouseColumn = undefined;
    wake();
    field.setPointerCapture(e.pointerId);
    touch = {
      id: e.pointerId,
      input: gesture(e.clientX, e.clientY, field.clientWidth / 8),
    };
  }
};
field.onpointerleave = () => {
  mouseColumn = undefined;
};
field.onpointermove = (e) => {
  if (e.pointerType === "mouse") {
    track(e);
    return;
  }
  if (!touch || touch.id !== e.pointerId) return;
  const result = touch.input.update(e.clientX, e.clientY);
  if (result === "drop") action("ArrowDown");
  else if (typeof result === "number") action("aim", aim.x + result);
};
field.onpointerup = (e) => {
  if (touch?.id === e.pointerId) {
    if (touch.input.release() === "rotate") action("ArrowUp");
    touch = undefined;
  }
};
field.onpointercancel = () => {
  touch = undefined;
};
display(game, aim, best);
save();
if (game.over) modal("over");

void prepareOffline();
