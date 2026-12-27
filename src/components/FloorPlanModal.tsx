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
  { id: 'slippers', name: '拖鞋儲物位', detail: '高度 0–160 mm', value: '160 mm' },
  { id: 'bike-clear', name: '單車掛牆淨空', detail: '高度 183–2,070 mm', value: '1,887 mm' },
  { id: 'wheel-cover', name: '車輪木飾蓋板', detail: 'Y 1,325–1,725', value: '400×1,910' },
  { id: 'lower-cab', name: '下部地櫃', detail: '高度 0–892 mm', value: '892 mm' },
  { id: 'coffee-niche', name: '咖啡角開放區', detail: '高度 892–1,620 mm', value: '728 mm' },
  { id: 'walnut-band', name: '胡桃木中層櫃', detail: '高度 1,620–2,070 mm', value: '450 mm' },
  { id: 'top-oh', name: '頂部儲物吊櫃', detail: '2,070–2,550 · R80', value: '480 mm' },
];

const ELEVATION_ZONES_PLANC = [
  { id: 'slippers', name: '拖鞋儲物位', detail: '0–160 · 圓角 R80', value: '160 mm' },
  { id: 'bottom-doors', name: '底部對開高門', detail: '2 扇高門 · 0–750', value: '750 mm' },
  { id: 'drawer-row', name: '雙抽屜層', detail: '高度 750–950 mm', value: '200 mm' },
  { id: 'open-niche', name: '咖啡角開放區', detail: '高度 950–1,500 mm', value: '550 mm' },
  { id: 'lift-band', name: '上翻門木櫃', detail: '1,500–1,750 · 深44', value: '250 mm' },
  { id: 'hinged-band', name: '對開門木櫃', detail: '1,750–2,070 · 深44', value: '320 mm' },
  { id: 'top-oh', name: '頂部儲物吊櫃', detail: '2,070–2,550 · R80', value: '480 mm' },
];

const TV_ZONES_PLANA = [
  { id: 'tv-low', name: '低身電視櫃', detail: '0–400 · 深35', value: '400 mm' },
  { id: 'switch2', name: 'Switch 2 底座', detail: '左側石英石面', value: '400–516' },
  { id: 'q950t-shelf', name: 'Q950T 層板', detail: '橡木層板連音響', value: '680–778' },
  { id: 'lg-cx', name: '55吋 LG CX OLED', detail: '掛牆安裝', value: '706 mm' },
  { id: 'tv-wall', name: '條子特色牆', detail: '蜂蜜橡木連燈槽', value: '400–2,550' },
  { id: 'corner-cab', name: '轉角高櫃', detail: '前開＋東側門', value: '480×280' },
  { id: 'bissa-shoe', name: 'BISSA 鞋櫃', detail: 'R45 圓角 · 6格', value: '280×620' },
];

const TV_ZONES_PLANC = [
  { id: 'tv-lower', name: '下部電視櫃', detail: '掩門 · R45／R35', value: '498 mm' },
  { id: 'p125', name: 'Yamaha P-125', detail: '圍邊拉出琴架抽屜', value: '212 mm' },
  { id: 'q950t', name: 'Q950T Soundbar', detail: '直放石英石面 (710)', value: '70 mm' },
  { id: 'lg-cx', name: '55吋 LG CX OLED', detail: '高度 850–1,556', value: '706 mm' },
  { id: 'open-shelves', name: '兩層開放層架', detail: 'R35 · Switch 2/擺設', value: '710–1,650' },
  { id: 'bg-cab', name: '掛牆桌遊櫃', detail: '木門 · 圓角 R45', value: '900 mm' },
  { id: 'shoe-r60', name: '弧形條子鞋櫃', detail: '圓角 R60 · 對齊 2350', value: '380×610' },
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
      { id: 'peak', name: '日照最長', detail: r.peakMonth.monthName, value: formatDurationCompact(r.peakMonth.totalDirectMin) },
      { id: 'low', name: '日照最短', detail: r.lowestMonth.monthName, value: formatDurationCompact(r.lowestMonth.totalDirectMin) },
      { id: 'avg', name: '全年日均', detail: `約 ${Math.round(r.totalAnnualDirectHours)} 小時/年`, value: formatDurationCompact(r.annualAvgDailyMin) },
      { id: 'br3', name: '睡房 3', detail: '東窗＋冷氣低窗', value: `${formatDurationCompact(r.br3AvgDailyMin)}/日` },
      { id: 'br2', name: '睡房 2', detail: '東向主窗', value: `${formatDurationCompact(r.br2AvgDailyMin)}/日` },
      { id: 'br1', name: '睡房 1', detail: '南向通風井', value: `${formatDurationCompact(r.br1AvgDailyMin)}/日` },
      { id: 'aspect', name: '單位坐向', detail: '香港北緯 22.43°', value: '東東南 120°' },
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
              {FLAT_METADATA.development} · {FLAT_METADATA.block} {FLAT_METADATA.floor} {FLAT_METADATA.flatNumber} ·{' '}
              <span className="text-amber-400">
                {isSolar
                  ? '全年直接日照研究'
                  : isDisplayElevation
                    ? '飾櫃及單車立面圖'
                    : isTvElevation
                      ? '電視櫃立面圖'
                      : plan.shortLabel}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              {isSolar
                ? '香港太陽軌跡（北緯 22.43°，東經 114.07° · 香港時間）· 3D 光線追蹤每月直射時段 · 適用於方案 A／B／C'
                : isDisplayElevation
                  ? `西向立面 · 飾櫃（1,055 mm）＋單車位（1,095 mm）· 淨樓底 ${FLAT_METADATA.clearCeilingMm} mm${
                      planId === 'planB' ? ' · 顯示方案 C' : ''
                    }`
                  : isTvElevation
                    ? `南向立面 · 電視櫃＋開放式書桌＋弧形條子鞋櫃 · 淨樓底 ${FLAT_METADATA.clearCeilingMm} mm${
                        planId === 'planB' ? ' · 顯示方案 C' : ''
                      }`
                    : `${plan.subtitle} · 淨樓底 ${FLAT_METADATA.clearCeilingMm} mm`}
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
                title="俯視平面圖"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                平面圖
              </button>
              <button
                onClick={() => setSheetView('elevation')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                  isDisplayElevation
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="飾櫃及單車區西向立面圖"
              >
                <PanelLeft className="h-3.5 w-3.5" />
                飾櫃及單車立面
              </button>
              <button
                onClick={() => setSheetView('tv-elevation')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                  isTvElevation
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="電視櫃、書桌及鞋櫃南向立面圖"
              >
                <Tv className="h-3.5 w-3.5" />
                電視櫃立面
              </button>
              <button
                onClick={() => setSheetView('solar')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                  isSolar
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="香港太陽軌跡全年每月直接日照資訊圖"
              >
                <Sun className="h-3.5 w-3.5" />
                全年日照研究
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
                    {pid === 'planA' ? '方案 A' : pid === 'planB' ? '方案 B' : '方案 C'}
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
                  title="疊加售樓說明書第 6 頁原始平面圖對照"
                >
                  <Layers className="h-3.5 w-3.5" />
                  原圖疊加對照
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
                      aria-label="原圖疊加透明度"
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
              {pngFailed ? '下載 SVG' : '下載 PNG'}
            </a>
            <a
              href={activePlanSrc}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              放大檢視
            </a>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              aria-label="關閉平面圖視窗"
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
                      {r.areaSqm} m² · <span className="text-amber-400 font-semibold">{r.areaSqft} 呎</span>
                    </div>
                  </div>
                ))}
        </div>
      </div>
    </div>
  );
};
