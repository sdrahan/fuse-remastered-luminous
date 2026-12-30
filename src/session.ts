import { center, drop, matches, type Aim, type Game } from "./engine.ts";
import {
  initialRecords,
  initialRun,
  type Records,
  type Run,
} from "./records.ts";
import type { Introduction } from "./intro.ts";

export type Session = {
  game: Game;
  best: number;
  aim: Aim;
  sound: boolean;
  music?: boolean;
  musicLevel?: number;
  effectsLevel?: number;
  records?: Records;
  run?: Run;
  intro?: Introduction;
};

const integer = (
  n: unknown,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= min && n <= max;
const tier = (n: unknown) => integer(n, 1, 10);
const pair = (p: unknown) =>
  Array.isArray(p) && p.length === 2 && p.every(tier);
const validAim = (a?: Aim) =>
  !!a && integer(a.rotation, 0, 3) && integer(a.x, 0, 4 + (a.rotation % 2));

function settled(g?: Game): g is Game {
  if (
    !g ||
    !pair(g.pair) ||
    !pair(g.next) ||
    !tier(g.unlocked) ||
    !integer(g.seed, 0, 0xffffffff) ||
    !integer(g.score) ||
    !integer(g.serial, 0, Number.MAX_SAFE_INTEGER - 64) ||
    !Array.isArray(g.blocks) ||
    g.blocks.length > 44
  )
    return false;
  const ids = new Set<number>(),
    cells = new Set<number>();
  let overflow = 0;
  for (const b of g.blocks) {
    if (
      !b ||
      !integer(b.x, 0, 5) ||
      !integer(b.y, 0, 8) ||
      !integer(b.id, 0, g.serial - 1) ||
      !tier(b.tier)
    )
      return false;
    ids.add(b.id);
    cells.add(b.y * 6 + b.x);
    if (b.y >= 7) overflow++;
  }
  return (
    ids.size === g.blocks.length &&
    cells.size === ids.size &&
    overflow <= 2 &&
    g.over === overflow > 0 &&
    [...cells].every((i) => i < 6 || cells.has(i - 6)) &&
    !matches(g.blocks).length
  );
}

function readRecords(data: Records | undefined, game: Game): Records {
  const result = initialRecords(game);
  if (!data) return result;
  if (tier(data.highest))
    result.highest = Math.max(result.highest, data.highest);
  for (const key of ["fusions", "eclipses", "bestDrop"] as const)
    if (integer(data[key])) result[key] = data[key];
  const clip = data.highlight;
  if (clip && settled(clip.before) && !clip.before.over && validAim(clip.aim)) {
    const { before, aim } = clip;
    const turn = drop(before, aim);
    if (turn.waves.length)
      result.highlight = {
        before,
        aim,
        depth: turn.waves.length,
        gain: turn.game.score - before.score,
      };
  }
  return result;
}

function parse(raw: string | null): Session | undefined {
  if (!raw || raw.length > 100_000) return;
  try {
    const value = JSON.parse(raw);
    if (value && typeof value === "object" && !Array.isArray(value))
      return value;
  } catch {}
}

export function restore(raw: string | null): Session | undefined {
  const data = parse(raw);
  if (!data || !settled(data.game)) return;
  const { game, aim, sound, music, musicLevel, effectsLevel, intro, run } =
    data;
  const best = integer(data.best)
    ? Math.max(data.best, game.score)
    : game.score;
  const current = initialRun(game, best);
  if (
    run?.stats &&
    typeof run.partial === "boolean" &&
    integer(run.previousBest, 0, best)
  ) {
    current.stats = readRecords(run.stats, game);
    current.partial = run.partial;
    current.previousBest = run.previousBest;
  }
  return {
    game,
    best,
    aim: validAim(aim) ? aim : center,
    sound: typeof sound === "boolean" ? sound : true,
    music: typeof music === "boolean" ? music : undefined,
    musicLevel: integer(musicLevel, 1, 100) ? musicLevel : undefined,
    effectsLevel: integer(effectsLevel, 1, 100) ? effectsLevel : undefined,
    intro:
      intro?.step === "cascade" ||
      (intro?.step === "drop" && typeof intro.rotated === "boolean") ||
      (intro?.step === "rotate" && [4, 6].includes(intro.count))
        ? intro
        : undefined,
    records: readRecords(data.records, game),
    run: current,
  };
}

export const key = "fuse.luminous.v1";
const backup = key + ".backup";
type Store = Pick<Storage, "getItem" | "setItem">;
export function openSession(storage: () => Store, fresh: () => Session) {
  let last: string | null = null;
  let session: Session | undefined;
  let recovered = false;
  let restoredCheckpoint = false;
  let checkpoint: Game | undefined;
  try {
    last = storage().getItem(key);
    session = restore(last);
    // A missing save means a new player or intentionally cleared storage.
    if (last !== null && !session) {
      recovered = true;
      session = restore(storage().getItem(backup));
      restoredCheckpoint = !!session;
      if (!session) {
        const damaged = parse(last);
        if (damaged) {
          const replacement = fresh();
          session = restore(
            JSON.stringify({
              ...damaged,
              game: replacement.game,
              aim: center,
              intro: replacement.intro,
              run: undefined,
            }),
          );
        }
      }
    }
  } catch {}
  return {
    session,
    recovered,
    restoredCheckpoint,
    changed() {
      try {
        return storage().getItem(key) !== last;
      } catch {
        return false;
      }
    },
    save(next: Session) {
      try {
        const store = storage();
        if (store.getItem(key) !== last) return "changed";
        const raw = JSON.stringify(next);
        if (raw !== last) store.setItem(key, raw);
        last = raw;
        // The engine replaces Game on every drop. Avoid a second write on mouse movement.
        if (checkpoint !== next.game) {
          try {
            store.setItem(backup, raw);
            checkpoint = next.game;
          } catch {
            /* The main save succeeded even if quota is tight. */
          }
        }
        return "saved";
      } catch {
        return "unavailable";
      }
    },
  };
}
