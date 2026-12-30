import type { Wave } from "./engine.ts";

// Only brand-new saves opt in. Each step belongs to a real turn, so
// reloading mid-animation resumes with the correct pair and explanation.
export type Introduction =
  | { step: "drop"; rotated: boolean }
  | { step: "rotate"; count: number }
  | { step: "cascade" };

export function afterRotation(intro?: Introduction): Introduction | undefined {
  if (intro?.step === "drop") return { step: "drop", rotated: true };
  if (intro?.step === "rotate") return { step: "cascade" };
  return intro;
}

export function afterDrop(
  intro: Introduction | undefined,
  waves: Wave[],
): Introduction | undefined {
  if (!intro || waves.length >= 2) return;
  if (intro.step === "drop" && !intro.rotated && waves.length === 1)
    return { step: "rotate", count: waves[0].merges[0].group.length };
  return { step: "cascade" };
}

export type Input = "mouse" | "touch" | "keyboard";
export function hintFor(intro: Introduction | undefined, input: Input) {
  if (!intro || intro.step === "cascade") return;
  if (intro.step === "drop")
    return {
      title: "Join 3 or more of one color",
      action: {
        mouse: "Click or press ↓ to drop",
        touch: "Slide to aim · swipe down to drop",
        keyboard: "← → to aim · ↓ to drop",
      }[input],
      count: 3,
    };
  if (intro.count !== 4 && intro.count !== 6) return;
  return {
    title: intro.count + " coral blocks fused into orange",
    action: {
      mouse: "Right-click or press ↑ to rotate",
      touch: "Tap the board to rotate",
      keyboard: "Press ↑ to rotate",
    }[input],
    count: intro.count,
  };
}
