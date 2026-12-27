export type MediaType = "video" | "image" | "audio" | "text"

export type TrackId = "a-roll" | "b-roll" | "text" | "audio"

export type AspectRatio = "9:16" | "16:9" | "1:1"

export type TransitionType = "none" | "dissolve" | "slide-up" | "zoom-in" | "flash"

export type InspectorTab = "effects" | "speed" | "captions" | "color"

export interface ColorFilters {
  exposure: number
  contrast: number
  saturation: number
  temperature: number
  tint: number
  sharpen: number
  vignette: number
  grain: number
}

export interface Clip {
  id: string
  type: MediaType
  track: TrackId
  name: string
  url: string
  mimeType: string
  /** Original un-trimmed source duration in seconds. */
  sourceDuration: number
  /** Trim start in source seconds. */
  trimStart: number
  /** Trim end in source seconds. */
  trimEnd: number
  /** Playback speed multiplier (e.g., 0.5, 1, 1.5, 2). */
  speed: number
  /** Effective timeline duration = (trimEnd - trimStart) / speed. */
  duration: number
  startTime: number
  transition: TransitionType
  volume: number
  waveform: number[]
  width?: number
  height?: number
  text?: string
  /** In-memory File reference for fallback export; omitted when saving drafts. */
  file?: File
}

export type SerializedClip = Omit<Clip, "file">

export interface ExportResult {
  filename: string
  method: "mediarecorder" | "fallback"
  sizeBytes: number
  mimeType: string
}
