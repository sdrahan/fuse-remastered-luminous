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
import { display, el, fall, fuse, preview, spawn, stats } from "./view";

type Session = { game: Game; best: number; aim: Aim; sound: boolean };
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
let { game, best, aim, sound } = load();
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ game, best, aim, sound }));
  } catch {
    /* Storage may be disabled. */
  }
}
let audio: AudioContext | undefined;
function tone(hz: number, length = 0.12) {
  if (!sound || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
  } catch {
    return;
  }
  if (audio.state === "suspended") void audio.resume();
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  osc.frequency.value = hz;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.065, now + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(now + length);
}
const dialog = document.querySelector("dialog")!;
let busy = false;
function modal(mode: "help" | "over" | "restart") {
  const help = mode === "help",
    lost = mode === "over";
  el("title").textContent = help
    ? "How to play"
    : lost
      ? "Game over"
      : "Restart game?";
  el("copy").innerHTML = help
    ? "<p>Connect three or more blocks of one color along their sides. They fuse at the leftmost spot in the lowest matching row. Chain fusions for bigger scores.</p><p>Keep the stack inside the board. A black match clears everything down to one black block.</p><p><b>Mouse</b> · Aim, click to drop, right-click to rotate.</p><p><b>Keys</b> · ← → move, ↑ rotate, ↓ or Space drop.</p><p><b>Touch</b> · Slide sideways, tap to rotate, swipe down to drop.</p>"
    : lost
      ? "You scored " + game.score.toLocaleString("en-US") + " points."
      : "Your current run will end. Your best score will stay.";
  el("cancel").hidden = lost;
  el("cancel").textContent = help ? "Got it" : "Cancel";
  el("confirm").hidden = help;
  el("confirm").textContent = lost ? "Play again" : "Restart";
  dialog.returnValue = "";
  dialog.showModal();
}
dialog.oncancel = (e) => {
  if (game.over) e.preventDefault();
};
dialog.onclose = () => {
  if (dialog.returnValue === "new") {
    game = fresh();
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
el("sound").setAttribute("aria-pressed", String(sound));
el("sound").onclick = () => {
  sound = !sound;
  el("sound").setAttribute("aria-pressed", String(sound));
  tone(660);
  save();
};
let mouseColumn: number | undefined;
async function play() {
  busy = true;
  tone(155, 0.23);
  const turn = drop(game, aim);
  game = turn.game;
  const prior = best;
  best = Math.max(best, game.score);
  aim = center;
  save();
  await fall(turn.landed);
  for (const [i, wave] of turn.waves.entries()) {
    tone(440 * 2 ** (Math.min(i, 6) / 4), 0.48);
    await fuse(wave, i + 1);
    stats(wave, Math.max(prior, wave.score));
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
  const old = aim;
  if (key === "ArrowDown" || key === " ") {
    void play();
    return;
  }
  if (key === "ArrowUp") {
    aim = rotate(aim);
    tone(390);
  } else aim = move(aim, x ?? aim.x + (key === "ArrowLeft" ? -1 : 1));
  if (old.x === aim.x && old.rotation === aim.rotation) return;
  preview(game, aim, old);
  save();
}
window.onkeydown = (e) => {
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
