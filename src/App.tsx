import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Box,
  Building2,
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  DoorOpen,
  Download,
  Eye,
  Footprints,
  Layers,
  Map as MapIcon,
  Orbit,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sofa,
  Sun,
  Trash2,
} from 'lucide-react';
import { FLAT_METADATA } from './data/flat15';
import { getPlanConfig, type PlanId } from './data/plans';
import {
  computeHongKongSun,
  type EffectiveShadowScope,
  type FinishMode,
  type ShadowScope,
  type SunSeason,
} from './scene/buildFlatScene';
import {
  deriveWalkFromPosLook,
  loadCameraAngles,
  resetCameraAngles,
  saveCameraAngles,
  syncCameraAnglesToDevServer,
  type SavedCameraAngle,
} from './scene/controls';
import {
  buildBlenderCamerasPayload,
  downloadBlob,
  syncExportToDevServer,
} from './scene/exportGlb';
import {
  FlatViewport3D,
  type CameraOverrideSpec,
  type CameraPoseInfo,
  type MeasurementReadout,
  type ViewMode,
  type Viewport3DHandle,
} from './components/FlatViewport3D';
import { MiniMap } from './components/MiniMap';
import { FloorPlanModal, type SheetView } from './components/FloorPlanModal';

function formatSunReadout(h: number, season: SunSeason): { timeStr: string; detail: string } {
  const hr = Math.floor(h);
  const min = Math.round((h - hr) * 60);
  const hh = String(min === 60 ? hr + 1 : hr).padStart(2, '0');
  const mm = String(min === 60 ? 0 : min).padStart(2, '0');
  const timeStr = `${hh}:${mm} HKT`;
  const solar = computeHongKongSun(h, season);
  if (!solar.isDaylight) {
    return { timeStr, detail: 'Below Horizon · Night Lights' };
  }
  return {
    timeStr,
    detail: `Alt ${Math.round(solar.altitudeDeg)}° · Az ${Math.round(solar.azimuthDeg)}° ${solar.compassLabel}`,
  };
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
        exterior: true,
        dims: true,
        doorsOpen: false,
        plan: 'planC' as PlanId,
        time: 9.5,
        season: 'equinox' as SunSeason,
        buildingShadows: true,
        shadowScope: 'auto' as ShadowScope,
        autoExportGlb: false,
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
    const seasonParam = qs.get('season');
    const season: SunSeason =
      seasonParam === 'summer' ? 'summer' : seasonParam === 'winter' ? 'winter' : 'equinox';
    const shadowsParam = qs.get('shadows');
    const buildingShadows = shadowsParam !== 'off';
    const shadowScope: ShadowScope =
      shadowsParam === 'flat' ? 'flat' : shadowsParam === 'site' ? 'site' : 'auto';
    const planParam = qs.get('plan');
    const plan: PlanId =
      planParam === 'planA' ? 'planA' : planParam === 'planB' ? 'planB' : 'planC';
    return {
      hideHud: qs.get('hud') === '0',
      ceiling: qs.get('ceiling') === '1',
      exterior: qs.get('exterior') !== '0',
      dims: qs.get('dims') !== '0',
      doorsOpen: qs.get('doors') === 'open',
      plan,
      time,
      season,
      buildingShadows,
      shadowScope,
      autoExportGlb: qs.get('autoExportGlb') === '1',
      cameraOverride: pos && look ? { posMm: pos, lookMm: look, fov } : undefined,
    };
  }, []);

  const [planId, setPlanId] = useState<PlanId>(urlOpts.plan);
  const [viewMode, setViewMode] = useState<ViewMode>('orbit');
  const [finishMode, setFinishMode] = useState<FinishMode>('oak');
  const [showCeiling, setShowCeiling] = useState(urlOpts.ceiling);
  const [showExterior, setShowExterior] = useState(urlOpts.exterior);
  const [doorsOpenAll, setDoorsOpenAll] = useState(urlOpts.doorsOpen);
  const [cameraAngles, setCameraAngles] = useState<SavedCameraAngle[]>(() => loadCameraAngles(urlOpts.plan));
  const [activeAngleId, setActiveAngleId] = useState<string | null>('dollhouse');
  const [newAngleName, setNewAngleName] = useState('');
  const [editingAngleId, setEditingAngleId] = useState<string | null>(null);
  const [isExportingGlb, setIsExportingGlb] = useState(false);

  // Mirror localStorage camera angles to the local dev server for the "Update the renders" workflow
  // Skip when ?hud=0 so automated capture tabs never overwrite saved angles.
  useEffect(() => {
    if (urlOpts.hideHud) return;
    syncCameraAnglesToDevServer(planId, cameraAngles);
  }, [planId, urlOpts.hideHud]);

  // Headless .glb export trigger (?autoExportGlb=1) for scripts/export-glb.ts.
  // POSTs only the .glb binary so tracked blender/exports/cameras-<plan>.json is never overwritten.
  useEffect(() => {
    if (!urlOpts.autoExportGlb) return;
    let cancelled = false;
    const run = async () => {
      try {
        let ready = false;
        for (let i = 0; i < 20; i++) {
          if (cancelled) return;
          if (viewportRef.current) {
            ready = true;
            break;
          }
          await new Promise((r) => window.setTimeout(r, 250));
        }
        if (!ready || !viewportRef.current) {
          throw new Error('Viewport did not mount in time');
        }
        await new Promise((r) => window.setTimeout(r, 300));
        if (cancelled || !viewportRef.current) return;
        const glbBuffer = await viewportRef.current.exportGlb();
        const res = await fetch(`/__export-glb?plan=${encodeURIComponent(planId)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: glbBuffer,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} posting GLB`);
        }
        if (!cancelled) {
          document.title = 'EXPORT_GLB_DONE';
        }
      } catch (err) {
        console.error('Auto GLB export failed:', err);
        if (!cancelled) {
          document.title = `EXPORT_GLB_ERROR:${String(err)}`;
        }
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [planId, urlOpts.autoExportGlb]);
  const [showStructuralColors, setShowStructuralColors] = useState(false);
  const [showDimensions, setShowDimensions] = useState(urlOpts.dims);
  const [showFurniture, setShowFurniture] = useState(true);
  const [measureMode, setMeasureMode] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState(urlOpts.time);
  const [sunSeason, setSunSeason] = useState<SunSeason>(urlOpts.season);
  const [buildingShadows, setBuildingShadows] = useState(urlOpts.buildingShadows);
  const [shadowScope, setShadowScope] = useState<ShadowScope>(urlOpts.shadowScope);
  const [effectiveShadowScope, setEffectiveShadowScope] = useState<EffectiveShadowScope>(
    urlOpts.shadowScope === 'site' ? 'site' : 'flat'
  );
  const [panelOpen, setPanelOpen] = useState(() =>
    urlOpts.hideHud ? false : typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [mobileHeaderExpanded, setMobileHeaderExpanded] = useState(false);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [modalSheetView, setModalSheetView] = useState<SheetView>('floorplan');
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

  const handleSelectAngle = (angle: SavedCameraAngle) => {
    setActiveAngleId(angle.id);
    if (angle.isOverview && viewMode === 'walk') {
      setViewMode('orbit');
      setShowCeiling(false);
      requestAnimationFrame(() => viewportRef.current?.applyCameraAngle(angle));
      return;
    }
    viewportRef.current?.applyCameraAngle(angle);
  };

  const handleAddCameraAngle = () => {
    const snap = viewportRef.current?.getCurrentCameraSnapshot();
    if (!snap) return;
    const label = newAngleName.trim() || `View ${cameraAngles.length + 1}`;
    const newAngle: SavedCameraAngle = {
      id: `cam-${Date.now().toString(36)}`,
      label,
      ...snap,
      includeInRender: !snap.isOverview,
    };
    const next = [...cameraAngles, newAngle];
    setCameraAngles(next);
    saveCameraAngles(planId, next);
    setNewAngleName('');
    setActiveAngleId(newAngle.id);
    showToast(`Saved camera angle: ${label}`);
  };

  const handleUpdateAngleFromCurrent = (id: string) => {
    const snap = viewportRef.current?.getCurrentCameraSnapshot();
    if (!snap) return;
    let updatedLabel = '';
    const next = cameraAngles.map((a) => {
      if (a.id !== id) return a;
      updatedLabel = a.label;
      return { ...a, ...snap };
    });
    setCameraAngles(next);
    saveCameraAngles(planId, next);
    setActiveAngleId(id);
    if (updatedLabel) showToast(`Updated '${updatedLabel}' to current view`);
  };

  const handleEditAngleFields = (
    id: string,
    patch: Partial<Pick<SavedCameraAngle, 'label' | 'posMm' | 'lookMm' | 'fov' | 'includeInRender'>>
  ) => {
    let previewAngle: SavedCameraAngle | null = null;
    const next = cameraAngles.map((a) => {
      if (a.id !== id) return a;
      const merged: SavedCameraAngle = { ...a, ...patch };
      if (patch.posMm || patch.lookMm) {
        const walkInfo = deriveWalkFromPosLook(merged.posMm, merged.lookMm);
        Object.assign(merged, walkInfo);
      }
      if (patch.posMm || patch.lookMm || patch.fov !== undefined) {
        previewAngle = merged;
      }
      return merged;
    });
    setCameraAngles(next);
    saveCameraAngles(planId, next);
    if (previewAngle) {
      setActiveAngleId(id);
      viewportRef.current?.applyCameraAngle(previewAngle);
    }
  };

  const handleRemoveCameraAngle = (id: string) => {
    const next = cameraAngles.filter((a) => a.id !== id);
    setCameraAngles(next);
    saveCameraAngles(planId, next);
    if (editingAngleId === id) setEditingAngleId(null);
    if (activeAngleId === id) setActiveAngleId(null);
    showToast('Removed camera angle');
  };

  const handleResetCameraAngles = () => {
    const defaults = resetCameraAngles(planId);
    setCameraAngles(defaults);
    setEditingAngleId(null);
    setActiveAngleId(defaults[0]?.id ?? null);
    showToast('Reset camera angles to default');
  };

  const handleToggleAllDoors = () => {
    const next = !doorsOpenAll;
    setDoorsOpenAll(next);
    viewportRef.current?.setAllDoorsOpen(next);
    showToast(next ? 'All doors opened' : 'All doors closed');
  };

  const handleExportBlenderGlb = async () => {
    if (!viewportRef.current || isExportingGlb) return;
    setIsExportingGlb(true);
    try {
      const glbBuffer = await viewportRef.current.exportGlb();
      const camerasPayload = buildBlenderCamerasPayload(planId, cameraAngles, timeOfDay);
      const syncResult = await syncExportToDevServer(planId, glbBuffer, camerasPayload);
      const filename = `wuihei-flat15-${planId}.glb`;
      downloadBlob(new Blob([glbBuffer], { type: 'model/gltf-binary' }), filename);
      if (syncResult.savedToDisk) {
        showToast(`Saved ${syncResult.glbPath} + downloaded`);
      } else {
        showToast(`Downloaded ${filename} (use Cameras JSON for angles)`);
      }
    } catch (err) {
      console.error('GLB export failed:', err);
      showToast('GLB export failed — see console');
    } finally {
      setIsExportingGlb(false);
    }
  };

  const handleDownloadCamerasJson = () => {
    const payload = buildBlenderCamerasPayload(planId, cameraAngles, timeOfDay);
    const filename = `cameras-${planId}.json`;
    downloadBlob(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
      filename
    );
    showToast(`Downloaded ${filename}`);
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
        showExterior={showExterior}
        showStructuralColors={showStructuralColors}
        showDimensions={showDimensions}
        showFurniture={showFurniture}
        measureMode={measureMode}
        timeOfDay={timeOfDay}
        sunSeason={sunSeason}
        buildingShadows={buildingShadows}
        shadowScope={shadowScope}
        onEffectiveShadowScopeChange={setEffectiveShadowScope}
        initialCameraOverride={urlOpts.cameraOverride}
        initialDoorsOpen={urlOpts.doorsOpen}
        onMeasurementsChange={setMeasurements}
        onCameraMove={setCameraPose}
        onDoorToggled={(name, open) => showToast(`${name} ${open ? 'opened' : 'closed'}`)}
      />

      {!urlOpts.hideHud && (
        <>
      {/* MOBILE COMPACT HEADER TOGGLE (visible below sm breakpoint) */}
      <button
        onClick={() => setMobileHeaderExpanded((v) => !v)}
        aria-expanded={mobileHeaderExpanded}
        aria-label="Toggle flat header"
        className="pointer-events-auto absolute top-3 left-3 z-30 inline-flex items-center gap-1.5 rounded-xl border border-slate-700/75 bg-slate-900/85 px-2.5 py-1.5 text-xs font-semibold text-slate-100 shadow-xl backdrop-blur-md transition hover:bg-slate-800 sm:hidden"
      >
        <span className="inline-flex h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
        <span>{planId === 'planA' ? 'Plan A' : planId === 'planB' ? 'Plan B' : 'Plan C'}</span>
        {mobileHeaderExpanded ? (
          <ChevronUp className="h-3.5 w-3.5 text-amber-400" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-slate-300" />
        )}
      </button>

      {/* TOP-LEFT HEADER BADGE + PLAN SWITCHER */}
      <div
        className={`pointer-events-auto absolute top-14 left-3 right-3 sm:top-4 sm:left-4 sm:right-auto z-20 flex-col gap-2 ${
          mobileHeaderExpanded ? 'flex' : 'hidden sm:flex'
        }`}
      >
        <div className="rounded-2xl border border-slate-700/70 bg-slate-900/80 px-4 py-3 shadow-2xl backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
              <h1 className="text-sm font-bold tracking-tight text-slate-100 sm:text-base">
                {FLAT_METADATA.development} {FLAT_METADATA.developmentZh} · {FLAT_METADATA.block} {FLAT_METADATA.floor} {FLAT_METADATA.flatNumber}
              </h1>
            </div>
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950/90 p-0.5 text-[11px]">
              {(['planA', 'planB', 'planC'] as PlanId[]).map((pid) => (
                <button
                  key={pid}
                  onClick={() => {
                    setPlanId(pid);
                    setCameraAngles(loadCameraAngles(pid));
                    setEditingAngleId(null);
                    showToast(`Switched to ${pid === 'planA' ? 'Plan A' : pid === 'planB' ? 'Plan B' : 'Plan C'}`);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    planId === pid
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {pid === 'planA' ? 'Plan A' : pid === 'planB' ? 'Plan B' : 'Plan C'}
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
          <div className="hidden sm:block rounded-xl border border-amber-500/30 bg-slate-900/80 px-3 py-1.5 text-[11px] text-amber-200 backdrop-blur-md">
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
          {cameraAngles.map((angle) => (
            <button
              key={angle.id}
              onClick={() => handleSelectAngle(angle)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                activeAngleId === angle.id
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'text-slate-200 hover:bg-slate-800 hover:text-amber-300'
              }`}
            >
              {angle.label}
            </button>
          ))}
          <button
            onClick={() => setPanelOpen(true)}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/70 text-slate-300 transition hover:border-amber-500/60 hover:text-amber-300"
            title="Add or manage camera angles in Studio"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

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
            onClick={() => {
              setModalSheetView('floorplan');
              setPlanModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-amber-500/60 hover:bg-slate-800"
          >
            <MapIcon className="h-3.5 w-3.5 text-amber-400" />
            2D Plan
          </button>
        </div>
      </div>

      {/* TOP-RIGHT PANEL CONTROLS */}
      <div className="pointer-events-auto absolute top-3 right-3 sm:top-4 sm:right-4 z-30 flex items-center gap-1.5 sm:gap-2">
        <button
          onClick={() => {
            setModalSheetView('floorplan');
            setPlanModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/75 bg-slate-900/85 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold text-slate-200 shadow-xl backdrop-blur-md transition hover:border-amber-500/60 hover:bg-slate-800"
          title="Open 2D Floor Plan"
        >
          <MapIcon className="h-4 w-4 text-amber-400" />
          2D Plan
        </button>
        <button
          onClick={() => setPanelOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/75 bg-slate-900/85 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold text-slate-200 shadow-xl backdrop-blur-md transition hover:bg-slate-800"
        >
          {panelOpen ? <PanelRightClose className="h-4 w-4 text-amber-400" /> : <PanelRightOpen className="h-4 w-4 text-amber-400" />}
          {panelOpen ? 'Hide Studio' : 'Studio'}
        </button>
      </div>

      {/* COLLAPSIBLE RIGHT STUDIO INSPECTOR */}
      {panelOpen && (
        <aside className="pointer-events-auto absolute top-16 right-4 z-20 flex max-h-[calc(100dvh-9rem)] sm:max-h-[calc(100dvh-7rem)] w-72 flex-col gap-3 overflow-y-auto rounded-2xl border border-slate-700/70 bg-slate-900/85 p-3.5 shadow-2xl backdrop-blur-md">
          {/* Sunlight / Time of Day & Real-Time Building Obstruction */}
          {(() => {
            const sunInfo = formatSunReadout(timeOfDay, sunSeason);
            return (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    Sunlight
                  </span>
                  <span className="text-[10px] font-medium text-sky-300/90">22.4°N · ESE 120°</span>
                </div>

                {/* Season Preset Selector */}
                <div className="grid grid-cols-3 gap-1">
                  {([
                    ['summer', 'Summer'],
                    ['equinox', 'Equinox'],
                    ['winter', 'Winter'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => setSunSeason(key)}
                      className={`rounded-md px-1.5 py-1 text-[10px] font-semibold transition ${
                        sunSeason === key
                          ? 'bg-amber-500 text-slate-950 shadow'
                          : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div>
                  <input
                    type="range"
                    min={5.5}
                    max={21.5}
                    step={0.25}
                    value={timeOfDay}
                    onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px]">
                    <span className="font-semibold text-amber-300">{sunInfo.timeStr}</span>
                    <span className="truncate text-[10px] text-slate-300">{sunInfo.detail}</span>
                  </div>
                </div>

                <div className="border-t border-slate-800/80 pt-2 space-y-2">
                  <label className="flex cursor-pointer items-center justify-between text-[11px] text-slate-200">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Building2 className="h-3.5 w-3.5 text-amber-400" />
                      Building Shadows
                    </span>
                    <input
                      type="checkbox"
                      checked={buildingShadows}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setBuildingShadows(checked);
                        if (checked && !showExterior) {
                          setShowExterior(true);
                        }
                      }}
                      className="accent-amber-500"
                    />
                  </label>

                  {buildingShadows && (
                    <>
                      <div className="grid grid-cols-3 gap-1">
                        {([
                          ['auto', effectiveShadowScope === 'site' ? 'Auto (Site)' : 'Auto (Flat)'],
                          ['flat', 'Flat 15'],
                          ['site', 'Full Site'],
                        ] as const).map(([key, label]) => (
                          <button
                            key={key}
                            onClick={() => setShadowScope(key)}
                            className={`rounded-md px-1 py-1 text-[10px] font-semibold transition ${
                              shadowScope === key
                                ? 'bg-sky-500 text-slate-950 shadow'
                                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      {!showCeiling && (
                        <p className="text-[10px] leading-snug text-amber-300/85">
                          Tip: Enable Ceiling or Walk mode to include 5/F–16/F overhang shadows above Flat 15.
                        </p>
                      )}
                    </>
                  )}

                  <button
                    onClick={() => {
                      setModalSheetView('solar');
                      setPlanModalOpen(true);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/25"
                    title="Open 12-month direct sunlight infographic for Flat 15"
                  >
                    <BarChart3 className="h-3.5 w-3.5 text-amber-400" />
                    Monthly Sunlight Infographic
                  </button>
                </div>
              </div>
            );
          })()}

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
                <Building2 className="h-3.5 w-3.5 text-slate-400" /> Window View (Block A &amp; B)
              </span>
              <input
                type="checkbox"
                checked={showExterior}
                onChange={(e) => setShowExterior(e.target.checked)}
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
                {planId !== 'planB' && (
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" /> Kitchen &amp; Bath Walls (Non-alterable)
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />{' '}
                  {planId !== 'planB' ? '75 mm Bedroom Partition (Alterable)' : '85 mm Partition (Removable)'}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> 100 mm Flat 16 Party Wall
                </div>
              </div>
            )}

            <button
              onClick={() => {
                setViewMode('orbit');
                setShowExterior(true);
                setShowCeiling(true);
                setActiveAngleId(null);
                requestAnimationFrame(() => viewportRef.current?.flyToSiteOverview());
              }}
              className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
            >
              <Building2 className="h-3.5 w-3.5 text-sky-300" />
              Site Overview (Block A &amp; B)
            </button>

            <button
              onClick={handleToggleAllDoors}
              className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              <DoorOpen className="h-3.5 w-3.5 text-amber-400" />
              {doorsOpenAll ? 'Close All Doors' : 'Open All Doors'}
            </button>
          </div>

          {/* Camera Angles Manager */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Camera className="h-3.5 w-3.5 text-amber-400" />
                Camera Angles ({cameraAngles.length})
              </span>
              <button
                onClick={handleResetCameraAngles}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-400 transition hover:bg-slate-800 hover:text-amber-300"
                title="Reset camera angles to defaults"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newAngleName}
                onChange={(e) => setNewAngleName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddCameraAngle();
                }}
                placeholder="New angle name..."
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 placeholder-slate-500 outline-none focus:border-amber-500/70"
              />
              <button
                onClick={handleAddCameraAngle}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-2 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-amber-400"
                title="Save current 3D view as a new camera angle"
              >
                <Plus className="h-3 w-3" /> Add
              </button>
            </div>

            <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
              {cameraAngles.map((angle) => {
                const isEditing = editingAngleId === angle.id;
                const isActive = activeAngleId === angle.id;
                return (
                  <div
                    key={angle.id}
                    className={`rounded-lg border transition ${
                      isActive
                        ? 'border-amber-500/40 bg-amber-500/10'
                        : 'border-slate-800 bg-slate-900/70'
                    }`}
                  >
                    <div className="flex items-center gap-1 px-2 py-1">
                      <button
                        onClick={() => handleSelectAngle(angle)}
                        className={`min-w-0 flex-1 truncate text-left text-[11px] font-medium transition ${
                          isActive ? 'text-amber-300' : 'text-slate-200 hover:text-amber-300'
                        }`}
                        title={`Jump to ${angle.label}`}
                      >
                        {angle.label}
                      </button>
                      <button
                        onClick={() => handleUpdateAngleFromCurrent(angle.id)}
                        className="rounded p-1 text-slate-400 transition hover:bg-slate-800 hover:text-sky-300"
                        title="Update this angle to current 3D view"
                      >
                        <Crosshair className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => setEditingAngleId(isEditing ? null : angle.id)}
                        className={`rounded p-1 transition hover:bg-slate-800 ${
                          isEditing ? 'text-amber-300' : 'text-slate-400 hover:text-amber-300'
                        }`}
                        title="Adjust angle label, coordinates & FOV"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => handleRemoveCameraAngle(angle.id)}
                        className="rounded p-1 text-slate-400 transition hover:bg-slate-800 hover:text-red-400"
                        title="Remove camera angle"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>

                    {isEditing && (
                      <div className="space-y-1.5 border-t border-slate-800/80 px-2 py-2 text-[10px]">
                        <input
                          type="text"
                          value={angle.label}
                          onChange={(e) => handleEditAngleFields(angle.id, { label: e.target.value })}
                          className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-100 outline-none focus:border-amber-500/70"
                          placeholder="Angle name"
                        />
                        <div>
                          <div className="mb-0.5 text-slate-400">Pos (mm) X / Y / Z</div>
                          <div className="grid grid-cols-3 gap-1">
                            {([0, 1, 2] as const).map((idx) => (
                              <input
                                key={idx}
                                type="number"
                                step={50}
                                value={angle.posMm[idx]}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  if (!Number.isFinite(val)) return;
                                  const nextPos: [number, number, number] = [...angle.posMm];
                                  nextPos[idx] = val;
                                  handleEditAngleFields(angle.id, { posMm: nextPos });
                                }}
                                className="w-full rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-[10px] text-slate-100 outline-none focus:border-amber-500/70"
                              />
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="mb-0.5 text-slate-400">Look (mm) X / Y / Z</div>
                          <div className="grid grid-cols-3 gap-1">
                            {([0, 1, 2] as const).map((idx) => (
                              <input
                                key={idx}
                                type="number"
                                step={50}
                                value={angle.lookMm[idx]}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  if (!Number.isFinite(val)) return;
                                  const nextLook: [number, number, number] = [...angle.lookMm];
                                  nextLook[idx] = val;
                                  handleEditAngleFields(angle.id, { lookMm: nextLook });
                                }}
                                className="w-full rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-[10px] text-slate-100 outline-none focus:border-amber-500/70"
                              />
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="shrink-0 text-slate-400">FOV {angle.fov ?? 52}°</span>
                          <input
                            type="range"
                            min={35}
                            max={95}
                            step={1}
                            value={angle.fov ?? 52}
                            onChange={(e) =>
                              handleEditAngleFields(angle.id, { fov: Number(e.target.value) })
                            }
                            className="studio-slider flex-1"
                          />
                          <button
                            onClick={() => setEditingAngleId(null)}
                            className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 hover:bg-slate-700"
                          >
                            Done
                          </button>
                        </div>
                        <label className="flex cursor-pointer items-center gap-1.5 pt-0.5 text-[10px] text-slate-300">
                          <input
                            type="checkbox"
                            checked={angle.includeInRender ?? !angle.isOverview}
                            onChange={(e) =>
                              handleEditAngleFields(angle.id, { includeInRender: e.target.checked })
                            }
                            className="accent-amber-500"
                          />
                          Include in renders
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
              {cameraAngles.length === 0 && (
                <div className="py-2 text-center text-[11px] text-slate-500">
                  No saved angles. Click Add or Reset.
                </div>
              )}
            </div>
          </div>

          {/* Blender Cycles Path-Tracing Export */}
          <div className="rounded-xl border border-emerald-500/30 bg-slate-950/60 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Box className="h-3.5 w-3.5 text-emerald-400" />
                Blender Cycles (.glb)
              </span>
              <span className="text-[10px] font-medium text-slate-500">1:1 scale</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleExportBlenderGlb}
                disabled={isExportingGlb}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[11px] font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {isExportingGlb ? 'Exporting...' : 'Export .glb for Blender'}
              </button>
              <button
                onClick={handleDownloadCamerasJson}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-700"
                title="Download camera angles JSON for render_cycles.py"
              >
                Cameras JSON
              </button>
            </div>
            <div className="text-[10px] leading-relaxed text-slate-400">
              Path-trace locally with{' '}
              <code className="rounded bg-slate-900 px-1 py-0.5 text-emerald-300">
                npm run render:cycles
              </code>
            </div>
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
        initialSheetView={modalSheetView}
        onClose={() => setPlanModalOpen(false)}
      />
        </>
      )}
    </div>
  );
}
