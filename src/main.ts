import { tr, fmt, applyLanguage, preference, translateLabels } from "./i18n";
import { key, openSession, type Session } from "./session";
import { afterDrop, afterRotation, hintFor, type Input } from "./intro";
import { cascadePrefix, decodeCascade } from "./cascade";
import { copyControl } from "./share";
import { lakeEnabled, setLakeMotion, setPanorama } from "./landscape";
import { motion, setDisplay, strongSymbols } from "./preferences";
import { offlineInfo, prepareOffline } from "./offline";
import {
  initialRecords,
  discoveries,
  initialRun,
  recordTurn,
  type Highlight,
} from "./records";
import { mix, wake, rotateCue } from "./audio";
import { gesture } from "./gesture";
import "@fontsource-variable/outfit/index.css";
import "./style.css";
import { center, drop, move, rotate, start } from "./engine";
import { eclipseDemo } from "./eclipse";
import {
  spectrum,
  instructions,
  recordSheet,
  runSheet,
  waveStrip,
  showHint,
  welcome,
  celebrateBest,
  display,
  el,
  fall,
  fuse,
  preview,
  readBoard,
  spawn,
  stats,
} from "./view";

applyLanguage();
const shared = location.hash.startsWith(cascadePrefix);
const incoming = shared ? decodeCascade(location.hash) : undefined;
// A pasted fragment can navigate within the same document. Re-enter through
// startup so a pending animation or open dialog cannot own the new view.
window.addEventListener("hashchange", () => {
  if (shared || location.hash.startsWith(cascadePrefix)) location.reload();
});

const fresh = (intro = false) =>
  start(crypto.getRandomValues(new Uint32Array(1))[0], intro);
function newPlayer(): Session {
  return {
    game: fresh(true),
    best: 0,
    aim: center,
    sound: true,
    intro: { step: "drop", rotated: false },
  };
}
const storage = openSession(() => localStorage, newPlayer);
const savedSession = storage.session;
let {
  game,
  best,
  aim,
  sound,
  music = sound,
  musicLevel = 100,
  effectsLevel = 100,
  records = initialRecords(game),
  run = initialRun(game, best),
  intro,
} = savedSession ?? newPlayer();
let surpassedBest = game.score > 0 && game.score === best;
let saved = false;
const notice = el("saveNotice") as HTMLDialogElement;
let outdated = false;
function warn(title: string, message: string, reload = false) {
  outdated = reload;
  el("saveTitle").textContent = title;
  el("saveMessage").textContent = message;
  el("saveAction").textContent = reload ? tr.latest : tr.resume;
  if (!notice.open) notice.showModal();
}
notice.oncancel = (e) => {
  if (outdated) e.preventDefault();
};
notice.onclose = () => {
  if (outdated) location.reload();
};
function changed() {
  warn(tr.changed, tr.changedNote, true);
}
if (!shared) {
  const check = () => {
    if (storage.changed()) changed();
  };
  window.addEventListener("storage", (e) => {
    if (e.key === key || e.key === null) check();
  });
  window.addEventListener("pageshow", check);
}
let warned = false;
function save() {
  if (shared || outdated) return;
  const result = storage.save({
    game,
    best,
    aim,
    sound,
    music,
    musicLevel,
    effectsLevel,
    records,
    run,
    intro,
  });
  saved = result === "saved";
  if (result === "changed") changed();
  if (result === "unavailable" && !warned) {
    warned = true;
    warn(tr.noSave, tr.noSaveNote);
  }
}
const dialog = el("gameDialog") as HTMLDialogElement;
let busy = false;
let input: Input = matchMedia("(pointer: coarse)").matches ? "touch" : "mouse";
function updateHint() {
  showHint(hintFor(intro, input, tr));
}
function useInput(next: Input) {
  if (
    input === next ||
    !intro ||
    intro.step === "cascade" ||
    busy ||
    dialog.open
  )
    return;
  input = next;
  updateHint();
}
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
  el("title").textContent = help ? tr.help : lost ? tr.over : tr.restartAsk;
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
    el("copy").textContent = tr.restartNote;
  }
  if (lost) {
    if (run.stats.highlight)
      el("copy").append(copyControl(run.stats.highlight));
    const button = document.createElement("button");
    button.className = "summary";
    button.textContent = tr.records + "  ›";
    button.onclick = showRecords;
    el("copy").append(button);
  }
  if (help || lost) {
    const watch = document.createElement("button");
    watch.className = "summary";
    watch.textContent = tr.watch + "  ›";
    watch.onclick = watchLake;
    el("copy").append(watch);
    if (help) {
      const settings = document.createElement("button");
      settings.className = "summary";
      settings.textContent = tr.settings + "  ›";
      settings.onclick = openSettings;
      el("copy").append(settings);
    }
  }
  el("cancel").hidden = lost;
  el("cancel").textContent = help ? tr.ok : tr.cancel;
  el("confirm").hidden = help;
  el("confirm").textContent = lost ? tr.again : tr.restart;
  dialog.returnValue = "";
  dialog.showModal();
}
function showShared(watched = false) {
  dialog.className = "sharedCard";
  dialog.returnValue = "";
  el("title").textContent = incoming ? tr.shared : tr.noReplay;
  const copy = el("copy");
  copy.replaceChildren();
  if (incoming) {
    const summary = document.createElement("div");
    summary.className = "sharedScore";
    summary.textContent = "+" + fmt(incoming.gain);
    const waves = document.createElement("div");
    waves.className = "sharedWaves";
    waves.textContent =
      incoming.depth + (incoming.depth === 1 ? " " + tr.wave : " " + tr.waves);
    copy.append(waveStrip(incoming), summary, waves);
  }
  const note = document.createElement("p");
  note.textContent = incoming ? tr.safe : tr.badLink;
  copy.append(note);
  el("cancel").hidden = false;
  el("cancel").textContent = tr.open;
  el("confirm").hidden = !incoming;
  el("confirm").textContent = watched ? tr.rewatch : tr.watchCascade;
  el("confirm").setAttribute("value", "watch");
  dialog.showModal();
  if (incoming) el("confirm").focus();
}
dialog.oncancel = (e) => {
  if (shared) return;
  if (!el("privacyNote").hidden) {
    e.preventDefault();
    el("privacy").click();
    return;
  }
  if (game.over && dialog.className !== "records") e.preventDefault();
};
dialog.onclose = () => {
  if (shared) {
    if (dialog.returnValue === "watch" && incoming) void demonstrate(incoming);
    else {
      // Read the latest local game, including moves made in a different tab.
      history.replaceState(null, "", location.pathname + location.search);
      location.reload();
    }
    return;
  }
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
  if (dialog.returnValue === "help") modal("help");
  if (dialog.returnValue === "preview") void demonstrate();
  if (dialog.returnValue === "new") {
    if (intro) intro = { step: "cascade" };
    updateHint();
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
  mix(music, sound, musicLevel / 100, effectsLevel / 100);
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
function openSettings() {
  if (busy || shared) return;
  const fromHelp = dialog.open && dialog.className === "help";
  dialog.className = "settings";
  el("copy").replaceChildren(
    (el("options") as HTMLTemplateElement).content.cloneNode(true),
  );
  const privacy = el("privacy");
  function showPrivacy(open: boolean) {
    el("privacyNote").hidden = !open;
    el("copy").hidden = open;
    el("title").textContent = open ? tr.privacy : tr.settings;
    privacy.textContent = open ? tr.back : tr.privacy;
    dialog.scrollTop = 0;
  }
  privacy.onclick = () => showPrivacy(el("privacyNote").hidden);
  dialog.addEventListener(
    "close",
    () => {
      el("copy").hidden = false;
      el("privacyNote").hidden = true;
    },
    { once: true },
  );
  const language = el("language") as HTMLSelectElement;
  language.value = preference;
  const labels: Array<() => void> = [];
  language.onchange = () => {
    applyLanguage(language.value);
    display(game, aim, best);
    updateHint();
    refresh();
    for (const show of labels) show();
  };
  translateLabels(dialog);
  const input = (id: string) => el(id) as HTMLInputElement;
  function slider(id: string, level: number, change: (level: number) => void) {
    const range = input(id);
    const output = range.previousElementSibling!;
    function show() {
      const label = range.value === "0" ? tr.muted : range.value + "%";
      output.textContent = label;
      range.setAttribute("aria-valuetext", label);
    }
    labels.push(show);
    range.value = String(level);
    show();
    range.oninput = () => {
      change(range.valueAsNumber);
      show();
      syncAudio();
      wake();
      save();
    };
    return range;
  }
  const musicSlider = slider("musicLevel", music ? musicLevel : 0, (value) => {
    music = value > 0;
    if (music) musicLevel = value;
  });
  slider("effectsLevel", sound ? effectsLevel : 0, (value) => {
    sound = value > 0;
    if (sound) effectsLevel = value;
  }).onchange = rotateCue;
  const quiet = input("quiet"),
    contrast = input("contrast"),
    ambient = input("ambient");
  function refresh() {
    showPrivacy(!el("privacyNote").hidden);
    el("confirm").textContent = fromHelp ? tr.back : tr.done;
    quiet.checked = motion.matches;
    quiet.disabled = motion.system;
    el("motionNote").textContent = motion.system ? tr.system : tr.still;
    contrast.checked = strongSymbols();
    ambient.disabled = motion.matches;
    ambient.checked = lakeEnabled() && !motion.matches;
  }
  quiet.onchange = contrast.onchange = () =>
    setDisplay(quiet.checked, contrast.checked);
  ambient.onchange = () => setLakeMotion(ambient.checked);
  refresh();
  window.addEventListener("fuse-motion", refresh);
  dialog.addEventListener(
    "close",
    () => window.removeEventListener("fuse-motion", refresh),
    { once: true },
  );
  el("cancel").hidden = true;
  el("confirm").hidden = false;
  el("confirm").setAttribute("value", fromHelp ? "help" : "done");
  dialog.returnValue = "";
  if (!dialog.open) dialog.showModal();
  musicSlider.focus();
}
el("settings").onclick = openSettings;
function showRecords() {
  if (busy) return;
  dialog.className = "records";
  el("title").textContent = tr.records;
  el("copy").replaceChildren(recordSheet(records, best));
  if (records.highlight) el("copy").append(copyControl(records.highlight));
  el("confirm").hidden = !records.highlight;
  el("confirm").textContent = tr.replayChain;
  el("confirm").setAttribute("value", "replay");
  el("cancel").hidden = false;
  el("cancel").textContent = tr.back;
  dialog.returnValue = "";
  if (!dialog.open) dialog.showModal();
  else el("cancel").focus();
}
el("records").onclick = showRecords;
el("guide").onclick = () => {
  if (busy) return;
  dialog.className = "guide";
  el("confirm").setAttribute("value", "preview");
  el("title").textContent = tr.chain;
  el("copy").innerHTML = "<p>" + tr.scoring + "</p>";
  el("copy").append(spectrum());
  const hint = document.createElement("p");
  hint.textContent = tr.eclipseNote;
  el("copy").append(hint);
  el("cancel").hidden = false;
  el("cancel").textContent = tr.back;
  el("confirm").hidden = false;
  el("confirm").textContent = tr.watchEclipse;
  dialog.returnValue = "";
  dialog.showModal();
};
el("confirm").onclick = () => {
  if (shared || dialog.className === "guide" || dialog.className === "records")
    wake();
};
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function demonstrate(clip?: Highlight) {
  busy = true;
  showHint();
  const { game: example, turn } = clip
    ? { game: clip.before, turn: drop(clip.before, clip.aim) }
    : eclipseDemo();
  const marker = el("demo");
  marker.textContent = clip
    ? tr.replay + " · +" + fmt(clip.gain)
    : tr.preview + " · " + tr.eclipse;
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
    if (clip) marker.textContent = tr.replay + " · +" + fmt(clip.gain);
    await pause(1200);
  } finally {
    if (!shared) {
      display(game, aim, best);
      updateHint();
    }
    document.body.classList.remove("watching");
    el("demo").hidden = true;
    busy = false;
    if (shared) showShared(true);
    else if (game.over) modal("over");
  }
}
let mouseColumn: number | undefined;
async function resolveTurn(
  turn: ReturnType<typeof drop>,
  unlocked: number,
  prior: number,
  mode?: "Replay" | "Preview" | "firstCascade",
  firsts: ReturnType<typeof discoveries> = [],
) {
  const demo = mode === "Replay" || mode === "Preview";
  await fall(turn.landed, true);
  for (const [i, wave] of turn.waves.entries()) {
    if (demo) {
      const gain = wave.merges.reduce((total, m) => total + m.gain, 0);
      el("demo").textContent =
        (mode === "Replay" ? tr.replay : tr.preview) +
        " · " +
        (i + 1) +
        " / " +
        turn.waves.length +
        " · +" +
        fmt(gain);
    }
    const first = firsts[i];
    await fuse(
      wave,
      i + 1,
      unlocked,
      mode === "firstCascade" && i === 1,
      first,
    );
    unlocked = wave.unlocked;
    stats(wave, demo ? prior : Math.max(prior, wave.score), first);
    if (demo) await pause(360);
  }
}
async function play() {
  busy = true;
  const unlocked = game.unlocked;
  showHint();
  const turn = drop(game, aim);
  const firstCascade = !!intro && turn.waves.length >= 2;
  intro = afterDrop(intro, turn.waves);
  const firsts = discoveries(turn.waves, records.highest);
  records = recordTurn(records, game, aim, turn);
  run.stats = recordTurn(run.stats, game, aim, turn);
  game = turn.game;
  const prior = best;
  best = Math.max(best, game.score);
  aim = center;
  save();
  try {
    await resolveTurn(
      turn,
      unlocked,
      prior,
      firstCascade ? "firstCascade" : undefined,
      firsts,
    );
    if (!surpassedBest && best > prior) {
      surpassedBest = true;
      if (prior > 0) celebrateBest();
    }
  } catch (error) {
    // The turn is already committed. Redraw it without repeating scoring.
    console.warn("Turn animation interrupted", error);
    display(game, aim, best);
    updateHint();
    return;
  } finally {
    busy = false;
    if (game.over && !outdated) modal("over");
  }
  if (!game.over && !outdated) {
    if (mouseColumn !== undefined) aim = move(center, mouseColumn - 1);
    spawn(game, aim);
    updateHint();
    save();
  }
}
function action(key: string, x?: number) {
  if (
    busy ||
    dialog.open ||
    notice.open ||
    outdated ||
    game.over ||
    board.inert
  )
    return;
  if (key !== "aim") wake();
  const old = aim;
  if (key === "ArrowDown" || key === " ") {
    void play();
    return;
  }
  if (key === "ArrowUp") {
    aim = rotate(aim);
    intro = afterRotation(intro);
    updateHint();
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
  if (shared || notice.open || outdated || e.isComposing) return;
  const lakeKey =
    e.key.toLowerCase() === "l" && !e.ctrlKey && !e.metaKey && !e.altKey;
  if (!back.hidden) {
    if (lakeKey || e.key === "Escape") {
      e.preventDefault();
      if (!e.repeat) back.click();
    }
    return;
  }
  if (!dialog.open && !e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat) {
    if (lakeKey) watchLake();
    if (e.key.toLowerCase() === "s") openSettings();
    if (e.key.toLowerCase() === "b" && !busy) readBoard(game, aim);
  }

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
    field.focus({ preventScroll: true });
  mouseColumn = undefined;
  useInput("keyboard");
  action(e.key);
};
document
  .querySelectorAll<HTMLButtonElement>("[data-action]")
  .forEach((button) => {
    button.onpointerdown = (event) =>
      useInput(event.pointerType === "mouse" ? "mouse" : "touch");
    button.onclick = () => {
      mouseColumn = undefined;
      action(button.dataset.action!);
    };
  });
const field = el("play");
let touch: { id: number; input: ReturnType<typeof gesture> } | undefined;
function cancelInput() {
  touch = undefined;
  mouseColumn = undefined;
}
window.addEventListener("blur", cancelInput);
document.addEventListener("visibilitychange", cancelInput);
window.addEventListener("resize", cancelInput);
function track(e: PointerEvent) {
  useInput("mouse");
  const rect = field.getBoundingClientRect();
  mouseColumn = Math.floor((6 * (e.clientX - rect.left)) / rect.width);
  action("aim", mouseColumn - (aim.rotation % 2 ? 0 : 1));
}
field.oncontextmenu = (e) => e.preventDefault();
field.onpointerdown = (e) => {
  if (!e.isPrimary || busy) return;
  useInput(e.pointerType === "mouse" ? "mouse" : "touch");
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
  trackTouch(e);
};
function trackTouch(e: PointerEvent) {
  if (!touch || touch.id !== e.pointerId) return;
  const result = touch.input.update(e.clientX, e.clientY);
  if (result === "drop") action("ArrowDown");
  else if (typeof result === "number") action("aim", aim.x + result);
}
field.onpointerup = (e) => {
  if (touch?.id === e.pointerId) {
    const gesture = touch.input;
    trackTouch(e);
    if (gesture.release() === "rotate") action("ArrowUp");
    touch = undefined;
  }
};
field.onpointercancel = field.onlostpointercapture = (e) => {
  if (e.pointerId === touch?.id) touch = undefined;
};
if (shared) {
  document.body.classList.add("shared");
  board.inert = true;
  if (incoming) display(incoming.before, incoming.aim, 0);
  showShared();
} else {
  display(game, aim, best);
  if (!savedSession) welcome();
  updateHint();
  if (game.over) modal("over");
  save();
  if (storage.recovered && saved) {
    if (storage.restoredCheckpoint) warn(tr.restored, tr.restoredNote);
    else warn(tr.unavailable, tr.unavailableNote);
  }
}

void prepareOffline();
