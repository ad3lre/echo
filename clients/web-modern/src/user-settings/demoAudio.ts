/** Lightweight Web Audio previews for settings (no asset files required). */

type ToneSpec = {
  freqs: number[];
  durationMs: number;
  type?: OscillatorType;
  gain?: number;
};

const RINGTONE_TONES: Record<string, ToneSpec> = {
  'echo-chime': {
    freqs: [523.25, 659.25, 783.99],
    durationMs: 140,
    type: 'sine',
  },
  'soft-ping': { freqs: [880], durationMs: 180, type: 'triangle', gain: 0.08 },
  pulse: { freqs: [392, 392], durationMs: 220, type: 'square', gain: 0.04 },
  none: { freqs: [], durationMs: 0 },
};

const SOUND_TONES: Record<string, ToneSpec> = {
  streamStart: { freqs: [600, 720, 840], durationMs: 80, type: 'sine' },
  streamEnd: { freqs: [840, 720, 600], durationMs: 80, type: 'sine' },
  videoStart: { freqs: [540, 680], durationMs: 90, type: 'triangle' },
  videoEnd: { freqs: [680, 540], durationMs: 90, type: 'triangle' },
  streamJoinSelf: { freqs: [480, 640], durationMs: 100, type: 'sine' },
  streamViewerArrive: { freqs: [700], durationMs: 90, type: 'triangle' },
  joinVoiceChannel: { freqs: [392, 523], durationMs: 100, type: 'triangle' },
  streamViewerLeave: { freqs: [560], durationMs: 90, type: 'sine' },
  pttOn: { freqs: [420], durationMs: 70, type: 'square', gain: 0.03 },
  pttOff: { freqs: [300], durationMs: 70, type: 'square', gain: 0.03 },
  vcMute: { freqs: [300], durationMs: 80, type: 'square', gain: 0.03 },
  vcUnmute: { freqs: [360], durationMs: 80, type: 'square', gain: 0.03 },
  vcDeafen: { freqs: [220, 180], durationMs: 100, type: 'square', gain: 0.03 },
  vcUndeafen: {
    freqs: [180, 220],
    durationMs: 100,
    type: 'square',
    gain: 0.03,
  },
  pingActive: { freqs: [640, 760], durationMs: 90, type: 'sine' },
  pingDirectMention: { freqs: [740, 980], durationMs: 110, type: 'triangle' },
  pingDm: { freqs: [520, 690], durationMs: 120, type: 'sine' },
  pingEveryone: { freqs: [660, 880, 1100], durationMs: 100, type: 'sine' },
  leaveVc: { freqs: [523, 392], durationMs: 100, type: 'triangle' },
};

let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) sharedCtx = new Ctor();
  if (sharedCtx.state === 'suspended') void sharedCtx.resume();
  return sharedCtx;
}

function playSpec(spec: ToneSpec, volume = 1) {
  if (!spec.freqs.length) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const master = Math.max(0, Math.min(1, volume));
  spec.freqs.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = spec.type ?? 'sine';
    osc.frequency.value = freq;
    const peak = (spec.gain ?? 0.07) * master;
    const start = now + index * (spec.durationMs / 1000) * 0.85;
    const end = start + spec.durationMs / 1000;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, peak),
      start + 0.02,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  });
}

export function previewRingtone(id: string) {
  playSpec(RINGTONE_TONES[id] ?? RINGTONE_TONES['echo-chime']!);
}

export function previewSoundEvent(id: string, volumePercent = 100) {
  playSpec(
    SOUND_TONES[id] ?? SOUND_TONES.pingActive!,
    Math.max(0, Math.min(1, volumePercent / 100)),
  );
}
