/**
 * High-Resolution Annual Direct Sunlight Infographic Generator (2400 × 1900)
 * Wui Hei Court (匯熙苑) · Block A 4/F Flat 15 (22.43° N, 114.07° E · ESE 120°)
 *
 * Uses exact 3D ray-casting from `src/utils/solarAnalysis.ts` against
 * Block A (all wings + 5/F–16/F overhang), Block B, Courtyard Retail Block,
 * and Flat 15's own facade fins / A/C hoods / window piers.
 */

import {
  BLOCK_A_NORTH_RES_POLY,
  BLOCK_A_SW_RES_POLY,
  BLOCK_B_RES_POLY,
  COURTYARD_RETAIL_POLY,
  type Pt2M,
} from '../data/wuiHeiSite';
import {
  computeAnnualFlat15SolarReport,
  formatDurationCompact,
  formatHourHHMM,
  type SolarSlotState,
} from './solarAnalysis';

const W = 2400;
const H = 1900;

function formatIntervalList(intervals: Array<{ startHour: number; endHour: number }>): string {
  if (intervals.length === 0) return 'No direct sun';
  return intervals
    .map((iv) => `${formatHourHHMM(iv.startHour)}–${formatHourHHMM(iv.endHour)}`)
    .join(', ');
}

function polyToSvgPoints(pts: Pt2M[], ox: number, oy: number, s: number): string {
  return pts.map(([x, y]) => `${(ox + x * s).toFixed(1)},${(oy + y * s).toFixed(1)}`).join(' ');
}

export function buildSolarInfographicSvg(): string {
  const report = computeAnnualFlat15SolarReport();
  const { months, windowStartHour, windowEndHour } = report;
  const parts: string[] = [];

  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);
  parts.push(`<defs>
    <linearGradient id="sunDirectGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f59e0b"/>
      <stop offset="50%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
    <linearGradient id="sunPartialGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fde68a"/>
      <stop offset="100%" stop-color="#fcd34d"/>
    </linearGradient>
    <pattern id="blockBHatch" width="10" height="10" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <rect width="10" height="10" fill="#fee2e2"/>
      <line x1="0" y1="0" x2="0" y2="10" stroke="#ef4444" stroke-width="2" stroke-opacity="0.32"/>
    </pattern>
    <pattern id="blockAHatch" width="10" height="10" patternTransform="rotate(-45 0 0)" patternUnits="userSpaceOnUse">
      <rect width="10" height="10" fill="#dbeafe"/>
      <line x1="0" y1="0" x2="0" y2="10" stroke="#3b82f6" stroke-width="1.8" stroke-opacity="0.28"/>
    </pattern>
    <linearGradient id="barBr3" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
    <linearGradient id="barBr2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>
    <linearGradient id="barBr1" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#a78bfa"/>
      <stop offset="100%" stop-color="#7c3aed"/>
    </linearGradient>
    <filter id="cardShadowSol" x="-4%" y="-4%" width="108%" height="108%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.06"/>
    </filter>
  </defs>`);

  // Paper Background
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#faf8f4"/>`);

  // Sheet Header
  parts.push(
    `<text x="72" y="76" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="31" font-weight="900" fill="#0f172a" letter-spacing="0.4">WUI HEI COURT 匯熙苑 · BLOCK A (A座) · 4/F FLAT 15 — ANNUAL DIRECT SUNLIGHT STUDY</text>`
  );
  parts.push(
    `<text x="72" y="109" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="16" font-weight="500" fill="#475569">Hong Kong Astronomical Sun-Path (22.43° N, 114.07° E · HKT UTC+8) · Main Facade ESE 120° · 3D Ray-Traced Clear-Sky Obstruction Analysis</text>`
  );
  parts.push(`<line x1="72" y1="128" x2="2328" y2="128" stroke="#cbd5e1" stroke-width="1.5"/>`);

  // Left Main Card Frame
  parts.push(
    `<rect x="64" y="150" width="1700" height="1672" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.4" filter="url(#cardShadowSol)"/>`
  );

  // =========================================================================
  // 1. TOP SECTION: 12-Month Direct Sunlight Gantt Timeline (05:30–19:30 HKT)
  // =========================================================================
  parts.push(
    `<text x="104" y="196" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="18" font-weight="800" fill="#0f172a" letter-spacing="0.4">DAILY DIRECT SUNLIGHT TIME WINDOW BY MONTH (21st OF EACH MONTH · HKT)</text>`
  );
  parts.push(
    `<text x="104" y="220" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="12.5" font-weight="500" fill="#64748b">Golden bars indicate unobstructed sunbeams hitting Bedroom 3 / Bedroom 2 (East) or Bedroom 1 (South lightwell) glass planes</text>`
  );

  const ganttX = 226;
  const ganttW = 1368; // 14 hours (05:30..19:30) => ~97.7 px/hr
  const ganttTopY = 276;
  const rowH = 74;
  const barH = 44;
  const totalHoursSpan = windowEndHour - windowStartHour;
  const hx = (h: number) => +(ganttX + ((h - windowStartHour) / totalHoursSpan) * ganttW).toFixed(2);

  // Subtle horizontal alternating row bands
  for (let m = 0; m < 12; m++) {
    const ry = ganttTopY + m * rowH;
    if (m % 2 === 1) {
      parts.push(
        `<rect x="92" y="${ry}" width="1644" height="${rowH}" fill="#f8fafc" rx="4"/>`
      );
    }
  }

  // Hour tick axis & vertical gridlines (06:00 .. 19:00)
  for (let h = 6; h <= 19; h++) {
    const gx = hx(h);
    const isNoon = h === 12;
    parts.push(
      `<line x1="${gx}" y1="${ganttTopY - 12}" x2="${gx}" y2="${ganttTopY + 12 * rowH + 6}" stroke="${isNoon ? '#64748b' : '#cbd5e1'}" stroke-width="${isNoon ? '1.3' : '0.85'}" stroke-dasharray="${isNoon ? '4 3' : '3 5'}"/>`
    );
    const label = `${String(h).padStart(2, '0')}:00`;
    parts.push(
      `<text x="${gx}" y="${ganttTopY - 22}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="${isNoon ? '800' : '700'}" fill="${isNoon ? '#0f172a' : '#64748b'}" text-anchor="middle">${label}</text>`
    );
    parts.push(
      `<text x="${gx}" y="${ganttTopY + 12 * rowH + 26}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11" font-weight="${isNoon ? '800' : '600'}" fill="${isNoon ? '#0f172a' : '#64748b'}" text-anchor="middle">${label}</text>`
    );
  }

  // True Hong Kong solar noon marker (~12:24 HKT)
  const solarNoonX = hx(12.4);
  parts.push(
    `<line x1="${solarNoonX}" y1="${ganttTopY - 6}" x2="${solarNoonX}" y2="${ganttTopY + 12 * rowH + 2}" stroke="#d97706" stroke-width="1.2" stroke-dasharray="6 4" stroke-opacity="0.7"/>`
  );
  parts.push(
    `<rect x="${(solarNoonX - 42).toFixed(1)}" y="${ganttTopY + 12 * rowH + 34}" width="84" height="19" rx="4" fill="#fffbeb" stroke="#f59e0b" stroke-width="0.9"/>`
  );
  parts.push(
    `<text x="${solarNoonX}" y="${ganttTopY + 12 * rowH + 47}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.5" font-weight="800" fill="#92400e" text-anchor="middle">Solar Noon</text>`
  );

  // Right column header: TOTAL
  parts.push(
    `<text x="1668" y="${ganttTopY - 22}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="800" fill="#0f172a" text-anchor="middle">TOTAL</text>`
  );
  parts.push(
    `<text x="155" y="${ganttTopY - 22}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="800" fill="#0f172a" text-anchor="middle">MONTH</text>`
  );

  const stateFill = (st: SolarSlotState): string => {
    switch (st) {
      case 'direct_full':
        return 'url(#sunDirectGrad)';
      case 'direct_partial':
        return 'url(#sunPartialGrad)';
      case 'blocked_block_b':
        return 'url(#blockBHatch)';
      case 'blocked_block_a':
        return 'url(#blockAHatch)';
      case 'behind_facade':
        return '#e2e8f0';
      default:
        return '#f1f5f9';
    }
  };

  const stepHour = report.stepMin / 60;
  for (let m = 0; m < 12; m++) {
    const mr = months[m];
    const ry = ganttTopY + m * rowH;
    const by = ry + (rowH - barH) / 2;

    // Month label + seasonal solstice/equinox tag
    parts.push(
      `<text x="155" y="${by + (mr.badge ? 19 : 27)}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="15.5" font-weight="900" fill="#0f172a" text-anchor="middle">${mr.monthShort}</text>`
    );
    if (mr.badge) {
      parts.push(
        `<text x="155" y="${by + 36}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.5" font-weight="700" fill="#b45309" text-anchor="middle">${mr.badge}</text>`
      );
    } else {
      parts.push(
        `<text x="155" y="${by + 36}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.5" font-weight="600" fill="#94a3b8" text-anchor="middle">${mr.monthShort[0]}${mr.monthShort.slice(1).toLowerCase()} 21</text>`
      );
    }

    // Full night/day track rounded background
    parts.push(
      `<rect x="${ganttX}" y="${by}" width="${ganttW}" height="${barH}" rx="7" fill="#e2e8f0" fill-opacity="0.45" stroke="#cbd5e1" stroke-width="0.9"/>`
    );

    // Clip path per row for clean rounded corners on merged runs
    parts.push(`<clipPath id="solRowClip${m}"><rect x="${ganttX}" y="${by}" width="${ganttW}" height="${barH}" rx="7"/></clipPath>`);
    parts.push(`<g clip-path="url(#solRowClip${m})">`);

    // Merge contiguous state slots for compact SVG output
    let runState: SolarSlotState = mr.slots[0].state;
    let runStartIdx = 0;
    const flushRun = (endIdx: number) => {
      if (runState === 'night') return;
      const sx = hx(windowStartHour + runStartIdx * stepHour);
      const ex = hx(windowStartHour + endIdx * stepHour);
      const rw = Math.max(0.8, ex - sx);
      parts.push(
        `<rect x="${sx}" y="${by}" width="${rw.toFixed(2)}" height="${barH}" fill="${stateFill(runState)}"/>`
      );
      if (runState === 'direct_full' || runState === 'direct_partial') {
        parts.push(
          `<rect x="${sx}" y="${by}" width="${rw.toFixed(2)}" height="${barH}" fill="none" stroke="#b45309" stroke-width="1"/>`
        );
      }
    };

    for (let i = 1; i < mr.slots.length; i++) {
      if (mr.slots[i].state !== runState) {
        flushRun(i);
        runState = mr.slots[i].state;
        runStartIdx = i;
      }
    }
    flushRun(mr.slots.length);
    parts.push(`</g>`);

    // Sunrise & sunset crisp dark ticks
    const srX = hx(mr.sunriseHour);
    const ssX = hx(mr.sunsetHour);
    parts.push(`<line x1="${srX}" y1="${by - 2}" x2="${srX}" y2="${by + barH + 2}" stroke="#334155" stroke-width="1.6"/>`);
    parts.push(`<line x1="${ssX}" y1="${by - 2}" x2="${ssX}" y2="${by + barH + 2}" stroke="#334155" stroke-width="1.6"/>`);

    // Direct sun range pill label (placed inside if wide enough, otherwise right beside the interval)
    if (mr.intervals.length > 0) {
      const mainIv = mr.intervals.reduce((best, iv) => (iv.durationMin > best.durationMin ? iv : best), mr.intervals[0]);
      const midX = (hx(mainIv.startHour) + hx(mainIv.endHour)) / 2;
      const spanPx = hx(mainIv.endHour) - hx(mainIv.startHour);
      const ivText = formatIntervalList(mr.intervals);
      const pillW = Math.max(96, ivText.length * 6.8 + 16);
      if (spanPx >= pillW + 8) {
        parts.push(
          `<rect x="${(midX - pillW / 2).toFixed(1)}" y="${by + 10}" width="${pillW.toFixed(1)}" height="24" rx="5" fill="#78350f" fill-opacity="0.88"/>`
        );
        parts.push(
          `<text x="${midX.toFixed(1)}" y="${by + 26}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11" font-weight="800" fill="#fef3c7" text-anchor="middle">${ivText}</text>`
        );
      } else {
        // Place pill slightly to the right of the direct interval so nothing overlaps
        const px = Math.min(ganttX + ganttW - pillW - 6, hx(mainIv.endHour) + 8);
        parts.push(
          `<rect x="${px.toFixed(1)}" y="${by + 10}" width="${pillW.toFixed(1)}" height="24" rx="5" fill="#78350f" fill-opacity="0.92"/>`
        );
        parts.push(
          `<text x="${(px + pillW / 2).toFixed(1)}" y="${by + 26}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10.6" font-weight="800" fill="#fef3c7" text-anchor="middle">${ivText}</text>`
        );
      }
    }

    // Total daily direct sunlight duration badge
    const durStr = formatDurationCompact(mr.totalDirectMin);
    const hasSun = mr.totalDirectMin > 0;
    parts.push(
      `<rect x="1616" y="${by + 8}" width="104" height="28" rx="6" fill="${hasSun ? '#fffbeb' : '#f1f5f9'}" stroke="${hasSun ? '#f59e0b' : '#cbd5e1'}" stroke-width="1.1"/>`
    );
    parts.push(
      `<text x="1668" y="${by + 27}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="800" fill="${hasSun ? '#92400e' : '#64748b'}" text-anchor="middle">${durStr}</text>`
    );
  }

  // Divider between Gantt chart and Room Comparison bar chart
  parts.push(`<line x1="92" y1="1238" x2="1736" y2="1238" stroke="#e2e8f0" stroke-width="1.4"/>`);

  // =========================================================================
  // 2. BOTTOM SECTION: Monthly Direct Sunlight by Room (Grouped Bar Chart)
  // =========================================================================
  parts.push(
    `<text x="104" y="1280" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="18" font-weight="800" fill="#0f172a" letter-spacing="0.4">DIRECT SUNLIGHT HOURS BY BEDROOM (EAST MAIN WINDOWS VS SOUTH LIGHTWELL)</text>`
  );
  // Mini legend aligned right
  const lgY = 1274;
  parts.push(`<rect x="1192" y="${lgY - 10}" width="16" height="12" rx="2" fill="url(#barBr3)"/>`);
  parts.push(`<text x="1215" y="${lgY}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#334155">Bedroom 3 (East + A/C Low)</text>`);
  parts.push(`<rect x="1398" y="${lgY - 10}" width="16" height="12" rx="2" fill="url(#barBr2)"/>`);
  parts.push(`<text x="1421" y="${lgY}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#334155">Bedroom 2 (East)</text>`);
  parts.push(`<rect x="1548" y="${lgY - 10}" width="16" height="12" rx="2" fill="url(#barBr1)"/>`);
  parts.push(`<text x="1571" y="${lgY}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" fill="#334155">Bedroom 1 (Lightwell)</text>`);

  const chX = 152;
  const chW = 1560;
  const chTopY = 1326;
  const chH = 394;
  const chBotY = chTopY + chH;
  const maxRoomMin = Math.max(
    60,
    ...months.map((mr) => Math.max(mr.br3Min, mr.br2Min, mr.br1Min))
  );
  const maxHrCeil = Math.max(2, Math.ceil(maxRoomMin / 60));

  for (let hr = 0; hr <= maxHrCeil; hr++) {
    const gy = +(chBotY - (hr / maxHrCeil) * chH).toFixed(2);
    parts.push(
      `<line x1="${chX}" y1="${gy}" x2="${chX + chW}" y2="${gy}" stroke="${hr === 0 ? '#334155' : '#e2e8f0'}" stroke-width="${hr === 0 ? '1.6' : '1'}"/>`
    );
    parts.push(
      `<text x="${chX - 14}" y="${gy + 4}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="700" fill="#64748b" text-anchor="end">${hr}h</text>`
    );
  }

  const groupW = chW / 12;
  const singleBarW = 28;
  const gapBar = 6;
  for (let m = 0; m < 12; m++) {
    const mr = months[m];
    const gcx = chX + groupW * m + groupW / 2;
    const totalGroupW = 3 * singleBarW + 2 * gapBar;
    const startX = gcx - totalGroupW / 2;

    const vals: Array<[number, string, string]> = [
      [mr.br3Min, 'url(#barBr3)', '#92400e'],
      [mr.br2Min, 'url(#barBr2)', '#0369a1'],
      [mr.br1Min, 'url(#barBr1)', '#5b21b6'],
    ];

    vals.forEach(([mins, fill, txtCol], idx) => {
      const bx = startX + idx * (singleBarW + gapBar);
      const bh = Math.max(mins > 0 ? 3 : 0, (mins / (maxHrCeil * 60)) * chH);
      const by = chBotY - bh;
      if (bh > 0) {
        parts.push(`<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${singleBarW}" height="${bh.toFixed(1)}" rx="3" fill="${fill}"/>`);
        const hrLabel = `${(mins / 60).toFixed(1)}`;
        parts.push(
          `<text x="${(bx + singleBarW / 2).toFixed(1)}" y="${(by - 6).toFixed(1)}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.5" font-weight="800" fill="${txtCol}" text-anchor="middle">${hrLabel}</text>`
        );
      } else {
        parts.push(
          `<rect x="${bx.toFixed(1)}" y="${(chBotY - 2).toFixed(1)}" width="${singleBarW}" height="2" fill="#cbd5e1"/>`
        );
      }
    });

    parts.push(
      `<text x="${gcx.toFixed(1)}" y="${chBotY + 26}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="12.5" font-weight="800" fill="#0f172a" text-anchor="middle">${mr.monthShort}</text>`
    );
  }

  parts.push(
    `<text x="914" y="1792" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="500" fill="#64748b" text-anchor="middle">Sampled every 2 minutes from 05:30–19:30 HKT on the 21st of each month · Clear-sky direct beam only (excludes diffuse sky bounce &amp; weather/clouds)</text>`
  );

  // =========================================================================
  // 3. RIGHT-SIDE INFO COLUMN (X: 1796..2328)
  // =========================================================================
  const px = 1796;
  const pw = 532;

  // Card 1: Annual Summary KPIs
  parts.push(
    `<rect x="${px}" y="150" width="${pw}" height="248" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadowSol)"/>`
  );
  parts.push(
    `<text x="${px + 22}" y="182" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">ANNUAL DIRECT SUNLIGHT SUMMARY</text>`
  );
  parts.push(`<line x1="${px + 22}" y1="194" x2="${px + pw - 22}" y2="194" stroke="#e2e8f0" stroke-width="1"/>`);

  const kpis: Array<[string, string, string, string]> = [
    ['DAILY AVERAGE', formatDurationCompact(report.annualAvgDailyMin), `~${Math.round(report.totalAnnualDirectHours)} hrs / year clear-sky`, '#fef3c7'],
    ['PEAK MONTH', `${report.peakMonth.monthShort} (${formatDurationCompact(report.peakMonth.totalDirectMin)})`, formatIntervalList(report.peakMonth.intervals), '#e0f2fe'],
    ['SHORTEST MONTH', `${report.lowestMonth.monthShort} (${formatDurationCompact(report.lowestMonth.totalDirectMin)})`, formatIntervalList(report.lowestMonth.intervals), '#fee2e2'],
    ['MAIN EXPOSURE', 'ESE 120°', 'East BR3/BR2 + S Lightwell BR1', '#f3e8ff'],
  ];
  kpis.forEach(([kLabel, kVal, kSub, bg], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const kx = px + 22 + col * 248;
    const ky = 212 + row * 86;
    parts.push(`<rect x="${kx}" y="${ky}" width="236" height="74" rx="8" fill="${bg}"/>`);
    parts.push(`<text x="${kx + 14}" y="${ky + 20}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.5" font-weight="800" fill="#475569" letter-spacing="0.5">${kLabel}</text>`);
    parts.push(`<text x="${kx + 14}" y="${ky + 44}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="17" font-weight="900" fill="#0f172a">${kVal}</text>`);
    parts.push(`<text x="${kx + 14}" y="${ky + 62}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10" font-weight="600" fill="#475569">${kSub}</text>`);
  });

  // Card 2: Top-Down Site Obstruction Key Plan
  parts.push(
    `<rect x="${px}" y="418" width="${pw}" height="296" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadowSol)"/>`
  );
  parts.push(
    `<text x="${px + 22}" y="450" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">SITE OBSTRUCTION &amp; SUN-SECTOR MAP</text>`
  );
  parts.push(`<line x1="${px + 22}" y1="462" x2="${px + pw - 22}" y2="462" stroke="#e2e8f0" stroke-width="1"/>`);

  // Map transform (centered to show Block A + Block B cleanly)
  const mOx = px + 108;
  const mOy = 588;
  const mS = 2.05;
  parts.push(`<rect x="${px + 22}" y="476" width="320" height="218" rx="8" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1"/>`);
  parts.push(`<clipPath id="siteKeyClip"><rect x="${px + 22}" y="476" width="320" height="218" rx="8"/></clipPath>`);
  parts.push(`<g clip-path="url(#siteKeyClip)">`);
  // Direct sun corridor cone from Flat 15 east facade (6.6, 2.5)
  const f15x = mOx + 6.6 * mS;
  const f15y = mOy + 2.5 * mS;
  const coneR = 230;
  const makeConePath = (az1: number, az2: number): string => {
    const a1 = ((az1 - 120) * Math.PI) / 180;
    const a2 = ((az2 - 120) * Math.PI) / 180;
    const x1 = f15x + Math.cos(a1) * coneR;
    const y1 = f15y + Math.sin(a1) * coneR;
    const x2 = f15x + Math.cos(a2) * coneR;
    const y2 = f15y + Math.sin(a2) * coneR;
    return `M ${f15x.toFixed(1)} ${f15y.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${coneR} ${coneR} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
  };
  parts.push(`<path d="${makeConePath(42, 82)}" fill="#3b82f6" fill-opacity="0.16"/>`);
  parts.push(`<path d="${makeConePath(82, 134)}" fill="#ef4444" fill-opacity="0.16"/>`);
  parts.push(`<path d="${makeConePath(134, 210)}" fill="#f59e0b" fill-opacity="0.22"/>`);

  // Building footprints
  parts.push(`<polygon points="${polyToSvgPoints(COURTYARD_RETAIL_POLY, mOx, mOy, mS)}" fill="#cbd5e1" stroke="#64748b" stroke-width="0.9"/>`);
  parts.push(`<polygon points="${polyToSvgPoints(BLOCK_A_NORTH_RES_POLY, mOx, mOy, mS)}" fill="#94a3b8" stroke="#334155" stroke-width="1"/>`);
  parts.push(`<polygon points="${polyToSvgPoints(BLOCK_A_SW_RES_POLY, mOx, mOy, mS)}" fill="#94a3b8" stroke="#334155" stroke-width="1"/>`);
  parts.push(`<polygon points="${polyToSvgPoints(BLOCK_B_RES_POLY, mOx, mOy, mS)}" fill="#fca5a5" stroke="#b91c1c" stroke-width="1.1"/>`);

  // Flat 15 amber dot
  parts.push(`<circle cx="${f15x.toFixed(1)}" cy="${f15y.toFixed(1)}" r="5" fill="#f59e0b" stroke="#78350f" stroke-width="1.6"/>`);
  parts.push(`<rect x="${(mOx + 96 * mS - 26).toFixed(1)}" y="${(mOy + 8 * mS - 9).toFixed(1)}" width="52" height="14" rx="3" fill="#ffffff" fill-opacity="0.86"/>`);
  parts.push(`<text x="${(mOx + 96 * mS).toFixed(1)}" y="${(mOy + 8 * mS + 1.5).toFixed(1)}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="8.6" font-weight="800" fill="#7f1d1d" text-anchor="middle">BLOCK B</text>`);
  parts.push(`<rect x="${(mOx + 24 * mS - 26).toFixed(1)}" y="${(mOy - 26 * mS - 9).toFixed(1)}" width="52" height="14" rx="3" fill="#ffffff" fill-opacity="0.88"/>`);
  parts.push(`<text x="${(mOx + 24 * mS).toFixed(1)}" y="${(mOy - 26 * mS + 1.5).toFixed(1)}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="8.2" font-weight="800" fill="#1e293b" text-anchor="middle">BLK A NE</text>`);
  parts.push(`</g>`);

  // True North indicator (30° CCW from top)
  const nx = px + 54;
  const ny = 508;
  parts.push(`<circle cx="${nx}" cy="${ny}" r="18" fill="#ffffff" stroke="#475569" stroke-width="1.2"/>`);
  parts.push(`<g transform="translate(${nx}, ${ny}) rotate(-30)">`);
  parts.push(`<polygon points="0,-13 -5,3 0,-1 5,3" fill="#dc2626"/>`);
  parts.push(`</g>`);
  parts.push(`<text x="${nx}" y="${ny + 30}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="8.5" font-weight="800" fill="#0f172a" text-anchor="middle">NORTH</text>`);

  // Right-side map notes
  const mnX = px + 356;
  parts.push(`<text x="${mnX}" y="502" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="800" fill="#0f172a">Obstruction Zones</text>`);
  parts.push(`<rect x="${mnX}" y="518" width="12" height="12" rx="2" fill="#93c5fd" stroke="#2563eb" stroke-width="0.8"/>`);
  parts.push(`<text x="${mnX + 18}" y="528" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10.2" font-weight="700" fill="#1e293b">Block A NE Wing</text>`);
  parts.push(`<text x="${mnX + 18}" y="542" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.2" fill="#64748b">Summer early morning</text>`);

  parts.push(`<rect x="${mnX}" y="560" width="12" height="12" rx="2" fill="#fca5a5" stroke="#dc2626" stroke-width="0.8"/>`);
  parts.push(`<text x="${mnX + 18}" y="570" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10.2" font-weight="700" fill="#1e293b">Block B (17-Storey)</text>`);
  parts.push(`<text x="${mnX + 18}" y="584" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.2" fill="#64748b">Blocks low morning sun</text>`);

  parts.push(`<rect x="${mnX}" y="602" width="12" height="12" rx="2" fill="#fbbf24" stroke="#b45309" stroke-width="0.8"/>`);
  parts.push(`<text x="${mnX + 18}" y="612" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10.2" font-weight="700" fill="#1e293b">Open Sky Corridor</text>`);
  parts.push(`<text x="${mnX + 18}" y="626" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.2" fill="#64748b">SE / SSE courtyard gap</text>`);

  parts.push(`<text x="${mnX}" y="660" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.4" font-weight="600" fill="#475569">Flat 15 main facade</text>`);
  parts.push(`<text x="${mnX}" y="674" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.4" font-weight="700" fill="#b45309">faces ESE (120°).</text>`);

  // Card 3: 12-Month Numeric Table
  parts.push(
    `<rect x="${px}" y="734" width="${pw}" height="528" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadowSol)"/>`
  );
  parts.push(
    `<text x="${px + 22}" y="766" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">MONTHLY DIRECT SUNLIGHT SCHEDULE (HKT)</text>`
  );
  parts.push(`<line x1="${px + 22}" y1="778" x2="${px + pw - 22}" y2="778" stroke="#e2e8f0" stroke-width="1"/>`);

  // Table header
  const tyHdr = 804;
  parts.push(`<text x="${px + 24}" y="${tyHdr}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10" font-weight="800" fill="#64748b">MON</text>`);
  parts.push(`<text x="${px + 78}" y="${tyHdr}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10" font-weight="800" fill="#64748b">DAYLIGHT</text>`);
  parts.push(`<text x="${px + 188}" y="${tyHdr}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10" font-weight="800" fill="#64748b">DIRECT SUN RANGE</text>`);
  parts.push(`<text x="${px + 422}" y="${tyHdr}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10" font-weight="800" fill="#64748b" text-anchor="end">DUR.</text>`);
  parts.push(`<text x="${px + 506}" y="${tyHdr}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10" font-weight="800" fill="#64748b" text-anchor="end">BLOCKER</text>`);

  let ty = 828;
  for (let m = 0; m < 12; m++) {
    const mr = months[m];
    if (m % 2 === 0) {
      parts.push(`<rect x="${px + 18}" y="${ty - 14}" width="${pw - 36}" height="32" rx="4" fill="#faf7f2"/>`);
    }
    const dlStr = `${formatHourHHMM(mr.sunriseHour)}–${formatHourHHMM(mr.sunsetHour)}`;
    const ivStr = mr.intervals.length === 0 ? 'None' : formatIntervalList(mr.intervals);
    const shortIv = ivStr.length > 27 ? ivStr.slice(0, 26) + '…' : ivStr;
    const durStr = formatDurationCompact(mr.totalDirectMin);
    const blkColor = mr.primaryBlocker === 'Block B' ? '#b91c1c' : mr.primaryBlocker === 'Block A' ? '#1d4ed8' : '#64748b';

    parts.push(`<text x="${px + 24}" y="${ty + 6}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10.8" font-weight="800" fill="#0f172a">${mr.monthShort}</text>`);
    parts.push(`<text x="${px + 78}" y="${ty + 6}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10" font-weight="600" fill="#64748b">${dlStr}</text>`);
    parts.push(`<text x="${px + 188}" y="${ty + 6}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10.2" font-weight="800" fill="${mr.totalDirectMin > 0 ? '#92400e' : '#94a3b8'}">${shortIv}</text>`);
    parts.push(`<text x="${px + 422}" y="${ty + 6}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10.5" font-weight="800" fill="#0f172a" text-anchor="end">${durStr}</text>`);
    parts.push(`<text x="${px + 506}" y="${ty + 6}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.8" font-weight="700" fill="${blkColor}" text-anchor="end">${mr.primaryBlocker}</text>`);
    ty += 35.5;
  }

  // Card 4: Legend & Calculation Notes
  parts.push(
    `<rect x="${px}" y="1282" width="${pw}" height="540" rx="12" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadowSol)"/>`
  );
  parts.push(
    `<text x="${px + 22}" y="1316" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">LEGEND &amp; METHODOLOGY</text>`
  );
  parts.push(`<line x1="${px + 22}" y1="1328" x2="${px + pw - 22}" y2="1328" stroke="#e2e8f0" stroke-width="1"/>`);

  const legendItems: Array<[string, string, string, string]> = [
    ['url(#sunDirectGrad)', '#b45309', 'Direct Sun (Full)', 'Both East bedrooms (BR2 &amp; BR3) lit'],
    ['url(#sunPartialGrad)', '#ca8a04', 'Direct Sun (Partial)', '1 bedroom lit (oblique / edge grazing)'],
    ['url(#blockBHatch)', '#dc2626', 'Blocked by Block B', '17-storey tower &amp; courtyard retail block'],
    ['url(#blockAHatch)', '#2563eb', 'Blocked by Block A', 'NE wing, Flat 16, or 5/F–16/F overhang'],
    ['#e2e8f0', '#94a3b8', 'Behind Facade', 'Afternoon sun on opposite west side'],
  ];
  let ly = 1356;
  for (const [fill, stroke, title, desc] of legendItems) {
    parts.push(`<rect x="${px + 22}" y="${ly - 12}" width="30" height="18" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`);
    parts.push(`<text x="${px + 64}" y="${ly - 1}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11" font-weight="800" fill="#0f172a">${title}</text>`);
    parts.push(`<text x="${px + 64}" y="${ly + 12.5}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.8" font-weight="500" fill="#64748b">${desc}</text>`);
    ly += 38;
  }

  parts.push(`<line x1="${px + 22}" y1="${ly - 4}" x2="${px + pw - 22}" y2="${ly - 4}" stroke="#e2e8f0" stroke-width="1"/>`);
  ly += 18;
  parts.push(`<text x="${px + 22}" y="${ly}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="11.2" font-weight="800" fill="#92400e">KEY TAKEAWAYS FOR FLAT 15</text>`);
  const notes = [
    `• Best daylight: ${report.peakMonth.monthName} (${formatDurationCompact(report.peakMonth.totalDirectMin)}/day direct beam).`,
    `• Lowest direct sun: ${report.lowestMonth.monthName} (${formatDurationCompact(report.lowestMonth.totalDirectMin)}/day direct beam).`,
    `• Bedroom 3 averages ${formatDurationCompact(report.br3AvgDailyMin)}/day; Bedroom 2 averages ${formatDurationCompact(report.br2AvgDailyMin)}/day.`,
    `• Bedroom 1 (lightwell) receives ${formatDurationCompact(report.br1AvgDailyMin)}/day direct beam`,
    `  due to Flat 16 and the 2.35 m re-entrant lightwell.`,
    `• Diffuse skylight still brightens all rooms even when blocked.`,
    `• Valid for Plans A, B &amp; C (identical exterior shell &amp; windows).`,
  ];
  ly += 20;
  for (const n of notes) {
    parts.push(`<text x="${px + 22}" y="${ly}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10.4" font-weight="500" fill="#334155">${n}</text>`);
    ly += 18.5;
  }

  // Model source note box
  parts.push(`<rect x="${px + 22}" y="1742" width="${pw - 44}" height="58" rx="8" fill="#fffbeb" stroke="#fcd34d" stroke-width="1.2"/>`);
  parts.push(`<text x="${px + 36}" y="1766" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="10.2" font-weight="800" fill="#92400e">3D GEOMETRY SOURCE</text>`);
  parts.push(`<text x="${px + 36}" y="1784" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="9.6" font-weight="500" fill="#78350f">HOS 2025 Sales Booklet p.6 + Brochure p.19/26/28/79–86 · 2-min steps</text>`);

  // Sheet Footer
  parts.push(`<line x1="72" y1="1844" x2="2328" y2="1844" stroke="#e2e8f0" stroke-width="1.2"/>`);
  parts.push(
    `<text x="72" y="1872" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="12" font-weight="500" fill="#64748b">Wui Hei Court Block A 4/F Flat 15 · Annual Direct Sunlight Infographic · Computed via 3D Ray-Casting (22.43° N, 114.07° E, HKT UTC+8)</text>`
  );

  parts.push(`</svg>`);
  return parts.join('\n');
}
