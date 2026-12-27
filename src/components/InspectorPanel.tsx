"use client"

import { Gauge, Palette, RotateCcw, Sparkles, Type, X } from "lucide-react"
import {
  CAPTION_PRESETS,
  COLOR_LUTS,
  SPEED_PRESETS,
  TRANSITION_OPTIONS,
  formatSeconds,
} from "@/lib/media"
import type { Clip, ColorFilters, InspectorTab, TransitionType } from "@/types/editor"

interface InspectorPanelProps {
  showDesktop: boolean
  showMobile: boolean
  activeTab: InspectorTab
  onTabChange: (tab: InspectorTab) => void
  activeClip: Clip | null
  captionPreset: string
  captionText: string
  lut: string
  filters: ColorFilters
  onSelectCaptionPreset: (preset: string) => void
  onCaptionTextChange: (text: string) => void
  onAddCaptionClip: () => void
  onSelectLut: (lut: string) => void
  onFilterChange: (key: keyof ColorFilters, value: number) => void
  onResetFilters: () => void
  onSetClipSpeed: (speed: number) => void
  onSetClipTransition: (transition: TransitionType) => void
  onUpdateTrim: (trimStart: number, trimEnd: number) => void
  onResetTrim: () => void
  onCloseDesktop: () => void
  onCloseMobile: () => void
}

export function InspectorPanel({
  showDesktop,
  showMobile,
  activeTab,
  onTabChange,
  activeClip,
  captionPreset,
  captionText,
  lut,
  filters,
  onSelectCaptionPreset,
  onCaptionTextChange,
  onAddCaptionClip,
  onSelectLut,
  onFilterChange,
  onResetFilters,
  onSetClipSpeed,
  onSetClipTransition,
  onUpdateTrim,
  onResetTrim,
  onCloseDesktop,
  onCloseMobile,
}: InspectorPanelProps) {
  const tabs: ReadonlyArray<{ id: InspectorTab; label: string; icon: typeof Sparkles }> = [
    { id: "color", label: "Color", icon: Palette },
    { id: "captions", label: "Text", icon: Type },
    { id: "speed", label: "Speed", icon: Gauge },
    { id: "effects", label: "FX", icon: Sparkles },
  ]

  const renderContent = (onClose: () => void) => (
    <div className="flex flex-col h-full bg-[#121215] text-zinc-100">
      <div className="h-11 px-3 border-b border-white/[0.08] flex items-center justify-between shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Inspector
        </span>
        <button
          type="button"
          aria-label="Close Inspector"
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-white/[0.06] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer active:scale-95"
        >
          <X size={16} />
        </button>
      </div>

      {/* Tab Bar */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-white/[0.08] bg-[#121215] shrink-0">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            className={`flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-medium min-h-[40px] cursor-pointer active:scale-95 transition ${
              activeTab === id
                ? "bg-[#06B6D4] text-black font-semibold"
                : "bg-[#1C1C21] text-zinc-300 hover:bg-white/[0.08]"
            }`}
          >
            <Icon size={13} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4">
        {activeTab === "color" && (
          <>
            <div>
              <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Color LUTs
              </h3>
              <div className="space-y-1.5">
                {COLOR_LUTS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => onSelectLut(l)}
                    className={`w-full px-3 py-2.5 rounded-lg text-xs text-left min-h-[44px] cursor-pointer active:scale-95 transition ${
                      lut === l
                        ? "bg-[#06B6D4] text-black font-semibold"
                        : "bg-[#1C1C21] hover:bg-white/[0.08] text-zinc-200"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                  Color Grading
                </h3>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white px-2 py-1 rounded-md hover:bg-white/[0.06] cursor-pointer"
                >
                  <RotateCcw size={11} /> Reset
                </button>
              </div>
              {(Object.keys(filters) as Array<keyof ColorFilters>).map((key) => {
                const isSigned = key === "temperature" || key === "tint"
                return (
                  <div key={key} className="mb-2.5">
                    <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1">
                      <label htmlFor={`filter-${key}`} className="capitalize">
                        {key}
                      </label>
                      <span className="tabular-nums font-mono text-zinc-300">
                        {filters[key]}
                      </span>
                    </div>
                    <input
                      id={`filter-${key}`}
                      type="range"
                      min={isSigned ? -100 : 0}
                      max={isSigned ? 100 : 200}
                      value={filters[key]}
                      onChange={(e) => onFilterChange(key, Number(e.target.value))}
                      className="w-full accent-[#06B6D4] cursor-pointer"
                    />
                  </div>
                )
              })}
            </div>
          </>
        )}

        {activeTab === "captions" && (
          <div className="space-y-3">
            <div>
              <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Overlay Caption Text
              </h3>
              <input
                type="text"
                value={captionText}
                onChange={(e) => onCaptionTextChange(e.target.value)}
                placeholder="Type overlay caption..."
                aria-label="Caption overlay text"
                className="w-full bg-[#1C1C21] border border-white/[0.08] rounded-lg px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#06B6D4]"
              />
              <button
                type="button"
                onClick={onAddCaptionClip}
                className="mt-2 w-full py-2.5 rounded-lg bg-[#06B6D4]/15 border border-[#06B6D4]/40 hover:bg-[#06B6D4]/25 text-xs font-semibold text-[#06B6D4] min-h-[44px] cursor-pointer active:scale-95"
              >
                + Add Caption to Timeline
              </button>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Caption Presets
              </h3>
              <div className="space-y-1.5">
                {CAPTION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSelectCaptionPreset(preset)}
                    className={`w-full px-3 py-2.5 rounded-lg text-xs text-left min-h-[44px] cursor-pointer active:scale-95 transition ${
                      captionPreset === preset
                        ? "bg-[#06B6D4] text-black font-semibold"
                        : "bg-[#1C1C21] hover:bg-white/[0.08] text-zinc-200"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "speed" && (
          <div className="space-y-4">
            <div>
              <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Speed Ramp
              </h3>
              <div className="grid grid-cols-4 gap-1.5">
                {SPEED_PRESETS.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => onSetClipSpeed(rate)}
                    className={`py-2.5 rounded-lg text-xs font-mono tabular-nums min-h-[44px] cursor-pointer active:scale-95 ${
                      activeClip?.speed === rate
                        ? "bg-[#06B6D4] text-black font-bold"
                        : "bg-[#1C1C21] hover:bg-white/[0.08] text-zinc-200"
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>
            </div>

            {activeClip ? (
              <div className="space-y-3 bg-[#1C1C21] border border-white/[0.08] rounded-xl p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-200">Clip Trim Range</span>
                  <button
                    type="button"
                    onClick={onResetTrim}
                    className="text-[11px] text-[#06B6D4] hover:underline cursor-pointer"
                  >
                    Reset Trim
                  </button>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>In Point</span>
                    <span className="font-mono tabular-nums">
                      {formatSeconds(activeClip.trimStart)}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Trim In Point"
                    min={0}
                    max={Math.max(0.2, activeClip.trimEnd - 0.2)}
                    step={0.1}
                    value={activeClip.trimStart}
                    onChange={(e) => onUpdateTrim(Number(e.target.value), activeClip.trimEnd)}
                    className="w-full accent-[#06B6D4] cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-zinc-400 mb-1">
                    <span>Out Point</span>
                    <span className="font-mono tabular-nums">
                      {formatSeconds(activeClip.trimEnd)}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Trim Out Point"
                    min={Math.min(activeClip.sourceDuration, activeClip.trimStart + 0.2)}
                    max={Math.max(0.4, activeClip.sourceDuration)}
                    step={0.1}
                    value={activeClip.trimEnd}
                    onChange={(e) => onUpdateTrim(activeClip.trimStart, Number(e.target.value))}
                    className="w-full accent-[#06B6D4] cursor-pointer"
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-500">
                Select or import a clip to adjust speed and trim points.
              </p>
            )}
          </div>
        )}

        {activeTab === "effects" && (
          <div className="space-y-2">
            <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
              Clip Intro Transitions
            </h3>
            {TRANSITION_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSetClipTransition(opt.id)}
                className={`w-full px-3 py-2.5 rounded-lg text-xs text-left min-h-[44px] cursor-pointer active:scale-95 transition ${
                  activeClip?.transition === opt.id
                    ? "bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white font-semibold"
                    : "bg-[#1C1C21] hover:bg-white/[0.08] text-zinc-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      {showDesktop && (
        <aside className="hidden lg:flex w-80 border-l border-white/[0.08] bg-[#121215] shrink-0 overflow-hidden relative z-30 pointer-events-auto">
          <div className="w-full h-full">{renderContent(onCloseDesktop)}</div>
        </aside>
      )}

      {/* Mobile Bottom Sheet Drawer */}
      {showMobile && (
        <div
          className="lg:hidden fixed inset-0 z-[65] bg-black/60 flex items-end pointer-events-auto"
          onClick={onCloseMobile}
        >
          <div
            className="w-full h-[58dvh] bg-[#121215] border-t border-white/[0.08] rounded-t-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderContent(onCloseMobile)}
          </div>
        </div>
      )}
    </>
  )
}
