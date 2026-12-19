import { useState } from 'react';
import { Download, FolderArchive, Layers, User, X } from 'lucide-react';
import {
  CHARACTER_LIST,
  CharacterId,
  ExportFormat,
} from '../types/characters';

interface ExportModalProps {
  open: boolean;
  selectedId: CharacterId;
  onClose: () => void;
  onExportSelected: (format: ExportFormat) => Promise<void>;
  onExportAllCombined: (format: ExportFormat) => Promise<void>;
  onExportAllZip: (format: ExportFormat) => Promise<void>;
}

export function ExportModal({
  open,
  selectedId,
  onClose,
  onExportSelected,
  onExportAllCombined,
  onExportAllZip,
}: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('glb');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!open) return null;

  const selectedMeta =
    CHARACTER_LIST.find((c) => c.id === selectedId) ?? CHARACTER_LIST[0];

  const runExport = async (
    key: string,
    label: string,
    fn: () => Promise<void>
  ) => {
    setBusyAction(key);
    setStatusMessage(null);
    try {
      await fn();
      setStatusMessage(`Exported ${label} successfully.`);
    } catch {
      setStatusMessage('Export failed. Please try another format.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#141622] p-6 text-[#F4F5F8] shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="export-dialog-title"
              className="font-display text-xl font-semibold tracking-tight text-white"
            >
              Export 3D Models
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Download individual characters or the complete 7-character collection
              with full materials and textures.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
            aria-label="Close export dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5">
          <div className="text-xs font-medium text-slate-400 mb-2">
            3D File Format
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#0D0E16] p-1 border border-white/5">
            {(
              [
                { id: 'glb', label: 'GLB (Best for Anim)', hint: 'Blender / Unity / Rig' },
                { id: 'gltf', label: 'GLTF (JSON)', hint: 'Editable scene' },
                { id: 'obj', label: 'OBJ (Mesh)', hint: 'Static mesh only' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFormat(opt.id)}
                className={`rounded-lg px-3 py-2 text-left transition-colors ${
                  format === opt.id
                    ? 'bg-[#2554FF] text-white'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <div className="text-xs font-semibold whitespace-nowrap">
                  {opt.label}
                </div>
                <div
                  className={`text-[11px] truncate ${
                    format === opt.id ? 'text-blue-100' : 'text-slate-500'
                  }`}
                >
                  {opt.hint}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              runExport('zip', `All 7 Individual Files (.zip)`, () =>
                onExportAllZip(format)
              )
            }
            className="w-full flex items-center justify-between gap-4 rounded-xl border border-[#7C3AED]/40 bg-[#1B1E2E] px-4 py-3.5 text-left hover:border-[#7C3AED] hover:bg-[#202438] transition-colors disabled:opacity-50"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#7C3AED]/20 text-[#A78BFA]">
                <FolderArchive className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  Export All 7 Individually (ZIP) — Best for Animation
                </div>
                <div className="text-xs text-slate-400 truncate">
                  7 separate origin-centered .{format.toUpperCase()} rigs for Blender / Unity / Unreal
                </div>
              </div>
            </div>
            <span className="shrink-0 flex items-center gap-1.5 text-xs font-semibold text-[#B79DFF]">
              <Download className="h-4 w-4" />
              {busyAction === 'zip' ? 'Packing...' : 'Download'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              runExport('single', `${selectedMeta.name} (.${format})`, () =>
                onExportSelected(format)
              )
            }
            className="w-full flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#1B1E2E] px-4 py-3.5 text-left hover:border-[#2554FF]/60 hover:bg-[#202438] transition-colors disabled:opacity-50"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2554FF]/15 text-[#698BFF]">
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  Export Selected: {selectedMeta.name}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  Single origin-centered .{format.toUpperCase()} file for rigging & animation
                </div>
              </div>
            </div>
            <span className="shrink-0 flex items-center gap-1.5 text-xs font-semibold text-[#7A9AFF]">
              <Download className="h-4 w-4" />
              {busyAction === 'single' ? 'Saving...' : 'Download'}
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              runExport('combined', `All 7 Combined Scene (.${format})`, () =>
                onExportAllCombined(format)
              )
            }
            className="w-full flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#1B1E2E] px-4 py-3.5 text-left hover:border-white/25 hover:bg-[#202438] transition-colors disabled:opacity-50"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-slate-200">
                <Layers className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  Export All 7 in One Scene
                </div>
                <div className="text-xs text-slate-400 truncate">
                  Combined .{format.toUpperCase()} lineup for group staging
                </div>
              </div>
            </div>
            <span className="shrink-0 flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Download className="h-4 w-4" />
              {busyAction === 'combined' ? 'Saving...' : 'Download'}
            </span>
          </button>
        </div>

        {statusMessage && (
          <p className="mt-4 text-xs font-medium text-emerald-400">
            {statusMessage}
          </p>
        )}
      </div>
    </div>
  );
}
