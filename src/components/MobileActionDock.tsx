"use client"

import { Download, Gauge, Music, Scissors, SlidersHorizontal, Sparkles, Type } from "lucide-react"

interface MobileActionDockProps {
  onEdit: () => void
  onSplit: () => void
  onAudio: () => void
  onText: () => void
  onSpeed: () => void
  onEffects: () => void
  onExport: () => void
  isExporting: boolean
}

export function MobileActionDock({
  onEdit,
  onSplit,
  onAudio,
  onText,
  onSpeed,
  onEffects,
  onExport,
  isExporting,
}: MobileActionDockProps) {
  return (
    <nav
      aria-label="Mobile Editing Dock"
      className="lg:hidden border-t border-white/[0.08] bg-[#121215]/95 backdrop-blur-xl px-2 pt-1.5 pb-[max(0.35rem,env(safe-area-inset-bottom))] shrink-0 relative z-50 pointer-events-auto"
    >
      <div className="flex items-center justify-between gap-1 overflow-x-auto touch-pan-x">
        <button
          type="button"
          onClick={onEdit}
          className="flex-1 min-w-[50px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl hover:bg-white/[0.06] cursor-pointer active:scale-95 transition"
        >
          <SlidersHorizontal size={17} className="text-zinc-200" />
          <span className="text-[10px] text-zinc-400">Edit</span>
        </button>

        <button
          type="button"
          onClick={onSplit}
          className="flex-1 min-w-[50px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl hover:bg-white/[0.06] cursor-pointer active:scale-95 transition"
        >
          <Scissors size={17} className="text-[#06B6D4]" />
          <span className="text-[10px] text-zinc-400">Split</span>
        </button>

        <button
          type="button"
          onClick={onAudio}
          className="flex-1 min-w-[50px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl hover:bg-white/[0.06] cursor-pointer active:scale-95 transition"
        >
          <Music size={17} className="text-[#06B6D4]" />
          <span className="text-[10px] text-zinc-400">Audio</span>
        </button>

        <button
          type="button"
          onClick={onText}
          className="flex-1 min-w-[50px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl hover:bg-white/[0.06] cursor-pointer active:scale-95 transition"
        >
          <Type size={17} className="text-[#06B6D4]" />
          <span className="text-[10px] text-zinc-400">Text</span>
        </button>

        <button
          type="button"
          onClick={onSpeed}
          className="flex-1 min-w-[50px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl hover:bg-white/[0.06] cursor-pointer active:scale-95 transition"
        >
          <Gauge size={17} className="text-zinc-200" />
          <span className="text-[10px] text-zinc-400">Speed</span>
        </button>

        <button
          type="button"
          onClick={onEffects}
          className="flex-1 min-w-[50px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl hover:bg-white/[0.06] cursor-pointer active:scale-95 transition"
        >
          <Sparkles size={17} className="text-violet-400" />
          <span className="text-[10px] text-zinc-400">Effects</span>
        </button>

        <button
          type="button"
          onClick={onExport}
          disabled={isExporting}
          className="flex-1 min-w-[54px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] text-white disabled:opacity-60 cursor-pointer active:scale-95 transition"
        >
          <Download size={16} />
          <span className="text-[10px] font-semibold">Export</span>
        </button>
      </div>
    </nav>
  )
}
