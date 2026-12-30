// One context for music and short, touch-triggered effects. Start only from user input.
let context: AudioContext | undefined;
let soundtrack: GainNode, effects: GainNode;
let trackRequested = false;
let musicOn = false,
  effectsOn = false;
export function mix(music: boolean, sound: boolean) {
  musicOn = music;
  effectsOn = sound;
  if (!context) return;
  soundtrack.gain.setTargetAtTime(music ? 0.39 : 0, context.currentTime, 0.075);
  effects.gain.setTargetAtTime(sound ? 1 : 0, context.currentTime, 0.012);
}
export function wake() {
  if (!window.AudioContext || (!effectsOn && !musicOn)) return;
  if (!context) {
    try {
      context = new AudioContext();
    } catch {
      return;
    }
    soundtrack = context.createGain();
    effects = context.createGain();
    soundtrack.connect(context.destination);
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
  if (document.hidden) void context.suspend();
  else wake();
});

function ping(
  hz: number,
  end: number,
  volume: number,
  duration: number,
  pan = 0,
) {
  if (!context || !effectsOn || document.hidden) return;
  const now = context.currentTime;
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
  osc.start();
  osc.stop(now + duration);
}
export const rotateCue = () => ping(410, 640, 0.039, 0.12);
export const landingCue = () => ping(198, 61, 0.098, 0.2);
export function eclipseCue() {
  ping(143, 43, 0.13, 1.4);
  ping(212, 64, 0.058, 1.25);
}
export function shine(
  tier: number,
  x: number,
  depth: number,
  discovery: boolean,
) {
  const hz = [294, 330, 370, 440, 494, 587, 659, 740, 880, 988][tier - 1];
  const pan = (x - 2.5) * 0.16;
  const decay = 0.62 + Math.min(depth, 5) * 0.11;
  ping(hz, hz, 0.059, decay, pan);
  ping(hz * 2.006, hz * 2, 0.014, 0.32, pan);
  if (discovery || depth > 1) ping(hz / 2, hz / 2, 0.055, 1.3, pan);
  if (tier === 10) ping(147, 147, 0.082, 1.9);
}
