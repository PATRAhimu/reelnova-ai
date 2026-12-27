"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Loader2, X } from "lucide-react"
import { InspectorPanel } from "@/components/InspectorPanel"
import { MediaInputModal } from "@/components/MediaInputModal"
import { MobileActionDock } from "@/components/MobileActionDock"
import { PreviewMonitor } from "@/components/PreviewMonitor"
import { TimelinePanel } from "@/components/TimelinePanel"
import { TopBar } from "@/components/TopBar"
import { exportClipToDownload } from "@/lib/exportVideo"
import {
  ASPECT_RATIOS,
  DEFAULT_FILTERS,
  SPEED_PRESETS,
  TRANSITION_OPTIONS,
  cloneClips,
  computeCssFilter,
  computeEffectiveDuration,
  createClipId,
  detectMediaType,
  formatSeconds,
  generateWaveformBars,
  getTrackForMediaType,
  probeMediaMetadata,
} from "@/lib/media"
import type {
  AspectRatio,
  Clip,
  ColorFilters,
  InspectorTab,
  SerializedClip,
  TransitionType,
} from "@/types/editor"

interface DraftPayload {
  projectName?: string
  aspect?: AspectRatio
  captionPreset?: string
  captionText?: string
  lut?: string
  filters?: ColorFilters
  clips?: Partial<SerializedClip>[]
}

export default function Home() {
  const [projectName, setProjectName] = useState("Untitled Project")
  const [isPlaying, setIsPlaying] = useState(false)
  const [aspect, setAspect] = useState<AspectRatio>("9:16")
  const [showSafeZones, setShowSafeZones] = useState(false)
  const [showMediaSheet, setShowMediaSheet] = useState(false)
  const [showFileMenu, setShowFileMenu] = useState(false)
  const [showEditMenu, setShowEditMenu] = useState(false)
  const [toast, setToast] = useState("")
  const [clips, setClips] = useState<Clip[]>([])
  const [activeClipId, setActiveClipId] = useState<string | null>(null)
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null)
  const [history, setHistory] = useState<Clip[][]>([])
  const [future, setFuture] = useState<Clip[][]>([])
  const [playheadTime, setPlayheadTime] = useState(0)
  const [timelineZoom, setTimelineZoom] = useState(1)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [captionPreset, setCaptionPreset] = useState("")
  const [captionText, setCaptionText] = useState("")
  const [lut, setLut] = useState("")
  const [filters, setFilters] = useState<ColorFilters>(DEFAULT_FILTERS)
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("color")
  const [showDesktopInspector, setShowDesktopInspector] = useState(true)
  const [showMobileInspector, setShowMobileInspector] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)

  const headerRef = useRef<HTMLElement>(null)
  const monitorRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const toastTimerRef = useRef<number | null>(null)
  const exportAbortRef = useRef<AbortController | null>(null)
  const createdBlobUrlsRef = useRef<Set<string>>(new Set())

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast("")
      toastTimerRef.current = null
    }, 3000)
  }, [])

  const activeClip = useMemo(() => {
    if (clips.length === 0) return null
    return clips.find((c) => c.id === activeClipId) ?? clips[0]
  }, [clips, activeClipId])

  const activeVideoUrl = activeClip?.type === "video" ? activeClip.url : null
  const filterStyle = useMemo(() => computeCssFilter(filters, lut), [filters, lut])

  // Revoke blob URLs only once no active clip or undo/redo history snapshot references them.
  useEffect(() => {
    const referenced = new Set<string>()
    for (const c of clips) {
      if (c.url.startsWith("blob:")) referenced.add(c.url)
    }
    for (const snapshot of history) {
      for (const c of snapshot) {
        if (c.url.startsWith("blob:")) referenced.add(c.url)
      }
    }
    for (const snapshot of future) {
      for (const c of snapshot) {
        if (c.url.startsWith("blob:")) referenced.add(c.url)
      }
    }

    for (const url of Array.from(createdBlobUrlsRef.current)) {
      if (!referenced.has(url)) {
        URL.revokeObjectURL(url)
        createdBlobUrlsRef.current.delete(url)
      }
    }
  }, [clips, history, future])

  // Clean up remaining blob URLs, timers, and export jobs on unmount.
  useEffect(() => {
    const urls = createdBlobUrlsRef.current
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current)
      }
      exportAbortRef.current?.abort()
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [])

  // Close menus/modals on Escape and outside pointer clicks; sync fullscreen state.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowFileMenu(false)
        setShowEditMenu(false)
        setShowMediaSheet(false)
        setShowMobileInspector(false)
      }
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setShowFileMenu(false)
        setShowEditMenu(false)
      }
    }

    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }

    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
    }
  }, [])

  // Keep HTMLMediaElement playbackRate, volume, and muted state synchronized with active clip controls.
  useEffect(() => {
    const speed = activeClip?.speed ?? 1
    if (videoRef.current) {
      videoRef.current.playbackRate = speed
      videoRef.current.volume = volume
      videoRef.current.muted = isMuted
    }
    if (audioRef.current) {
      audioRef.current.playbackRate = speed
      audioRef.current.volume = volume
      audioRef.current.muted = isMuted
    }
  }, [activeClip?.id, activeClip?.speed, volume, isMuted])

  // Advance playhead for non-HTMLMediaElement clips (image / text) while playing.
  useEffect(() => {
    if (!isPlaying || !activeClip) return
    if (activeClip.type === "video" || activeClip.type === "audio") return

    const duration = activeClip.duration > 0 ? activeClip.duration : 3
    let lastTick = performance.now()
    const timerId = window.setInterval(() => {
      const now = performance.now()
      const delta = (now - lastTick) / 1000
      lastTick = now
      setPlayheadTime((prev) => {
        const next = prev + delta
        if (next >= duration) {
          setIsPlaying(false)
          return duration
        }
        return next
      })
    }, 50)

    return () => window.clearInterval(timerId)
  }, [isPlaying, activeClip])

  const commitClipsChange = useCallback((updater: (prev: Clip[]) => Clip[]) => {
    setClips((prev) => {
      setHistory((h) => [...h, cloneClips(prev)])
      setFuture([])
      return updater(prev)
    })
  }, [])

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const undo = useCallback(() => {
    if (history.length === 0) {
      showToast("Nothing to undo")
      return
    }
    const previous = history[history.length - 1]
    setFuture((f) => [...f, cloneClips(clips)])
    setClips(previous)
    setHistory((h) => h.slice(0, -1))
    setActiveClipId((prevId) =>
      previous.some((c) => c.id === prevId) ? prevId : (previous[0]?.id ?? null)
    )
    setSelectedClipId((prevId) =>
      previous.some((c) => c.id === prevId) ? prevId : (previous[0]?.id ?? null)
    )
    setIsPlaying(false)
    showToast("Undo")
  }, [clips, history, showToast])

  const redo = useCallback(() => {
    if (future.length === 0) {
      showToast("Nothing to redo")
      return
    }
    const next = future[future.length - 1]
    setHistory((h) => [...h, cloneClips(clips)])
    setClips(next)
    setFuture((f) => f.slice(0, -1))
    setActiveClipId((prevId) =>
      next.some((c) => c.id === prevId) ? prevId : (next[0]?.id ?? null)
    )
    setSelectedClipId((prevId) =>
      next.some((c) => c.id === prevId) ? prevId : (next[0]?.id ?? null)
    )
    setIsPlaying(false)
    showToast("Redo")
  }, [clips, future, showToast])

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const fileList = e.target.files
      if (!fileList || fileList.length === 0) return

      const files = Array.from(fileList)
      // Reset immediately so re-uploading the same file triggers onChange cleanly.
      e.target.value = ""

      let cursor = clips.reduce((max, c) => Math.max(max, c.startTime + c.duration), 0)

      const importedClips: Clip[] = files.map((file) => {
        const type = detectMediaType(file)
        const track = getTrackForMediaType(type)
        const url = URL.createObjectURL(file)
        createdBlobUrlsRef.current.add(url)
        const defaultDuration = type === "image" ? 3 : 5
        console.log("Media imported:", {
          name: file.name,
          mimeType: file.type || "unknown",
          detectedType: type,
          url,
        })

        const clip: Clip = {
          id: createClipId(),
          type,
          track,
          name: file.name,
          url,
          mimeType: file.type,
          sourceDuration: defaultDuration,
          trimStart: 0,
          trimEnd: defaultDuration,
          speed: 1,
          duration: defaultDuration,
          startTime: cursor,
          transition: "none",
          volume: 1,
          waveform: generateWaveformBars(`${file.name}-${file.size}`),
          file,
        }
        cursor += defaultDuration
        return clip
      })

      commitClipsChange((prev) => [...prev, ...importedClips])

      const primary = importedClips.find((c) => c.type === "video") ?? importedClips[0]
      setActiveClipId(primary.id)
      setSelectedClipId(primary.id)
      setPlayheadTime(0)
      setIsPlaying(false)
      showToast(
        importedClips.length === 1
          ? `Loaded ${primary.type}: ${primary.name}`
          : `Loaded ${importedClips.length} media files`
      )

      for (const clip of importedClips) {
        if (clip.type === "video" || clip.type === "audio") {
          void probeMediaMetadata(clip.url, clip.type).then((meta) => {
            if (!meta) return
            setClips((prev) =>
              prev.map((item) => {
                if (item.id !== clip.id) return item
                const nextTrimEnd =
                  item.trimEnd === item.sourceDuration ? meta.duration : Math.min(item.trimEnd, meta.duration)
                return {
                  ...item,
                  sourceDuration: meta.duration,
                  trimEnd: nextTrimEnd,
                  duration: computeEffectiveDuration(item.trimStart, nextTrimEnd, item.speed),
                  width: meta.width ?? item.width,
                  height: meta.height ?? item.height,
                }
              })
            )
          })
        }
      }
    },
    [clips, commitClipsChange, showToast]
  )

  const addTextClip = useCallback(() => {
    const label = captionText.trim() || "New Caption"
    const startTime = clips.reduce((max, c) => Math.max(max, c.startTime + c.duration), 0)
    const clip: Clip = {
      id: createClipId(),
      type: "text",
      track: "text",
      name: label,
      url: "",
      mimeType: "text/plain",
      sourceDuration: 3,
      trimStart: 0,
      trimEnd: 3,
      speed: 1,
      duration: 3,
      startTime,
      transition: "none",
      volume: 1,
      waveform: [],
      text: label,
    }
    commitClipsChange((prev) => [...prev, clip])
    setSelectedClipId(clip.id)
    if (!activeClip) {
      setActiveClipId(clip.id)
    }
    setCaptionText(label)
    showToast(`Added caption: ${label}`)
  }, [activeClip, captionText, clips, commitClipsChange, showToast])

  const deleteSelected = useCallback(() => {
    const targetId = selectedClipId ?? activeClip?.id ?? null
    if (!targetId) {
      showToast("No clip selected")
      return
    }
    const remaining = clips.filter((c) => c.id !== targetId)
    commitClipsChange(() => remaining)
    setSelectedClipId(remaining[0]?.id ?? null)
    if (activeClipId === targetId) {
      setActiveClipId(remaining[0]?.id ?? null)
      setPlayheadTime(0)
      setIsPlaying(false)
    }
    showToast("Deleted clip")
  }, [activeClip, activeClipId, clips, commitClipsChange, selectedClipId, showToast])

  const getActiveMediaOffset = useCallback(
    (clip: Clip): number => {
      if (activeClip?.id === clip.id && clip.type === "video" && videoRef.current) {
        return Math.max(0, (videoRef.current.currentTime - clip.trimStart) / clip.speed)
      }
      if (activeClip?.id === clip.id && clip.type === "audio" && audioRef.current) {
        return Math.max(0, (audioRef.current.currentTime - clip.trimStart) / clip.speed)
      }
      return playheadTime
    },
    [activeClip, playheadTime]
  )

  const splitAtPlayhead = useCallback(() => {
    const targetId = selectedClipId ?? activeClip?.id ?? null
    const clip = clips.find((c) => c.id === targetId)
    if (!clip) {
      showToast("Select or import a clip to split")
      return
    }

    const mediaOffset = getActiveMediaOffset(clip)
    if (mediaOffset <= 0.05 || mediaOffset >= clip.duration - 0.05) {
      showToast("Move playhead inside the clip before splitting")
      return
    }

    const splitSourceTime = Number((clip.trimStart + mediaOffset * clip.speed).toFixed(2))
    const left: Clip = {
      ...clip,
      trimEnd: splitSourceTime,
      duration: computeEffectiveDuration(clip.trimStart, splitSourceTime, clip.speed),
    }
    const right: Clip = {
      ...clip,
      id: createClipId(),
      startTime: Number((clip.startTime + left.duration).toFixed(2)),
      trimStart: splitSourceTime,
      duration: computeEffectiveDuration(splitSourceTime, clip.trimEnd, clip.speed),
    }

    commitClipsChange((prev) => prev.flatMap((c) => (c.id === clip.id ? [left, right] : [c])))
    setSelectedClipId(right.id)
    showToast(`Split "${clip.name}" at ${formatSeconds(mediaOffset)}`)
  }, [activeClip, clips, commitClipsChange, getActiveMediaOffset, selectedClipId, showToast])

  const trimEndToPlayhead = useCallback(() => {
    const targetId = selectedClipId ?? activeClip?.id ?? null
    const clip = clips.find((c) => c.id === targetId)
    if (!clip) {
      showToast("Select or import a clip to trim")
      return
    }
    const mediaOffset = getActiveMediaOffset(clip)
    if (mediaOffset < 0.2 || mediaOffset >= clip.duration - 0.05) {
      showToast("Move playhead earlier inside the clip to trim its end")
      return
    }
    const nextTrimEnd = Number((clip.trimStart + mediaOffset * clip.speed).toFixed(2))
    const nextDuration = computeEffectiveDuration(clip.trimStart, nextTrimEnd, clip.speed)
    commitClipsChange((prev) =>
      prev.map((c) =>
        c.id === clip.id ? { ...c, trimEnd: nextTrimEnd, duration: nextDuration } : c
      )
    )
    showToast(`Trimmed "${clip.name}" to ${formatSeconds(nextDuration)}`)
  }, [activeClip, clips, commitClipsChange, getActiveMediaOffset, selectedClipId, showToast])

  const duplicateSelected = useCallback(() => {
    const targetId = selectedClipId ?? activeClip?.id ?? null
    const clip = clips.find((c) => c.id === targetId)
    if (!clip) {
      showToast("No clip selected")
      return
    }
    const duplicate: Clip = {
      ...clip,
      id: createClipId(),
      startTime: Number((clip.startTime + clip.duration).toFixed(2)),
      waveform: [...clip.waveform],
    }
    commitClipsChange((prev) => [...prev, duplicate])
    setSelectedClipId(duplicate.id)
    showToast(`Duplicated "${clip.name}"`)
  }, [activeClip, clips, commitClipsChange, selectedClipId, showToast])

  const setClipSpeed = useCallback(
    (speed: number) => {
      const targetId = selectedClipId ?? activeClip?.id ?? null
      const clip = clips.find((c) => c.id === targetId)
      if (!clip) {
        showToast("Import or select a clip to change speed")
        return
      }
      const nextDuration = computeEffectiveDuration(clip.trimStart, clip.trimEnd, speed)
      commitClipsChange((prev) =>
        prev.map((c) => (c.id === clip.id ? { ...c, speed, duration: nextDuration } : c))
      )
      showToast(`Speed set to ${speed}x`)
    },
    [activeClip, clips, commitClipsChange, selectedClipId, showToast]
  )

  const cycleClipSpeed = useCallback(() => {
    const targetId = selectedClipId ?? activeClip?.id ?? null
    const clip = clips.find((c) => c.id === targetId)
    if (!clip) {
      showToast("Import or select a clip to adjust speed")
      return
    }
    const idx = SPEED_PRESETS.indexOf(clip.speed as (typeof SPEED_PRESETS)[number])
    const nextSpeed = SPEED_PRESETS[(idx + 1) % SPEED_PRESETS.length]
    setClipSpeed(nextSpeed)
  }, [activeClip, clips, selectedClipId, setClipSpeed, showToast])

  const setClipTransition = useCallback(
    (transition: TransitionType) => {
      const targetId = selectedClipId ?? activeClip?.id ?? null
      const clip = clips.find((c) => c.id === targetId)
      if (!clip) {
        showToast("Import or select a clip to apply transitions")
        return
      }
      commitClipsChange((prev) =>
        prev.map((c) => (c.id === clip.id ? { ...c, transition } : c))
      )
      const label = TRANSITION_OPTIONS.find((t) => t.id === transition)?.label ?? transition
      showToast(`Transition: ${label}`)
    },
    [activeClip, clips, commitClipsChange, selectedClipId, showToast]
  )

  const cycleClipTransition = useCallback(() => {
    const targetId = selectedClipId ?? activeClip?.id ?? null
    const clip = clips.find((c) => c.id === targetId)
    if (!clip) {
      showToast("Import or select a clip to apply transitions")
      return
    }
    const idx = TRANSITION_OPTIONS.findIndex((t) => t.id === clip.transition)
    const next = TRANSITION_OPTIONS[(idx + 1) % TRANSITION_OPTIONS.length]
    setClipTransition(next.id)
  }, [activeClip, clips, selectedClipId, setClipTransition, showToast])

  const handleUpdateTrim = useCallback(
    (trimStart: number, trimEnd: number) => {
      const targetId = selectedClipId ?? activeClip?.id ?? null
      if (!targetId) return
      const clampedStart = Math.max(0, Number(trimStart.toFixed(2)))
      const clampedEnd = Math.max(clampedStart + 0.2, Number(trimEnd.toFixed(2)))
      setClips((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? {
                ...c,
                trimStart: clampedStart,
                trimEnd: Math.min(c.sourceDuration, clampedEnd),
                duration: computeEffectiveDuration(
                  clampedStart,
                  Math.min(c.sourceDuration, clampedEnd),
                  c.speed
                ),
              }
            : c
        )
      )
    },
    [activeClip, selectedClipId]
  )

  const handleResetTrim = useCallback(() => {
    const targetId = selectedClipId ?? activeClip?.id ?? null
    const clip = clips.find((c) => c.id === targetId)
    if (!clip) return
    commitClipsChange((prev) =>
      prev.map((c) =>
        c.id === clip.id
          ? {
              ...c,
              trimStart: 0,
              trimEnd: c.sourceDuration,
              duration: computeEffectiveDuration(0, c.sourceDuration, c.speed),
            }
          : c
      )
    )
    showToast("Reset clip trim")
  }, [activeClip, clips, commitClipsChange, selectedClipId, showToast])

  const handleNewProject = useCallback(() => {
    exportAbortRef.current?.abort()
    setClips([])
    setHistory([])
    setFuture([])
    setActiveClipId(null)
    setSelectedClipId(null)
    setPlayheadTime(0)
    setIsPlaying(false)
    setProjectName("Untitled Project")
    setCaptionPreset("")
    setCaptionText("")
    setLut("")
    setFilters(DEFAULT_FILTERS)
    showToast("New project created")
  }, [showToast])

  const handleSaveDraft = useCallback(() => {
    try {
      const serializableClips: SerializedClip[] = clips.map((clip) => ({
        id: clip.id,
        type: clip.type,
        track: clip.track,
        name: clip.name,
        url: clip.url,
        mimeType: clip.mimeType,
        sourceDuration: clip.sourceDuration,
        trimStart: clip.trimStart,
        trimEnd: clip.trimEnd,
        speed: clip.speed,
        duration: clip.duration,
        startTime: clip.startTime,
        transition: clip.transition,
        volume: clip.volume,
        waveform: clip.waveform,
        width: clip.width,
        height: clip.height,
        text: clip.text,
      }))
      const payload: DraftPayload = {
        projectName,
        aspect,
        captionPreset,
        captionText,
        lut,
        filters,
        clips: serializableClips,
      }
      localStorage.setItem("reelnova-draft", JSON.stringify(payload))
      showToast("Draft saved")
    } catch (err) {
      console.error("Failed to save draft:", err)
      showToast("Failed to save draft")
    }
  }, [aspect, captionPreset, captionText, clips, filters, lut, projectName, showToast])

  const handleOpenDraft = useCallback(() => {
    try {
      const raw = localStorage.getItem("reelnova-draft")
      if (!raw) {
        showToast("No draft found")
        return
      }
      const parsed: unknown = JSON.parse(raw)
      const draft: DraftPayload = Array.isArray(parsed)
        ? { clips: parsed as Partial<SerializedClip>[] }
        : (parsed as DraftPayload)

      if (draft.projectName) setProjectName(draft.projectName)
      if (draft.aspect && ASPECT_RATIOS.includes(draft.aspect)) setAspect(draft.aspect)
      if (typeof draft.captionPreset === "string") setCaptionPreset(draft.captionPreset)
      if (typeof draft.captionText === "string") setCaptionText(draft.captionText)
      if (typeof draft.lut === "string") setLut(draft.lut)
      if (draft.filters) setFilters({ ...DEFAULT_FILTERS, ...draft.filters })

      const loadedClips: Clip[] = (draft.clips ?? [])
        .filter((clip) => {
          if (clip.type === "text") return true
          return Boolean(
            clip.url &&
              (!clip.url.startsWith("blob:") || createdBlobUrlsRef.current.has(clip.url))
          )
        })
        .map((clip) => {
          const duration = clip.duration ?? 5
          return {
            id: clip.id ?? createClipId(),
            type: clip.type ?? "video",
            track: clip.track ?? "a-roll",
            name: clip.name ?? "Clip",
            url: clip.url ?? "",
            mimeType: clip.mimeType ?? "",
            sourceDuration: clip.sourceDuration ?? duration,
            trimStart: clip.trimStart ?? 0,
            trimEnd: clip.trimEnd ?? duration,
            speed: clip.speed ?? 1,
            duration,
            startTime: clip.startTime ?? 0,
            transition: clip.transition ?? "none",
            volume: clip.volume ?? 1,
            waveform: clip.waveform ?? generateWaveformBars(clip.name ?? "clip"),
            width: clip.width,
            height: clip.height,
            text: clip.text,
          }
        })

      const droppedCount = (draft.clips?.length ?? 0) - loadedClips.length
      setClips(loadedClips)
      setHistory([])
      setFuture([])
      setActiveClipId(loadedClips[0]?.id ?? null)
      setSelectedClipId(loadedClips[0]?.id ?? null)
      setPlayheadTime(0)
      setIsPlaying(false)

      if (droppedCount > 0) {
        showToast(`Draft loaded (${droppedCount} local media file(s) need re-import)`)
      } else {
        showToast("Draft loaded")
      }
    } catch (err) {
      console.error("Failed to open draft:", err)
      showToast("Draft data could not be loaded")
    }
  }, [showToast])

  const seekActiveMedia = useCallback(
    (localTime: number) => {
      if (!activeClip) {
        setPlayheadTime(Math.max(0, localTime))
        return
      }
      const clamped = Math.max(0, Math.min(activeClip.duration, localTime))
      setPlayheadTime(clamped)
      const sourceTarget = activeClip.trimStart + clamped * activeClip.speed
      if (activeClip.type === "video" && videoRef.current) {
        videoRef.current.currentTime = sourceTarget
      } else if (activeClip.type === "audio" && audioRef.current) {
        audioRef.current.currentTime = sourceTarget
      }
    },
    [activeClip]
  )

  const handleJumpStart = useCallback(() => {
    seekActiveMedia(0)
    showToast("Playhead at start")
  }, [seekActiveMedia, showToast])

  const handleJumpEnd = useCallback(() => {
    if (!activeClip) {
      showToast("No active clip")
      return
    }
    if (activeClip.type === "video" && videoRef.current) {
      videoRef.current.pause()
    } else if (activeClip.type === "audio" && audioRef.current) {
      audioRef.current.pause()
    }
    setIsPlaying(false)
    seekActiveMedia(activeClip.duration)
    showToast("Playhead at end")
  }, [activeClip, seekActiveMedia, showToast])

  const handleTogglePlay = useCallback(() => {
    if (!activeClip) {
      showToast("Import a video, image, or audio clip first")
      return
    }

    if (activeClip.type === "video" && videoRef.current) {
      const el = videoRef.current
      if (!el.paused) {
        el.pause()
        setIsPlaying(false)
        showToast("Paused")
      } else {
        if (el.currentTime < activeClip.trimStart || el.currentTime >= activeClip.trimEnd - 0.05) {
          el.currentTime = activeClip.trimStart
          setPlayheadTime(0)
        }
        el.playbackRate = activeClip.speed
        void el
          .play()
          .then(() => setIsPlaying(true))
          .catch((err) => {
            console.error("Video play() failed:", err)
            setIsPlaying(false)
            showToast("Unable to play video; check codec or volume state")
          })
      }
      return
    }

    if (activeClip.type === "audio" && audioRef.current) {
      const el = audioRef.current
      if (!el.paused) {
        el.pause()
        setIsPlaying(false)
        showToast("Paused")
      } else {
        if (el.currentTime < activeClip.trimStart || el.currentTime >= activeClip.trimEnd - 0.05) {
          el.currentTime = activeClip.trimStart
          setPlayheadTime(0)
        }
        el.playbackRate = activeClip.speed
        void el
          .play()
          .then(() => setIsPlaying(true))
          .catch((err) => {
            console.error("Audio play() failed:", err)
            setIsPlaying(false)
            showToast("Unable to play audio")
          })
      }
      return
    }

    setIsPlaying((prev) => {
      const next = !prev
      if (next && playheadTime >= activeClip.duration) {
        setPlayheadTime(0)
      }
      showToast(next ? "Playing" : "Paused")
      return next
    })
  }, [activeClip, playheadTime, showToast])

  const handleToggleFullscreen = useCallback(() => {
    const el = monitorRef.current
    if (!el) return
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => showToast("Exited fullscreen"))
      return
    }
    if (typeof el.requestFullscreen === "function") {
      void el
        .requestFullscreen()
        .then(() => showToast("Fullscreen monitor"))
        .catch(() => showToast("Fullscreen unavailable in this context"))
    } else {
      showToast("Fullscreen unsupported in this browser")
    }
  }, [showToast])

  const handleExport = useCallback(async () => {
    if (isExporting) return
    const targetClip = activeClip ?? clips[0] ?? null
    if (!targetClip) {
      showToast("Import media or add a caption before exporting")
      return
    }

    const controller = new AbortController()
    exportAbortRef.current = controller
    setIsExporting(true)
    setExportProgress(0)
    showToast(`Exporting "${targetClip.name}"...`)

    try {
      const result = await exportClipToDownload({
        clip: targetClip,
        aspect,
        filterCss: filterStyle,
        vignette: filters.vignette,
        captionText:
          captionText || (targetClip.type === "text" ? targetClip.text || targetClip.name : ""),
        captionPreset,
        projectName,
        onProgress: (pct) => setExportProgress(pct),
        signal: controller.signal,
      })
      const kb = Math.max(1, Math.round(result.sizeBytes / 1024))
      showToast(
        result.method === "mediarecorder"
          ? `Exported ${result.filename} (${kb} KB)`
          : `Downloaded ${result.filename} (${kb} KB)`
      )
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        showToast("Export cancelled")
      } else {
        const message = err instanceof Error ? err.message : "Export failed"
        console.error("Export error:", err)
        showToast(`Export failed: ${message}`)
      }
    } finally {
      exportAbortRef.current = null
      setIsExporting(false)
      setExportProgress(0)
    }
  }, [
    activeClip,
    aspect,
    captionPreset,
    captionText,
    clips,
    filterStyle,
    filters.vignette,
    isExporting,
    projectName,
    showToast,
  ])

  const handleVideoLoadedMetadata = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const el = e.currentTarget
      const duration = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 5
      const width = el.videoWidth
      const height = el.videoHeight
      console.log("Video loaded metadata:", {
        name: activeClip?.name,
        duration,
        width,
        height,
      })
      if (activeClip) {
        el.playbackRate = activeClip.speed
        el.volume = volume
        el.muted = isMuted
        if (activeClip.trimStart > 0 && activeClip.trimStart < duration) {
          el.currentTime = activeClip.trimStart
        }
        setClips((prev) =>
          prev.map((c) => {
            if (c.id !== activeClip.id) return c
            const nextTrimEnd =
              c.trimEnd === c.sourceDuration ? duration : Math.min(c.trimEnd, duration)
            return {
              ...c,
              sourceDuration: duration,
              trimEnd: nextTrimEnd,
              duration: computeEffectiveDuration(c.trimStart, nextTrimEnd, c.speed),
              width,
              height,
            }
          })
        )
        showToast(`Video ready: ${activeClip.name} (${duration.toFixed(1)}s, ${width}×${height})`)
      }
    },
    [activeClip, isMuted, showToast, volume]
  )

  const handleVideoError = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const mediaError = e.currentTarget.error
      const detail = mediaError
        ? `Code ${mediaError.code}: ${mediaError.message || "Unsupported video codec or format"}`
        : "Unknown media playback error"
      console.error("Video playback error:", detail, activeClip?.name, activeClip?.url)
      setIsPlaying(false)
      showToast(`Video error (${activeClip?.name ?? "clip"}): ${detail}`)
    },
    [activeClip, showToast]
  )

  const handleMediaTimeUpdate = useCallback(
    (rawCurrentTime: number) => {
      if (!activeClip) {
        setPlayheadTime(rawCurrentTime)
        return
      }
      const localElapsed = Math.max(0, (rawCurrentTime - activeClip.trimStart) / activeClip.speed)
      setPlayheadTime(localElapsed)

      if (activeClip.trimEnd > activeClip.trimStart && rawCurrentTime >= activeClip.trimEnd) {
        if (activeClip.type === "video" && videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause()
          setIsPlaying(false)
        } else if (activeClip.type === "audio" && audioRef.current && !audioRef.current.paused) {
          audioRef.current.pause()
          setIsPlaying(false)
        }
      }
    },
    [activeClip]
  )

  const openMobileInspectorTab = useCallback((tab: InspectorTab) => {
    setInspectorTab(tab)
    setShowMobileInspector(true)
  }, [])

  return (
    <div className="h-[100dvh] w-screen bg-[#09090B] text-zinc-100 flex flex-col overflow-hidden">
      <TopBar
        headerRef={headerRef}
        projectName={projectName}
        onProjectNameChange={setProjectName}
        showFileMenu={showFileMenu}
        showEditMenu={showEditMenu}
        onToggleFileMenu={() => {
          setShowFileMenu((prev) => !prev)
          setShowEditMenu(false)
        }}
        onToggleEditMenu={() => {
          setShowEditMenu((prev) => !prev)
          setShowFileMenu(false)
        }}
        onCloseMenus={() => {
          setShowFileMenu(false)
          setShowEditMenu(false)
        }}
        onNewProject={handleNewProject}
        onOpenDraft={handleOpenDraft}
        onImportMedia={openFilePicker}
        onSaveDraft={handleSaveDraft}
        onExport={() => void handleExport()}
        onUndo={undo}
        onRedo={redo}
        onSplit={splitAtPlayhead}
        onTrimToPlayhead={trimEndToPlayhead}
        onDeleteSelected={deleteSelected}
        onDuplicate={duplicateSelected}
        onOpenMediaModal={() => setShowMediaSheet(true)}
        showInspector={showDesktopInspector}
        onToggleInspector={() => {
          setShowDesktopInspector((prev) => {
            const next = !prev
            showToast(next ? "Inspector opened" : "Inspector hidden")
            return next
          })
        }}
        isExporting={isExporting}
        exportProgress={exportProgress}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Center Workspace: Preview Monitor + Timeline */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          <PreviewMonitor
            monitorRef={monitorRef}
            videoRef={videoRef}
            audioRef={audioRef}
            aspect={aspect}
            onSelectAspect={(ratio) => {
              setAspect(ratio)
              showToast(`Canvas aspect: ${ratio}`)
            }}
            showSafeZones={showSafeZones}
            onToggleSafeZones={() => {
              setShowSafeZones((prev) => {
                const next = !prev
                showToast(next ? "Safe-zone guides on" : "Safe-zone guides off")
                return next
              })
            }}
            activeClip={activeClip}
            activeVideoUrl={activeVideoUrl}
            isPlaying={isPlaying}
            playheadTime={playheadTime}
            volume={volume}
            isMuted={isMuted}
            isFullscreen={isFullscreen}
            filterStyle={filterStyle}
            filters={filters}
            captionText={captionText}
            captionPreset={captionPreset}
            onTogglePlay={handleTogglePlay}
            onJumpStart={handleJumpStart}
            onJumpEnd={handleJumpEnd}
            onVolumeChange={(nextVol) => {
              setVolume(nextVol)
              if (nextVol > 0 && isMuted) setIsMuted(false)
            }}
            onToggleMute={() => {
              setIsMuted((prev) => {
                const next = !prev
                showToast(next ? "Muted" : "Unmuted")
                return next
              })
            }}
            onToggleFullscreen={handleToggleFullscreen}
            onOpenMediaModal={() => setShowMediaSheet(true)}
            onVideoLoadedMetadata={handleVideoLoadedMetadata}
            onVideoError={handleVideoError}
            onAudioLoadedMetadata={(e) => {
              const dur =
                Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0
                  ? e.currentTarget.duration
                  : 5
              if (activeClip) {
                setClips((prev) =>
                  prev.map((c) =>
                    c.id === activeClip.id
                      ? {
                          ...c,
                          sourceDuration: dur,
                          trimEnd: c.trimEnd === c.sourceDuration ? dur : c.trimEnd,
                          duration: computeEffectiveDuration(
                            c.trimStart,
                            c.trimEnd === c.sourceDuration ? dur : c.trimEnd,
                            c.speed
                          ),
                        }
                      : c
                  )
                )
                showToast(`Audio ready: ${activeClip.name} (${dur.toFixed(1)}s)`)
              }
            }}
            onAudioError={() => {
              console.error("Audio playback error:", activeClip?.name)
              showToast(`Audio error: ${activeClip?.name ?? "clip"}`)
            }}
            onMediaTimeUpdate={handleMediaTimeUpdate}
            onPlaybackStateChange={setIsPlaying}
            onImageLoaded={(name) => console.log("Image loaded:", name)}
            onImageError={(name) => {
              console.error("Image load error:", name)
              showToast(`Failed to display image: ${name}`)
            }}
          />

          {/* Export Progress Strip */}
          {isExporting && (
            <div className="px-3 py-1.5 border-t border-white/[0.08] bg-[#121215] flex items-center gap-3 shrink-0 relative z-40 pointer-events-auto">
              <Loader2 size={14} className="animate-spin text-[#06B6D4] shrink-0" />
              <span className="text-xs font-mono text-zinc-200 tabular-nums shrink-0">
                Exporting {exportProgress}%
              </span>
              <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#06B6D4] via-[#6366F1] to-[#8B5CF6] transition-all duration-150"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => exportAbortRef.current?.abort()}
                className="text-xs text-zinc-300 hover:text-white inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1C1C21] border border-white/[0.08] cursor-pointer"
              >
                <X size={12} /> Cancel
              </button>
            </div>
          )}

          <TimelinePanel
            clips={clips}
            activeClip={activeClip}
            selectedClipId={selectedClipId}
            playheadTime={playheadTime}
            zoom={timelineZoom}
            onZoomChange={setTimelineZoom}
            onSelectClip={(clip) => {
              setSelectedClipId(clip.id)
              setActiveClipId(clip.id)
              setPlayheadTime(0)
              setIsPlaying(false)
              showToast(`Selected: ${clip.name}`)
            }}
            onScrubTime={seekActiveMedia}
            onSplit={splitAtPlayhead}
            onTrimToPlayhead={trimEndToPlayhead}
            onDeleteSelected={deleteSelected}
            onCycleSpeed={cycleClipSpeed}
            onCycleTransition={cycleClipTransition}
            onAddClip={openFilePicker}
          />
        </main>

        <InspectorPanel
          showDesktop={showDesktopInspector}
          showMobile={showMobileInspector}
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          activeClip={activeClip}
          captionPreset={captionPreset}
          captionText={captionText}
          lut={lut}
          filters={filters}
          onSelectCaptionPreset={(preset) => {
            const next = captionPreset === preset ? "" : preset
            setCaptionPreset(next)
            showToast(next ? `Applied ${next}` : `Removed ${preset}`)
          }}
          onCaptionTextChange={setCaptionText}
          onAddCaptionClip={addTextClip}
          onSelectLut={(selectedLut) => {
            const next = lut === selectedLut ? "" : selectedLut
            setLut(next)
            showToast(next ? `Applied ${next}` : `Removed ${selectedLut}`)
          }}
          onFilterChange={(key, value) => setFilters((f) => ({ ...f, [key]: value }))}
          onResetFilters={() => {
            setFilters(DEFAULT_FILTERS)
            setLut("")
            showToast("Reset color grading")
          }}
          onSetClipSpeed={setClipSpeed}
          onSetClipTransition={setClipTransition}
          onUpdateTrim={handleUpdateTrim}
          onResetTrim={handleResetTrim}
          onCloseDesktop={() => setShowDesktopInspector(false)}
          onCloseMobile={() => setShowMobileInspector(false)}
        />
      </div>

      {/* Android / Mobile Thumb-Friendly Bottom Action Dock */}
      <MobileActionDock
        onEdit={() => openMobileInspectorTab("speed")}
        onSplit={splitAtPlayhead}
        onAudio={openFilePicker}
        onText={() => openMobileInspectorTab("captions")}
        onSpeed={() => openMobileInspectorTab("speed")}
        onEffects={() => openMobileInspectorTab("effects")}
        onExport={() => void handleExport()}
        isExporting={isExporting}
      />

      <MediaInputModal
        isOpen={showMediaSheet}
        onClose={() => setShowMediaSheet(false)}
        onPickMediaFile={openFilePicker}
        onAddTextClip={addTextClip}
      />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="video/*,image/*,audio/*"
        className="hidden"
        onChange={handleFileSelect}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-5 left-1/2 -translate-x-1/2 bg-[#1C1C21]/95 border border-white/[0.12] text-zinc-100 px-4 py-2 rounded-xl text-xs sm:text-sm z-[80] shadow-2xl backdrop-blur-xl pointer-events-none whitespace-nowrap max-w-[90vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  )
}
