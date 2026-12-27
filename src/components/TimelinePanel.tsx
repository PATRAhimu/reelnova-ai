"use client"

import {
  Crop,
  Gauge,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { formatSeconds } from "@/lib/media"
import type { Clip, TrackId } from "@/types/editor"

interface TimelinePanelProps {
  clips: Clip[]
  activeClip: Clip | null
  selectedClipId: string | null
  playheadTime: number
  zoom: number
  onZoomChange: (zoom: number) => void
  onSelectClip: (clip: Clip) => void
  onScrubTime: (time: number) => void
  onSplit: () => void
  onTrimToPlayhead: () => void
  onDeleteSelected: () => void
  onCycleSpeed: () => void
  onCycleTransition: () => void
  onAddClip: () => void
}

const TRACK_ROWS: ReadonlyArray<{ label: string; short: string; track: TrackId }> = [
  { label: "Video (A-Roll)", short: "V1", track: "a-roll" },
  { label: "B-Roll Overlay", short: "V2", track: "b-roll" },
  { label: "Text / Captions", short: "T1", track: "text" },
  { label: "Audio & Waveform", short: "A1", track: "audio" },
]

export function TimelinePanel({
  clips,
  activeClip,
  selectedClipId,
  playheadTime,
  zoom,
  onZoomChange,
  onSelectClip,
  onScrubTime,
  onSplit,
  onTrimToPlayhead,
  onDeleteSelected,
  onCycleSpeed,
  onCycleTransition,
  onAddClip,
}: TimelinePanelProps) {
  const pxPerSecond = 64 * zoom
  const activeDuration = activeClip?.duration ?? 5
  const totalTimelineSeconds = Math.max(
    10,
    activeDuration,
    clips.reduce((max, c) => Math.max(max, c.startTime + c.duration), 0)
  )
  const trackWidthPx = Math.max(640, Math.ceil((totalTimelineSeconds + 2) * pxPerSecond))
  const tickCount = Math.ceil(trackWidthPx / pxPerSecond)
  const playheadLeftPx = Math.max(
    0,
    Math.min(trackWidthPx - 2, (activeClip ? activeClip.startTime + playheadTime : playheadTime) * pxPerSecond)
  )

  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const offsetX = Math.max(0, e.clientX - rect.left)
    const clickedTime = Number((offsetX / pxPerSecond).toFixed(2))
    if (activeClip) {
      const localTime = Math.max(
        0,
        Math.min(activeClip.duration, clickedTime - activeClip.startTime)
      )
      onScrubTime(localTime)
    } else {
      onScrubTime(clickedTime)
    }
  }

  return (
    <section
      aria-label="Multi-Track Timeline"
      className="h-44 sm:h-48 lg:h-52 border-t border-white/[0.08] bg-[#121215] shrink-0 flex flex-col overflow-hidden relative z-30 pointer-events-auto"
    >
      {/* Timeline Toolbar */}
      <div className="h-10 border-b border-white/[0.08] bg-[#1C1C21]/70 px-2.5 sm:px-3 flex items-center justify-between gap-2 shrink-0 overflow-x-auto touch-pan-x">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onSplit}
            title="Razor / Split at Playhead"
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-xs text-zinc-200 min-h-[32px] cursor-pointer active:scale-95"
          >
            <Scissors size={13} className="text-[#06B6D4]" />
            <span>Split</span>
          </button>
          <button
            type="button"
            onClick={onTrimToPlayhead}
            title="Trim clip end to playhead"
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-xs text-zinc-200 min-h-[32px] cursor-pointer active:scale-95"
          >
            <Crop size={13} />
            <span>Trim</span>
          </button>
          <button
            type="button"
            onClick={onDeleteSelected}
            title="Delete selected clip"
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-rose-500/20 text-xs text-zinc-200 min-h-[32px] cursor-pointer active:scale-95"
          >
            <Trash2 size={13} />
            <span>Delete</span>
          </button>
          <button
            type="button"
            onClick={onCycleSpeed}
            title="Cycle playback speed ramp"
            className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-xs text-zinc-200 min-h-[32px] cursor-pointer active:scale-95"
          >
            <Gauge size={13} />
            <span>Speed {activeClip ? `${activeClip.speed}x` : ""}</span>
          </button>
          <button
            type="button"
            onClick={onCycleTransition}
            title="Cycle clip intro transition"
            className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-xs text-zinc-200 min-h-[32px] cursor-pointer active:scale-95"
          >
            <Sparkles size={13} />
            <span className="capitalize">
              {activeClip && activeClip.transition !== "none"
                ? activeClip.transition
                : "Transitions"}
            </span>
          </button>
          <span className="sm:hidden text-xs font-semibold text-zinc-300 px-1">
            Timeline ({clips.length})
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Zoom Controls */}
          <div className="flex items-center gap-1.5 bg-[#121215] border border-white/[0.08] rounded-lg px-2 py-1">
            <button
              type="button"
              aria-label="Zoom out timeline"
              onClick={() => onZoomChange(Math.max(0.5, Number((zoom - 0.25).toFixed(2))))}
              className="text-zinc-400 hover:text-white cursor-pointer p-0.5"
            >
              <ZoomOut size={13} />
            </button>
            <input
              type="range"
              aria-label="Timeline zoom"
              min={0.5}
              max={3}
              step={0.25}
              value={zoom}
              onChange={(e) => onZoomChange(Number(e.target.value))}
              className="w-16 sm:w-20 accent-[#06B6D4] cursor-pointer"
            />
            <button
              type="button"
              aria-label="Zoom in timeline"
              onClick={() => onZoomChange(Math.min(3, Number((zoom + 0.25).toFixed(2))))}
              className="text-zinc-400 hover:text-white cursor-pointer p-0.5"
            >
              <ZoomIn size={13} />
            </button>
          </div>

          <button
            type="button"
            onClick={onAddClip}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/40 hover:bg-[#06B6D4]/25 text-xs font-medium text-[#06B6D4] min-h-[34px] cursor-pointer active:scale-95"
          >
            <Plus size={13} />
            <span>Add Clip</span>
          </button>
        </div>
      </div>

      {/* Scrollable Multi-Track Canvas */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Track Labels Column */}
        <div className="w-14 sm:w-32 shrink-0 border-r border-white/[0.08] bg-[#121215] flex flex-col">
          <div className="h-6 border-b border-white/[0.08] flex items-center px-2 text-[10px] font-mono text-zinc-500">
            TC
          </div>
          <div className="flex-1 min-h-0 flex flex-col divide-y divide-white/[0.06]">
            {TRACK_ROWS.map((row) => (
              <div
                key={row.track}
                className="flex-1 min-h-0 flex items-center px-2 text-[10px] sm:text-[11px] text-zinc-400 truncate"
              >
                <span className="sm:hidden font-mono font-semibold text-zinc-400">
                  {row.short}
                </span>
                <span className="hidden sm:inline truncate">{row.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Horizontal Scrollable Tracks + Magnetic Playhead */}
        <div className="flex-1 min-w-0 overflow-x-auto overflow-y-hidden touch-pan-x relative bg-[#09090B]">
          <div className="h-full relative flex flex-col" style={{ width: `${trackWidthPx}px` }}>
            {/* Scrubbable Time Ruler */}
            <div
              onClick={handleRulerClick}
              role="slider"
              aria-label="Timeline Scrub Ruler"
              aria-valuemin={0}
              aria-valuemax={Math.round(totalTimelineSeconds)}
              aria-valuenow={Math.round(playheadTime)}
              tabIndex={0}
              className="h-6 border-b border-white/[0.08] bg-[#121215] relative cursor-pointer select-none shrink-0"
            >
              {Array.from({ length: tickCount + 1 }).map((_, sec) => (
                <div
                  key={sec}
                  className="absolute top-0 bottom-0 border-l border-white/[0.1] pl-1 text-[9px] font-mono text-zinc-500 tabular-nums pointer-events-none"
                  style={{ left: `${sec * pxPerSecond}px` }}
                >
                  {sec}s
                </div>
              ))}
            </div>

            {/* Track Lanes */}
            <div className="flex-1 min-h-0 flex flex-col divide-y divide-white/[0.06]">
              {TRACK_ROWS.map((row) => {
                const trackClips = clips.filter((c) => c.track === row.track)
                return (
                  <div
                    key={row.track}
                    className="flex-1 min-h-0 relative flex items-center px-1.5 gap-1.5"
                  >
                    {trackClips.map((clip) => {
                      const isSelected = selectedClipId === clip.id
                      const isActive = activeClip?.id === clip.id
                      const widthPx = Math.max(108, Math.round(clip.duration * pxPerSecond))
                      const showWaveform = clip.type === "video" || clip.type === "audio"

                      return (
                        <button
                          key={clip.id}
                          type="button"
                          onClick={() => onSelectClip(clip)}
                          style={{ width: `${widthPx}px` }}
                          title={`${clip.name} (${formatSeconds(clip.duration)})`}
                          className={`relative h-[84%] min-h-[28px] sm:min-h-[30px] rounded-lg border px-2.5 flex items-center justify-between gap-2 overflow-hidden shrink-0 cursor-pointer active:scale-[0.98] transition ${
                            isSelected || isActive
                              ? "border-[#06B6D4] bg-[#06B6D4]/20 text-white shadow-[0_0_14px_rgba(6,182,212,0.22)]"
                              : "border-white/[0.12] bg-[#1C1C21] text-zinc-200 hover:border-white/25"
                          }`}
                        >
                          {/* Touch-friendly left/right trim edge accents */}
                          <span className="w-1 h-4 rounded-full bg-white/30 shrink-0 pointer-events-none" />
                          <div className="flex-1 min-w-0 flex flex-col items-start">
                            <div className="w-full flex items-center justify-between gap-1">
                              <span className="text-[10px] font-medium truncate">
                                {clip.name}
                              </span>
                              <span className="text-[9px] font-mono text-zinc-400 tabular-nums shrink-0">
                                {formatSeconds(clip.duration)}
                              </span>
                            </div>
                            {showWaveform && (
                              <div className="w-full h-2.5 flex items-end gap-[2px] opacity-65 pointer-events-none mt-0.5">
                                {clip.waveform.slice(0, 24).map((bar, idx) => (
                                  <span
                                    key={idx}
                                    className={`flex-1 rounded-t-sm ${
                                      isSelected || isActive ? "bg-[#06B6D4]" : "bg-indigo-400/70"
                                    }`}
                                    style={{ height: `${Math.round(bar * 100)}%` }}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                          {clip.speed !== 1 && (
                            <span className="text-[9px] font-mono px-1 rounded bg-indigo-500/30 text-indigo-200 shrink-0">
                              {clip.speed}x
                            </span>
                          )}
                          <span className="w-1 h-4 rounded-full bg-white/30 shrink-0 pointer-events-none" />
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>

            {/* Magnetic Glowing Cyan Playhead */}
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 w-0.5 bg-[#06B6D4] shadow-[0_0_12px_rgba(6,182,212,0.95)] pointer-events-none z-20"
              style={{ left: `${playheadLeftPx}px` }}
            >
              <div className="w-3 h-3 -ml-[5px] bg-[#06B6D4] rounded-b-sm shadow-[0_0_8px_rgba(6,182,212,0.9)]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
