import type { AspectRatio, Clip, ExportResult } from "@/types/editor"
import { computeTransitionPreviewStyle, getExportDimensions } from "@/lib/media"

interface ExportClipOptions {
  clip: Clip
  aspect: AspectRatio
  filterCss: string
  vignette: number
  captionText: string
  captionPreset: string
  projectName: string
  onProgress: (percent: number) => void
  signal?: AbortSignal
}

function sanitizeBaseName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return cleaned || "reelnova-export"
}

function extensionForMime(mimeType: string, fallbackExt: string): string {
  if (mimeType.includes("mp4")) return "mp4"
  if (mimeType.includes("webm")) return "webm"
  if (mimeType.includes("png")) return "png"
  if (mimeType.includes("jpeg") || mimeType.includes("jpg")) return "jpg"
  if (mimeType.includes("mpeg") || mimeType.includes("mp3")) return "mp3"
  if (mimeType.includes("wav")) return "wav"
  return fallbackExt
}

function pickSupportedRecorderMime(): string | null {
  if (typeof MediaRecorder === "undefined") return null
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
    "video/mp4",
  ]
  for (const candidate of candidates) {
    if (
      typeof MediaRecorder.isTypeSupported !== "function" ||
      MediaRecorder.isTypeSupported(candidate)
    ) {
      return candidate
    }
  }
  return null
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const downloadUrl = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = downloadUrl
  anchor.download = filename
  anchor.style.display = "none"
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 10000)
}

function drawContainedSource(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  filterCss: string,
  alpha = 1
): void {
  ctx.save()
  ctx.fillStyle = "#000000"
  ctx.fillRect(0, 0, canvasWidth, canvasHeight)

  if (srcWidth > 0 && srcHeight > 0) {
    const scale = Math.min(canvasWidth / srcWidth, canvasHeight / srcHeight)
    const drawW = srcWidth * scale
    const drawH = srcHeight * scale
    const offsetX = (canvasWidth - drawW) / 2
    const offsetY = (canvasHeight - drawH) / 2
    ctx.globalAlpha = alpha
    ctx.filter = filterCss || "none"
    ctx.drawImage(source, offsetX, offsetY, drawW, drawH)
  }
  ctx.restore()
}

function drawOverlayEffects(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  vignette: number,
  flashOpacity: number,
  captionText: string,
  captionPreset: string
): void {
  if (flashOpacity > 0) {
    ctx.save()
    ctx.fillStyle = `rgba(255, 255, 255, ${flashOpacity})`
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)
    ctx.restore()
  }

  if (vignette > 0) {
    const alpha = Math.min(0.85, vignette / 120)
    const grad = ctx.createRadialGradient(
      canvasWidth / 2,
      canvasHeight / 2,
      Math.min(canvasWidth, canvasHeight) * 0.25,
      canvasWidth / 2,
      canvasHeight / 2,
      Math.max(canvasWidth, canvasHeight) * 0.72
    )
    grad.addColorStop(0, "rgba(0,0,0,0)")
    grad.addColorStop(1, `rgba(0,0,0,${alpha.toFixed(2)})`)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)
  }

  const label = captionText.trim()
  if (label) {
    ctx.save()
    const fontSize = Math.round(canvasWidth * 0.055)
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    const y = Math.round(canvasHeight * 0.82)
    if (captionPreset === "Neon Glow") {
      ctx.shadowColor = "#06b6d4"
      ctx.shadowBlur = 18
      ctx.fillStyle = "#cffafe"
    } else if (captionPreset === "Hormozi Bold") {
      ctx.lineWidth = Math.max(4, Math.round(fontSize * 0.16))
      ctx.strokeStyle = "#000000"
      ctx.strokeText(label.toUpperCase(), canvasWidth / 2, y)
      ctx.fillStyle = "#facc15"
    } else {
      ctx.lineWidth = Math.max(3, Math.round(fontSize * 0.12))
      ctx.strokeStyle = "rgba(0,0,0,0.85)"
      ctx.strokeText(label, canvasWidth / 2, y)
      ctx.fillStyle = "#ffffff"
    }
    ctx.fillText(captionPreset === "Hormozi Bold" ? label.toUpperCase() : label, canvasWidth / 2, y)
    ctx.restore()
  }
}

async function fallbackSourceDownload(
  clip: Clip,
  projectName: string,
  onProgress: (percent: number) => void
): Promise<ExportResult> {
  onProgress(35)
  let blob: Blob
  if (clip.file) {
    blob = clip.file
  } else if (clip.url) {
    const res = await fetch(clip.url)
    blob = await res.blob()
  } else {
    const textContent = clip.text || clip.name || "ReelNova Project"
    blob = new Blob([textContent], { type: "text/plain;charset=utf-8" })
  }

  onProgress(85)
  const originalExt = clip.name.split(".").pop()?.toLowerCase() || "bin"
  const ext = extensionForMime(blob.type || clip.mimeType, originalExt)
  const filename = `${sanitizeBaseName(projectName)}-${sanitizeBaseName(clip.name)}.${ext}`
  triggerBlobDownload(blob, filename)
  onProgress(100)

  return {
    filename,
    method: "fallback",
    sizeBytes: blob.size,
    mimeType: blob.type || clip.mimeType || "application/octet-stream",
  }
}

async function recordCanvasStream(
  canvas: HTMLCanvasElement,
  mimeType: string,
  extraAudioTracks: MediaStreamTrack[],
  renderLoop: (stopRecording: () => void) => void,
  signal?: AbortSignal
): Promise<Blob> {
  if (typeof canvas.captureStream !== "function") {
    throw new Error("canvas.captureStream is not supported in this browser")
  }

  const stream = canvas.captureStream(30)
  for (const track of extraAudioTracks) {
    try {
      stream.addTrack(track)
    } catch {
      // Ignore incompatible audio track attachment; keep video stream intact.
    }
  }

  return new Promise<Blob>((resolve, reject) => {
    let recorder: MediaRecorder
    try {
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 })
    } catch {
      recorder = new MediaRecorder(stream)
    }

    const chunks: BlobPart[] = []
    let stopped = false

    const stopRecording = () => {
      if (stopped) return
      stopped = true
      if (recorder.state !== "inactive") {
        recorder.stop()
      }
    }

    const handleAbort = () => {
      stopRecording()
      reject(new DOMException("Export cancelled", "AbortError"))
    }

    if (signal) {
      if (signal.aborted) {
        handleAbort()
        return
      }
      signal.addEventListener("abort", handleAbort, { once: true })
    }

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        chunks.push(event.data)
      }
    }

    recorder.onerror = () => {
      signal?.removeEventListener("abort", handleAbort)
      reject(new Error("MediaRecorder failed while encoding video"))
    }

    recorder.onstop = () => {
      signal?.removeEventListener("abort", handleAbort)
      stream.getTracks().forEach((t) => t.stop())
      const outputBlob = new Blob(chunks, { type: recorder.mimeType || mimeType })
      if (outputBlob.size === 0) {
        reject(new Error("Recorded output blob was empty"))
        return
      }
      resolve(outputBlob)
    }

    recorder.start(250)
    renderLoop(stopRecording)
  })
}

async function exportVideoClipWithCanvas(
  options: ExportClipOptions,
  mimeType: string
): Promise<ExportResult> {
  const {
    clip,
    aspect,
    filterCss,
    vignette,
    captionText,
    captionPreset,
    projectName,
    onProgress,
    signal,
  } = options
  const { width, height } = getExportDimensions(aspect)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("2D canvas context unavailable")

  const exportVideo = document.createElement("video")
  exportVideo.src = clip.url
  exportVideo.playsInline = true
  exportVideo.preload = "auto"

  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(
      () => reject(new Error("Timed out loading video for export")),
      10000
    )
    exportVideo.onloadeddata = () => {
      clearTimeout(timer)
      resolve()
    }
    exportVideo.onerror = () => {
      clearTimeout(timer)
      reject(new Error("Failed to decode video for canvas export"))
    }
  })

  if (signal?.aborted) {
    throw new DOMException("Export cancelled", "AbortError")
  }

  const trimStart = Math.max(0, clip.trimStart || 0)
  const naturalDuration =
    Number.isFinite(exportVideo.duration) && exportVideo.duration > 0
      ? exportVideo.duration
      : clip.sourceDuration || 5
  const trimEnd = Math.min(naturalDuration, clip.trimEnd > trimStart ? clip.trimEnd : naturalDuration)
  exportVideo.currentTime = trimStart
  exportVideo.playbackRate = clip.speed > 0 ? clip.speed : 1
  exportVideo.volume = Math.min(1, Math.max(0, clip.volume ?? 1))

  try {
    await exportVideo.play()
  } catch {
    exportVideo.muted = true
    await exportVideo.play()
  }

  let audioTracks: MediaStreamTrack[] = []
  try {
    const videoWithCapture = exportVideo as HTMLVideoElement & {
      captureStream?: () => MediaStream
      mozCaptureStream?: () => MediaStream
    }
    const captureFn = videoWithCapture.captureStream ?? videoWithCapture.mozCaptureStream
    if (typeof captureFn === "function") {
      audioTracks = captureFn.call(exportVideo).getAudioTracks()
    }
  } catch {
    audioTracks = []
  }

  const trimSpan = Math.max(0.2, trimEnd - trimStart)
  let rafId = 0

  try {
    const blob = await recordCanvasStream(
      canvas,
      mimeType,
      audioTracks,
      (stopRecording) => {
        const drawFrame = () => {
          if (signal?.aborted) {
            cancelAnimationFrame(rafId)
            exportVideo.pause()
            stopRecording()
            return
          }

          const elapsed = Math.max(0, exportVideo.currentTime - trimStart)
          const fx = computeTransitionPreviewStyle(clip.transition, elapsed / (clip.speed || 1))

          drawContainedSource(
            ctx,
            exportVideo,
            exportVideo.videoWidth,
            exportVideo.videoHeight,
            width,
            height,
            filterCss,
            fx.opacity
          )
          drawOverlayEffects(
            ctx,
            width,
            height,
            vignette,
            fx.flashOpacity,
            captionText,
            captionPreset
          )

          const pct = Math.min(99, Math.max(5, Math.round((elapsed / trimSpan) * 100)))
          onProgress(pct)

          if (exportVideo.ended || exportVideo.currentTime >= trimEnd) {
            exportVideo.pause()
            onProgress(99)
            stopRecording()
            return
          }
          rafId = requestAnimationFrame(drawFrame)
        }

        exportVideo.onended = () => {
          onProgress(99)
          stopRecording()
        }

        rafId = requestAnimationFrame(drawFrame)
      },
      signal
    )

    const ext = extensionForMime(blob.type, "webm")
    const filename = `${sanitizeBaseName(projectName)}.${ext}`
    triggerBlobDownload(blob, filename)
    onProgress(100)
    return {
      filename,
      method: "mediarecorder",
      sizeBytes: blob.size,
      mimeType: blob.type || mimeType,
    }
  } finally {
    cancelAnimationFrame(rafId)
    exportVideo.pause()
    exportVideo.removeAttribute("src")
    exportVideo.load()
  }
}

async function exportImageClipWithCanvas(
  options: ExportClipOptions,
  mimeType: string
): Promise<ExportResult> {
  const {
    clip,
    aspect,
    filterCss,
    vignette,
    captionText,
    captionPreset,
    projectName,
    onProgress,
    signal,
  } = options
  const { width, height } = getExportDimensions(aspect)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("2D canvas context unavailable")

  const img = new Image()
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error("Failed to decode image for export"))
    img.src = clip.url
  })

  const durationMs = Math.min(5000, Math.max(1500, Math.round((clip.duration || 3) * 1000)))
  let rafId = 0

  try {
    const blob = await recordCanvasStream(
      canvas,
      mimeType,
      [],
      (stopRecording) => {
        const start = performance.now()
        const tick = (now: number) => {
          if (signal?.aborted) {
            cancelAnimationFrame(rafId)
            stopRecording()
            return
          }
          const elapsed = now - start
          const fx = computeTransitionPreviewStyle(clip.transition, elapsed / 1000)
          drawContainedSource(
            ctx,
            img,
            img.naturalWidth,
            img.naturalHeight,
            width,
            height,
            filterCss,
            fx.opacity
          )
          drawOverlayEffects(
            ctx,
            width,
            height,
            vignette,
            fx.flashOpacity,
            captionText,
            captionPreset
          )
          onProgress(Math.min(99, Math.max(5, Math.round((elapsed / durationMs) * 100))))

          if (elapsed >= durationMs) {
            stopRecording()
            return
          }
          rafId = requestAnimationFrame(tick)
        }
        rafId = requestAnimationFrame(tick)
      },
      signal
    )

    const ext = extensionForMime(blob.type, "webm")
    const filename = `${sanitizeBaseName(projectName)}.${ext}`
    triggerBlobDownload(blob, filename)
    onProgress(100)
    return {
      filename,
      method: "mediarecorder",
      sizeBytes: blob.size,
      mimeType: blob.type || mimeType,
    }
  } finally {
    cancelAnimationFrame(rafId)
  }
}

/**
 * Export the active project clip to a downloadable file via canvas + MediaRecorder,
 * automatically falling back to direct blob download if browser encoding fails or is unsupported.
 */
export async function exportClipToDownload(options: ExportClipOptions): Promise<ExportResult> {
  const { clip, projectName, onProgress, signal } = options
  onProgress(2)

  if (clip.type === "audio" || clip.type === "text") {
    return fallbackSourceDownload(clip, projectName, onProgress)
  }

  const mimeType = pickSupportedRecorderMime()
  if (!mimeType) {
    return fallbackSourceDownload(clip, projectName, onProgress)
  }

  try {
    if (clip.type === "video") {
      return await exportVideoClipWithCanvas(options, mimeType)
    }
    if (clip.type === "image") {
      return await exportImageClipWithCanvas(options, mimeType)
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err
    }
    if (signal?.aborted) {
      throw new DOMException("Export cancelled", "AbortError")
    }
    console.warn("MediaRecorder export failed, falling back to direct clip download:", err)
  }

  return fallbackSourceDownload(clip, projectName, onProgress)
}
