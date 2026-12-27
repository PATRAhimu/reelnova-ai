"use client"

import type { RefObject } from "react"
import { Download, Loader2, Plus, Redo2, SlidersHorizontal, Sparkles, Undo2 } from "lucide-react"

interface TopBarProps {
  headerRef: RefObject<HTMLElement | null>
  projectName: string
  onProjectNameChange: (name: string) => void
  showFileMenu: boolean
  showEditMenu: boolean
  onToggleFileMenu: () => void
  onToggleEditMenu: () => void
  onCloseMenus: () => void
  onNewProject: () => void
  onOpenDraft: () => void
  onImportMedia: () => void
  onSaveDraft: () => void
  onExport: () => void
  onUndo: () => void
  onRedo: () => void
  onSplit: () => void
  onTrimToPlayhead: () => void
  onDeleteSelected: () => void
  onDuplicate: () => void
  onOpenMediaModal: () => void
  showInspector: boolean
  onToggleInspector: () => void
  isExporting: boolean
  exportProgress: number
}

export function TopBar({
  headerRef,
  projectName,
  onProjectNameChange,
  showFileMenu,
  showEditMenu,
  onToggleFileMenu,
  onToggleEditMenu,
  onCloseMenus,
  onNewProject,
  onOpenDraft,
  onImportMedia,
  onSaveDraft,
  onExport,
  onUndo,
  onRedo,
  onSplit,
  onTrimToPlayhead,
  onDeleteSelected,
  onDuplicate,
  onOpenMediaModal,
  showInspector,
  onToggleInspector,
  isExporting,
  exportProgress,
}: TopBarProps) {
  return (
    <header
      ref={headerRef}
      className="h-12 border-b border-white/[0.08] bg-[#121215]/95 backdrop-blur-xl flex items-center justify-between px-2.5 sm:px-3 shrink-0 relative z-50 pointer-events-auto"
    >
      {/* Left: Brand + Desktop File/Edit/+Input */}
      <div className="flex items-center gap-1 min-w-0">
        <div className="flex items-center gap-1.5 mr-1 sm:mr-2 shrink-0">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#06B6D4] to-[#6366F1] flex items-center justify-center shadow-[0_0_12px_rgba(6,182,212,0.4)]">
            <Sparkles size={13} className="text-white" />
          </div>
          <span className="font-bold tracking-tight text-sm text-white select-none">
            Reel<span className="text-[#06B6D4]">Nova</span>
          </span>
        </div>

        {/* Desktop File Menu */}
        <div className="relative hidden lg:block">
          <button
            type="button"
            onClick={onToggleFileMenu}
            aria-expanded={showFileMenu}
            className="px-3 py-2 rounded-md text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.06] min-h-[44px] min-w-[44px] cursor-pointer active:scale-95 transition"
          >
            File
          </button>
          {showFileMenu && (
            <div className="absolute top-full left-0 mt-1 bg-[#1C1C21] border border-white/[0.08] rounded-xl shadow-2xl z-[60] py-1.5 min-w-[190px] pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onNewProject()
                }}
                className="w-full text-left px-4 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                New Project
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onOpenDraft()
                }}
                className="w-full text-left px-4 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                Open Draft
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onImportMedia()
                }}
                className="w-full text-left px-4 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                Import Media
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onSaveDraft()
                }}
                className="w-full text-left px-4 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                Save Draft
              </button>
              <div className="my-1 border-t border-white/[0.08]" />
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onExport()
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-[#06B6D4] hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                Export Video
              </button>
            </div>
          )}
        </div>

        {/* Desktop Edit Menu */}
        <div className="relative hidden lg:block">
          <button
            type="button"
            onClick={onToggleEditMenu}
            aria-expanded={showEditMenu}
            className="px-3 py-2 rounded-md text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.06] min-h-[44px] min-w-[44px] cursor-pointer active:scale-95 transition"
          >
            Edit
          </button>
          {showEditMenu && (
            <div className="absolute top-full left-0 mt-1 bg-[#1C1C21] border border-white/[0.08] rounded-xl shadow-2xl z-[60] py-1.5 min-w-[190px] pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onUndo()
                }}
                className="w-full text-left px-4 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onRedo()
                }}
                className="w-full text-left px-4 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                Redo
              </button>
              <div className="my-1 border-t border-white/[0.08]" />
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onSplit()
                }}
                className="w-full text-left px-4 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                Split at Playhead
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onTrimToPlayhead()
                }}
                className="w-full text-left px-4 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                Trim End to Playhead
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onDuplicate()
                }}
                className="w-full text-left px-4 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                Duplicate Clip
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMenus()
                  onDeleteSelected()
                }}
                className="w-full text-left px-4 py-2 text-xs text-rose-400 hover:bg-white/[0.06] cursor-pointer active:scale-95"
              >
                Delete Selected
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenMediaModal}
          className="hidden lg:inline-flex items-center gap-1.5 ml-1 px-3 py-1.5 rounded-lg bg-[#1C1C21] border border-[#06B6D4]/40 hover:border-[#06B6D4] text-xs font-semibold text-[#06B6D4] min-h-[36px] cursor-pointer active:scale-95 transition"
        >
          <Plus size={14} />
          <span>Input</span>
        </button>
      </div>

      {/* Center: Project Name + Resolution Badge */}
      <div className="flex items-center gap-2 min-w-0 mx-2">
        <input
          type="text"
          aria-label="Project Name"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
          className="bg-[#1C1C21]/80 border border-white/[0.08] rounded-lg px-2.5 py-1 text-xs sm:text-sm font-medium text-zinc-100 w-28 sm:w-44 truncate focus:outline-none focus:border-[#06B6D4]"
        />
        <span className="hidden md:inline-flex items-center px-2 py-1 rounded-md bg-[#1C1C21] border border-white/[0.08] text-[11px] font-mono text-zinc-300 tabular-nums shrink-0">
          1080p • 60fps
        </span>
      </div>

      {/* Right: Undo/Redo + Mobile Import + Glowing Export */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          aria-label="Undo"
          title="Undo"
          onClick={onUndo}
          className="hidden sm:inline-flex items-center justify-center p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/[0.06] min-h-[44px] min-w-[44px] cursor-pointer active:scale-95"
        >
          <Undo2 size={16} />
        </button>
        <button
          type="button"
          aria-label="Redo"
          title="Redo"
          onClick={onRedo}
          className="hidden sm:inline-flex items-center justify-center p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/[0.06] min-h-[44px] min-w-[44px] cursor-pointer active:scale-95"
        >
          <Redo2 size={16} />
        </button>
        <button
          type="button"
          aria-label={showInspector ? "Hide Inspector" : "Show Inspector"}
          title={showInspector ? "Hide Inspector" : "Show Inspector"}
          onClick={onToggleInspector}
          className={`hidden lg:inline-flex items-center justify-center p-2 rounded-lg min-h-[44px] min-w-[44px] cursor-pointer active:scale-95 ${
            showInspector
              ? "text-[#06B6D4] bg-[#06B6D4]/10 border border-[#06B6D4]/30"
              : "text-zinc-300 hover:text-white hover:bg-white/[0.06]"
          }`}
        >
          <SlidersHorizontal size={16} />
        </button>

        {/* Mobile + Import icon */}
        <button
          type="button"
          aria-label="Import Media"
          onClick={onOpenMediaModal}
          className="lg:hidden inline-flex items-center justify-center rounded-lg bg-[#1C1C21] border border-white/[0.08] text-[#06B6D4] min-h-[44px] min-w-[44px] cursor-pointer active:scale-95"
        >
          <Plus size={18} />
        </button>

        {/* Glowing Indigo -> Violet Export Button */}
        <button
          type="button"
          onClick={onExport}
          disabled={isExporting}
          className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 rounded-lg bg-gradient-to-r from-[#6366F1] to-[#8B5CF6] hover:brightness-110 disabled:opacity-65 text-xs font-semibold text-white min-h-[40px] sm:min-h-[38px] shadow-[0_0_20px_rgba(99,102,241,0.4)] cursor-pointer active:scale-95 transition"
        >
          {isExporting ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Download size={14} />
          )}
          <span>{isExporting ? `${exportProgress}%` : "Export"}</span>
        </button>
      </div>
    </header>
  )
}
