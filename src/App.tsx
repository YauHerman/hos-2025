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
  Images,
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
  Sparkles,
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
  findBlenderRenderForAngle,
  getTotalBlenderRenderCount,
  type BlenderRenderItem,
} from './data/blenderRenders';
import {
  FlatViewport3D,
  type CameraOverrideSpec,
  type CameraPoseInfo,
  type GraphicsQuality,
  type MeasurementReadout,
  type ViewMode,
  type Viewport3DHandle,
} from './components/FlatViewport3D';
import { MiniMap } from './components/MiniMap';
import { FloorPlanModal, type SheetView } from './components/FloorPlanModal';
import { BlenderRendersModal } from './components/BlenderRendersModal';

const GRAPHICS_QUALITY_KEY = 'wuihei-flat15-graphics-quality';

function isGraphicsQuality(raw: string | null | undefined): raw is GraphicsQuality {
  return raw === 'lite' || raw === 'standard' || raw === 'high' || raw === 'ultra';
}

function resolveInitialQuality(
  urlQuality: GraphicsQuality | null,
  autoExportGlb: boolean
): GraphicsQuality {
  if (autoExportGlb) return 'lite';
  if (urlQuality) return urlQuality;
  if (typeof window === 'undefined') return 'high';
  try {
    const stored = window.localStorage.getItem(GRAPHICS_QUALITY_KEY);
    if (isGraphicsQuality(stored)) return stored;
  } catch {
    // Ignore storage access errors
  }
  if (window.innerWidth < 768) return 'lite';
  if (window.devicePixelRatio >= 2) return 'standard';
  return 'high';
}

function formatSunReadout(h: number, season: SunSeason): { timeStr: string; detail: string } {
  const hr = Math.floor(h);
  const min = Math.round((h - hr) * 60);
  const hh = String(min === 60 ? hr + 1 : hr).padStart(2, '0');
  const mm = String(min === 60 ? 0 : min).padStart(2, '0');
  const timeStr = `${hh}:${mm} 香港時間`;
  const solar = computeHongKongSun(h, season);
  if (!solar.isDaylight) {
    return { timeStr, detail: '日落後 · 開啟室內燈光' };
  }
  return {
    timeStr,
    detail: `仰角 ${Math.round(solar.altitudeDeg)}° · 方位 ${Math.round(solar.azimuthDeg)}° ${solar.compassLabel}`,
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
        quality: null as GraphicsQuality | null,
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
    const qualityParam = qs.get('quality');
    const quality: GraphicsQuality | null = isGraphicsQuality(qualityParam) ? qualityParam : null;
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
      quality,
      autoExportGlb: qs.get('autoExportGlb') === '1',
      cameraOverride: pos && look ? { posMm: pos, lookMm: look, fov } : undefined,
    };
  }, []);

  const [planId, setPlanId] = useState<PlanId>(urlOpts.plan);
  const [viewMode, setViewMode] = useState<ViewMode>('orbit');
  const [finishMode, setFinishMode] = useState<FinishMode>('oak');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() =>
    resolveInitialQuality(urlOpts.quality, urlOpts.autoExportGlb)
  );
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

  useEffect(() => {
    if (urlOpts.hideHud || urlOpts.autoExportGlb) return;
    try {
      window.localStorage.setItem(GRAPHICS_QUALITY_KEY, graphicsQuality);
    } catch {
      // Ignore storage access errors
    }
  }, [graphicsQuality, urlOpts.hideHud, urlOpts.autoExportGlb]);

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
  const [rendersModalOpen, setRendersModalOpen] = useState(false);
  const [initialRenderId, setInitialRenderId] = useState<string | null>(null);
  const totalBlenderRenders = getTotalBlenderRenderCount();
  const [measurements, setMeasurements] = useState<MeasurementReadout[]>([]);
  const [cameraPose, setCameraPose] = useState<CameraPoseInfo>({
    xMm: 1100,
    yMm: 3350,
    yawDeg: -45,
  });
  const [fps, setFps] = useState<number | null>(null);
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
    const label = newAngleName.trim() || `視角 ${cameraAngles.length + 1}`;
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
    showToast(`已儲存鏡頭視角：${label}`);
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
    if (updatedLabel) showToast(`已更新「${updatedLabel}」為目前畫面`);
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
    showToast('已刪除鏡頭視角');
  };

  const handleResetCameraAngles = () => {
    const defaults = resetCameraAngles(planId);
    setCameraAngles(defaults);
    setEditingAngleId(null);
    setActiveAngleId(defaults[0]?.id ?? null);
    showToast('已重設為預設鏡頭視角');
  };

  const handleToggleAllDoors = () => {
    const next = !doorsOpenAll;
    setDoorsOpenAll(next);
    viewportRef.current?.setAllDoorsOpen(next);
    showToast(next ? '已開啟全部門扇' : '已關閉全部門扇');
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
        showToast(`已儲存 ${syncResult.glbPath} 並下載`);
      } else {
        showToast(`已下載 ${filename}（鏡頭角度請按「鏡頭 JSON」）`);
      }
    } catch (err) {
      console.error('GLB export failed:', err);
      showToast('匯出 GLB 失敗，請查看主控台');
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
    showToast(`已下載 ${filename}`);
  };

  const handleOpenRenders = useCallback(
    (preferredRenderId?: string | null) => {
      setInitialRenderId(preferredRenderId ?? activeAngleId ?? null);
      setRendersModalOpen(true);
    },
    [activeAngleId]
  );

  const handleJumpTo3DAngle = useCallback(
    (targetPlanId: PlanId, item: BlenderRenderItem) => {
      if (!item.posMm || !item.lookMm) {
        setRendersModalOpen(false);
        return;
      }
      const walkInfo = deriveWalkFromPosLook(item.posMm, item.lookMm);
      const angle: SavedCameraAngle = {
        id: item.id,
        label: item.label,
        posMm: item.posMm,
        lookMm: item.lookMm,
        fov: item.fov ?? 72,
        ...walkInfo,
        isOverview: false,
        includeInRender: true,
      };
      setRendersModalOpen(false);
      setShowCeiling(true);
      setActiveAngleId(item.id);
      if (targetPlanId !== planId) {
        setPlanId(targetPlanId);
        setCameraAngles(loadCameraAngles(targetPlanId));
        setEditingAngleId(null);
        window.setTimeout(() => {
          viewportRef.current?.applyCameraAngle(angle);
        }, 150);
      } else {
        viewportRef.current?.applyCameraAngle(angle);
      }
      showToast(`已同步 3D 鏡頭：${item.label}`);
    },
    [planId, showToast]
  );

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
        graphicsQuality={graphicsQuality}
        timeOfDay={timeOfDay}
        sunSeason={sunSeason}
        buildingShadows={buildingShadows}
        shadowScope={shadowScope}
        onEffectiveShadowScopeChange={setEffectiveShadowScope}
        initialCameraOverride={urlOpts.cameraOverride}
        initialDoorsOpen={urlOpts.doorsOpen}
        onMeasurementsChange={setMeasurements}
        onCameraMove={setCameraPose}
        onDoorToggled={(name, open) => showToast(`${name}${open ? '已開啟' : '已關閉'}`)}
        onFpsChange={panelOpen ? setFps : undefined}
      />

      {!urlOpts.hideHud && (
        <>
      {/* MOBILE COMPACT HEADER TOGGLE (visible below sm breakpoint) */}
      <button
        onClick={() => setMobileHeaderExpanded((v) => !v)}
        aria-expanded={mobileHeaderExpanded}
        aria-label="切換單位標題列"
        className="pointer-events-auto absolute top-3 left-3 z-30 inline-flex items-center gap-1.5 rounded-xl border border-slate-700/75 bg-slate-900/85 px-2.5 py-1.5 text-xs font-semibold text-slate-100 shadow-xl backdrop-blur-md transition hover:bg-slate-800 sm:hidden"
      >
        <span className="inline-flex h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />
        <span>{planId === 'planA' ? '方案 A' : planId === 'planB' ? '方案 B' : '方案 C'}</span>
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
                {FLAT_METADATA.development} · {FLAT_METADATA.block} {FLAT_METADATA.floor} {FLAT_METADATA.flatNumber}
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
                    showToast(`已切換至${pid === 'planA' ? '方案 A' : pid === 'planB' ? '方案 B' : '方案 C'}`);
                  }}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    planId === pid
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {pid === 'planA' ? '方案 A' : pid === 'planB' ? '方案 B' : '方案 C'}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
            <span><strong className="text-amber-300">{activePlan.shortLabel}</strong> · 實用面積約 {activePlan.areas.saleableEstSqft} 呎</span>
            <span className="text-slate-600">•</span>
            <span>室內淨面積：<strong className="text-slate-100">{activePlan.areas.internalTotalSqm} m²</strong></span>
            <span className="text-slate-600">•</span>
            <span>樓底高度：<strong className="text-slate-100">2.55 m</strong></span>
            <span className="text-slate-600">•</span>
            <span className="inline-flex items-center gap-1 text-sky-300">
              <Compass className="h-3 w-3" /> 東東南 120°
            </span>
          </div>
        </div>

        {viewMode === 'walk' && (
          <div className="hidden sm:block rounded-xl border border-amber-500/30 bg-slate-900/80 px-3 py-1.5 text-[11px] text-amber-200 backdrop-blur-md">
            <strong>漫遊模式：</strong> <kbd className="rounded bg-slate-800 px-1 py-0.5 text-[10px]">WASD</kbd> ／ 方向鍵或虛擬搖桿移動 · 拖曳畫面轉向 · 點擊門扇或傢俬互動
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
              旋轉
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
              漫遊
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
            title="於控制台新增或管理鏡頭視角"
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
            title="在 3D 場景點擊兩點以量度實際距離"
          >
            <Ruler className="h-3.5 w-3.5" />
            量度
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
            2D 平面圖
          </button>

          {/* Blender Cycles Renders Button */}
          <button
            onClick={() => handleOpenRenders(activeAngleId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 transition hover:border-emerald-400/70 hover:bg-emerald-500/25"
            title="瀏覽 Blender Cycles 路徑追蹤效果圖"
          >
            <Images className="h-3.5 w-3.5 text-emerald-400" />
            效果圖
          </button>
        </div>
      </div>

      {/* TOP-RIGHT PANEL CONTROLS */}
      <div className="pointer-events-auto absolute top-3 right-3 sm:top-4 sm:right-4 z-30 flex items-center gap-1.5 sm:gap-2">
        <button
          onClick={() => handleOpenRenders(activeAngleId)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-slate-900/85 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold text-emerald-200 shadow-xl backdrop-blur-md transition hover:border-emerald-400/70 hover:bg-slate-800"
          title="瀏覽 Blender Cycles 路徑追蹤效果圖"
        >
          <Images className="h-4 w-4 text-emerald-400" />
          效果圖
          {totalBlenderRenders > 0 && (
            <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              {totalBlenderRenders}
            </span>
          )}
        </button>
        <button
          onClick={() => {
            setModalSheetView('floorplan');
            setPlanModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/75 bg-slate-900/85 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold text-slate-200 shadow-xl backdrop-blur-md transition hover:border-amber-500/60 hover:bg-slate-800"
          title="開啟 2D 平面圖及資訊圖"
        >
          <MapIcon className="h-4 w-4 text-amber-400" />
          2D 平面圖
        </button>
        <button
          onClick={() => setPanelOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/75 bg-slate-900/85 px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold text-slate-200 shadow-xl backdrop-blur-md transition hover:bg-slate-800"
        >
          {panelOpen ? <PanelRightClose className="h-4 w-4 text-amber-400" /> : <PanelRightOpen className="h-4 w-4 text-amber-400" />}
          {panelOpen ? '隱藏控制台' : '控制台'}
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
                    日照模擬
                  </span>
                  <span className="text-[10px] font-medium text-sky-300/90">北緯 22.4° · 東東南 120°</span>
                </div>

                {/* Season Preset Selector */}
                <div className="grid grid-cols-3 gap-1">
                  {([
                    ['summer', '夏季'],
                    ['equinox', '春秋分'],
                    ['winter', '冬季'],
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
                      樓宇陰影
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
                          ['auto', effectiveShadowScope === 'site' ? '自動（全苑）' : '自動（15室）'],
                          ['flat', '15室'],
                          ['site', '全苑'],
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
                          提示：開啟天花或切換至漫遊模式，可同時顯示 5樓至 16樓上層遮陰。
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
                    title="開啟 15室全年每月直接日照資訊圖"
                  >
                    <BarChart3 className="h-3.5 w-3.5 text-amber-400" />
                    全年每月日照資訊圖
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Interior Finish Style */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
              飾面風格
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
                現代木系
              </button>
              <button
                onClick={() => setFinishMode('bare')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  finishMode === 'bare'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                }`}
              >
                居屋清水樓
              </button>
            </div>
          </div>

          {/* Graphics Quality Preset */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                畫質設定
              </div>
              {fps !== null && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    fps >= 55
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : fps >= 35
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {fps} FPS
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1">
              {([
                ['lite', '極速'],
                ['standard', '流暢'],
                ['high', '高畫質'],
                ['ultra', '極致'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => {
                    setGraphicsQuality(key);
                    showToast(`已切換畫質：${label}`);
                  }}
                  className={`rounded-lg px-1.5 py-1.5 text-[11px] font-semibold transition ${
                    graphicsQuality === key
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] leading-snug text-slate-400">
              {graphicsQuality === 'lite'
                ? '極速 60 FPS · 省電無陰影 · PBR + IBL + 物理天空'
                : graphicsQuality === 'standard'
                  ? '流暢 60 FPS · 即時日照陰影 + PBR + IBL + 天空'
                  : graphicsQuality === 'high'
                    ? '半解析度 GTAO 遮蔽 + 輕微泛光 + 浴室實時鏡面'
                    : '全解析度 GTAO + 9組面光 + 1K 鏡面反射'}
            </p>
          </div>

          {/* Architectural Toggles */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Layers className="h-3.5 w-3.5 text-amber-400" />
              場景圖層
            </div>

            <label className="flex cursor-pointer items-center justify-between text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Sofa className="h-3.5 w-3.5 text-slate-400" /> 顯示傢俬佈置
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
                <Eye className="h-3.5 w-3.5 text-slate-400" /> 顯示天花及燈光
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
                <Building2 className="h-3.5 w-3.5 text-slate-400" /> 窗外景觀（A座及B座）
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
                <Ruler className="h-3.5 w-3.5 text-slate-400" /> 3D 尺寸標註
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
                <Layers className="h-3.5 w-3.5 text-slate-400" /> 結構牆身圖例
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
                  <span className="h-2.5 w-2.5 rounded-sm bg-red-500" /> 結構主力牆（不可改動）
                </div>
                {planId !== 'planB' && (
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" /> 廚廁間隔牆（不可改動）
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />{' '}
                  {planId !== 'planB' ? '75 mm 睡房間牆（可改動）' : '85 mm 間隔牆（可拆改）'}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> 100 mm 16室分隔牆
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
              屋苑全景（A座及B座）
            </button>

            <button
              onClick={handleToggleAllDoors}
              className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              <DoorOpen className="h-3.5 w-3.5 text-amber-400" />
              {doorsOpenAll ? '關閉全部門扇' : '開啟全部門扇'}
            </button>
          </div>

          {/* Camera Angles Manager */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Camera className="h-3.5 w-3.5 text-amber-400" />
                鏡頭視角 ({cameraAngles.length})
              </span>
              <button
                onClick={handleResetCameraAngles}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-400 transition hover:bg-slate-800 hover:text-amber-300"
                title="重設為預設鏡頭視角"
              >
                <RotateCcw className="h-3 w-3" /> 重設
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
                placeholder="輸入新視角名稱…"
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 placeholder-slate-500 outline-none focus:border-amber-500/70"
              />
              <button
                onClick={handleAddCameraAngle}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-2 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-amber-400"
                title="將目前 3D 畫面儲存為新鏡頭視角"
              >
                <Plus className="h-3 w-3" /> 新增
              </button>
            </div>

            <div className="max-h-56 space-y-1 overflow-y-auto pr-0.5">
              {cameraAngles.map((angle) => {
                const isEditing = editingAngleId === angle.id;
                const isActive = activeAngleId === angle.id;
                const matchedRender = findBlenderRenderForAngle(planId, angle.id);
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
                        title={`切換至 ${angle.label}`}
                      >
                        {angle.label}
                      </button>
                      {matchedRender && (
                        <button
                          onClick={() => handleOpenRenders(matchedRender.id)}
                          className="rounded p-1 text-emerald-400 transition hover:bg-slate-800 hover:text-emerald-300"
                          title="檢視此視角 Cycles 效果圖"
                        >
                          <Images className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        onClick={() => handleUpdateAngleFromCurrent(angle.id)}
                        className="rounded p-1 text-slate-400 transition hover:bg-slate-800 hover:text-sky-300"
                        title="將此視角更新為目前 3D 畫面"
                      >
                        <Crosshair className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => setEditingAngleId(isEditing ? null : angle.id)}
                        className={`rounded p-1 transition hover:bg-slate-800 ${
                          isEditing ? 'text-amber-300' : 'text-slate-400 hover:text-amber-300'
                        }`}
                        title="調整視角名稱、座標及焦距"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => handleRemoveCameraAngle(angle.id)}
                        className="rounded p-1 text-slate-400 transition hover:bg-slate-800 hover:text-red-400"
                        title="刪除鏡頭視角"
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
                          placeholder="視角名稱"
                        />
                        <div>
                          <div className="mb-0.5 text-slate-400">位置 (mm) X / Y / Z</div>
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
                          <div className="mb-0.5 text-slate-400">目標 (mm) X / Y / Z</div>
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
                          <span className="shrink-0 text-slate-400">視角 {angle.fov ?? 52}°</span>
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
                            完成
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
                          納入渲染清單
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
              {cameraAngles.length === 0 && (
                <div className="py-2 text-center text-[11px] text-slate-500">
                  暫無已儲存視角，請按「新增」或「重設」。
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
              <span className="text-[10px] font-medium text-slate-500">1:1 比例</span>
            </div>
            <button
              onClick={() => handleOpenRenders(activeAngleId)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/45 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
            >
              <Images className="h-3.5 w-3.5 text-emerald-400" />
              檢視 Cycles 效果圖 ({totalBlenderRenders})
            </button>
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleExportBlenderGlb}
                disabled={isExportingGlb}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[11px] font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {isExportingGlb ? '匯出中…' : '匯出 Blender .glb'}
              </button>
              <button
                onClick={handleDownloadCamerasJson}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-700"
                title="下載供 render_cycles.py 使用的鏡頭角度 JSON"
              >
                鏡頭 JSON
              </button>
            </div>
            <div className="text-[10px] leading-relaxed text-slate-400">
              本地路徑追蹤指令：{' '}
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
                  量度記錄 ({measurements.length})
                </span>
                <button
                  onClick={() => viewportRef.current?.clearMeasurements()}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-red-400"
                >
                  <Trash2 className="h-3 w-3" /> 清除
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
              房間面積表（{activePlan.shortLabel}）
            </div>
            <div className="space-y-1.5 text-[11px]">
              {activePlan.rooms.map((r) => (
                <div key={r.id} className="flex items-center justify-between">
                  <span className="text-slate-300">
                    {r.name} <span className="text-slate-500">({r.areaSqm} m²)</span>
                  </span>
                  <span className="font-semibold text-amber-400">{r.areaSqft} 呎</span>
                </div>
              ))}
            </div>
          </div>

          {/* Noble Design Video Furniture Summary */}
          <div className="rounded-xl border border-amber-500/35 bg-slate-950/60 p-3 text-[11px] text-slate-300">
            <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-300">
              <Sofa className="h-3.5 w-3.5 text-amber-400" />
              {activePlan.shortLabel} 傢俬配置（共 {activePlan.furniture.length} 件）
            </div>
            {activePlan.subtitle}。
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

      {/* BLENDER CYCLES RENDERS MODAL */}
      <BlenderRendersModal
        planId={planId}
        open={rendersModalOpen}
        initialRenderId={initialRenderId}
        onClose={() => setRendersModalOpen(false)}
        onJumpTo3DAngle={handleJumpTo3DAngle}
      />
        </>
      )}
    </div>
  );
}
