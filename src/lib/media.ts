import type {
  AspectRatio,
  Clip,
  ColorFilters,
  MediaType,
  TrackId,
  TransitionType,
} from "@/types/editor"

export const DEFAULT_FILTERS: ColorFilters = {
  exposure: 100,
  contrast: 100,
  saturation: 100,
  temperature: 0,
  tint: 0,
  sharpen: 0,
  vignette: 0,
  grain: 0,
}

export const CAPTION_PRESETS = ["Pop Bounce", "Neon Glow", "Hormozi Bold", "Typewriter"] as const

export const COLOR_LUTS = [
  "Teal & Orange",
  "Cyberpunk Neon",
  "Vintage 35mm",
  "Clean Editorial",
  "Monochrome",
] as const

export const ASPECT_RATIOS: AspectRatio[] = ["9:16", "16:9", "1:1"]

export const SPEED_PRESETS = [0.5, 1, 1.5, 2] as const

export const TRANSITION_OPTIONS: ReadonlyArray<{ id: TransitionType; label: string }> = [
  { id: "none", label: "None" },
  { id: "dissolve", label: "Cross Dissolve" },
  { id: "slide-up", label: "Slide Up" },
  { id: "zoom-in", label: "Zoom In" },
  { id: "flash", label: "Flash Cut" },
]

const VIDEO_EXTS = new Set(["mp4", "webm", "mov", "m4v", "mkv", "avi", "ogv", "3gp"])
const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "gif", "webp", "avif", "bmp", "svg"])
const AUDIO_EXTS = new Set(["mp3", "wav", "ogg", "m4a", "aac", "flac", "opus"])

/** Generate a unique clip ID even in environments without crypto.randomUUID. */
export function createClipId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `clip-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

/** Determine whether an uploaded file is video, image, or audio using MIME type with extension fallback. */
export function detectMediaType(file: File): MediaType {
  if (file.type.startsWith("video/")) return "video"
  if (file.type.startsWith("image/")) return "image"
  if (file.type.startsWith("audio/")) return "audio"

  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  if (IMAGE_EXTS.has(ext)) return "image"
  if (AUDIO_EXTS.has(ext)) return "audio"
  if (VIDEO_EXTS.has(ext)) return "video"
  return "video"
}

export function getTrackForMediaType(type: MediaType): TrackId {
  switch (type) {
    case "audio":
      return "audio"
    case "image":
      return "b-roll"
    case "text":
      return "text"
    case "video":
    default:
      return "a-roll"
  }
}

/** Compute effective timeline clip duration from source trim range and playback speed. */
export function computeEffectiveDuration(
  trimStart: number,
  trimEnd: number,
  speed: number
): number {
  const safeSpeed = speed > 0 ? speed : 1
  const span = Math.max(0.2, trimEnd - trimStart)
  return Number((span / safeSpeed).toFixed(2))
}

/** Generate deterministic normalized waveform heights (0.18..0.95) for timeline visualization. */
export function generateWaveformBars(seedText: string, count = 28): number[] {
  let hash = 2166136261
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  const bars: number[] = []
  for (let i = 0; i < count; i++) {
    hash ^= i + 17
    hash = Math.imul(hash, 16777619)
    const norm = ((hash >>> 0) % 100) / 100
    bars.push(Number((0.2 + norm * 0.78).toFixed(2)))
  }
  return bars
}

export interface ProbedMediaMetadata {
  duration: number
  width?: number
  height?: number
}

/**
 * Probe media metadata asynchronously on a detached element without blocking clip rendering.
 * Never revokes the caller's object URL so playback remains uninterrupted.
 */
export function probeMediaMetadata(
  url: string,
  type: "video" | "audio"
): Promise<ProbedMediaMetadata | null> {
  if (typeof document === "undefined") return Promise.resolve(null)

  return new Promise((resolve) => {
    const el = document.createElement(type)
    let settled = false

    const finish = (result: ProbedMediaMetadata | null) => {
      if (settled) return
      settled = true
      clearTimeout(timeoutId)
      el.onloadedmetadata = null
      el.onerror = null
      el.removeAttribute("src")
      el.load()
      resolve(result)
    }

    const timeoutId = window.setTimeout(() => finish(null), 8000)
    el.preload = "metadata"
    el.muted = true

    el.onloadedmetadata = () => {
      const duration = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 5
      if (el instanceof HTMLVideoElement) {
        finish({
          duration,
          width: el.videoWidth || undefined,
          height: el.videoHeight || undefined,
        })
      } else {
        finish({ duration })
      }
    }

    el.onerror = () => finish(null)
    el.src = url
  })
}

/** Build a CSS filter string combining slider grading values and selected LUT look. */
export function computeCssFilter(filters: ColorFilters, lut: string): string {
  const lutParts: Record<string, string> = {
    "Teal & Orange": "contrast(1.08) saturate(1.22) sepia(0.12)",
    "Cyberpunk Neon": "contrast(1.18) saturate(1.45) hue-rotate(-12deg)",
    "Vintage 35mm": "contrast(0.95) saturate(0.85) sepia(0.28) brightness(1.03)",
    "Clean Editorial": "contrast(1.06) saturate(1.05) brightness(1.04)",
    Monochrome: "grayscale(1) contrast(1.15)",
  }

  const base = [
    `brightness(${Math.max(0.1, filters.exposure / 100).toFixed(2)})`,
    `contrast(${Math.max(0.1, (filters.contrast + filters.sharpen * 0.25) / 100).toFixed(2)})`,
    `saturate(${Math.max(0, filters.saturation / 100).toFixed(2)})`,
    `hue-rotate(${Math.round(filters.temperature + filters.tint * 0.5)}deg)`,
  ]

  if (lut && lutParts[lut]) {
    base.push(lutParts[lut])
  }

  return base.join(" ")
}

/** Compute transient preview transform/opacity style when a clip transition is active near clip start. */
export function computeTransitionPreviewStyle(
  transition: TransitionType,
  elapsedInClip: number
): { opacity: number; transform: string; flashOpacity: number } {
  const duration = 0.45
  if (transition === "none" || elapsedInClip >= duration || elapsedInClip < 0) {
    return { opacity: 1, transform: "none", flashOpacity: 0 }
  }
  const t = Math.min(1, Math.max(0, elapsedInClip / duration))
  switch (transition) {
    case "dissolve":
      return { opacity: Number((0.15 + t * 0.85).toFixed(2)), transform: "none", flashOpacity: 0 }
    case "slide-up":
      return {
        opacity: Number((0.2 + t * 0.8).toFixed(2)),
        transform: `translateY(${Math.round((1 - t) * 28)}px)`,
        flashOpacity: 0,
      }
    case "zoom-in":
      return {
        opacity: Number((0.25 + t * 0.75).toFixed(2)),
        transform: `scale(${(1.16 - t * 0.16).toFixed(3)})`,
        flashOpacity: 0,
      }
    case "flash":
      return {
        opacity: 1,
        transform: "none",
        flashOpacity: Number(((1 - t) * 0.75).toFixed(2)),
      }
    default:
      return { opacity: 1, transform: "none", flashOpacity: 0 }
  }
}

export function formatSeconds(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0.0s"
  return `${seconds.toFixed(1)}s`
}

/** Format seconds into SMPTE HH:MM:SS:FF timecode (defaults to 60fps). */
export function formatTimecode(seconds: number, fps = 60): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00:00:00"
  const totalFrames = Math.floor(seconds * fps)
  const frames = totalFrames % fps
  const totalSeconds = Math.floor(totalFrames / fps)
  const secs = totalSeconds % 60
  const totalMinutes = Math.floor(totalSeconds / 60)
  const mins = totalMinutes % 60
  const hours = Math.floor(totalMinutes / 60)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}:${pad(frames)}`
}

export function getExportDimensions(aspect: AspectRatio): { width: number; height: number } {
  switch (aspect) {
    case "16:9":
      return { width: 1280, height: 720 }
    case "1:1":
      return { width: 1080, height: 1080 }
    case "9:16":
    default:
      return { width: 720, height: 1280 }
  }
}

export function cloneClips(clips: Clip[]): Clip[] {
  return clips.map((clip) => ({ ...clip, waveform: [...clip.waveform] }))
}
