/**
 * Local-only voice media (getUserMedia / getDisplayMedia).
 * No LiveKit / SFU — mute toggles the mic track; camera & share are local previews.
 *
 * Refcounted sessions (e.g. "guild" / "dm") so guild mic stays live while
 * joined even if VoiceCallView unmounts.
 */

import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { toast } from '../toast';
import {
  getVoicePrefs,
  subscribeVoicePrefs,
  type VoicePrefs,
} from './voicePrefsStore';

export type UseLocalVoiceMediaOptions = {
  /** Session bucket — guild VC and DM calls stay independent. */
  sessionKey?: string;
  /** When false for all retainers, tracks stop. */
  active: boolean;
  muted: boolean;
  deafened: boolean;
};

export type LocalVoiceMedia = {
  /** 0..1 RMS-ish level from the live mic. */
  audioLevel: number;
  speaking: boolean;
  cameraOn: boolean;
  screenSharing: boolean;
  /** Screen preferred over camera when both exist. */
  previewStream: MediaStream | null;
  toggleCamera: () => void;
  toggleScreenShare: () => void;
};

type Snapshot = {
  audioLevel: number;
  speaking: boolean;
  cameraOn: boolean;
  screenSharing: boolean;
  previewStream: MediaStream | null;
};

const SPEAKING_THRESHOLD = 0.045;
const LEVEL_SMOOTH = 0.35;

function stopTrack(track: MediaStreamTrack | null | undefined) {
  if (!track) return;
  try {
    track.stop();
  } catch {
    /* ignore */
  }
}

function stopStream(stream: MediaStream | null | undefined) {
  if (!stream) return;
  for (const track of stream.getTracks()) stopTrack(track);
}

function isPermissionDenied(err: unknown): boolean {
  return (
    err instanceof DOMException &&
    (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')
  );
}

function mediaFailToast(kind: 'mic' | 'camera' | 'screen', err: unknown): void {
  if (isPermissionDenied(err)) {
    const label =
      kind === 'mic'
        ? 'Microphone'
        : kind === 'camera'
          ? 'Camera'
          : 'Screen share';
    toast(`${label} permission denied`, 'warning');
    return;
  }
  if (err instanceof DOMException && err.name === 'NotFoundError') {
    toast(
      kind === 'screen' ? 'No screen available' : 'No device found',
      'warning',
    );
    return;
  }
  if (err instanceof DOMException && err.name === 'NotReadableError') {
    toast('Device is already in use', 'warning');
    return;
  }
  toast(
    kind === 'mic'
      ? "Couldn't access microphone"
      : kind === 'camera'
        ? "Couldn't access camera"
        : "Couldn't start screen share",
    'warning',
  );
}

function demoDeviceId(id: string): boolean {
  return (
    id === 'default' ||
    id === 'none' ||
    id === 'blue-yeti' ||
    id === 'shure-mv7' ||
    id === 'arctis' ||
    id === 'speakers' ||
    id === 'brio'
  );
}

function audioConstraints(prefs: VoicePrefs): MediaTrackConstraints {
  const constraints: MediaTrackConstraints = {
    echoCancellation: prefs.echoCancellation,
    noiseSuppression: prefs.noiseSuppression,
    autoGainControl: prefs.autoGainControl,
  };
  if (prefs.inputDevice && !demoDeviceId(prefs.inputDevice)) {
    constraints.deviceId = { ideal: prefs.inputDevice };
  }
  return constraints;
}

function videoConstraints(prefs: VoicePrefs): MediaTrackConstraints {
  const constraints: MediaTrackConstraints = {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30 },
  };
  if (
    prefs.cameraDevice &&
    prefs.cameraDevice !== 'none' &&
    !demoDeviceId(prefs.cameraDevice)
  ) {
    constraints.deviceId = { ideal: prefs.cameraDevice };
  }
  return constraints;
}

async function acquireAudio(prefs: VoicePrefs): Promise<MediaStream> {
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: audioConstraints(prefs),
      video: false,
    });
  } catch (err) {
    if (
      err instanceof DOMException &&
      (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')
    ) {
      return navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: prefs.echoCancellation,
          noiseSuppression: prefs.noiseSuppression,
          autoGainControl: prefs.autoGainControl,
        },
        video: false,
      });
    }
    throw err;
  }
}

async function acquireCamera(prefs: VoicePrefs): Promise<MediaStream> {
  if (prefs.cameraDevice === 'none') {
    throw new DOMException('No camera', 'NotFoundError');
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: videoConstraints(prefs),
    });
  } catch (err) {
    if (
      err instanceof DOMException &&
      (err.name === 'OverconstrainedError' || err.name === 'NotFoundError')
    ) {
      return navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
        },
      });
    }
    throw err;
  }
}

function buildPreview(
  camera: MediaStream | null,
  screen: MediaStream | null,
): MediaStream | null {
  const source = screen ?? camera;
  if (!source) return null;
  const tracks = source.getVideoTracks().filter((t) => t.readyState === 'live');
  if (tracks.length === 0) return null;
  return new MediaStream(tracks);
}

class LocalVoiceSession {
  readonly key: string;
  private retainers = 0;
  private muted = false;
  private deafened = false;
  private audioStream: MediaStream | null = null;
  private cameraStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private cameraWanted = false;
  private screenWanted = false;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private raf = 0;
  private level = 0;
  private snapshot: Snapshot = {
    audioLevel: 0,
    speaking: false,
    cameraOn: false,
    screenSharing: false,
    previewStream: null,
  };
  private listeners = new Set<() => void>();
  private prefsUnsub: (() => void) | null = null;
  private lastPrefs = getVoicePrefs();

  constructor(key: string) {
    this.key = key;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): Snapshot => this.snapshot;

  retain() {
    this.retainers += 1;
    if (this.retainers === 1) this.start();
  }

  release() {
    this.retainers = Math.max(0, this.retainers - 1);
    if (this.retainers === 0) this.stopAll();
  }

  setMuteFlags(muted: boolean, deafened: boolean) {
    this.muted = muted;
    this.deafened = deafened;
    this.syncMicEnabled();
    this.publish();
  }

  toggleCamera = () => {
    if (this.retainers <= 0) return;
    if (this.cameraStream) {
      this.stopCamera();
      return;
    }
    void this.startCamera();
  };

  toggleScreenShare = () => {
    if (this.retainers <= 0) return;
    if (this.screenStream) {
      this.stopScreen();
      return;
    }
    void this.startScreen();
  };

  private publish() {
    const speaking =
      this.retainers > 0 &&
      !this.muted &&
      !this.deafened &&
      this.level >= SPEAKING_THRESHOLD;
    this.snapshot = {
      audioLevel: this.level,
      speaking,
      cameraOn: Boolean(this.cameraStream),
      screenSharing: Boolean(this.screenStream),
      previewStream: buildPreview(this.cameraStream, this.screenStream),
    };
    for (const listener of this.listeners) listener();
  }

  private syncMicEnabled() {
    if (!this.audioStream) return;
    const enabled = !this.muted && !this.deafened;
    for (const track of this.audioStream.getAudioTracks()) {
      track.enabled = enabled;
    }
  }

  private start() {
    if (!this.prefsUnsub) {
      this.prefsUnsub = subscribeVoicePrefs(() => {
        const prev = this.lastPrefs;
        const next = getVoicePrefs();
        this.lastPrefs = next;
        if (this.retainers <= 0) return;
        const audioChanged =
          prev.inputDevice !== next.inputDevice ||
          prev.echoCancellation !== next.echoCancellation ||
          prev.noiseSuppression !== next.noiseSuppression ||
          prev.autoGainControl !== next.autoGainControl;
        if (audioChanged) void this.startAudio();
        if (this.cameraWanted && prev.cameraDevice !== next.cameraDevice) {
          void this.startCamera();
        }
      });
    }
    void this.startAudio();
  }

  private stopAll() {
    this.tearDownMeter();
    stopStream(this.audioStream);
    this.audioStream = null;
    this.stopCamera();
    this.stopScreen();
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      void this.audioCtx.close().catch(() => {});
    }
    this.audioCtx = null;
    if (this.prefsUnsub) {
      this.prefsUnsub();
      this.prefsUnsub = null;
    }
    this.level = 0;
    this.publish();
  }

  private tearDownMeter() {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
    try {
      this.sourceNode?.disconnect();
    } catch {
      /* ignore */
    }
    this.sourceNode = null;
    this.analyser = null;
  }

  private startMeter(stream: MediaStream) {
    this.tearDownMeter();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    let ctx = this.audioCtx;
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioCtx();
      this.audioCtx = ctx;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    const source = ctx.createMediaStreamSource(stream);
    source.connect(analyser);
    this.analyser = analyser;
    this.sourceNode = source;

    const data = new Uint8Array(analyser.fftSize);
    const tick = () => {
      if (!this.analyser) return;
      this.analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i += 1) {
        const v = (data[i]! - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      this.level = this.level * (1 - LEVEL_SMOOTH) + rms * LEVEL_SMOOTH;
      this.publish();
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private async startAudio() {
    if (this.retainers <= 0) return;
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      toast('Media devices unavailable in this browser', 'warning');
      return;
    }
    try {
      const stream = await acquireAudio(getVoicePrefs());
      if (this.retainers <= 0) {
        stopStream(stream);
        return;
      }
      stopStream(this.audioStream);
      this.audioStream = stream;
      this.syncMicEnabled();
      this.startMeter(stream);
      for (const track of stream.getAudioTracks()) {
        track.addEventListener('ended', () => {
          if (this.audioStream === stream) {
            stopStream(this.audioStream);
            this.audioStream = null;
            this.tearDownMeter();
            this.level = 0;
            this.publish();
            if (this.retainers > 0) void this.startAudio();
          }
        });
      }
      this.publish();
    } catch (err) {
      mediaFailToast('mic', err);
    }
  }

  private stopCamera() {
    stopStream(this.cameraStream);
    this.cameraStream = null;
    this.cameraWanted = false;
    this.publish();
  }

  private stopScreen() {
    stopStream(this.screenStream);
    this.screenStream = null;
    this.screenWanted = false;
    this.publish();
  }

  private async startCamera() {
    if (this.retainers <= 0) return;
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      toast('Media devices unavailable in this browser', 'warning');
      return;
    }
    this.cameraWanted = true;
    try {
      const stream = await acquireCamera(getVoicePrefs());
      if (this.retainers <= 0 || !this.cameraWanted) {
        stopStream(stream);
        return;
      }
      stopStream(this.cameraStream);
      this.cameraStream = stream;
      this.publish();
      for (const track of stream.getVideoTracks()) {
        track.addEventListener('ended', () => {
          if (this.cameraStream === stream) this.stopCamera();
        });
      }
    } catch (err) {
      this.cameraWanted = false;
      this.publish();
      mediaFailToast('camera', err);
    }
  }

  private async startScreen() {
    if (this.retainers <= 0) return;
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getDisplayMedia
    ) {
      toast('Screen share isn’t supported here', 'warning');
      return;
    }
    this.screenWanted = true;
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      if (this.retainers <= 0 || !this.screenWanted) {
        stopStream(stream);
        return;
      }
      stopStream(this.screenStream);
      this.screenStream = stream;
      this.publish();
      for (const track of stream.getVideoTracks()) {
        track.addEventListener('ended', () => {
          if (this.screenStream === stream) this.stopScreen();
        });
      }
    } catch (err) {
      this.screenWanted = false;
      this.publish();
      if (isPermissionDenied(err)) return;
      mediaFailToast('screen', err);
    }
  }
}

const sessions = new Map<string, LocalVoiceSession>();

function sessionFor(key: string): LocalVoiceSession {
  let session = sessions.get(key);
  if (!session) {
    session = new LocalVoiceSession(key);
    sessions.set(key, session);
  }
  return session;
}

export function useLocalVoiceMedia({
  sessionKey = 'default',
  active,
  muted,
  deafened,
}: UseLocalVoiceMediaOptions): LocalVoiceMedia {
  const session = useMemo(() => sessionFor(sessionKey), [sessionKey]);
  const retainerRef = useRef(false);

  useEffect(() => {
    if (!active) {
      if (retainerRef.current) {
        session.release();
        retainerRef.current = false;
      }
      return;
    }
    if (!retainerRef.current) {
      session.retain();
      retainerRef.current = true;
    }
    return () => {
      if (retainerRef.current) {
        session.release();
        retainerRef.current = false;
      }
    };
  }, [active, session]);

  useEffect(() => {
    session.setMuteFlags(muted, deafened);
  }, [session, muted, deafened]);

  const snap = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
    session.getSnapshot,
  );

  return {
    audioLevel: snap.audioLevel,
    speaking: snap.speaking,
    cameraOn: snap.cameraOn,
    screenSharing: snap.screenSharing,
    previewStream: snap.previewStream,
    toggleCamera: session.toggleCamera,
    toggleScreenShare: session.toggleScreenShare,
  };
}
