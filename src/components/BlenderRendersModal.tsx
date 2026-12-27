import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FLAT_METADATA } from '../data/flat15';
import { getPlanConfig, type PlanId } from '../data/plans';
import {
  formatFileSizeMb,
  getAllBlenderRenderCounts,
  getBlenderRenders,
  getBlenderRenderUrl,
  getDefaultRenderPlan,
  type BlenderRenderItem,
} from '../data/blenderRenders';

interface BlenderRendersModalProps {
  planId: PlanId;
  open: boolean;
  initialRenderId?: string | null;
  onClose: () => void;
  onJumpTo3DAngle?: (planId: PlanId, item: BlenderRenderItem) => void;
}

function getPlanLabelZh(planId: PlanId): string {
  return planId === 'planA' ? '方案 A' : planId === 'planB' ? '方案 B' : '方案 C';
}

export const BlenderRendersModal: React.FC<BlenderRendersModalProps> = ({
  planId,
  open,
  initialRenderId = null,
  onClose,
  onJumpTo3DAngle,
}) => {
  const counts = useMemo(() => getAllBlenderRenderCounts(), []);
  const [galleryPlanId, setGalleryPlanId] = useState<PlanId>(() =>
    getDefaultRenderPlan(planId)
  );
  const [isFallbackPlan, setIsFallbackPlan] = useState(false);
  const [viewMode, setViewMode] = useState<'lightbox' | 'grid'>('lightbox');
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const thumbRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const renders = useMemo(() => getBlenderRenders(galleryPlanId), [galleryPlanId]);
  const safeIndex = renders.length > 0 ? Math.min(activeIndex, renders.length - 1) : 0;
  const activeItem = renders[safeIndex] ?? null;
  const activeUrl = activeItem ? getBlenderRenderUrl(activeItem) : null;

  // Reset gallery state whenever modal opens
  useEffect(() => {
    if (!open) return;
    const nextPlan = getDefaultRenderPlan(planId);
    const nextRenders = getBlenderRenders(nextPlan);
    setGalleryPlanId(nextPlan);
    setIsFallbackPlan(nextPlan !== planId && nextRenders.length > 0);
    setViewMode('lightbox');
    setZoomed(false);

    if (initialRenderId && nextRenders.length > 0) {
      const targetIdx = nextRenders.findIndex((r) => r.id === initialRenderId);
      setActiveIndex(targetIdx >= 0 ? targetIdx : 0);
    } else {
      setActiveIndex(0);
    }
  }, [open, planId, initialRenderId]);

  // Reset zoom and image loading indicator when active image changes
  useEffect(() => {
    setZoomed(false);
    setImageLoaded(false);
  }, [activeUrl, viewMode]);

  // Scroll active filmstrip thumbnail into view
  useEffect(() => {
    if (!open || viewMode !== 'lightbox' || !activeItem) return;
    const el = thumbRefs.current.get(activeItem.filename);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [open, viewMode, activeItem]);

  // Capture-phase keyboard navigation so FlatViewport3D doesn't move the camera behind the modal
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
        return;
      }
      if (viewMode === 'lightbox' && renders.length > 1) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          e.stopImmediatePropagation();
          setActiveIndex((prev) => (prev - 1 + renders.length) % renders.length);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          e.stopImmediatePropagation();
          setActiveIndex((prev) => (prev + 1) % renders.length);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [open, viewMode, renders.length, onClose]);

  if (!open) return null;

  const activePlan = getPlanConfig(galleryPlanId);
  const firstWithRenders = (['planC', 'planA', 'planB'] as PlanId[]).find(
    (pid) => counts[pid] > 0
  );

  const handleSwitchPlan = (pid: PlanId) => {
    setGalleryPlanId(pid);
    setIsFallbackPlan(false);
    setActiveIndex(0);
    setZoomed(false);
  };

  const handlePrev = () => {
    if (renders.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + renders.length) % renders.length);
  };

  const handleNext = () => {
    if (renders.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % renders.length);
  };

  const downloadFilename = activeItem
    ? `WuiHeiCourt-Flat15-${galleryPlanId}-${activeItem.filename}`
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-2 sm:p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative flex h-[92dvh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-100 sm:text-base">
              {FLAT_METADATA.development} · {FLAT_METADATA.block} {FLAT_METADATA.floor}{' '}
              {FLAT_METADATA.flatNumber} ·{' '}
              <span className="text-emerald-400">Blender Cycles 效果圖</span>
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
              <span>
                {activePlan.shortLabel} · 共 {renders.length} 張路徑追蹤效果圖
              </span>
              {activeItem?.width && activeItem?.height && (
                <>
                  <span className="text-slate-600">•</span>
                  <span>
                    {activeItem.width}×{activeItem.height}
                  </span>
                </>
              )}
              <span className="text-slate-600">•</span>
              <span className="text-emerald-300/90">AgX</span>
              {isFallbackPlan && (
                <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                  {getPlanLabelZh(planId)} 暫無 Cycles 效果圖，現顯示 {getPlanLabelZh(galleryPlanId)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
              <button
                onClick={() => setViewMode('lightbox')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                  viewMode === 'lightbox'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="單張大圖檢視"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                單張檢視
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                  viewMode === 'grid'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="縮圖總覽"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                縮圖總覽
              </button>
            </div>

            {/* Plan Switcher */}
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
              {(['planA', 'planB', 'planC'] as PlanId[]).map((pid) => (
                <button
                  key={pid}
                  onClick={() => handleSwitchPlan(pid)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    galleryPlanId === pid
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {getPlanLabelZh(pid)}
                  {counts[pid] > 0 ? ` (${counts[pid]})` : ''}
                </button>
              ))}
            </div>

            {/* Lightbox Actions */}
            {viewMode === 'lightbox' && activeItem && activeUrl && (
              <>
                {activeItem.posMm && activeItem.lookMm && onJumpTo3DAngle && (
                  <button
                    onClick={() => onJumpTo3DAngle(galleryPlanId, activeItem)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                    title="將 3D 場景鏡頭切換至與此效果圖相同角度"
                  >
                    <Camera className="h-3.5 w-3.5 text-sky-300" />
                    同步 3D 鏡頭
                  </button>
                )}
                <a
                  href={activeUrl}
                  download={downloadFilename}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
                >
                  <Download className="h-3.5 w-3.5" />
                  下載 PNG
                </a>
                <a
                  href={activeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  新分頁開啟
                </a>
              </>
            )}

            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              aria-label="關閉 Blender 效果圖視窗"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* BODY */}
        {renders.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-slate-950 p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-slate-500">
              <ImageIcon className="h-7 w-7" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-200">
                目前{getPlanLabelZh(galleryPlanId)}尚未生成 Blender Cycles 效果圖
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                於終端機執行{' '}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 text-emerald-300">
                  npm run render:cycles
                </code>{' '}
                即可生成高畫質路徑追蹤渲染圖。
              </p>
            </div>
            {firstWithRenders && firstWithRenders !== galleryPlanId && (
              <button
                onClick={() => handleSwitchPlan(firstWithRenders)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow transition hover:bg-emerald-400"
              >
                切換至 {getPlanLabelZh(firstWithRenders)}（{counts[firstWithRenders]} 張效果圖）
              </button>
            )}
          </div>
        ) : viewMode === 'grid' ? (
          <div className="flex-1 overflow-y-auto bg-slate-950/90 p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {renders.map((item, idx) => {
                const url = getBlenderRenderUrl(item);
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={item.filename}
                    onClick={() => {
                      setActiveIndex(idx);
                      setViewMode('lightbox');
                    }}
                    className={`group flex flex-col overflow-hidden rounded-xl border text-left transition ${
                      isSelected
                        ? 'border-emerald-400/80 bg-slate-900 ring-1 ring-emerald-400/40'
                        : 'border-slate-800 bg-slate-900/80 hover:border-amber-500/60 hover:bg-slate-900'
                    }`}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
                      <img
                        src={url}
                        alt={item.label}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <span className="absolute top-2 left-2 rounded-md bg-slate-950/80 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-300 backdrop-blur">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="absolute bottom-2 right-2 rounded-md bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 backdrop-blur">
                        {formatFileSizeMb(item.sizeBytes)}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-1 p-3">
                      <div>
                        <div className="truncate text-sm font-semibold text-slate-100">
                          {item.label}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">{item.enLabel}</div>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-500">
                        {item.width && item.height && (
                          <span>
                            {item.width}×{item.height}
                          </span>
                        )}
                        {item.fov !== undefined && (
                          <>
                            <span>•</span>
                            <span>FOV {item.fov}°</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col bg-slate-950">
            {/* LIGHTBOX STAGE */}
            <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
              {renders.length > 1 && (
                <>
                  <button
                    onClick={handlePrev}
                    className="absolute left-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/80 text-slate-200 shadow-lg backdrop-blur transition hover:border-amber-400/70 hover:bg-slate-800 hover:text-amber-300"
                    aria-label="上一張效果圖"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    onClick={handleNext}
                    className="absolute right-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/80 text-slate-200 shadow-lg backdrop-blur transition hover:border-amber-400/70 hover:bg-slate-800 hover:text-amber-300"
                    aria-label="下一張效果圖"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}

              {/* Zoom badge */}
              {activeItem && (
                <button
                  onClick={() => setZoomed((z) => !z)}
                  className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 shadow backdrop-blur transition hover:border-emerald-400/60 hover:text-emerald-300"
                >
                  {zoomed ? (
                    <>
                      <ZoomOut className="h-3.5 w-3.5" /> 符合視窗
                    </>
                  ) : (
                    <>
                      <ZoomIn className="h-3.5 w-3.5" /> 放大檢視
                    </>
                  )}
                </button>
              )}

              {/* Loading spinner */}
              {!imageLoaded && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-900/85 px-3.5 py-1.5 text-xs text-slate-300 shadow backdrop-blur">
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                    載入高畫質效果圖…
                  </div>
                </div>
              )}

              <div
                className={`flex h-full w-full p-3 sm:p-5 ${
                  zoomed
                    ? 'overflow-auto items-start justify-start'
                    : 'overflow-hidden items-center justify-center'
                }`}
              >
                {activeItem && activeUrl && (
                  <img
                    key={activeUrl}
                    src={activeUrl}
                    alt={activeItem.label}
                    onLoad={() => setImageLoaded(true)}
                    onClick={() => setZoomed((z) => !z)}
                    className={`rounded-lg shadow-2xl transition-opacity duration-200 select-none ${
                      imageLoaded ? 'opacity-100' : 'opacity-0'
                    } ${
                      zoomed
                        ? 'w-[1600px] max-w-none cursor-zoom-out'
                        : 'max-h-full max-w-full w-auto object-contain cursor-zoom-in'
                    }`}
                  />
                )}
              </div>
            </div>

            {/* CAPTION / METADATA BAR */}
            {activeItem && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/90 bg-slate-900/95 px-4 py-2 text-xs sm:px-5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                    {safeIndex + 1} / {renders.length}
                  </span>
                  <span className="font-semibold text-slate-100">{activeItem.label}</span>
                  <span className="text-slate-400">{activeItem.enLabel}</span>
                  {activeItem.width && activeItem.height && (
                    <span className="text-slate-500">
                      {activeItem.width}×{activeItem.height}
                    </span>
                  )}
                  {activeItem.fov !== undefined && (
                    <span className="text-slate-500">FOV {activeItem.fov}°</span>
                  )}
                  <span className="text-slate-500">{formatFileSizeMb(activeItem.sizeBytes)}</span>
                </div>
                <div className="hidden text-[11px] text-slate-400 sm:block">
                  ← / → 切換 · 點擊放大 · Esc 關閉
                </div>
              </div>
            )}

            {/* BOTTOM FILMSTRIP */}
            <div className="overflow-x-auto border-t border-slate-800 bg-slate-950/95 px-3 py-2.5 sm:px-4">
              <div className="flex items-center gap-2">
                {renders.map((item, idx) => {
                  const isActive = idx === safeIndex;
                  const thumbUrl = getBlenderRenderUrl(item);
                  return (
                    <button
                      key={item.filename}
                      ref={(el) => {
                        if (el) {
                          thumbRefs.current.set(item.filename, el);
                        } else {
                          thumbRefs.current.delete(item.filename);
                        }
                      }}
                      onClick={() => setActiveIndex(idx)}
                      className={`group relative w-28 shrink-0 overflow-hidden rounded-lg border transition sm:w-32 ${
                        isActive
                          ? 'border-emerald-400 ring-2 ring-emerald-400/50'
                          : 'border-slate-800 opacity-70 hover:border-slate-600 hover:opacity-100'
                      }`}
                      title={item.label}
                    >
                      <div className="aspect-[16/10] w-full bg-slate-900">
                        <img
                          src={thumbUrl}
                          alt={item.label}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <span
                        className={`absolute top-1 left-1 rounded px-1 py-0.5 font-mono text-[9px] font-bold ${
                          isActive
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-950/80 text-slate-200'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="truncate bg-slate-900/95 px-1.5 py-0.5 text-left text-[10px] font-medium text-slate-200">
                        {item.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
