"use client"

import type { CSSProperties, RefObject } from "react"
import {
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Plus,
  Shield,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react"
import { ASPECT_RATIOS, computeTransitionPreviewStyle, formatTimecode } from "@/lib/media"
import type { AspectRatio, Clip, ColorFilters } from "@/types/editor"

interface PreviewMonitorProps {
  monitorRef: RefObject<HTMLDivElement | null>
  videoRef: RefObject<HTMLVideoElement | null>
  audioRef: RefObject<HTMLAudioElement | null>
  aspect: AspectRatio
  onSelectAspect: (aspect: AspectRatio) => void
  showSafeZones: boolean
  onToggleSafeZones: () => void
  activeClip: Clip | null
  activeVideoUrl: string | null
  isPlaying: boolean
  playheadTime: number
  volume: number
  isMuted: boolean
  isFullscreen: boolean
  filterStyle: string
  filters: ColorFilters
  captionText: string
  captionPreset: string
  onTogglePlay: () => void
  onJumpStart: () => void
  onJumpEnd: () => void
  onVolumeChange: (vol: number) => void
  onToggleMute: () => void
  onToggleFullscreen: () => void
  onOpenMediaModal: () => void
  onVideoLoadedMetadata: (e: React.SyntheticEvent<HTMLVideoElement>) => void
  onVideoError: (e: React.SyntheticEvent<HTMLVideoElement>) => void
  onAudioLoadedMetadata: (e: React.SyntheticEvent<HTMLAudioElement>) => void
  onAudioError: () => void
  onMediaTimeUpdate: (time: number) => void
  onPlaybackStateChange: (playing: boolean) => void
  onImageLoaded: (name: string) => void
  onImageError: (name: string) => void
}

export function PreviewMonitor({
  monitorRef,
  videoRef,
  audioRef,
  aspect,
  onSelectAspect,
  showSafeZones,
  onToggleSafeZones,
  activeClip,
  activeVideoUrl,
  isPlaying,
  playheadTime,
  volume,
  isMuted,
  isFullscreen,
  filterStyle,
  filters,
  captionText,
  captionPreset,
  onTogglePlay,
  onJumpStart,
  onJumpEnd,
  onVolumeChange,
  onToggleMute,
  onToggleFullscreen,
  onOpenMediaModal,
  onVideoLoadedMetadata,
  onVideoError,
  onAudioLoadedMetadata,
  onAudioError,
  onMediaTimeUpdate,
  onPlaybackStateChange,
  onImageLoaded,
  onImageError,
}: PreviewMonitorProps) {
  const stageStyle: CSSProperties =
    aspect === "16:9"
      ? {
          width: "min(100cqw, calc(100cqh * 16 / 9))",
          height: "min(100cqh, calc(100cqw * 9 / 16))",
        }
      : aspect === "1:1"
        ? {
            width: "min(100cqw, 100cqh)",
            height: "min(100cqw, 100cqh)",
          }
        : {
            width: "min(100cqw, calc(100cqh * 9 / 16))",
            height: "min(100cqh, calc(100cqw * 16 / 9))",
          }

  const transitionStyle = activeClip
    ? computeTransitionPreviewStyle(activeClip.transition, playheadTime)
    : { opacity: 1, transform: "none", flashOpacity: 0 }

  const vignetteShadow =
    filters.vignette > 0
      ? `inset 0 0 ${Math.round(filters.vignette * 0.9)}px rgba(0, 0, 0, ${Math.min(
          0.9,
          filters.vignette / 120
        ).toFixed(2)})`
      : undefined

  const displayedCaption =
    captionText.trim() || (activeClip?.type === "text" ? activeClip.text || activeClip.name : "")

  return (
    <div
      ref={monitorRef}
      className="flex-1 min-h-0 flex flex-col bg-[#09090B] relative overflow-hidden"
    >
      {/* Monitor Header Bar */}
      <div className="h-9 border-b border-white/[0.08] bg-[#121215]/90 px-3 flex items-center justify-between gap-2 shrink-0 relative z-30 pointer-events-auto">
        <div className="flex items-center gap-1 bg-[#1C1C21] p-0.5 rounded-lg border border-white/[0.08]">
          {ASPECT_RATIOS.map((ratio) => (
            <button
              key={ratio}
              type="button"
              onClick={() => onSelectAspect(ratio)}
              className={`px-2 py-0.5 rounded text-[11px] font-mono tabular-nums cursor-pointer transition ${
                aspect === ratio
                  ? "bg-[#06B6D4] text-black font-semibold"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              {ratio}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 min-w-0">
          {activeClip && (
            <span className="hidden sm:inline text-[11px] text-zinc-400 font-mono tabular-nums truncate max-w-[220px]">
              {activeClip.name}
              {activeClip.width && activeClip.height
                ? ` • ${activeClip.width}×${activeClip.height}`
                : ""}
              {activeClip.speed !== 1 ? ` • ${activeClip.speed}x` : ""}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleSafeZones}
            aria-pressed={showSafeZones}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border cursor-pointer transition ${
              showSafeZones
                ? "border-[#06B6D4]/60 bg-[#06B6D4]/15 text-[#06B6D4]"
                : "border-white/[0.08] bg-[#1C1C21] text-zinc-400 hover:text-white"
            }`}
          >
            <Shield size={12} />
            <span className="hidden sm:inline">Safe Zones</span>
          </button>
        </div>
      </div>

      {/* Preview Canvas Area */}
      <div className="flex-1 min-h-0 w-full flex items-center justify-center p-2 sm:p-4 relative overflow-hidden">
        {/* Decorative ambient glow (strictly pointer-events-none) */}
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.06)_0%,transparent_65%)]" />

        <div
          className="w-full h-full min-h-0 flex items-center justify-center"
          style={{ containerType: "size" }}
        >
          <div
            data-testid="preview-stage"
            className="relative flex flex-col min-h-0 bg-[#121215] rounded-2xl overflow-hidden shadow-[0_16px_60px_rgba(0,0,0,0.75)] border border-white/[0.08]"
            style={stageStyle}
          >
            <div className="flex-1 min-h-0 w-full h-full flex items-center justify-center bg-black relative overflow-hidden">
              {!activeClip ? (
                <div className="flex flex-col items-center justify-center gap-3 text-center px-6">
                  <div className="text-xs font-mono uppercase tracking-widest text-zinc-500 pointer-events-none select-none">
                    {aspect} Program Monitor
                  </div>
                  <button
                    type="button"
                    onClick={onOpenMediaModal}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C1C21] hover:bg-[#27272E] border border-[#06B6D4]/40 text-xs font-semibold text-[#06B6D4] min-h-[44px] cursor-pointer active:scale-95 transition"
                  >
                    <Plus size={16} />
                    <span>Import Video / Media</span>
                  </button>
                </div>
              ) : activeClip.type === "video" && activeVideoUrl ? (
                <video
                  key={activeVideoUrl}
                  ref={videoRef}
                  src={activeVideoUrl}
                  playsInline
                  controls={false}
                  preload="metadata"
                  className="w-full h-full object-contain"
                  {...{ "webkit-playsinline": "true" }}
                  style={{
                    filter: filterStyle,
                    opacity: transitionStyle.opacity,
                    transform: transitionStyle.transform,
                  }}
                  onLoadedMetadata={onVideoLoadedMetadata}
                  onError={onVideoError}
                  onTimeUpdate={(e) => onMediaTimeUpdate(e.currentTarget.currentTime)}
                  onPlay={() => onPlaybackStateChange(true)}
                  onPause={() => onPlaybackStateChange(false)}
                  onEnded={() => onPlaybackStateChange(false)}
                />
              ) : activeClip.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={activeClip.url}
                  src={activeClip.url}
                  alt={activeClip.name}
                  className="w-full h-full object-contain"
                  style={{
                    filter: filterStyle,
                    opacity: transitionStyle.opacity,
                    transform: transitionStyle.transform,
                  }}
                  onLoad={() => onImageLoaded(activeClip.name)}
                  onError={() => onImageError(activeClip.name)}
                />
              ) : activeClip.type === "audio" ? (
                <div className="w-full px-5 flex flex-col items-center gap-3 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-[#1C1C21] border border-[#06B6D4]/30 flex items-center justify-center">
                    <Music size={28} className="text-[#06B6D4]" />
                  </div>
                  <div className="text-xs text-zinc-200 font-medium truncate max-w-full">
                    {activeClip.name}
                  </div>
                  <audio
                    key={activeClip.url}
                    ref={audioRef}
                    src={activeClip.url}
                    controls={false}
                    preload="metadata"
                    onLoadedMetadata={onAudioLoadedMetadata}
                    onError={onAudioError}
                    onTimeUpdate={(e) => onMediaTimeUpdate(e.currentTarget.currentTime)}
                    onPlay={() => onPlaybackStateChange(true)}
                    onPause={() => onPlaybackStateChange(false)}
                    onEnded={() => onPlaybackStateChange(false)}
                  />
                </div>
              ) : (
                <div className="pointer-events-none select-none px-5 text-center text-white font-bold text-lg">
                  {activeClip.text || activeClip.name}
                </div>
              )}

              {/* Caption Overlay (pointer-events-none) */}
              {displayedCaption && activeClip?.type !== "text" && (
                <div
                  className={`absolute bottom-12 inset-x-4 text-center pointer-events-none select-none px-3 py-1 rounded ${
                    captionPreset === "Neon Glow"
                      ? "text-cyan-200 font-bold drop-shadow-[0_0_12px_rgba(6,182,212,0.95)]"
                      : captionPreset === "Hormozi Bold"
                        ? "text-yellow-400 font-black uppercase tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                        : captionPreset === "Typewriter"
                          ? "font-mono text-white bg-black/70 text-xs"
                          : "text-white font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                  }`}
                >
                  {displayedCaption}
                </div>
              )}

              {/* Safe-Zone Guides Overlay (pointer-events-none) */}
              {showSafeZones && (
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute inset-x-[6%] top-[10%] bottom-[20%] border border-dashed border-[#06B6D4]/50 rounded-lg" />
                  {aspect === "9:16" && (
                    <>
                      <div className="absolute right-[4%] bottom-[22%] w-10 h-36 border border-dashed border-violet-400/50 rounded-md" />
                      <div className="absolute left-[6%] right-[18%] bottom-[6%] h-[12%] border border-dashed border-amber-400/50 rounded-md" />
                    </>
                  )}
                </div>
              )}

              {/* Transition Flash / Vignette / Grain Overlays (pointer-events-none) */}
              {transitionStyle.flashOpacity > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none bg-white"
                  style={{ opacity: transitionStyle.flashOpacity }}
                />
              )}
              {vignetteShadow && (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{ boxShadow: vignetteShadow }}
                />
              )}
              {filters.grain > 0 && (
                <div
                  className="absolute inset-0 pointer-events-none bg-white"
                  style={{ opacity: Math.min(0.18, filters.grain / 900) }}
                />
              )}
            </div>

            <div className="absolute inset-0 pointer-events-none border border-[#06B6D4]/20 rounded-2xl" />
          </div>
        </div>
      </div>

      {/* Transport Controls Bar */}
      <div className="h-12 border-t border-white/[0.08] bg-[#121215] flex items-center justify-between px-1.5 sm:px-3 gap-1 sm:gap-2 shrink-0 relative z-30 pointer-events-auto overflow-hidden">
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            type="button"
            aria-label="Jump to Start"
            title="Jump to Start"
            onClick={onJumpStart}
            className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-[#1C1C21] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer active:scale-95"
          >
            <SkipBack size={16} />
          </button>
          <button
            type="button"
            aria-label={isPlaying ? "Pause" : "Play"}
            onClick={onTogglePlay}
            className="rounded-xl bg-[#06B6D4] hover:bg-cyan-300 text-black min-h-[44px] min-w-[44px] px-2.5 sm:px-3 flex items-center justify-center shadow-[0_0_16px_rgba(6,182,212,0.35)] cursor-pointer active:scale-95 transition"
          >
            {isPlaying ? <Pause size={17} /> : <Play size={17} className="ml-0.5" />}
          </button>
          <button
            type="button"
            aria-label="Jump to End"
            title="Jump to End"
            onClick={onJumpEnd}
            className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-[#1C1C21] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer active:scale-95"
          >
            <SkipForward size={16} />
          </button>
        </div>

        {/* SMPTE Timecode */}
        <div className="font-mono text-[10px] sm:text-xs text-zinc-200 tabular-nums tracking-tight bg-[#1C1C21] border border-white/[0.08] px-2 sm:px-2.5 py-1.5 rounded-lg min-w-0 truncate shrink">
          <span className="text-[#06B6D4]">{formatTimecode(playheadTime)}</span>
          <span className="hidden sm:inline text-zinc-600 mx-1.5">/</span>
          <span className="hidden sm:inline text-zinc-400">
            {formatTimecode(activeClip?.duration ?? 0)}
          </span>
        </div>

        {/* Volume & Fullscreen */}
        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          <button
            type="button"
            aria-label={isMuted ? "Unmute" : "Mute"}
            title={isMuted ? "Unmute" : "Mute"}
            onClick={onToggleMute}
            className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-[#1C1C21] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer active:scale-95"
          >
            {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <input
            type="range"
            aria-label="Monitor Volume"
            min={0}
            max={100}
            value={isMuted ? 0 : Math.round(volume * 100)}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            className="hidden sm:block w-20 accent-[#06B6D4] cursor-pointer"
          />
          <button
            type="button"
            aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            onClick={onToggleFullscreen}
            className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-[#1C1C21] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer active:scale-95"
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>
    </div>
  )
}
