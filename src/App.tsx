import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Image as ImageIcon,
  RotateCw,
  Sun,
  X,
} from 'lucide-react';
import {
  CHARACTER_LIST,
  CameraPreset,
  CharacterId,
  LightingPreset,
  MainHeadwear,
  MainOutfit,
  MainPose,
  ViewMode,
} from './types/characters';
import { Viewport3D, Viewport3DHandle } from './components/Viewport3D';
import { ExportModal } from './components/ExportModal';

export default function App() {
  const viewportRef = useRef<Viewport3DHandle>(null);

  const [selectedId, setSelectedId] = useState<CharacterId>('main');
  const [viewMode, setViewMode] = useState<ViewMode>('lineup');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [lightingPreset, setLightingPreset] =
    useState<LightingPreset>('josuu');
  const [turntable, setTurntable] = useState(false);
  const [mainPose, setMainPose] = useState<MainPose>('wave');
  const [mainOutfit, setMainOutfit] = useState<MainOutfit>('photo');
  const [mainHeadwear, setMainHeadwear] =
    useState<MainHeadwear>('cap_phones');
  const [dockOpen, setDockOpen] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [polyStats, setPolyStats] = useState({ meshes: 0, triangles: 0 });

  // Keyboard shortcut 'H' to toggle Cinema / Zen HUD
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !exportOpen &&
        !referenceOpen &&
        document.activeElement?.tagName !== 'INPUT'
      ) {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportOpen, referenceOpen]);

  const handleSelectCharacter = (id: CharacterId) => {
    setSelectedId(id);
    setViewMode('solo');
  };

  const activeMeta =
    CHARACTER_LIST.find((c) => c.id === selectedId) ?? CHARACTER_LIST[0];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0B0C12] select-none">
      {/* Full-Bleed Unobstructed 3D Viewport */}
      <Viewport3D
        ref={viewportRef}
        selectedId={selectedId}
        viewMode={viewMode}
        cameraPreset={cameraPreset}
        lightingPreset={lightingPreset}
        turntable={turntable}
        mainPose={mainPose}
        mainOutfit={mainOutfit}
        mainHeadwear={mainHeadwear}
        onSelectCharacter={handleSelectCharacter}
        onPolyStats={setPolyStats}
      />

      {/* Minimal Top Bar (3-zone contract, solid/translucent without backdrop-blur over WebGL) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-8 px-6 py-4">
        <span className="pointer-events-auto font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          JOSUU 3D Studio
        </span>

        <nav className="pointer-events-auto hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => setViewMode('lineup')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              viewMode === 'lineup'
                ? 'text-white underline underline-offset-4 decoration-[#2554FF] decoration-2'
                : ''
            }`}
          >
            All 7 Lineup
          </button>
          <button
            type="button"
            onClick={() => setViewMode('solo')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
              viewMode === 'solo'
                ? 'text-white underline underline-offset-4 decoration-[#2554FF] decoration-2'
                : ''
            }`}
          >
            Solo Inspect
          </button>
          <button
            type="button"
            onClick={() => setReferenceOpen((v) => !v)}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-white"
          >
            Reference Photos
          </button>
        </nav>

        <div className="pointer-events-auto flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-[#2554FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D46DB] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Export 3D
          </button>
        </div>
      </header>

      {/* Subtle Active Character Readout (Top-Left below header, unboxed clean text) */}
      <div className="pointer-events-none fixed left-6 top-16 z-10 max-w-xs">
        <div className="text-sm font-semibold text-white">
          {viewMode === 'lineup' ? 'All 7 Characters' : activeMeta.name}
        </div>
        <div className="mt-0.5 text-xs text-slate-400">
          {viewMode === 'lineup'
            ? 'Click any character to inspect · Drag to orbit'
            : `${activeMeta.subtitle} · ${activeMeta.accessories}`}
        </div>
        {polyStats.triangles > 0 && (
          <div className="mt-1 font-mono-tabular text-[11px] text-slate-500">
            {polyStats.meshes} meshes · {polyStats.triangles.toLocaleString()}{' '}
            tris
          </div>
        )}
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div
        className={`fixed bottom-5 left-1/2 z-20 w-[94vw] max-w-[940px] -translate-x-1/2 transition-transform duration-300 ease-out ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-30px)]'
        }`}
      >
        {/* Collapse / Expand Toggle Handle */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/10 bg-[#131522]/95 px-3.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white transition-colors"
            title="Toggle controls (H)"
          >
            {dockOpen ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Hide Controls
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Show Controls
              </>
            )}
          </button>
        </div>

        {/* Main Dock Panel (no backdrop-blur over WebGL) */}
        <div className="rounded-2xl border border-white/10 bg-[#131522]/95 p-3 shadow-2xl">
          {/* Character Selection Row */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5 border-b border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('lineup')}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'lineup'
                  ? 'bg-[#2554FF] text-white'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              All 7
            </button>
            <div className="h-4 w-px bg-white/10 shrink-0 mx-0.5" />
            {CHARACTER_LIST.map((char) => {
              const isActive =
                viewMode === 'solo' && selectedId === char.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => handleSelectCharacter(char.id)}
                  className={`shrink-0 flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-white text-[#0B0C12] font-semibold'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-sm shrink-0"
                    style={{ backgroundColor: char.accentColor }}
                  />
                  {char.name}
                </button>
              );
            })}
          </div>

          {/* Camera, Main Character Options & Studio Controls Row */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            {/* Camera Presets */}
            <div className="flex items-center gap-1 rounded-lg bg-[#0B0C12] p-1">
              {(
                [
                  { id: 'hero', label: 'Hero' },
                  { id: 'front', label: 'Front' },
                  { id: 'side', label: 'Side' },
                  { id: 'back', label: 'Back' },
                  { id: 'top', label: 'Top' },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => setCameraPreset(cam.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    cameraPreset === cam.id
                      ? 'bg-[#2554FF] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            {/* Main Character Custom Controls */}
            {(viewMode === 'lineup' || selectedId === 'main') && (
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1 rounded-lg bg-[#0B0C12] p-1">
                  <button
                    type="button"
                    onClick={() => setMainPose('wave')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      mainPose === 'wave'
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Wave Pose
                  </button>
                  <button
                    type="button"
                    onClick={() => setMainPose('hero')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      mainPose === 'hero'
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Turnaround Pose
                  </button>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-[#0B0C12] p-1">
                  <button
                    type="button"
                    onClick={() => setMainOutfit('photo')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      mainOutfit === 'photo'
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Graphic Tee
                  </button>
                  <button
                    type="button"
                    onClick={() => setMainOutfit('hoodie')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      mainOutfit === 'hoodie'
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Blue J Hoodie
                  </button>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-[#0B0C12] p-1">
                  {(
                    [
                      { id: 'cap_phones', label: 'Cap + Phones' },
                      { id: 'hair_phones', label: 'Hair + Phones' },
                      { id: 'hair', label: 'Hair Only' },
                    ] as const
                  ).map((hw) => (
                    <button
                      key={hw.id}
                      type="button"
                      onClick={() => setMainHeadwear(hw.id)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        mainHeadwear === hw.id
                          ? 'bg-[#2554FF] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {hw.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Turntable, Lighting & Quick Reference */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTurntable((t) => !t)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  turntable
                    ? 'bg-[#7C3AED] text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" />
                Spin
              </button>

              <button
                type="button"
                onClick={() =>
                  setLightingPreset((p) => (p === 'josuu' ? 'studio' : 'josuu'))
                }
                className="flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap"
              >
                <Sun className="h-3.5 w-3.5" />
                {lightingPreset === 'josuu' ? 'JOSUU Stage' : 'Studio Light'}
              </button>

              <button
                type="button"
                onClick={() => setReferenceOpen((v) => !v)}
                className="md:hidden flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Refs
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Reference Photos Modal */}
      {referenceOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reference photos"
        >
          <div className="w-full max-w-5xl rounded-2xl border border-white/10 bg-[#141622] p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-white">
                Reference Images
              </h2>
              <button
                type="button"
                onClick={() => setReferenceOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
                aria-label="Close reference photos"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              <div className="rounded-xl overflow-hidden bg-[#0B0C12] border border-white/5 flex items-center justify-center">
                <img
                  src="/assets/aistudio/file_000000006e6882109d3723e4bdd286a1_7812ab10.png"
                  alt="Main character block style reference"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain max-h-[58vh]"
                />
              </div>
              <div className="rounded-xl overflow-hidden bg-[#0B0C12] border border-white/5 flex items-center justify-center">
                <img
                  src="/assets/aistudio/file_00000000dd0c8210a7ac2a04487d3d16_91d0169b.png"
                  alt="JOSUU character style sheet"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain max-h-[58vh]"
                />
              </div>
              <div className="rounded-xl overflow-hidden bg-[#0B0C12] border border-white/5 flex items-center justify-center">
                <img
                  src="/assets/aistudio/file_00000000af9082109ae75ca913ee4016_2c522d65.png"
                  alt="User photo reference for main character"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain max-h-[58vh]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3D Model Export Modal */}
      <ExportModal
        open={exportOpen}
        selectedId={selectedId}
        onClose={() => setExportOpen(false)}
        onExportSelected={async (fmt) => {
          await viewportRef.current?.exportSelected(fmt);
        }}
        onExportAllCombined={async (fmt) => {
          await viewportRef.current?.exportAllCombined(fmt);
        }}
        onExportAllZip={async (fmt) => {
          await viewportRef.current?.exportAllZip(fmt);
        }}
      />
    </div>
  );
}
