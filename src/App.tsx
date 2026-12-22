import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Compass,
  DoorOpen,
  Eye,
  Footprints,
  Layers,
  Map as MapIcon,
  Orbit,
  PanelRightClose,
  PanelRightOpen,
  Ruler,
  SlidersHorizontal,
  Sofa,
  Sun,
  Trash2,
} from 'lucide-react';
import { FLAT_METADATA } from './data/flat15';
import { getPlanConfig, type PlanId } from './data/plans';
import type { FinishMode } from './scene/buildFlatScene';
import { CAMERA_PRESETS, type CameraPresetId } from './scene/controls';
import {
  FlatViewport3D,
  type CameraOverrideSpec,
  type CameraPoseInfo,
  type MeasurementReadout,
  type ViewMode,
  type Viewport3DHandle,
} from './components/FlatViewport3D';
import { MiniMap } from './components/MiniMap';
import { FloorPlanModal } from './components/FloorPlanModal';

function formatHour(h: number): string {
  const hr = Math.floor(h);
  const min = Math.round((h - hr) * 60);
  const hh = String(hr).padStart(2, '0');
  const mm = String(min === 60 ? 0 : min).padStart(2, '0');
  if (h < 11.5) return `${hh}:${mm} Morning (ESE Direct Sun)`;
  if (h < 16.5) return `${hh}:${mm} Afternoon Daylight`;
  if (h < 18.5) return `${hh}:${mm} Dusk`;
  return `${hh}:${mm} Evening Lights`;
}

function parseTriplet(raw: string | null): [number, number, number] | null {
  if (!raw) return null;
  const nums = raw.split(',').map((s) => Number(s.trim()));
  if (nums.length !== 3 || nums.some((n) => !Number.isFinite(n))) return null;
  return [nums[0], nums[1], nums[2]];
}

export default function App() {
  const viewportRef = useRef<Viewport3DHandle>(null);

  const urlOpts = useMemo(() => {
    if (typeof window === 'undefined') {
      return {
        hideHud: false,
        ceiling: false,
        dims: true,
        plan: 'planA' as PlanId,
        time: 9.5,
        cameraOverride: undefined as CameraOverrideSpec | undefined,
      };
    }
    const qs = new URLSearchParams(window.location.search);
    const pos = parseTriplet(qs.get('pos'));
    const look = parseTriplet(qs.get('look'));
    const fovRaw = qs.get('fov');
    const fov = fovRaw && Number.isFinite(Number(fovRaw)) ? Number(fovRaw) : undefined;
    const timeRaw = qs.get('time');
    const time = timeRaw && Number.isFinite(Number(timeRaw)) ? Number(timeRaw) : 9.5;
    const planParam = qs.get('plan');
    const plan: PlanId = planParam === 'planB' ? 'planB' : 'planA';
    return {
      hideHud: qs.get('hud') === '0',
      ceiling: qs.get('ceiling') === '1',
      dims: qs.get('dims') !== '0',
      plan,
      time,
      cameraOverride: pos && look ? { posMm: pos, lookMm: look, fov } : undefined,
    };
  }, []);

  const [planId, setPlanId] = useState<PlanId>(urlOpts.plan);
  const [viewMode, setViewMode] = useState<ViewMode>('orbit');
  const [finishMode, setFinishMode] = useState<FinishMode>('oak');
  const [showCeiling, setShowCeiling] = useState(urlOpts.ceiling);
  const [doorsOpenAll, setDoorsOpenAll] = useState(false);
  const [showStructuralColors, setShowStructuralColors] = useState(false);
  const [showDimensions, setShowDimensions] = useState(urlOpts.dims);
  const [showFurniture, setShowFurniture] = useState(true);
  const [measureMode, setMeasureMode] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState(urlOpts.time);
  const [panelOpen, setPanelOpen] = useState(() =>
    urlOpts.hideHud ? false : typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [measurements, setMeasurements] = useState<MeasurementReadout[]>([]);
  const [cameraPose, setCameraPose] = useState<CameraPoseInfo>({
    xMm: 1100,
    yMm: 3350,
    yawDeg: -45,
  });
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const handleModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    // Automatically show ceiling in walkthrough for realistic immersion, hide in dollhouse orbit
    setShowCeiling(mode === 'walk');
  };

  const handlePreset = (id: CameraPresetId) => {
    if (id === 'dollhouse' || id === 'top') {
      if (viewMode === 'walk') {
        setViewMode('orbit');
        setShowCeiling(false);
      }
    }
    viewportRef.current?.applyPreset(id);
  };

  const handleToggleAllDoors = () => {
    const next = !doorsOpenAll;
    setDoorsOpenAll(next);
    viewportRef.current?.setAllDoorsOpen(next);
    showToast(next ? 'All doors opened' : 'All doors closed');
  };

  const activePlan = getPlanConfig(planId);

  return (
    <div className="fixed inset-0 h-dvh w-full overflow-hidden bg-slate-950 text-slate-100">
      {/* FULL-BLEED 3D VIEWPORT */}
      <FlatViewport3D
        ref={viewportRef}
        planId={planId}
        viewMode={viewMode}
        finishMode={finishMode}
        showCeiling={showCeiling}
        showStructuralColors={showStructuralColors}
        showDimensions={showDimensions}
        showFurniture={showFurniture}
        measureMode={measureMode}
        timeOfDay={timeOfDay}
        initialCameraOverride={urlOpts.cameraOverride}
        onMeasurementsChange={setMeasurements}
        onCameraMove={setCameraPose}
        onDoorToggled={(name, open) => showToast(`${name} ${open ? 'opened' : 'closed'}`)}
      />

      {!urlOpts.hideHud && (
        <>
      {/* TOP-LEFT HEADER BADGE + PLAN SWITCHER */}
      <div className="pointer-events-auto absolute top-4 left-4 right-4 sm:right-auto z-20 flex flex-col gap-2">
        <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 px-4 py-3 pr-24 sm:pr-4 shadow-2xl backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
              <h1 className="text-sm font-bold tracking-tight text-slate-100 sm:text-base">
                {FLAT_METADATA.development} {FLAT_METADATA.developmentZh} · {FLAT_METADATA.block} {FLAT_METADATA.floor} {FLAT_METADATA.flatNumber}
              </h1>
            </div>
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950/90 p-0.5 text-[11px]">
              {(['planA', 'planB'] as PlanId[]).map((pid) => (
                <button
                  key={pid}
                  onClick={() => {
                    setPlanId(pid);
                    showToast(`Switched to ${pid === 'planA' ? 'Plan A' : 'Plan B'}`);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    planId === pid
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {pid === 'planA' ? 'Plan A' : 'Plan B'}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
            <span><strong className="text-amber-300">{activePlan.shortLabel}</strong> · ~{activePlan.areas.saleableEstSqft} ft² Saleable</span>
            <span className="text-slate-600">•</span>
            <span>Net Floor: <strong className="text-slate-100">{activePlan.areas.internalTotalSqm} m²</strong></span>
            <span className="text-slate-600">•</span>
            <span>Ceiling: <strong className="text-slate-100">2.55 m</strong></span>
            <span className="text-slate-600">•</span>
            <span className="inline-flex items-center gap-1 text-sky-300">
              <Compass className="h-3 w-3" /> ESE 120°
            </span>
          </div>
        </div>

        {viewMode === 'walk' && (
          <div className="rounded-xl border border-amber-500/30 bg-slate-900/80 px-3 py-1.5 text-[11px] text-amber-200 backdrop-blur-md">
            <strong>Walkthrough:</strong> <kbd className="rounded bg-slate-800 px-1 py-0.5 text-[10px]">WASD</kbd> / Arrows or Touch Joystick to move · Drag to look · Tap doors to open
          </div>
        )}
      </div>

      {/* BOTTOM-LEFT MINI-MAP */}
      <div className="pointer-events-auto absolute bottom-[calc(env(safe-area-inset-bottom,0px)+1rem)] left-4 z-20 hidden sm:block">
        <MiniMap
          planId={planId}
          pose={cameraPose}
          onTeleport={(xMm, yMm) => viewportRef.current?.teleportToMm(xMm, yMm)}
        />
      </div>

      {/* BOTTOM-CENTER CONTROL DOCK */}
      <div className="pointer-events-auto absolute bottom-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] sm:bottom-4 left-1/2 z-20 w-max max-w-[calc(100vw-1rem)] -translate-x-1/2">
        <div className="flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-center gap-1.5 overflow-x-auto whitespace-nowrap rounded-2xl border border-slate-700/75 bg-slate-900/85 p-1.5 shadow-2xl backdrop-blur-md">
          {/* Navigation Mode Switcher */}
          <div className="flex items-center rounded-xl bg-slate-950/70 p-0.5">
            <button
              onClick={() => handleModeChange('orbit')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                viewMode === 'orbit'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" />
              Orbit
            </button>
            <button
              onClick={() => handleModeChange('walk')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                viewMode === 'walk'
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Footprints className="h-3.5 w-3.5" />
              Walk
            </button>
          </div>

          <div className="mx-0.5 h-5 w-px bg-slate-700/70" />

          {/* Camera Presets */}
          {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((pid) => (
            <button
              key={pid}
              onClick={() => handlePreset(pid)}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 hover:text-amber-300"
            >
              {CAMERA_PRESETS[pid].label}
            </button>
          ))}

          <div className="mx-0.5 h-5 w-px bg-slate-700/70" />

          {/* Tape Measure Toggle */}
          <button
            onClick={() => setMeasureMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              measureMode
                ? 'bg-sky-500 text-slate-950 shadow'
                : 'text-slate-200 hover:bg-slate-800'
            }`}
            title="Click two points in 3D to measure exact distance"
          >
            <Ruler className="h-3.5 w-3.5" />
            Measure
          </button>

          {/* 2D Floor Plan Modal Button */}
          <button
            onClick={() => setPlanModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-amber-500/60 hover:bg-slate-800"
          >
            <MapIcon className="h-3.5 w-3.5 text-amber-400" />
            2D Plan
          </button>
        </div>
      </div>

      {/* TOP-RIGHT PANEL TOGGLE */}
      <button
        onClick={() => setPanelOpen((v) => !v)}
        className="pointer-events-auto absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 rounded-xl border border-slate-700/75 bg-slate-900/85 px-3 py-2 text-xs font-semibold text-slate-200 shadow-xl backdrop-blur-md transition hover:bg-slate-800"
      >
        {panelOpen ? <PanelRightClose className="h-4 w-4 text-amber-400" /> : <PanelRightOpen className="h-4 w-4 text-amber-400" />}
        {panelOpen ? 'Hide Studio' : 'Studio'}
      </button>

      {/* COLLAPSIBLE RIGHT STUDIO INSPECTOR */}
      {panelOpen && (
        <aside className="pointer-events-auto absolute top-16 right-4 z-20 flex max-h-[calc(100dvh-9rem)] sm:max-h-[calc(100dvh-7rem)] w-72 flex-col gap-3 overflow-y-auto rounded-2xl border border-slate-700/70 bg-slate-900/85 p-3.5 shadow-2xl backdrop-blur-md">
          {/* Sunlight / Time of Day */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                ESE Sunlight
              </span>
            </div>
            <input
              type="range"
              min={6}
              max={21.5}
              step={0.25}
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
              className="studio-slider w-full"
            />
            <div className="mt-1.5 text-[11px] font-medium text-amber-300">
              {formatHour(timeOfDay)}
            </div>
          </div>

          {/* Interior Finish Style */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
              Finish Preset
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setFinishMode('oak')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  finishMode === 'oak'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                Modern Oak
              </button>
              <button
                onClick={() => setFinishMode('bare')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  finishMode === 'bare'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                HOS Bare Shell
              </button>
            </div>
          </div>

          {/* Architectural Toggles */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Layers className="h-3.5 w-3.5 text-amber-400" />
              Scene Layers
            </div>

            <label className="flex cursor-pointer items-center justify-between text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Sofa className="h-3.5 w-3.5 text-slate-400" /> Show Video Furniture
              </span>
              <input
                type="checkbox"
                checked={showFurniture}
                onChange={(e) => setShowFurniture(e.target.checked)}
                className="accent-amber-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-slate-400" /> Show Ceiling & Lights
              </span>
              <input
                type="checkbox"
                checked={showCeiling}
                onChange={(e) => setShowCeiling(e.target.checked)}
                className="accent-amber-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Ruler className="h-3.5 w-3.5 text-slate-400" /> 3D Dimension Labels
              </span>
              <input
                type="checkbox"
                checked={showDimensions}
                onChange={(e) => setShowDimensions(e.target.checked)}
                className="accent-amber-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-slate-400" /> Structural Wall Guide
              </span>
              <input
                type="checkbox"
                checked={showStructuralColors}
                onChange={(e) => setShowStructuralColors(e.target.checked)}
                className="accent-amber-500"
              />
            </label>

            {showStructuralColors && (
              <div className="rounded-lg bg-slate-900 p-2 text-[10px] space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-red-500" /> Structural RC (Do not alter)
                </div>
                {planId === 'planA' && (
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" /> Kitchen &amp; Bath Walls (Non-alterable)
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />{' '}
                  {planId === 'planA' ? '75 mm Bedroom Partition (Alterable)' : '85 mm Partition (Removable)'}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> 100 mm Flat 16 Party Wall
                </div>
              </div>
            )}

            <button
              onClick={handleToggleAllDoors}
              className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              <DoorOpen className="h-3.5 w-3.5 text-amber-400" />
              {doorsOpenAll ? 'Close All Doors' : 'Open All Doors'}
            </button>
          </div>

          {/* Active Tape Measurements */}
          {measurements.length > 0 && (
            <div className="rounded-xl border border-sky-500/40 bg-slate-950/70 p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  Measurements ({measurements.length})
                </span>
                <button
                  onClick={() => viewportRef.current?.clearMeasurements()}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-red-400"
                >
                  <Trash2 className="h-3 w-3" /> Clear
                </button>
              </div>
              <div className="space-y-1 text-[11px]">
                {measurements.map((m, idx) => (
                  <div key={m.id} className="flex justify-between rounded bg-slate-900 px-2 py-1">
                    <span className="text-slate-400">#{idx + 1}</span>
                    <span className="font-semibold text-sky-300">
                      {Math.round(m.distanceMm)} mm ({(m.distanceMm / 1000).toFixed(2)} m)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Room Dimensions Quick Reference */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              Room Schedule ({activePlan.shortLabel})
            </div>
            <div className="space-y-1.5 text-[11px]">
              {activePlan.rooms.map((r) => (
                <div key={r.id} className="flex items-center justify-between">
                  <span className="text-slate-300">
                    {r.name} <span className="text-slate-500">{r.nameZh}</span>
                  </span>
                  <span className="font-semibold text-amber-400">{r.areaSqft} ft²</span>
                </div>
              ))}
            </div>
          </div>

          {/* Noble Design Video Furniture Summary */}
          <div className="rounded-xl border border-amber-500/35 bg-slate-950/60 p-3 text-[11px] text-slate-300">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-300">
              <Sofa className="h-3.5 w-3.5 text-amber-400" />
              {activePlan.shortLabel} Furniture ({activePlan.furniture.length} items)
            </div>
            {activePlan.subtitle}.
          </div>
        </aside>
      )}

      {/* SUBTLE TOAST NOTIFICATION */}
      {toast && (
        <div className="pointer-events-none absolute top-20 right-4 sm:right-80 z-30 rounded-full border border-slate-700 bg-slate-900/90 px-3.5 py-1.5 text-xs font-medium text-slate-100 shadow-lg backdrop-blur">
          {toast}
        </div>
      )}

      {/* 2D FLOOR PLAN MODAL */}
      <FloorPlanModal
        planId={planId}
        onSelectPlan={setPlanId}
        open={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
      />
        </>
      )}
    </div>
  );
}
