import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import './soft-video-player.css';

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
const RATE_KEY = 'echo-modern-video-rate';
const IDLE_MS = 2400;

/** Pause siblings so only one chat video plays at a time. */
const activePlayers = new Set<HTMLVideoElement>();

function claimPlayback(el: HTMLVideoElement) {
  for (const other of activePlayers) {
    if (other !== el && !other.paused) other.pause();
  }
  activePlayers.add(el);
}

function releasePlayback(el: HTMLVideoElement) {
  activePlayers.delete(el);
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${m}:${pad(s)}`;
}

function rateLabel(rate: number): string {
  if (!Number.isFinite(rate) || rate <= 0) return '1×';
  const rounded = Math.round(rate * 100) / 100;
  return `${rounded}×`;
}

function readStoredRate(): number {
  try {
    const raw = localStorage.getItem(RATE_KEY);
    if (!raw) return 1;
    const n = Number.parseFloat(raw);
    return PLAYBACK_RATES.find((r) => Math.abs(r - n) < 0.001) ?? 1;
  } catch {
    return 1;
  }
}

function writeStoredRate(rate: number) {
  try {
    localStorage.setItem(RATE_KEY, String(rate));
  } catch {
    /* ignore */
  }
}

function bufferedPercent(el: HTMLVideoElement | null): number {
  if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return 0;
  const ranges = el.buffered;
  const t = el.currentTime;
  for (let i = 0; i < ranges.length; i += 1) {
    if (t >= ranges.start(i) && t <= ranges.end(i)) {
      return Math.min(100, (ranges.end(i) / el.duration) * 100);
    }
  }
  if (ranges.length > 0) {
    return Math.min(100, (ranges.end(ranges.length - 1) / el.duration) * 100);
  }
  return 0;
}

const posterCache = new Map<string, string>();

function seekVideo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!Number.isFinite(time)) {
      resolve();
      return;
    }
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('seek failed'));
    };
    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
    };
    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);
    try {
      video.currentTime = Math.max(0, time);
    } catch {
      cleanup();
      resolve();
    }
  });
}

/** Higher = more midtone chroma (skip near-black / grey splash frames). */
function frameColorScore(video: HTMLVideoElement): number {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (w < 2 || h < 2) return 0;
  const canvas = document.createElement('canvas');
  const sample = 48;
  canvas.width = sample;
  canvas.height = sample;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 0;
  ctx.drawImage(video, 0, 0, sample, sample);
  const { data } = ctx.getImageData(0, 0, sample, sample);
  let score = 0;
  let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    const a = data[i + 3]!;
    if (a < 200) continue;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const sat = max - min;
    n += 1;
    if (luma < 18 || luma > 245) continue;
    score += sat * (1 - Math.abs(luma - 140) / 140);
  }
  return n === 0 ? 0 : score / n;
}

function frameToDataUrl(video: HTMLVideoElement): string | null {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (w < 2 || h < 2) return null;
  const maxEdge = 960;
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  try {
    return canvas.toDataURL('image/jpeg', 0.82);
  } catch {
    return null;
  }
}

async function captureColorfulPoster(
  video: HTMLVideoElement,
): Promise<string | null> {
  const cached = posterCache.get(video.currentSrc || video.src);
  if (cached) return cached;

  const duration = video.duration;
  if (!Number.isFinite(duration) || duration <= 0) {
    return frameToDataUrl(video);
  }

  const probes = [
    0,
    0.08,
    0.2,
    0.4,
    0.75,
    1.2,
    Math.min(duration * 0.08, 2.5),
    Math.min(duration * 0.15, 4),
  ]
    .filter((t) => t >= 0 && t < duration - 0.05)
    .filter((t, index, list) => list.indexOf(t) === index)
    .sort((a, b) => a - b);

  let bestUrl: string | null = null;
  let bestScore = -1;
  const wasMuted = video.muted;
  video.muted = true;

  try {
    for (const time of probes) {
      await seekVideo(video, time);
      // Let the decoder paint.
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
      const score = frameColorScore(video);
      if (score > bestScore) {
        const url = frameToDataUrl(video);
        if (url) {
          bestScore = score;
          bestUrl = url;
        }
      }
      // Good enough colorful frame near the start.
      if (score >= 28 && time <= 1.5) break;
    }
    await seekVideo(video, 0);
  } catch {
    /* keep best */
  } finally {
    video.muted = wasMuted;
  }

  if (bestUrl) {
    const key = video.currentSrc || video.src;
    if (key) posterCache.set(key, bestUrl);
  }
  return bestUrl;
}

type SoftVideoPlayerProps = {
  url: string;
  filename?: string;
  autoPlay?: boolean;
  /** Start already expanded (lightbox). */
  defaultExpanded?: boolean;
  className?: string;
};

export function SoftVideoPlayer({
  url,
  filename,
  autoPlay = false,
  defaultExpanded = false,
  className = '',
}: SoftVideoPlayerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const idleTimer = useRef<number | null>(null);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(readStoredRate);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [fullscreen, setFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [speedOpen, setSpeedOpen] = useState(false);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const [aspect, setAspect] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [poster, setPoster] = useState<string | null>(
    () => posterCache.get(url) ?? null,
  );
  const [capturingPoster, setCapturingPoster] = useState(false);
  const posterBusy = useRef(false);

  const clearIdle = useCallback(() => {
    if (idleTimer.current != null) {
      window.clearTimeout(idleTimer.current);
      idleTimer.current = null;
    }
  }, []);

  const bumpActivity = useCallback(() => {
    setControlsVisible(true);
    clearIdle();
    const el = videoRef.current;
    if (!el || el.paused) return;
    idleTimer.current = window.setTimeout(() => {
      setControlsVisible(false);
      setSpeedOpen(false);
      setVolumeOpen(false);
    }, IDLE_MS);
  }, [clearIdle]);

  useEffect(() => {
    setPoster(posterCache.get(url) ?? null);
    setReady(false);
    posterBusy.current = false;
  }, [url]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => {
      claimPlayback(video);
      setPlaying(true);
      bumpActivity();
    };
    const onPause = () => {
      setPlaying(false);
      setControlsVisible(true);
      clearIdle();
    };
    const onTime = () => {
      setCurrentTime(video.currentTime);
      setBuffered(bufferedPercent(video));
    };
    const grabPoster = () => {
      if (posterBusy.current || posterCache.has(url)) {
        const cached = posterCache.get(url);
        if (cached) {
          setPoster(cached);
          video.poster = cached;
        }
        return;
      }
      if (video.videoWidth < 2 || video.videoHeight < 2) return;
      posterBusy.current = true;
      setCapturingPoster(true);
      void captureColorfulPoster(video)
        .then((dataUrl) => {
          if (dataUrl) {
            setPoster(dataUrl);
            video.poster = dataUrl;
          }
        })
        .finally(() => {
          posterBusy.current = false;
          setCapturingPoster(false);
        });
    };
    const onMeta = () => {
      setDuration(video.duration || 0);
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setAspect(`${video.videoWidth} / ${video.videoHeight}`);
      }
      setReady(true);
      if (!autoPlay && video.paused) grabPoster();
    };
    const onProgress = () => setBuffered(bufferedPercent(video));
    const onVolume = () => {
      setVolume(video.volume);
      setMuted(video.muted);
    };
    const onRate = () => setRate(video.playbackRate);

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('timeupdate', onTime);
    video.addEventListener('loadedmetadata', onMeta);
    video.addEventListener('loadeddata', onMeta);
    video.addEventListener('durationchange', onMeta);
    video.addEventListener('progress', onProgress);
    video.addEventListener('volumechange', onVolume);
    video.addEventListener('ratechange', onRate);
    video.addEventListener('ended', onPause);

    video.playbackRate = readStoredRate();
    if (autoPlay) {
      void video.play().catch(() => undefined);
    } else if (video.readyState >= 2) {
      onMeta();
    }

    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('loadedmetadata', onMeta);
      video.removeEventListener('loadeddata', onMeta);
      video.removeEventListener('durationchange', onMeta);
      video.removeEventListener('progress', onProgress);
      video.removeEventListener('volumechange', onVolume);
      video.removeEventListener('ratechange', onRate);
      video.removeEventListener('ended', onPause);
      releasePlayback(video);
      clearIdle();
    };
  }, [url, autoPlay, bumpActivity, clearIdle]);

  useEffect(() => {
    const fullscreenEl = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
    };
    const onFs = () => {
      setFullscreen(fullscreenEl() === rootRef.current);
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
    };
  }, []);

  useEffect(() => {
    if (!speedOpen && !volumeOpen) return;
    const onPointer = (event: PointerEvent) => {
      const root = rootRef.current;
      if (!root?.contains(event.target as Node)) {
        setSpeedOpen(false);
        setVolumeOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointer, true);
    return () => window.removeEventListener('pointerdown', onPointer, true);
  }, [speedOpen, volumeOpen]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  };

  const seek = (time: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.max(0, Math.min(video.duration, time));
    setCurrentTime(video.currentTime);
    bumpActivity();
  };

  const seekBy = (delta: number) => seek(currentTime + delta);

  const applyVolume = (next: number) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = Math.max(0, Math.min(1, next));
    video.volume = clamped;
    video.muted = clamped === 0;
    setVolume(clamped);
    setMuted(video.muted);
    bumpActivity();
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
    bumpActivity();
  };

  const applyRate = (next: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = next;
    setRate(next);
    writeStoredRate(next);
    setSpeedOpen(false);
    bumpActivity();
  };

  const toggleFullscreen = async () => {
    const root = rootRef.current;
    if (!root) return;
    try {
      if (document.fullscreenElement === root) {
        await document.exitFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        await root.requestFullscreen();
      } else {
        await root.requestFullscreen();
      }
    } catch {
      /* ignore */
    }
    bumpActivity();
  };

  const toggleExpand = () => {
    setExpanded((value) => !value);
    bumpActivity();
    queueMicrotask(() => {
      rootRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    });
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    switch (event.key) {
      case ' ':
      case 'k':
      case 'K':
        event.preventDefault();
        togglePlay();
        break;
      case 'ArrowLeft':
        event.preventDefault();
        seekBy(event.shiftKey ? -10 : -5);
        break;
      case 'ArrowRight':
        event.preventDefault();
        seekBy(event.shiftKey ? 10 : 5);
        break;
      case 'ArrowUp':
        event.preventDefault();
        applyVolume(volume + 0.05);
        break;
      case 'ArrowDown':
        event.preventDefault();
        applyVolume(volume - 0.05);
        break;
      case 'm':
      case 'M':
        event.preventDefault();
        toggleMute();
        break;
      case 'f':
      case 'F':
        event.preventDefault();
        void toggleFullscreen();
        break;
      default:
        break;
    }
  };

  const progress =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const volumePct = Math.round((muted ? 0 : volume) * 100);
  const portrait = (() => {
    if (!aspect) return false;
    const [w, h] = aspect.split('/').map((part) => Number(part.trim()));
    return Number.isFinite(w) && Number.isFinite(h) && h > w;
  })();

  const maxWidth = expanded
    ? 'min(100%, min(92vw, 56rem))'
    : 'min(100%, 28rem)';
  const maxHeight = expanded ? 'min(80vh, 36rem)' : 'min(80vh, 24rem)';
  const shellStyle: CSSProperties = aspect
    ? portrait
      ? {
          aspectRatio: aspect,
          width: 'auto',
          maxWidth,
          maxHeight,
        }
      : {
          aspectRatio: aspect,
          width: maxWidth,
          maxWidth,
        }
    : {
        width: '100%',
        maxWidth,
        maxHeight,
      };

  const hideChrome = playing && !controlsVisible && !speedOpen && !volumeOpen;

  return (
    <div
      ref={rootRef}
      className={[
        'sv-player',
        aspect ? 'is-boxed' : '',
        portrait ? 'is-portrait' : '',
        expanded ? 'is-expanded' : '',
        fullscreen ? 'is-fullscreen' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={shellStyle}
      tabIndex={0}
      role="group"
      aria-label={filename ? `Video: ${filename}` : 'Video player'}
      title="Space: play · ←/→: seek · ↑/↓: volume · M: mute · F: fullscreen"
      onKeyDown={onKeyDown}
      onPointerMove={bumpActivity}
      onPointerDown={(event: ReactPointerEvent) => {
        (event.currentTarget as HTMLElement).focus({ preventScroll: true });
        bumpActivity();
      }}
      onPointerLeave={() => {
        if (playing && !speedOpen && !volumeOpen) {
          clearIdle();
          idleTimer.current = window.setTimeout(() => {
            setControlsVisible(false);
          }, 800);
        }
      }}
    >
      {!defaultExpanded ? (
        <button
          type="button"
          className="sv-expand"
          aria-expanded={expanded}
          aria-label={expanded ? 'Smaller video' : 'Larger video'}
          title={expanded ? 'Smaller' : 'Larger'}
          onClick={(event) => {
            event.stopPropagation();
            toggleExpand();
          }}
        >
          {expanded ? 'Smaller' : 'Larger'}
        </button>
      ) : null}

      <div className="sv-media">
        {!ready || (capturingPoster && !poster) ? (
          <div className="sv-loading" role="status" aria-live="polite">
            <span className="sv-spinner" aria-hidden />
            <span className="sv-loading-label">Loading video…</span>
          </div>
        ) : null}
        {poster && (capturingPoster || (!playing && currentTime < 0.12)) ? (
          <img
            className="sv-poster"
            src={poster}
            alt=""
            draggable={false}
            aria-hidden
          />
        ) : null}
        <video
          ref={videoRef}
          className={`sv-video ${ready && !capturingPoster ? '' : 'is-hidden'}`}
          src={url}
          poster={poster ?? undefined}
          playsInline
          preload="auto"
          onClick={togglePlay}
        />
      </div>

      {!playing ? (
        <button
          type="button"
          className="sv-center-play"
          aria-label="Play"
          onClick={(event) => {
            event.stopPropagation();
            togglePlay();
          }}
        >
          <Play strokeWidth={0} fill="currentColor" />
        </button>
      ) : null}

      <div
        className={`sv-chrome ${hideChrome ? 'is-hidden' : ''}`}
        onClick={(event) => event.stopPropagation()}
      >
        <input
          type="range"
          className="sv-seek"
          min={0}
          max={100}
          step={0.1}
          value={progress}
          aria-label="Seek"
          style={
            {
              '--value': `${progress}%`,
              '--buffered': `${buffered}%`,
            } as CSSProperties
          }
          onChange={(event) => {
            const pct = Number(event.target.value);
            if (!Number.isFinite(duration) || duration <= 0) return;
            seek((pct / 100) * duration);
          }}
        />

        <div className="sv-row">
          <button
            type="button"
            className="sv-btn"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={togglePlay}
          >
            {playing ? (
              <Pause strokeWidth={0} fill="currentColor" />
            ) : (
              <Play strokeWidth={0} fill="currentColor" />
            )}
          </button>

          <span className="sv-time" aria-live="polite">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          <span className="sv-spacer" />

          <div className="sv-menu-wrap">
            <button
              type="button"
              className="sv-btn sv-btn-speed"
              aria-label="Playback speed"
              aria-expanded={speedOpen}
              onClick={() => {
                setVolumeOpen(false);
                setSpeedOpen((open) => !open);
                bumpActivity();
              }}
            >
              <span className="sv-speed-label">{rateLabel(rate)}</span>
            </button>
            {speedOpen ? (
              <div className="sv-pop" role="menu" aria-label="Playback speed">
                {PLAYBACK_RATES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="menuitemradio"
                    aria-checked={Math.abs(option - rate) < 0.001}
                    className={`sv-pop-option ${Math.abs(option - rate) < 0.001 ? 'is-active' : ''}`}
                    onClick={() => applyRate(option)}
                  >
                    {rateLabel(option)}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="sv-menu-wrap">
            <button
              type="button"
              className="sv-btn"
              aria-label={muted ? 'Unmute' : 'Volume'}
              aria-expanded={volumeOpen}
              onClick={() => {
                setSpeedOpen(false);
                setVolumeOpen((open) => !open);
                bumpActivity();
              }}
            >
              {muted || volume === 0 ? (
                <VolumeX strokeWidth={2} />
              ) : (
                <Volume2 strokeWidth={2} />
              )}
            </button>
            {volumeOpen ? (
              <div
                className="sv-pop sv-pop-volume"
                role="group"
                aria-label="Volume"
              >
                <button
                  type="button"
                  className="sv-btn sv-mute-inline"
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  onClick={toggleMute}
                >
                  {muted || volume === 0 ? (
                    <VolumeX strokeWidth={2} />
                  ) : (
                    <Volume2 strokeWidth={2} />
                  )}
                </button>
                <input
                  type="range"
                  className="sv-volume"
                  min={0}
                  max={100}
                  value={volumePct}
                  aria-label="Volume level"
                  style={{ '--value': `${volumePct}%` } as CSSProperties}
                  onChange={(event) =>
                    applyVolume(Number(event.target.value) / 100)
                  }
                />
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className="sv-btn"
            aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            onClick={() => void toggleFullscreen()}
          >
            {fullscreen ? (
              <Minimize2 strokeWidth={2} />
            ) : (
              <Maximize2 strokeWidth={2} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
