import React, { useEffect, useMemo, useState } from 'react';
import { Download, Layers, X, Maximize2, LayoutGrid, PanelLeft, Tv, Sun } from 'lucide-react';
import { FLAT_METADATA } from '../data/flat15';
import { getPlanConfig, type PlanId } from '../data/plans';
import { buildFloorPlanSvg } from '../utils/floorplanSvg';
import { buildDisplayBikeElevationSvg } from '../utils/elevationSvg';
import { buildTvCabinetElevationSvg } from '../utils/tvElevationSvg';
import { buildSolarInfographicSvg } from '../utils/solarInfographicSvg';
import {
  computeAnnualFlat15SolarReport,
  formatDurationCompact,
} from '../utils/solarAnalysis';

export type SheetView = 'floorplan' | 'elevation' | 'tv-elevation' | 'solar';

interface FloorPlanModalProps {
  planId: PlanId;
  onSelectPlan: (id: PlanId) => void;
  open: boolean;
  initialSheetView?: SheetView;
  onClose: () => void;
}

const NORMALIZED_BASE_URL = (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');

const ELEVATION_ZONES_PLANA = [
  { id: 'slippers', name: 'Slipper Cubby', detail: 'Z 0–160 mm', value: '160 mm' },
  { id: 'bike-clear', name: 'Bike Clear Zone', detail: 'Z 183–2,070 mm', value: '1,887 mm' },
  { id: 'wheel-cover', name: 'Wheel Cover', detail: 'Y 1,325–1,725', value: '400×1,910' },
  { id: 'lower-cab', name: 'Lower Sideboard', detail: 'Z 0–892 mm', value: '892 mm' },
  { id: 'coffee-niche', name: 'Coffee Niche', detail: 'Z 892–1,620 mm', value: '728 mm' },
  { id: 'walnut-band', name: 'Walnut Band', detail: 'Z 1,620–2,070 mm', value: '450 mm' },
  { id: 'top-oh', name: 'Top Overhead', detail: 'Z 2,070–2,550 · R80', value: '480 mm' },
];

const ELEVATION_ZONES_PLANC = [
  { id: 'slippers', name: 'Slipper Cubby', detail: 'Z 0–160 · R80', value: '160 mm' },
  { id: 'bottom-doors', name: 'Bottom Doors', detail: '2 tall · Z 0–750', value: '750 mm' },
  { id: 'drawer-row', name: '2 Drawers', detail: 'Z 750–950 mm', value: '200 mm' },
  { id: 'open-niche', name: 'Open Niche', detail: 'Z 950–1,500 mm', value: '550 mm' },
  { id: 'lift-band', name: 'Lift Band', detail: 'Z 1,500–1,750 · D44', value: '250 mm' },
  { id: 'hinged-band', name: 'Hinged Band', detail: 'Z 1,750–2,070 · D44', value: '320 mm' },
  { id: 'top-oh', name: 'Top Overhead', detail: 'Z 2,070–2,550 · R80', value: '480 mm' },
];

const TV_ZONES_PLANA = [
  { id: 'tv-low', name: 'Low TV Console', detail: 'Z 0–400 · D35', value: '400 mm' },
  { id: 'switch2', name: 'Switch 2 Dock', detail: 'Left quartz top', value: 'Z 400–516' },
  { id: 'q950t-shelf', name: 'Q950T Shelf', detail: 'Oak plank + bar', value: 'Z 680–778' },
  { id: 'lg-cx', name: '55" LG CX OLED', detail: 'Wall-mounted', value: '706 mm' },
  { id: 'tv-wall', name: 'Fluted Feature', detail: 'Honey-oak + cove', value: 'Z 400–2,550' },
  { id: 'corner-cab', name: 'Corner Cab', detail: 'Front + E doors', value: '480×280' },
  { id: 'bissa-shoe', name: 'BISSA Shoe', detail: 'R45 oak · 6 bins', value: '280×620' },
];

const TV_ZONES_PLANC = [
  { id: 'tv-lower', name: 'Lower TV Cab', detail: 'Oak/Glass/Corner', value: '448 mm' },
  { id: 'p125', name: 'Yamaha P-125', detail: 'Pull-out tray', value: '212 mm' },
  { id: 'q950t', name: 'Q950T Soundbar', detail: 'Direct on quartz', value: '70 mm' },
  { id: 'lg-cx', name: '55" LG CX OLED', detail: 'Z 800–1,506', value: '706 mm' },
  { id: 'open-shelves', name: '2 Open Shelves', detail: 'Switch 2 + decor', value: 'Z 660–1,600' },
  { id: 'bg-cab', name: 'Board-Game Cab', detail: 'Wall-mounted', value: '950 mm' },
  { id: 'shoe-r60', name: 'Shoe Cab R60', detail: 'Fluted tambour', value: '380×640' },
];

export const FloorPlanModal: React.FC<FloorPlanModalProps> = ({
  planId,
  onSelectPlan,
  open,
  initialSheetView = 'floorplan',
  onClose,
}) => {
  const [sheetView, setSheetView] = useState<SheetView>(initialSheetView);
  const [showOriginalOverlay, setShowOriginalOverlay] = useState(false);
  const [overlayOpacity, setOverlayOpacity] = useState(0.5);
  const [pngFailed, setPngFailed] = useState(false);

  useEffect(() => {
    if (open) {
      setSheetView(initialSheetView);
    }
  }, [open, initialSheetView]);

  const elevationPlan: 'planA' | 'planC' = planId === 'planA' ? 'planA' : 'planC';
  const isFloorPlan = sheetView === 'floorplan';
  const isDisplayElevation = sheetView === 'elevation';
  const isTvElevation = sheetView === 'tv-elevation';
  const isSolar = sheetView === 'solar';
  const isAnyElevation = isDisplayElevation || isTvElevation;
  const elevationZones = isTvElevation
    ? elevationPlan === 'planA'
      ? TV_ZONES_PLANA
      : TV_ZONES_PLANC
    : elevationPlan === 'planA'
      ? ELEVATION_ZONES_PLANA
      : ELEVATION_ZONES_PLANC;

  const solarMetrics = useMemo(() => {
    if (!isSolar) return null;
    const r = computeAnnualFlat15SolarReport();
    return [
      { id: 'peak', name: 'Peak Month', detail: r.peakMonth.monthName, value: formatDurationCompact(r.peakMonth.totalDirectMin) },
      { id: 'low', name: 'Shortest Month', detail: r.lowestMonth.monthName, value: formatDurationCompact(r.lowestMonth.totalDirectMin) },
      { id: 'avg', name: 'Daily Average', detail: `~${Math.round(r.totalAnnualDirectHours)} h/yr`, value: formatDurationCompact(r.annualAvgDailyMin) },
      { id: 'br3', name: 'Bedroom 3', detail: 'East + A/C low', value: `${formatDurationCompact(r.br3AvgDailyMin)}/d` },
      { id: 'br2', name: 'Bedroom 2', detail: 'East main', value: `${formatDurationCompact(r.br2AvgDailyMin)}/d` },
      { id: 'br1', name: 'Bedroom 1', detail: 'S lightwell', value: `${formatDurationCompact(r.br1AvgDailyMin)}/d` },
      { id: 'aspect', name: 'Orientation', detail: '22.43°N HK', value: 'ESE 120°' },
    ];
  }, [isSolar]);

  useEffect(() => {
    setPngFailed(false);
  }, [planId, sheetView, open]);

  const svgFallbackUrl = useMemo(() => {
    if (!pngFailed) return null;
    const svg = isSolar
      ? buildSolarInfographicSvg()
      : isDisplayElevation
        ? buildDisplayBikeElevationSvg(elevationPlan)
        : isTvElevation
          ? buildTvCabinetElevationSvg(elevationPlan)
          : buildFloorPlanSvg(planId);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [planId, elevationPlan, isSolar, isDisplayElevation, isTvElevation, pngFailed]);

  if (!open) return null;
  const plan = getPlanConfig(planId);
  const planSuffix = elevationPlan === 'planA' ? 'PlanA' : 'PlanC';
  const primaryPngUrl = isSolar
    ? `${NORMALIZED_BASE_URL}flat15-solar-infographic.png`
    : isDisplayElevation
      ? `${NORMALIZED_BASE_URL}flat15-elevation-display-bike-${elevationPlan}.png`
      : isTvElevation
        ? `${NORMALIZED_BASE_URL}flat15-elevation-tv-${elevationPlan}.png`
        : `${NORMALIZED_BASE_URL}flat15-floorplan-${planId}.png`;
  const activePlanSrc = pngFailed && svgFallbackUrl ? svgFallbackUrl : primaryPngUrl;
  const baseDownloadName = isSolar
    ? 'WuiHeiCourt-BlockA-4F-Flat15-Annual-Sunlight-Infographic.png'
    : isDisplayElevation
      ? `WuiHeiCourt-BlockA-4F-Flat15-Display-Bike-Elevation-${planSuffix}.png`
      : isTvElevation
        ? `WuiHeiCourt-BlockA-4F-Flat15-TV-Cabinet-Elevation-${planSuffix}.png`
        : plan.downloadName;
  const downloadFileName = pngFailed
    ? baseDownloadName.replace(/\.png$/i, '.svg')
    : baseDownloadName;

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
              <span className="text-amber-400">
                {isSolar
                  ? 'Annual Sunlight Study'
                  : isDisplayElevation
                    ? 'Display & Bike Elevation'
                    : isTvElevation
                      ? 'TV Cabinet Elevation'
                      : plan.shortLabel}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              {isSolar
                ? 'Hong Kong Sun-Path (22.43° N, 114.07° E · HKT) · 3D Ray-Traced Monthly Direct Sunlight Windows · Valid for Plans A, B & C'
                : isDisplayElevation
                  ? `West-Facing Elevation · Display Sideboard (1,055 mm) + Bike Bay (1,095 mm) · Clear Ceiling ${FLAT_METADATA.clearCeilingMm} mm${
                      planId === 'planB' ? ' · Showing Plan C' : ''
                    }`
                  : isTvElevation
                    ? `South-Facing Elevation · TV Console + Open Study Niche + Fluted Shoe Cab · Clear Ceiling ${FLAT_METADATA.clearCeilingMm} mm${
                        planId === 'planB' ? ' · Showing Plan C' : ''
                      }`
                    : `${plan.subtitle} · Clear Ceiling ${FLAT_METADATA.clearCeilingMm} mm`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
              <button
                onClick={() => setSheetView('floorplan')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                  isFloorPlan
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Top-down floor plan"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Floor Plan
              </button>
              <button
                onClick={() => setSheetView('elevation')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                  isDisplayElevation
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="West-facing elevation of Display Cabinet & Bike Bay"
              >
                <PanelLeft className="h-3.5 w-3.5" />
                Display &amp; Bike
              </button>
              <button
                onClick={() => setSheetView('tv-elevation')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                  isTvElevation
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="South-facing elevation of TV Cabinet, Open Study Niche & Shoe Cabinet"
              >
                <Tv className="h-3.5 w-3.5" />
                TV Cabinet
              </button>
              <button
                onClick={() => setSheetView('solar')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                  isSolar
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="Annual monthly direct sunlight infographic based on Hong Kong sun-path"
              >
                <Sun className="h-3.5 w-3.5" />
                Sun Study
              </button>
            </div>
            {!isSolar && (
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
            )}
            {isFloorPlan && (
              <>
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
              </>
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
                key={activePlanSrc}
                src={activePlanSrc}
                alt={
                  isSolar
                    ? 'Wui Hei Court Block A 4/F Flat 15 Annual Direct Sunlight Infographic'
                    : isDisplayElevation
                      ? 'Wui Hei Court Block A 4/F Flat 15 Display Cabinet and Bike Bay West-Facing Elevation'
                      : isTvElevation
                        ? 'Wui Hei Court Block A 4/F Flat 15 TV Cabinet Area South-Facing Elevation'
                        : `Wui Hei Court Block A 4/F Flat 15 ${plan.shortLabel}`
                }
                onError={() => {
                  if (!pngFailed) setPngFailed(true);
                }}
                className="block max-h-[72dvh] w-auto rounded-lg shadow-md"
              />
              {isFloorPlan && showOriginalOverlay && (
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
          {isSolar && solarMetrics
            ? solarMetrics.map((m) => (
                <div key={m.id} className="rounded-lg bg-slate-800/70 px-2.5 py-1.5">
                  <div className="font-semibold text-slate-200 truncate">{m.name}</div>
                  <div className="text-[11px] text-slate-400">
                    {m.detail} · <span className="font-semibold text-amber-400">{m.value}</span>
                  </div>
                </div>
              ))
            : isAnyElevation
              ? elevationZones.map((z) => (
                  <div key={z.id} className="rounded-lg bg-slate-800/70 px-2.5 py-1.5">
                    <div className="font-semibold text-slate-200 truncate">{z.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {z.detail} · <span className="font-semibold text-sky-300">{z.value}</span>
                    </div>
                  </div>
                ))
              : plan.rooms.map((r) => (
                  <div key={r.id} className="rounded-lg bg-slate-800/70 px-2.5 py-1.5">
                    <div className="font-semibold text-slate-200 truncate">{r.name}</div>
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
