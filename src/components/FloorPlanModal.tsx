import React, { useEffect, useMemo, useState } from 'react';
import { Download, Layers, X, Maximize2 } from 'lucide-react';
import { FLAT_METADATA } from '../data/flat15';
import { getPlanConfig, type PlanId } from '../data/plans';
import { buildFloorPlanSvg } from '../utils/floorplanSvg';

interface FloorPlanModalProps {
  planId: PlanId;
  onSelectPlan: (id: PlanId) => void;
  open: boolean;
  onClose: () => void;
}

const NORMALIZED_BASE_URL = (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');

export const FloorPlanModal: React.FC<FloorPlanModalProps> = ({
  planId,
  onSelectPlan,
  open,
  onClose,
}) => {
  const [showOriginalOverlay, setShowOriginalOverlay] = useState(false);
  const [overlayOpacity, setOverlayOpacity] = useState(0.5);
  const [pngFailed, setPngFailed] = useState(false);

  useEffect(() => {
    setPngFailed(false);
  }, [planId, open]);

  const svgFallbackUrl = useMemo(() => {
    if (!pngFailed) return null;
    const svg = buildFloorPlanSvg(planId);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [planId, pngFailed]);

  if (!open) return null;
  const plan = getPlanConfig(planId);
  const primaryPngUrl = `${NORMALIZED_BASE_URL}flat15-floorplan-${planId}.png`;
  const activePlanSrc = pngFailed && svgFallbackUrl ? svgFallbackUrl : primaryPngUrl;
  const downloadFileName = pngFailed
    ? plan.downloadName.replace(/\.png$/i, '.svg')
    : plan.downloadName;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-slate-100">
              {FLAT_METADATA.development} {FLAT_METADATA.developmentZh} · {FLAT_METADATA.block} {FLAT_METADATA.floor} {FLAT_METADATA.flatNumber} ·{' '}
              <span className="text-amber-400">{plan.shortLabel}</span>
            </h2>
            <p className="text-xs text-slate-400">
              {plan.subtitle} · Clear Ceiling {FLAT_METADATA.clearCeilingMm} mm
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
              {(['planA', 'planB', 'planC'] as PlanId[]).map((pid) => (
                <button
                  key={pid}
                  onClick={() => onSelectPlan(pid)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    planId === pid
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {pid === 'planA' ? 'Plan A' : pid === 'planB' ? 'Plan B' : 'Plan C'}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowOriginalOverlay((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                showOriginalOverlay
                  ? 'bg-teal-500 text-slate-950 shadow'
                  : 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
              title="Overlay original HOS Sales Booklet Page 6 Flat 15 floor plan"
            >
              <Layers className="h-3.5 w-3.5" />
              Original Overlay
            </button>
            {showOriginalOverlay && (
              <div className="flex items-center gap-1.5 rounded-lg border border-teal-500/40 bg-slate-950 px-2.5 py-1 text-[11px] text-teal-300">
                <input
                  type="range"
                  min={0.15}
                  max={0.85}
                  step={0.05}
                  value={overlayOpacity}
                  onChange={(e) => setOverlayOpacity(parseFloat(e.target.value))}
                  className="h-1.5 w-16 cursor-pointer accent-teal-400"
                  aria-label="Original floor plan overlay opacity"
                />
                <span className="w-8 text-right font-mono font-semibold">
                  {Math.round(overlayOpacity * 100)}%
                </span>
              </div>
            )}
            <a
              href={activePlanSrc}
              download={downloadFileName}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              <Download className="h-3.5 w-3.5" />
              {pngFailed ? 'Download SVG' : 'Download PNG'}
            </a>
            <a
              href={activePlanSrc}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Full Size
            </a>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              aria-label="Close floor plan modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#faf8f4] p-4">
          <div className="flex justify-center">
            <div className="relative inline-block">
              <img
                src={activePlanSrc}
                alt={`Wui Hei Court Block A 4/F Flat 15 ${plan.shortLabel}`}
                onError={() => {
                  if (!pngFailed) setPngFailed(true);
                }}
                className="block max-h-[72dvh] w-auto rounded-lg shadow-md"
              />
              {showOriginalOverlay && (
                <img
                  src={`${NORMALIZED_BASE_URL}flat15-original-overlay.png`}
                  alt="Original HOS Sales Booklet Page 6 Flat 15 Floor Plan Overlay"
                  style={{ opacity: overlayOpacity }}
                  className="pointer-events-none absolute inset-0 h-full w-full rounded-lg object-contain select-none"
                />
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t border-slate-800 bg-slate-900/95 px-5 py-3 text-xs sm:grid-cols-4 lg:grid-cols-7">
          {plan.rooms.map((r) => (
            <div key={r.id} className="rounded-lg bg-slate-800/70 px-2.5 py-1.5">
              <div className="font-semibold text-slate-200 truncate">
                {r.name}
              </div>
              <div className="text-[11px] text-slate-400">
                {r.nameZh} · <span className="text-amber-400 font-semibold">{r.areaSqft} ft²</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
