// One context for music and short, touch-triggered effects. Start only from user input.
let context: AudioContext | undefined;
let soundtrack: GainNode, effects: GainNode, presence: GainNode;
let trackRequested = false;
let musicOn = false,
  effectsOn = false;
let musicGain = 1,
  effectsGain = 1;
export function mix(
  music: boolean,
  sound: boolean,
  musicLevel = musicGain,
  effectsLevel = effectsGain,
) {
  musicGain = musicLevel;
  effectsGain = effectsLevel;
  musicOn = music;
  effectsOn = sound;
  if (!context) return;
  soundtrack.gain.setTargetAtTime(
    music ? 0.39 * musicGain : 0,
    context.currentTime,
    0.075,
  );
  effects.gain.setTargetAtTime(
    sound ? effectsGain : 0,
    context.currentTime,
    0.012,
  );
}
export function wake() {
  if (document.hidden || !window.AudioContext || (!effectsOn && !musicOn))
    return;
  if (!context) {
    try {
      context = new AudioContext();
    } catch {
      return;
    }
    soundtrack = context.createGain();
    effects = context.createGain();
    presence = context.createGain();
    soundtrack.connect(presence).connect(context.destination);
    effects.connect(context.destination);
    soundtrack.gain.value = 0;
    mix(musicOn, effectsOn);
  }
  if (context.state !== "running") void context.resume().catch(() => {});
  if (musicOn && !trackRequested) {
    trackRequested = true;
    void load(context).catch(() => {
      trackRequested = false;
    });
  }
}
async function load(ctx: AudioContext) {
  const response = await fetch("/stillwater.mp3");
  if (!response.ok) throw Error("Soundtrack unavailable");
  const source = ctx.createBufferSource();
  source.buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  source.loop = true;
  source.connect(soundtrack);
  source.start();
}
document.addEventListener("visibilitychange", () => {
  if (!context) return;
  if (document.hidden) void context.suspend().catch(() => {});
  else wake();
});

function ping(
  hz: number,
  end: number,
  volume: number,
  duration: number,
  pan = 0,
  delay = 0,
) {
  if (!context || !effectsOn || document.hidden) return;
  const now = context.currentTime + delay;
  const osc = context.createOscillator(),
    envelope = context.createGain();
  osc.frequency.setValueAtTime(hz, now);
  osc.frequency.exponentialRampToValueAtTime(end, now + duration);
  envelope.gain.setValueAtTime(0, now);
  envelope.gain.linearRampToValueAtTime(volume, now + 0.009);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  if (context.createStereoPanner) {
    const stereo = context.createStereoPanner();
    stereo.pan.value = pan;
    osc.connect(envelope).connect(stereo).connect(effects);
  } else osc.connect(envelope).connect(effects);
  osc.start(now);
  osc.stop(now + duration);
}
export const rotateCue = () => ping(410, 640, 0.039, 0.12);
export const landingCue = (pan = 0, weight = 1) =>
  ping(198, 61, 0.098 * weight, 0.2, pan);
export function eclipseCue() {
  ping(143, 43, 0.13, 1.4);
  ping(212, 64, 0.058, 1.25);
}
const voices = [294, 330, 370, 440, 494, 587, 659, 740, 880, 988];
export function sampleColor(tier: number) {
  if (!effectsOn) return;
  wake();
  const hz = voices[tier - 1];
  ping(hz, hz, 0.045, 0.85);
  ping(hz * 2.006, hz * 2, 0.011, 0.4);
}

// Duck the loop on its own gain stage so mute changes always win.
export function gatherLight() {
  if (!context || document.hidden) return;
  const now = context.currentTime;
  presence.gain.setTargetAtTime(0.18, now, 0.14);
  presence.gain.setTargetAtTime(1, now + 1.15, 0.62);
  ping(110, 294, 0.056, 0.82);
  ping(220, 588, 0.024, 0.72);
}

// Answer the fusion tone with a short glass arpeggio. Higher colors
// open out into wider intervals, with a slower resolution for Black.
export function discoveryCue(tier: number, x: number) {
  const base = voices[tier - 1];
  const intervals =
    tier === 10
      ? [0.5, 0.75, 1, 1.5, 2]
      : tier >= 8
        ? [0.75, 1.25, 1.5, 2]
        : tier >= 5
          ? [1.25, 1.5, 2]
          : [1.5, 2];
  intervals.forEach((ratio, i) => {
    const hz = base * ratio;
    const delay = (i + 1) * (tier === 10 ? 0.205 : 0.118);
    ping(
      hz * 1.001,
      hz,
      0.036 / (1 + i * 0.36),
      tier === 10 ? 2.45 : 1.28,
      (x - 2.5) * 0.11 + (i % 2 ? 0.14 : -0.14),
      delay,
    );
  });
}
export function shine(
  tier: number,
  x: number,
  depth: number,
  discovery: boolean,
) {
  const hz = voices[tier - 1];
  const pan = (x - 2.5) * 0.16;
  const decay = 0.62 + Math.min(depth, 5) * 0.11;
  ping(hz, hz, 0.059, decay, pan);
  ping(hz * 2.006, hz * 2, 0.014, 0.32, pan);
  if (discovery || depth > 1) ping(hz / 2, hz / 2, 0.055, 1.3, pan);
  if (tier === 10) ping(147, 147, 0.082, 1.9);
}
