"use client"

import { Film, Image as ImageIcon, Music, Type, X } from "lucide-react"

interface MediaInputModalProps {
  isOpen: boolean
  onClose: () => void
  onPickMediaFile: () => void
  onAddTextClip: () => void
}

export function MediaInputModal({
  isOpen,
  onClose,
  onPickMediaFile,
  onAddTextClip,
}: MediaInputModalProps) {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black/70 z-[70] flex items-end sm:items-center sm:justify-center p-0 sm:p-4 pointer-events-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Add Media"
    >
      <div
        className="w-full sm:max-w-md bg-[#121215] rounded-t-2xl sm:rounded-2xl border border-white/[0.08] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1 bg-white/20 rounded-full mx-auto mb-3 sm:hidden" />
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-[#06B6D4]">Import Media</h3>
          <button
            type="button"
            aria-label="Close Add Media dialog"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/[0.08] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer active:scale-95"
          >
            <X size={16} />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => {
              onClose()
              onPickMediaFile()
            }}
            className="flex flex-col items-center justify-center gap-2 p-4 min-h-[72px] rounded-xl bg-[#1C1C21] border border-white/[0.08] hover:border-[#06B6D4]/50 cursor-pointer active:scale-95 transition"
          >
            <Film size={20} className="text-[#06B6D4]" />
            <span className="text-xs font-medium">Video</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose()
              onPickMediaFile()
            }}
            className="flex flex-col items-center justify-center gap-2 p-4 min-h-[72px] rounded-xl bg-[#1C1C21] border border-white/[0.08] hover:border-[#06B6D4]/50 cursor-pointer active:scale-95 transition"
          >
            <ImageIcon size={20} className="text-[#06B6D4]" />
            <span className="text-xs font-medium">Image</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose()
              onPickMediaFile()
            }}
            className="flex flex-col items-center justify-center gap-2 p-4 min-h-[72px] rounded-xl bg-[#1C1C21] border border-white/[0.08] hover:border-[#06B6D4]/50 cursor-pointer active:scale-95 transition"
          >
            <Music size={20} className="text-[#06B6D4]" />
            <span className="text-xs font-medium">Audio</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose()
              onAddTextClip()
            }}
            className="flex flex-col items-center justify-center gap-2 p-4 min-h-[72px] rounded-xl bg-[#1C1C21] border border-white/[0.08] hover:border-violet-400/50 cursor-pointer active:scale-95 transition"
          >
            <Type size={20} className="text-violet-400" />
            <span className="text-xs font-medium">Caption</span>
          </button>
        </div>
      </div>
    </div>
  )
}
