/**
 * West-Facing Interior Elevation SVG Generator (2400 × 1900)
 * Display Cabinet (Coffee-Bar Sideboard) + Pinarello Dogma F12 Bike Bay
 * All coordinates in millimeters, sourced directly from src/scene/buildFurniture.ts:
 *   - Display Sideboard: Y = 255..1310 (1,055 W × 500/440 D × 2,550 H)
 *   - Divider Panel:     Y = 1310..1325 (15 mm)
 *   - Road Bike Bay:     Y = 1325..2420 (1,095 W × 500 D × 2,550 H)
 *   - Entrance Door:     Y = 2420..3320 (partially shown Y = 2420..2850, H = 2,050)
 *   - Clear Ceiling:     Z = 0..2,550 mm
 */

import type { PlanId } from '../data/plans';

const W = 2400;
const H = 1900;
const SCALE = 0.455;
const Y_LEFT = 2850;
const ORIGIN_X = 275;
const FLOOR_Y = 1495;

const ex = (yMm: number): number => +(ORIGIN_X + (Y_LEFT - yMm) * SCALE).toFixed(2);
const ez = (zMm: number): number => +(FLOOR_Y - zMm * SCALE).toFixed(2);
const sc = (mm: number): number => +(mm * SCALE).toFixed(2);

function drawHDim(
  parts: string[],
  y1Mm: number,
  y2Mm: number,
  dimY: number,
  label: string,
  color = '#b91c1c',
  fontSize = 11
) {
  const x1 = ex(y1Mm);
  const x2 = ex(y2Mm);
  const lx = Math.min(x1, x2);
  const rx = Math.max(x1, x2);
  const cx = (lx + rx) / 2;
  const tick = 5;
  parts.push(`<line x1="${lx}" y1="${dimY}" x2="${rx}" y2="${dimY}" stroke="${color}" stroke-width="1.15"/>`);
  parts.push(
    `<line x1="${lx - tick}" y1="${dimY + tick}" x2="${lx + tick}" y2="${dimY - tick}" stroke="${color}" stroke-width="1.25"/>`
  );
  parts.push(
    `<line x1="${rx - tick}" y1="${dimY + tick}" x2="${rx + tick}" y2="${dimY - tick}" stroke="${color}" stroke-width="1.25"/>`
  );
  const estW = [...label].reduce((s, ch) => s + (ch.charCodeAt(0) > 127 ? fontSize * 1.04 : fontSize * 0.58), 0) + 12;
  parts.push(
    `<rect x="${(cx - estW / 2).toFixed(1)}" y="${(dimY - fontSize - 5).toFixed(1)}" width="${estW.toFixed(1)}" height="${fontSize + 6}" rx="2" fill="#faf8f4" fill-opacity="0.92"/>`
  );
  parts.push(
    `<text x="${cx.toFixed(1)}" y="${(dimY - 4).toFixed(1)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="${fontSize}" font-weight="800" fill="${color}" text-anchor="middle">${label}</text>`
  );
}

function drawVDim(
  parts: string[],
  z1Mm: number,
  z2Mm: number,
  dimX: number,
  label: string,
  side: 'left' | 'right',
  color = '#b91c1c',
  fontSize = 11
) {
  const y1 = ez(z1Mm);
  const y2 = ez(z2Mm);
  const ty = Math.min(y1, y2);
  const by = Math.max(y1, y2);
  const cy = (ty + by) / 2;
  const tick = 5;
  parts.push(`<line x1="${dimX}" y1="${ty}" x2="${dimX}" y2="${by}" stroke="${color}" stroke-width="1.15"/>`);
  parts.push(
    `<line x1="${dimX - tick}" y1="${ty + tick}" x2="${dimX + tick}" y2="${ty - tick}" stroke="${color}" stroke-width="1.25"/>`
  );
  parts.push(
    `<line x1="${dimX - tick}" y1="${by + tick}" x2="${dimX + tick}" y2="${by - tick}" stroke="${color}" stroke-width="1.25"/>`
  );
  const tx = side === 'left' ? dimX - 9 : dimX + 9;
  const anchor = side === 'left' ? 'end' : 'start';
  const estW = [...label].reduce((s, ch) => s + (ch.charCodeAt(0) > 127 ? fontSize * 1.04 : fontSize * 0.58), 0) + 10;
  const rx = side === 'left' ? tx - estW + 4 : tx - 4;
  parts.push(
    `<rect x="${rx.toFixed(1)}" y="${(cy - fontSize / 2 - 2).toFixed(1)}" width="${estW.toFixed(1)}" height="${fontSize + 5}" rx="2" fill="#faf8f4" fill-opacity="0.92"/>`
  );
  parts.push(
    `<text x="${tx}" y="${(cy + fontSize * 0.36).toFixed(1)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="${fontSize}" font-weight="800" fill="${color}" text-anchor="${anchor}">${label}</text>`
  );
}

function drawExtV(parts: string[], x: number, y1: number, y2: number, color = '#dc2626') {
  parts.push(
    `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${color}" stroke-width="0.65" stroke-opacity="0.55"/>`
  );
}

function drawExtH(parts: string[], y: number, x1: number, x2: number, color = '#dc2626') {
  parts.push(
    `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${color}" stroke-width="0.65" stroke-opacity="0.55"/>`
  );
}

export function buildDisplayBikeElevationSvg(planId: PlanId = 'planC'): string {
  const isPlanC = planId !== 'planA';
  const planTitle = isPlanC ? '方案 C' : '方案 A';
  const parts: string[] = [];

  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);
  parts.push(`<defs>
    <pattern id="rcHatch" width="12" height="12" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="12" stroke="#334155" stroke-width="2.2" stroke-opacity="0.55"/>
    </pattern>
    <pattern id="slabHatch" width="14" height="14" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="14" stroke="#64748b" stroke-width="1.6" stroke-opacity="0.38"/>
    </pattern>
    <linearGradient id="roundedEndGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#cfc6b6"/>
      <stop offset="28%" stop-color="#e5dfd3"/>
      <stop offset="68%" stop-color="#f2ede4"/>
      <stop offset="100%" stop-color="#e6dfd2"/>
    </linearGradient>
    <linearGradient id="walnutGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6e4b33"/>
      <stop offset="50%" stop-color="#5a3c28"/>
      <stop offset="100%" stop-color="#4e3322"/>
    </linearGradient>
    <linearGradient id="nicheGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7a5338"/>
      <stop offset="18%" stop-color="#68452e"/>
      <stop offset="100%" stop-color="#503422"/>
    </linearGradient>
    <linearGradient id="ledGlowDown" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fde68a" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#fde68a" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="bikeBgGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ebe5da"/>
      <stop offset="100%" stop-color="#dfd7c8"/>
    </linearGradient>
    <filter id="cardShadow" x="-4%" y="-4%" width="108%" height="108%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.06"/>
    </filter>
  </defs>`);

  // Paper Background
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#faf8f4"/>`);

  // Sheet Header
  parts.push(
    `<text x="72" y="78" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="31" font-weight="900" fill="#0f172a" letter-spacing="0.4">匯熙苑 · A座 4樓 15室 — 飾櫃及單車區西向立面圖（${planTitle}）</text>`
  );
  parts.push(
    `<text x="72" y="110" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="16" font-weight="500" fill="#475569">${
      isPlanC
        ? '西向立面（望向 −X）· 高75對開高門 ＋ 高20雙抽屜 ＋ 高55咖啡角開放區 ＋ 深44胡桃木櫃（高25上翻／高32對開）＋ 單車掛牆區（R80 拖鞋蓋板）'
        : '西向立面（望向 −X）· 垂直空間配置 · 玄關飾櫃（闊 1,055 mm）＋ Pinarello Dogma F12 單車掛牆區（闊 1,095 mm）· 深度 500 mm'
    }</text>`
  );
  parts.push(`<line x1="72" y1="128" x2="2328" y2="128" stroke="#cbd5e1" stroke-width="1.5"/>`);

  // Drawing canvas frame
  parts.push(
    `<rect x="64" y="150" width="1700" height="1672" rx="10" fill="#fdfcfa" stroke="#e2e8f0" stroke-width="1.4"/>`
  );

  // Subtle horizontal datum grid lines every 500 mm
  for (const zg of [500, 1000, 1500, 2000]) {
    parts.push(
      `<line x1="${ex(2850) - 8}" y1="${ez(zg)}" x2="${ex(0) + 12}" y2="${ez(zg)}" stroke="#94a3b8" stroke-width="0.7" stroke-dasharray="4 6" stroke-opacity="0.45"/>`
    );
  }

  // -------------------------------------------------------------------------
  // 1. Structural Context: Ceiling Slab, Floor Slab, North RC Wall
  // -------------------------------------------------------------------------
  // Ceiling slab (above Z=2550)
  parts.push(
    `<rect x="${ex(2850) - 18}" y="${ez(2550) - 24}" width="${sc(2850) + 18}" height="24" fill="#cbd5e1"/>`
  );
  parts.push(
    `<rect x="${ex(2850) - 18}" y="${ez(2550) - 24}" width="${sc(2850) + 18}" height="24" fill="url(#slabHatch)"/>`
  );
  parts.push(
    `<line x1="${ex(2850) - 18}" y1="${ez(2550)}" x2="${ex(0)}" y2="${ez(2550)}" stroke="#0f172a" stroke-width="2.2"/>`
  );

  // Floor slab (below Z=0)
  parts.push(
    `<rect x="${ex(2850) - 18}" y="${ez(0)}" width="${sc(2850) + 18}" height="26" fill="#cbd5e1"/>`
  );
  parts.push(
    `<rect x="${ex(2850) - 18}" y="${ez(0)}" width="${sc(2850) + 18}" height="26" fill="url(#slabHatch)"/>`
  );
  parts.push(
    `<line x1="${ex(2850) - 18}" y1="${ez(0)}" x2="${ex(0)}" y2="${ez(0)}" stroke="#0f172a" stroke-width="2.4"/>`
  );

  // North Structural RC Wall cut (Y: 0..255)
  parts.push(
    `<rect x="${ex(255)}" y="${ez(2550) - 24}" width="${sc(255)}" height="${sc(2550) + 50}" fill="#0f172a"/>`
  );
  parts.push(
    `<rect x="${ex(255)}" y="${ez(2550) - 24}" width="${sc(255)}" height="${sc(2550) + 50}" fill="url(#rcHatch)"/>`
  );
  parts.push(
    `<text x="${(ex(255) + ex(0)) / 2}" y="${ez(1275)}" transform="rotate(-90 ${(ex(255) + ex(0)) / 2} ${ez(1275)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11.5" font-weight="800" fill="#e2e8f0" text-anchor="middle" letter-spacing="1.2">北面結構牆（255 mm）</text>`
  );

  // -------------------------------------------------------------------------
  // 2. Context Left: Adjacent Entrance Door (Y: 2420..2850, Z: 0..2050)
  // -------------------------------------------------------------------------
  // Plaster wall header above door & frame
  parts.push(
    `<rect x="${ex(2850)}" y="${ez(2550)}" width="${sc(430)}" height="${sc(2550)}" fill="#e9e4db" stroke="#94a3b8" stroke-width="1"/>`
  );
  // Entrance door leaf (partial)
  parts.push(
    `<rect x="${ex(2850)}" y="${ez(2050)}" width="${sc(430)}" height="${sc(2050)}" fill="#7c8590" stroke="#334155" stroke-width="1.5"/>`
  );
  // Door jamb / frame edge at Y=2420
  parts.push(
    `<rect x="${ex(2455)}" y="${ez(2085)}" width="${sc(35)}" height="${sc(2085)}" fill="#475569" stroke="#1e293b" stroke-width="1"/>`
  );
  parts.push(
    `<rect x="${ex(2850)}" y="${ez(2085)}" width="${sc(395)}" height="${sc(35)}" fill="#475569" stroke="#1e293b" stroke-width="1"/>`
  );
  // Door lever handle (at Z=1000)
  parts.push(
    `<rect x="${ex(2545)}" y="${ez(1022)}" width="${sc(65)}" height="${sc(30)}" rx="3" fill="#0f172a"/>`
  );
  parts.push(
    `<rect x="${ex(2565)}" y="${ez(1012)}" width="${sc(125)}" height="${sc(16)}" rx="3" fill="#1e293b"/>`
  );
  parts.push(
    `<text x="${(ex(2850) + ex(2420)) / 2}" y="${ez(1220)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11.5" font-weight="800" fill="#f8fafc" text-anchor="middle">大門</text>`
  );
  parts.push(
    `<text x="${(ex(2850) + ex(2420)) / 2}" y="${ez(1170)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#e2e8f0" text-anchor="middle">入口（闊 900）</text>`
  );
  parts.push(
    `<text x="${(ex(2850) + ex(2420)) / 2}" y="${ez(1122)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="600" fill="#cbd5e1" text-anchor="middle">H = 2,050 mm</text>`
  );
  parts.push(
    `<text x="${(ex(2850) + ex(2420)) / 2}" y="${ez(2305)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="700" fill="#64748b" text-anchor="middle">門頭假樑</text>`
  );

  // Subtle step callout between Entrance Door Head (2,050) and OH Cab Soffit (2,070)
  parts.push(
    `<line x1="${ex(2455)}" y1="${ez(2050)}" x2="${ex(2390)}" y2="${ez(2050)}" stroke="#0369a1" stroke-width="0.9" stroke-dasharray="3 2"/>`
  );
  parts.push(
    `<text x="${ex(2445)}" y="${ez(2110)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.5" font-weight="800" fill="#0369a1" text-anchor="end">比門高 +20 mm</text>`
  );

  // -------------------------------------------------------------------------
  // 3. Bike Bay (Y: 1325..2420, Z: 0..2550)
  // -------------------------------------------------------------------------
  // Recessed interior plaster back wall of bike bay
  parts.push(
    `<rect x="${ex(2420)}" y="${ez(2070)}" width="${sc(1095)}" height="${sc(2070)}" fill="url(#bikeBgGrad)" stroke="#64748b" stroke-width="1"/>`
  );

  // Under-bay Open 拖鞋儲物位 (Z: 0..160)
  parts.push(
    `<rect x="${ex(2420)}" y="${ez(160)}" width="${sc(1095)}" height="${sc(160)}" fill="#d8cbb8" stroke="#78350f" stroke-width="1"/>`
  );
  // Recessed LED strip glowing downward onto slippers (Z: 154..160)
  parts.push(
    `<rect x="${ex(2360)}" y="${ez(154)}" width="${sc(980)}" height="${sc(154)}" fill="url(#ledGlowDown)"/>`
  );
  parts.push(
    `<rect x="${ex(2360)}" y="${ez(160)}" width="${sc(980)}" height="${sc(6)}" fill="#fef08a"/>`
  );
  // 3 neat pairs of indoor slippers (Y=2060, 1780, 1520, H=48 mm)
  const slipperColors = ['#c4b6a6', '#eae4d8', '#f8fafc'];
  [2060, 1780, 1520].forEach((sy, idx) => {
    const upperCol = slipperColors[idx];
    for (const dy of [-46, 46]) {
      const syCenter = sy + dy;
      parts.push(
        `<rect x="${ex(syCenter + 34)}" y="${ez(16)}" width="${sc(68)}" height="${sc(16)}" rx="2" fill="#f8fafc" stroke="#64748b" stroke-width="0.9"/>`
      );
      parts.push(
        `<rect x="${ex(syCenter + 32)}" y="${ez(48)}" width="${sc(64)}" height="${sc(32)}" rx="4" fill="${upperCol}" stroke="#64748b" stroke-width="0.9"/>`
      );
    }
  });
  parts.push(
    `<text x="${ex(2265)}" y="${ez(96)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.5" font-weight="800" fill="#5a3e2a" text-anchor="middle">拖鞋區</text>`
  );
  parts.push(
    `<text x="${ex(2265)}" y="${ez(52)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.5" font-weight="700" fill="#78350f" text-anchor="middle">開放空間</text>`
  );

  // Floating Elevated Walnut Deck (Z: 160..178) + Dark Protective Mat (Z: 178..183)
  if (isPlanC) {
    parts.push(
      `<rect x="${ex(2340)}" y="${ez(178)}" width="${sc(1015)}" height="${sc(18)}" fill="#5a3c28" stroke="#2d1f16" stroke-width="1"/>`
    );
    parts.push(
      `<rect x="${ex(2420)}" y="${ez(178)}" width="${sc(80)}" height="${sc(18)}" rx="3" fill="#422c1d" stroke="#2d1f16" stroke-width="1"/>`
    );
    parts.push(
      `<text x="${ex(2380)}" y="${ez(196)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.5" font-weight="800" fill="#78350f" text-anchor="middle">R80</text>`
    );
    parts.push(
      `<rect x="${ex(2402)}" y="${ez(183)}" width="${sc(1067)}" height="${sc(5)}" fill="#1e293b"/>`
    );
  } else {
    parts.push(
      `<rect x="${ex(2415)}" y="${ez(178)}" width="${sc(1090)}" height="${sc(18)}" fill="#5a3c28" stroke="#2d1f16" stroke-width="1"/>`
    );
    parts.push(
      `<rect x="${ex(2405)}" y="${ez(183)}" width="${sc(1070)}" height="${sc(5)}" fill="#1e293b"/>`
    );
  }

  // Vertical Wall Tire Channel (rear edge) & Top Hook
  parts.push(
    `<rect x="${ex(1350)}" y="${ez(2060)}" width="${sc(25)}" height="${sc(1750)}" fill="#475569" opacity="0.5"/>`
  );
  parts.push(
    `<rect x="${ex(1435)}" y="${ez(2035)}" width="${sc(85)}" height="${sc(30)}" rx="3" fill="#94a3b8" stroke="#334155" stroke-width="1"/>`
  );

  // Under-cabinet warm LED illuminating F12 (Y: 1400..2310, Z: 2064..2070)
  parts.push(
    `<rect x="${ex(2310)}" y="${ez(2064)}" width="${sc(910)}" height="${sc(210)}" fill="url(#ledGlowDown)"/>`
  );
  parts.push(
    `<rect x="${ex(2310)}" y="${ez(2070)}" width="${sc(910)}" height="${sc(6)}" fill="#fef08a"/>`
  );

  // -------------------------------------------------------------------------
  // 3b. Pinarello Dogma F12 Rim Brake (BoB) Side Profile (墊高 +160 mm)
  // Helper builds both solid bike + dashed X-ray copy clipped behind the 40cm panel
  // -------------------------------------------------------------------------
  const drawWheel = (cyMm: number, czMm: number, dashed = false) => {
    const cx = ex(cyMm);
    const cy = ez(czMm);
    const strokeDash = dashed ? `stroke-dasharray="5 4" stroke-opacity="0.72"` : '';
    const rimCol = dashed ? '#f8fafc' : '#1f2329';
    const tireCol = dashed ? '#fde68a' : '#111317';
    // Tire outer ring (R=328 mm)
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${sc(328)}" fill="none" stroke="${tireCol}" stroke-width="${sc(24)}" ${strokeDash}/>`
    );
    // Deep-section 50mm aero carbon rim (R=296 mm)
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${sc(296)}" fill="none" stroke="${rimCol}" stroke-width="${sc(40)}" ${dashed ? 'stroke-dasharray="6 4" stroke-opacity="0.45"' : ''}/>`
    );
    // Rim-brake track
    if (!dashed) {
      parts.push(
        `<circle cx="${cx}" cy="${cy}" r="${sc(314)}" fill="none" stroke="#64748b" stroke-width="1.2"/>`
      );
      for (let s = 0; s < 8; s++) {
        const a = (s * Math.PI) / 8;
        const dx = Math.cos(a) * sc(290);
        const dy = Math.sin(a) * sc(290);
        parts.push(
          `<line x1="${(cx - dx).toFixed(1)}" y1="${(cy - dy).toFixed(1)}" x2="${(cx + dx).toFixed(1)}" y2="${(cy + dy).toFixed(1)}" stroke="#334155" stroke-width="1.15"/>`
        );
      }
      parts.push(`<circle cx="${cx}" cy="${cy}" r="${sc(18)}" fill="#0f172a" stroke="#64748b" stroke-width="1"/>`);
    }
  };

  // Solid bike drawn FIRST (the right 400 mm wheel-cover panel will overlap Y: 1325..1725)
  drawWheel(1680, 680, false); // Rear wheel (Z: 352..1008)
  drawWheel(1680, 1670, false); // Front wheel (Z: 1342..1998)

  // Rear 11-speed black cassette
  parts.push(`<circle cx="${ex(1680)}" cy="${ez(680)}" r="${sc(56)}" fill="#111317" stroke="#475569" stroke-width="1"/>`);
  parts.push(`<circle cx="${ex(1680)}" cy="${ez(680)}" r="${sc(34)}" fill="#262a31"/>`);

  // Chain runs
  parts.push(
    `<line x1="${ex(1705)}" y1="${ez(1085)}" x2="${ex(1732)}" y2="${ez(680)}" stroke="#475569" stroke-width="2"/>`
  );
  parts.push(
    `<line x1="${ex(1520)}" y1="${ez(1085)}" x2="${ex(1590)}" y2="${ez(665)}" stroke="#475569" stroke-width="2"/>`
  );

  // Asymmetric Dogma F12 Carbon Frame Tubes (matte/gloss black-on-black)
  const tubeSvg = (y1: number, z1: number, y2: number, z2: number, rMm: number, col = '#181a1f') => {
    parts.push(
      `<line x1="${ex(y1)}" y1="${ez(z1)}" x2="${ex(y2)}" y2="${ez(z2)}" stroke="${col}" stroke-width="${sc(rMm * 2)}" stroke-linecap="round"/>`
    );
  };
  // Seatstays (ONDA S-curve) & chainstays
  tubeSvg(2030, 964, 1895, 865, 9, '#1f2329');
  tubeSvg(1895, 865, 1775, 770, 8.5, '#1f2329');
  tubeSvg(1775, 770, 1680, 680, 8, '#1f2329');
  tubeSvg(1610, 1085, 1680, 680, 11, '#181a1f');
  // Main triangle: down tube, top tube, seat tube, head tube
  tubeSvg(1610, 1085, 1825, 1525, 22, '#16181d');
  tubeSvg(1640, 1140, 1800, 1470, 6, '#333942'); // Gloss decal spline
  tubeSvg(2080, 950, 1965, 1485, 16, '#1a1d23');
  tubeSvg(1610, 1085, 2080, 950, 16, '#181a1f');
  tubeSvg(1825, 1525, 1965, 1485, 19, '#101216');
  // ONDA F12 Front Fork S-curve
  tubeSvg(1825, 1525, 1785, 1578, 12, '#111317');
  tubeSvg(1785, 1578, 1720, 1628, 10, '#1f2329');
  tubeSvg(1720, 1628, 1680, 1670, 8.5, '#1f2329');
  // Rim brake calipers
  parts.push(
    `<rect x="${ex(1845)}" y="${ez(1565)}" width="${sc(50)}" height="${sc(40)}" rx="3" fill="#0f172a" stroke="#64748b" stroke-width="0.9"/>`
  );
  parts.push(
    `<rect x="${ex(1895)}" y="${ez(860)}" width="${sc(50)}" height="${sc(40)}" rx="3" fill="#0f172a" stroke="#64748b" stroke-width="0.9"/>`
  );
  // 2 carbon bottle cages
  parts.push(
    `<rect x="${ex(1775)}" y="${ez(1335)}" width="${sc(32)}" height="${sc(90)}" rx="3" fill="#0f172a" stroke="#475569" stroke-width="0.9"/>`
  );
  parts.push(
    `<rect x="${ex(1835)}" y="${ez(1115)}" width="${sc(32)}" height="${sc(90)}" rx="3" fill="#0f172a" stroke="#475569" stroke-width="0.9"/>`
  );
  // Seatpost + stealth racing saddle
  tubeSvg(2080, 950, 2200, 916, 12, '#111317');
  parts.push(
    `<rect x="${ex(2245)}" y="${ez(1025)}" width="${sc(52)}" height="${sc(210)}" rx="8" fill="#111317" stroke="#334155" stroke-width="1"/>`
  );
  // MOST Talon Ultra integrated aero stem + drop handlebar + brake hood
  tubeSvg(1965, 1485, 2025, 1572, 14, '#111317');
  tubeSvg(2025, 1572, 2025, 1652, 11, '#111317');
  tubeSvg(2025, 1652, 1905, 1638, 11, '#1c1f26');
  tubeSvg(1905, 1638, 1905, 1550, 11, '#1c1f26');
  parts.push(
    `<rect x="${ex(2075)}" y="${ez(1685)}" width="${sc(50)}" height="${sc(50)}" rx="5" fill="#111317" stroke="#475569" stroke-width="0.9"/>`
  );
  // Crankset + crank arms + pedals + rear derailleur
  parts.push(`<circle cx="${ex(1610)}" cy="${ez(1085)}" r="${sc(98)}" fill="#111317" stroke="#475569" stroke-width="1.2"/>`);
  parts.push(`<circle cx="${ex(1610)}" cy="${ez(1085)}" r="${sc(56)}" fill="none" stroke="#334155" stroke-width="1"/>`);
  tubeSvg(1610, 1085, 1480, 1190, 8, '#101216');
  tubeSvg(1610, 1085, 1740, 980, 8, '#101216');
  parts.push(`<rect x="${ex(1495)}" y="${ez(1205)}" width="${sc(32)}" height="${sc(30)}" rx="2" fill="#0f172a"/>`);
  parts.push(`<rect x="${ex(1755)}" y="${ez(995)}" width="${sc(32)}" height="${sc(30)}" rx="2" fill="#0f172a"/>`);
  parts.push(`<rect x="${ex(1625)}" y="${ez(680)}" width="${sc(60)}" height="${sc(40)}" rx="3" fill="#101216"/>`);

  // -------------------------------------------------------------------------
  // 3c. 40 cm Vertical Walnut Wheel-Cover Panel (Y: 1325..1725, Z: 160..2070)
  // -------------------------------------------------------------------------
  parts.push(
    `<rect x="${ex(1725)}" y="${ez(2070)}" width="${sc(400)}" height="${sc(1910)}" fill="url(#walnutGrad)" stroke="#2d1f16" stroke-width="1.4"/>`
  );
  // Exposed 6 mm espresso south edge trim (Y: 1719..1725)
  parts.push(
    `<rect x="${ex(1725)}" y="${ez(2070)}" width="${sc(6)}" height="${sc(1910)}" fill="#2b1d14"/>`
  );
  // Subtle wood grain vertical hairlines
  for (const gy of [1395, 1465, 1535, 1605, 1675]) {
    parts.push(
      `<line x1="${ex(gy)}" y1="${ez(2070)}" x2="${ex(gy)}" y2="${ez(160)}" stroke="#3b2619" stroke-width="0.7" stroke-opacity="0.45"/>`
    );
  }
  // Dashed X-ray overlay showing concealed wheel halves behind the 40 cm cover
  parts.push(`<clipPath id="coverClip"><rect x="${ex(1725)}" y="${ez(2070)}" width="${sc(400)}" height="${sc(1910)}"/></clipPath>`);
  parts.push(`<g clip-path="url(#coverClip)">`);
  drawWheel(1680, 680, true);
  drawWheel(1680, 1670, true);
  // Wheel axle center dashed line (Y=1680)
  parts.push(
    `<line x1="${ex(1680)}" y1="${ez(2070)}" x2="${ex(1680)}" y2="${ez(183)}" stroke="#fde68a" stroke-width="1.1" stroke-dasharray="6 4" stroke-opacity="0.8"/>`
  );
  parts.push(`</g>`);

  // Cover panel callouts
  parts.push(
    `<text x="${ex(1525)}" y="${ez(1205)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="800" fill="#fef3c7" text-anchor="middle">400 mm 胡桃木</text>`
  );
  parts.push(
    `<text x="${ex(1525)}" y="${ez(1152)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="700" fill="#fde68a" text-anchor="middle">車輪木飾蓋板</text>`
  );
  parts.push(
    `<text x="${ex(1525)}" y="${ez(1098)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="600" fill="#f5e6d3" text-anchor="middle">（遮蓋車軸 +45 mm）</text>`
  );

  // Bike Zone internal clearance callouts (+72 mm top, +169 mm bottom)
  parts.push(
    `<line x1="${ex(1950)}" y1="${ez(1998)}" x2="${ex(1780)}" y2="${ez(1998)}" stroke="#0369a1" stroke-width="0.9" stroke-dasharray="3 2"/>`
  );
  parts.push(
    `<text x="${ex(2090)}" y="${ez(2022)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.2" font-weight="800" fill="#0369a1" text-anchor="middle">頂部淨空 +72 mm</text>`
  );
  parts.push(
    `<line x1="${ex(1950)}" y1="${ez(352)}" x2="${ex(1780)}" y2="${ez(352)}" stroke="#0369a1" stroke-width="0.9" stroke-dasharray="3 2"/>`
  );
  parts.push(
    `<text x="${ex(2090)}" y="${ez(268)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.2" font-weight="800" fill="#0369a1" text-anchor="middle">底部淨空 +169 mm</text>`
  );
  parts.push(
    `<text x="${ex(2125)}" y="${ez(1320)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="800" fill="#1e293b" text-anchor="middle">PINARELLO</text>`
  );
  parts.push(
    `<text x="${ex(2125)}" y="${ez(1265)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="700" fill="#334155" text-anchor="middle">DOGMA F12</text>`
  );
  parts.push(
    `<text x="${ex(2125)}" y="${ez(1215)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="600" fill="#475569" text-anchor="middle">RIM BRAKE · BoB</text>`
  );
  parts.push(
    `<text x="${ex(2125)}" y="${ez(1168)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.8" font-weight="600" fill="#64748b" text-anchor="middle">墊高 +160 mm</text>`
  );

  // -------------------------------------------------------------------------
  // 4. Unified Vertical Divider Panel (Y: 1310..1325, Z: 0..2070)
  // -------------------------------------------------------------------------
  parts.push(
    `<rect x="${ex(1325)}" y="${ez(2070)}" width="${sc(15)}" height="${sc(2070)}" fill="#eae4d8" stroke="#78716c" stroke-width="0.9"/>`
  );

  // -------------------------------------------------------------------------
  // 5. Display Cabinet / Coffee-Bar Sideboard (Y: 255..1310, Z: 0..2070)
  // -------------------------------------------------------------------------
  // Base Plinth (Z: 0..36)
  parts.push(
    `<rect x="${ex(1310)}" y="${ez(36)}" width="${sc(1055)}" height="${sc(36)}" fill="#3a281c" stroke="#231810" stroke-width="1"/>`
  );
  if (isPlanC) {
    // Lower Carcass Background (shadow gaps, Z: 36..922)
    parts.push(
      `<rect x="${ex(1310)}" y="${ez(922)}" width="${sc(1055)}" height="${sc(886)}" fill="#1e1e1e"/>`
    );
    // 2 Equal Tall Handleless 底部對開高門 (Z: 40..734, total zone Z: 0..750)
    for (const [dy1, dy2, lbl] of [
      [789, 1304, '高身門（左）'],
      [262, 777, '高身門（右）'],
    ] as const) {
      parts.push(
        `<rect x="${ex(dy2)}" y="${ez(734)}" width="${sc(dy2 - dy1)}" height="${sc(694)}" fill="#eae4d8" stroke="#9a9184" stroke-width="1"/>`
      );
      parts.push(
        `<text x="${ex((dy1 + dy2) / 2)}" y="${ez(405)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.2" font-weight="800" fill="#475569" text-anchor="middle">${lbl}</text>`
      );
      parts.push(
        `<text x="${ex((dy1 + dy2) / 2)}" y="${ez(355)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8" font-weight="600" fill="#78716c" text-anchor="middle">515 × 694</text>`
      );
    }
    // Row of 2 Drawers on top of 底部對開高門 (Z: 756..908, total row Z: 750..950 incl. 28mm counter)
    for (const [dy1, dy2, lbl] of [
      [789, 1304, '左抽屜（高200）'],
      [262, 777, '右抽屜（高200）'],
    ] as const) {
      parts.push(
        `<rect x="${ex(dy2)}" y="${ez(908)}" width="${sc(dy2 - dy1)}" height="${sc(152)}" fill="#eae4d8" stroke="#9a9184" stroke-width="1"/>`
      );
      parts.push(
        `<text x="${ex((dy1 + dy2) / 2)}" y="${ez(824)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.4" font-weight="700" fill="#475569" text-anchor="middle">${lbl}</text>`
      );
    }
    // Walnut Countertop (Z: 922..950, top at exact Z=950 mm)
    parts.push(
      `<rect x="${ex(1310)}" y="${ez(950)}" width="${sc(1055)}" height="${sc(28)}" fill="#5c3e2a" stroke="#2d1f16" stroke-width="1.2"/>`
    );

    // Open Walnut Coffee-Bar Niche (Z: 950..1500, clear 550 mm, cheeks D=440 mm)
    parts.push(
      `<rect x="${ex(1310)}" y="${ez(1500)}" width="${sc(1055)}" height="${sc(550)}" fill="url(#nicheGrad)" stroke="#2d1f16" stroke-width="1.3"/>`
    );
    parts.push(`<rect x="${ex(1310)}" y="${ez(1500)}" width="${sc(22)}" height="${sc(550)}" fill="#4c3222"/>`);
    parts.push(`<rect x="${ex(278)}" y="${ez(1500)}" width="${sc(23)}" height="${sc(550)}" fill="#4c3222"/>`);
    // Concealed warm top LED strip (Z: 1488..1500)
    parts.push(`<rect x="${ex(1286)}" y="${ez(1488)}" width="${sc(1006)}" height="${sc(185)}" fill="url(#ledGlowDown)"/>`);
    parts.push(`<rect x="${ex(1286)}" y="${ez(1500)}" width="${sc(1006)}" height="${sc(10)}" fill="#fef08a"/>`);

    // Centered Matte-Black Horizontal Track Power Rail (centered at Y=782 -> Y: 562..1002, Z: 1200..1255)
    parts.push(
      `<rect x="${ex(1002)}" y="${ez(1255)}" width="${sc(440)}" height="${sc(55)}" rx="3" fill="#181a1f" stroke="#475569" stroke-width="0.9"/>`
    );
    for (const py of [642, 782, 922]) {
      parts.push(`<circle cx="${ex(py)}" cy="${ez(1228)}" r="${sc(20)}" fill="#334155" stroke="#94a3b8" stroke-width="0.8"/>`);
    }
    parts.push(
      `<text x="${ex(782)}" y="${ez(1292)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.8" font-weight="700" fill="#fde68a" text-anchor="middle">置中軌道式插座</text>`
    );

    // Left (Y=1145): Sculptural Japandi Akari Lantern Table Lamp
    parts.push(
      `<rect x="${ex(1199)}" y="${ez(1015)}" width="${sc(108)}" height="${sc(65)}" rx="4" fill="#3a281c" stroke="#1f150e" stroke-width="1"/>`
    );
    parts.push(
      `<rect x="${ex(1176)}" y="${ez(1029)}" width="${sc(62)}" height="${sc(14)}" rx="2" fill="#d97706" fill-opacity="0.85"/>`
    );
    parts.push(
      `<ellipse cx="${ex(1145)}" cy="${ez(1145)}" rx="${sc(88)}" ry="${sc(116)}" fill="#f8f2e4" stroke="#78716c" stroke-width="1.1"/>`
    );
    for (const [rz, rxMm] of [
      [1095, 80],
      [1145, 88],
      [1195, 80],
    ] as const) {
      parts.push(
        `<line x1="${ex(1145 + rxMm)}" y1="${ez(rz)}" x2="${ex(1145 - rxMm)}" y2="${ez(rz)}" stroke="#78716c" stroke-width="0.9" stroke-opacity="0.7"/>`
      );
    }
    parts.push(
      `<rect x="${ex(1174)}" y="${ez(1270)}" width="${sc(58)}" height="${sc(16)}" rx="2" fill="#3a281c"/>`
    );
    parts.push(
      `<text x="${ex(1145)}" y="${ez(1312)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.6" font-weight="700" fill="#fde68a" text-anchor="middle">紙燈籠枱燈</text>`
    );

    // Center (Y: 635..930): Walnut Serving Tray + Pour-Over Coffee Set
    parts.push(
      `<rect x="${ex(930)}" y="${ez(976)}" width="${sc(295)}" height="${sc(26)}" rx="2" fill="#8b6240" stroke="#2d1f16" stroke-width="0.9"/>`
    );
    // Matte-black gooseneck kettle (Y=840)
    parts.push(
      `<polygon points="${ex(898)},${ez(964)} ${ex(782)},${ez(964)} ${ex(796)},${ez(1089)} ${ex(884)},${ez(1089)}" fill="#181a1f" stroke="#475569" stroke-width="0.9"/>`
    );
    parts.push(
      `<circle cx="${ex(840)}" cy="${ez(1098)}" r="${sc(11)}" fill="#5c3e2a"/>`
    );
    parts.push(
      `<polyline points="${ex(788)},${ez(985)} ${ex(745)},${ez(1068)} ${ex(738)},${ez(1092)}" fill="none" stroke="#181a1f" stroke-width="${sc(10)}" stroke-linecap="round"/>`
    );
    parts.push(
      `<polyline points="${ex(895)},${ez(1068)} ${ex(916)},${ez(1048)} ${ex(898)},${ez(998)}" fill="none" stroke="#181a1f" stroke-width="${sc(10)}" stroke-linecap="round"/>`
    );
    // Smoked-glass carafe (Y=715)
    parts.push(
      `<rect x="${ex(760)}" y="${ez(1008)}" width="${sc(90)}" height="${sc(44)}" rx="3" fill="#3a281c"/>`
    );
    parts.push(
      `<polygon points="${ex(762)},${ez(964)} ${ex(668)},${ez(964)} ${ex(679)},${ez(1072)} ${ex(751)},${ez(1072)}" fill="#475569" fill-opacity="0.48" stroke="#cbd5e1" stroke-width="0.9"/>`
    );
    // 2 stoneware cups (Y=665 & Y=760)
    parts.push(
      `<rect x="${ex(696)}" y="${ez(1024)}" width="${sc(52)}" height="${sc(60)}" rx="3" fill="#f5f0e6" stroke="#64748b" stroke-width="0.8"/>`
    );
    parts.push(
      `<text x="${ex(782)}" y="${ez(1134)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.4" font-weight="700" fill="#f5e6d3" text-anchor="middle">手沖咖啡套裝</text>`
    );

    // Right (Y: 325..565): Stacked Art Books + Ceramic Vase w/ Botanical Stems + Brass Catch-All Dish
    parts.push(`<rect x="${ex(525)}" y="${ez(978)}" width="${sc(195)}" height="${sc(28)}" rx="2" fill="#eae4d8" stroke="#64748b" stroke-width="0.8"/>`);
    parts.push(`<rect x="${ex(515)}" y="${ez(1002)}" width="${sc(175)}" height="${sc(24)}" rx="2" fill="#b45309" stroke="#78350f" stroke-width="0.8"/>`);
    parts.push(`<rect x="${ex(459)}" y="${ez(1147)}" width="${sc(88)}" height="${sc(145)}" rx="6" fill="#f5f0e6" stroke="#94a3b8" stroke-width="0.9"/>`);
    parts.push(`<rect x="${ex(437)}" y="${ez(1191)}" width="${sc(44)}" height="${sc(45)}" rx="3" fill="#f5f0e6" stroke="#94a3b8" stroke-width="0.9"/>`);
    for (const [ty, tz] of [
      [380, 1320],
      [428, 1335],
      [452, 1295],
    ] as const) {
      parts.push(`<line x1="${ex(415)}" y1="${ez(1185)}" x2="${ex(ty)}" y2="${ez(tz)}" stroke="#8b6240" stroke-width="1.8"/>`);
      parts.push(`<circle cx="${ex(ty)}" cy="${ez(tz)}" r="${sc(18)}" fill="#52796f"/>`);
    }
    parts.push(`<rect x="${ex(578)}" y="${ez(966)}" width="${sc(96)}" height="${sc(16)}" rx="4" fill="#3a281c" stroke="#eab308" stroke-width="1"/>`);
    parts.push(
      `<text x="${ex(435)}" y="${ez(1390)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.4" font-weight="700" fill="#fde68a" text-anchor="middle">花瓶及書籍</text>`
    );

    // Lower Dark-胡桃木中層櫃 Cabinet (Z: 1500..1750, H=250 mm, D=440 mm) — 1 Handleless Lift Door
    parts.push(`<rect x="${ex(1310)}" y="${ez(1750)}" width="${sc(1055)}" height="${sc(250)}" fill="#1e1e1e"/>`);
    parts.push(
      `<rect x="${ex(1304)}" y="${ez(1744)}" width="${sc(1044)}" height="${sc(232)}" fill="url(#walnutGrad)" stroke="#2d1f16" stroke-width="1"/>`
    );
    // Dashed lift-door swing indicator pointing to top hinge edge
    parts.push(
      `<polyline points="${ex(1304)},${ez(1512)} ${ex(782)},${ez(1744)} ${ex(260)},${ez(1512)}" fill="none" stroke="#fde68a" stroke-width="0.95" stroke-dasharray="6 5" stroke-opacity="0.65"/>`
    );
    parts.push(`<rect x="${ex(782) - 118}" y="${ez(1642) - 14}" width="236" height="42" rx="4" fill="#4c3222" fill-opacity="0.9"/>`);
    parts.push(
      `<text x="${ex(782)}" y="${ez(1642)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.6" font-weight="800" fill="#fef3c7" text-anchor="middle">1 扇胡桃木上翻門</text>`
    );
    parts.push(
      `<text x="${ex(782)}" y="${ez(1596)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="600" fill="#fde68a" text-anchor="middle">高 250 mm · 深 440 mm（內縮 60）</text>`
    );

    // Upper Dark-胡桃木中層櫃 Cabinets (Z: 1750..2070, H=320 mm, D=440 mm) — 2 Hinged Doors
    parts.push(`<rect x="${ex(1310)}" y="${ez(2070)}" width="${sc(1055)}" height="${sc(320)}" fill="#1e1e1e"/>`);
    for (const [by1, by2, side] of [
      [789, 1304, 'left'],
      [260, 777, 'right'],
    ] as const) {
      parts.push(
        `<rect x="${ex(by2)}" y="${ez(2064)}" width="${sc(by2 - by1)}" height="${sc(302)}" fill="url(#walnutGrad)" stroke="#2d1f16" stroke-width="1"/>`
      );
      if (side === 'left') {
        parts.push(
          `<polyline points="${ex(by1)},${ez(2064)} ${ex(by2)},${ez(1913)} ${ex(by1)},${ez(1762)}" fill="none" stroke="#fde68a" stroke-width="0.9" stroke-dasharray="5 5" stroke-opacity="0.6"/>`
        );
      } else {
        parts.push(
          `<polyline points="${ex(by2)},${ez(2064)} ${ex(by1)},${ez(1913)} ${ex(by2)},${ez(1762)}" fill="none" stroke="#fde68a" stroke-width="0.9" stroke-dasharray="5 5" stroke-opacity="0.6"/>`
        );
      }
    }
    parts.push(`<rect x="${ex(782) - 122}" y="${ez(1928) - 14}" width="244" height="42" rx="4" fill="#4c3222" fill-opacity="0.92"/>`);
    parts.push(
      `<text x="${ex(782)}" y="${ez(1928)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.6" font-weight="800" fill="#fef3c7" text-anchor="middle">2 扇胡桃木對開門</text>`
    );
    parts.push(
      `<text x="${ex(782)}" y="${ez(1882)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="600" fill="#fde68a" text-anchor="middle">高 320 mm · 深 440 mm（內縮 60）</text>`
    );
  } else {
  // Plan A Lower Carcass Background (shadow gaps)
  parts.push(
    `<rect x="${ex(1310)}" y="${ez(860)}" width="${sc(1055)}" height="${sc(824)}" fill="#1e1e1e"/>`
  );
  // Left Tall Handleless Cream Door (Y: 828..1304, Z: 40..842)
  parts.push(
    `<rect x="${ex(1304)}" y="${ez(842)}" width="${sc(476)}" height="${sc(802)}" fill="#eae4d8" stroke="#9a9184" stroke-width="1"/>`
  );
  parts.push(
    `<text x="${ex(1066)}" y="${ez(455)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="700" fill="#64748b" text-anchor="middle">高身櫃門</text>`
  );
  parts.push(
    `<text x="${ex(1066)}" y="${ez(405)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="600" fill="#78716c" text-anchor="middle">476 × 802</text>`
  );
  // Right 3-Tier Handleless Cream Drawers (Y: 262..816)
  const drawers: Array<[number, number, string]> = [
    [590, 842, 'DRAWER 1 (252)'],
    [314, 574, 'DRAWER 2 (260)'],
    [40, 298, 'DRAWER 3 (258)'],
  ];
  for (const [z1, z2, lbl] of drawers) {
    parts.push(
      `<rect x="${ex(816)}" y="${ez(z2)}" width="${sc(554)}" height="${sc(z2 - z1)}" fill="#eae4d8" stroke="#9a9184" stroke-width="1"/>`
    );
    parts.push(
      `<text x="${ex(539)}" y="${ez((z1 + z2) / 2 - 8)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.5" font-weight="700" fill="#64748b" text-anchor="middle">${lbl}</text>`
    );
  }
  // Walnut Countertop (Z: 860..892, 32 mm thick)
  parts.push(
    `<rect x="${ex(1310)}" y="${ez(892)}" width="${sc(1055)}" height="${sc(32)}" fill="#5c3e2a" stroke="#2d1f16" stroke-width="1.2"/>`
  );

  // Open Walnut Coffee-Bar Niche (Y: 255..1310, Z: 892..1620, clear 728 mm)
  parts.push(
    `<rect x="${ex(1310)}" y="${ez(1620)}" width="${sc(1055)}" height="${sc(728)}" fill="url(#nicheGrad)" stroke="#2d1f16" stroke-width="1.3"/>`
  );
  // Side walnut cheeks (Y: 1288..1310 and Y: 255..278)
  parts.push(
    `<rect x="${ex(1310)}" y="${ez(1620)}" width="${sc(22)}" height="${sc(728)}" fill="#4c3222"/>`
  );
  parts.push(
    `<rect x="${ex(278)}" y="${ez(1620)}" width="${sc(23)}" height="${sc(728)}" fill="#4c3222"/>`
  );
  // Concealed warm top LED strip (Z: 1608..1620)
  parts.push(
    `<rect x="${ex(1286)}" y="${ez(1608)}" width="${sc(1006)}" height="${sc(220)}" fill="url(#ledGlowDown)"/>`
  );
  parts.push(
    `<rect x="${ex(1286)}" y="${ez(1620)}" width="${sc(1006)}" height="${sc(10)}" fill="#fef08a"/>`
  );

  // Horizontal Matte-Black Track Power Rail (Y: 620..1040, Z: 1210..1265)
  parts.push(
    `<rect x="${ex(1040)}" y="${ez(1265)}" width="${sc(420)}" height="${sc(55)}" rx="3" fill="#181a1f" stroke="#475569" stroke-width="0.9"/>`
  );
  for (const py of [690, 830, 970]) {
    parts.push(
      `<circle cx="${ex(py)}" cy="${ez(1238)}" r="${sc(20)}" fill="#334155" stroke="#94a3b8" stroke-width="0.8"/>`
    );
  }
  parts.push(
    `<text x="${ex(830)}" y="${ez(1308)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8" font-weight="700" fill="#fde68a" text-anchor="middle">軌道插座</text>`
  );

  // Metallic Mushroom Table Lamp (Y: 1120, Z: 892..1070)
  parts.push(
    `<rect x="${ex(1140)}" y="${ez(1030)}" width="${sc(40)}" height="${sc(138)}" rx="3" fill="#cbd5e1" stroke="#475569" stroke-width="0.9"/>`
  );
  parts.push(
    `<path d="M ${ex(1208)} ${ez(1026)} A ${sc(88)} ${sc(88)} 0 0 1 ${ex(1032)} ${ez(1026)} Z" fill="#e2e8f0" stroke="#475569" stroke-width="1"/>`
  );
  parts.push(
    `<text x="${ex(1120)}" y="${ez(1148)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.6" font-weight="600" fill="#f5e6d3" text-anchor="middle">枱燈</text>`
  );

  // Wall-Mounted Matte-Black Hot-Water Dispenser (Y: 360..490, Z: 1030..1285) + Drip Tray + Mug
  parts.push(
    `<rect x="${ex(490)}" y="${ez(1285)}" width="${sc(130)}" height="${sc(255)}" rx="4" fill="#181a1f" stroke="#475569" stroke-width="1"/>`
  );
  parts.push(
    `<rect x="${ex(474)}" y="${ez(1265)}" width="${sc(98)}" height="${sc(50)}" rx="2" fill="#38bdf8" fill-opacity="0.75"/>`
  );
  parts.push(
    `<rect x="${ex(480)}" y="${ez(1030)}" width="${sc(110)}" height="${sc(12)}" fill="#475569"/>`
  );
  parts.push(
    `<rect x="${ex(460)}" y="${ez(1125)}" width="${sc(70)}" height="${sc(95)}" rx="4" fill="#f5f0e6" stroke="#94a3b8" stroke-width="0.9"/>`
  );
  parts.push(
    `<text x="${ex(425)}" y="${ez(1322)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.6" font-weight="700" fill="#fde68a" text-anchor="middle">飲水機</text>`
  );

  // Continuous Horizontal Dark-胡桃木中層櫃 Cabinet (Z: 1620..2070, 450 mm)
  parts.push(
    `<rect x="${ex(1310)}" y="${ez(2070)}" width="${sc(1055)}" height="${sc(450)}" fill="#1e1e1e"/>`
  );
  for (const [by1, by2] of [
    [960, 1304],
    [610, 954],
    [260, 604],
  ] as const) {
    parts.push(
      `<rect x="${ex(by2)}" y="${ez(2064)}" width="${sc(by2 - by1)}" height="${sc(432)}" fill="url(#walnutGrad)" stroke="#2d1f16" stroke-width="1"/>`
    );
  }
  // Subtle backing pill behind centered cabinet title so vertical door seam doesn't cross the letters
  parts.push(
    `<rect x="${ex(782) - 118}" y="${ez(1868) - 16}" width="236" height="46" rx="5" fill="#4c3222" fill-opacity="0.92"/>`
  );
  parts.push(
    `<text x="${ex(782)}" y="${ez(1868)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.2" font-weight="800" fill="#fef3c7" text-anchor="middle">深胡桃木中層條帶櫃</text>`
  );
  parts.push(
    `<text x="${ex(782)}" y="${ez(1816)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.6" font-weight="600" fill="#fde68a" text-anchor="middle">3 扇無手抽上翻／對開門 · 高 450 mm</text>`
  );
  } // end Plan C vs Plan A sideboard

  // -------------------------------------------------------------------------
  // 6. Connected Full-Run 頂部儲物吊櫃 Cabinet (Y: 255..2420, Z: 2070..2550)
  // -------------------------------------------------------------------------
  // Carcass shadow gap backing
  parts.push(
    `<rect x="${ex(2420)}" y="${ez(2550)}" width="${sc(2165)}" height="${sc(480)}" fill="#334155"/>`
  );
  // Rounded South-East End (Y: 2340..2420, R=80 mm shaded gradient)
  parts.push(
    `<rect x="${ex(2420)}" y="${ez(2550)}" width="${sc(80)}" height="${sc(480)}" fill="url(#roundedEndGrad)" stroke="#78716c" stroke-width="1.2"/>`
  );
  // 4 Handleless Matte-Cream Overhead Doors
  const ohDoors: Array<[number, number, string]> = [
    [1841, 2336, '單車吊櫃（左）'],
    [1341, 1835, '單車吊櫃（右）'],
    [801, 1335, '飾櫃吊櫃（左）'],
    [259, 795, '飾櫃吊櫃（右）'],
  ];
  for (const [dy1, dy2, lbl] of ohDoors) {
    parts.push(
      `<rect x="${ex(dy2)}" y="${ez(2544)}" width="${sc(dy2 - dy1)}" height="${sc(468)}" fill="#eae4d8" stroke="#9a9184" stroke-width="1"/>`
    );
    parts.push(
      `<text x="${ex((dy1 + dy2) / 2)}" y="${ez(2486)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.5" font-weight="700" fill="#64748b" text-anchor="middle">${lbl}</text>`
    );
  }

  // Subtle dashed X-ray interior shelves/divider inside Bike Overhead Half (Y: 1336..2340)
  parts.push(
    `<line x1="${ex(2340)}" y1="${ez(2314)}" x2="${ex(1846)}" y2="${ez(2314)}" stroke="#0369a1" stroke-width="1.2" stroke-dasharray="5 4" stroke-opacity="0.75"/>`
  );
  parts.push(
    `<line x1="${ex(1838)}" y1="${ez(2532)}" x2="${ex(1838)}" y2="${ez(2090)}" stroke="#0369a1" stroke-width="1.2" stroke-dasharray="5 4" stroke-opacity="0.75"/>`
  );
  parts.push(
    `<line x1="${ex(1830)}" y1="${ez(2314)}" x2="${ex(1336)}" y2="${ez(2314)}" stroke="#0369a1" stroke-width="1.2" stroke-dasharray="5 4" stroke-opacity="0.75"/>`
  );
  parts.push(
    `<text x="${ex(2088)}" y="${ez(2225)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="700" fill="#0369a1" text-anchor="middle">後備輪胎</text>`
  );
  parts.push(
    `<text x="${ex(2088)}" y="${ez(2175)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.6" font-weight="600" fill="#0369a1" text-anchor="middle">及工具</text>`
  );
  parts.push(
    `<text x="${ex(1588)}" y="${ez(2385)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="700" fill="#0369a1" text-anchor="middle">頭盔及裝備</text>`
  );
  parts.push(
    `<text x="${ex(1588)}" y="${ez(2225)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="700" fill="#0369a1" text-anchor="middle">單車鞋及配件</text>`
  );
  parts.push(
    `<rect x="${ex(798) - 108}" y="${ez(2295) - 14}" width="216" height="42" rx="4" fill="#eae4d8" fill-opacity="0.94"/>`
  );
  parts.push(
    `<text x="${ex(798)}" y="${ez(2295)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="800" fill="#475569" text-anchor="middle">相連頂部儲物吊櫃</text>`
  );
  parts.push(
    `<text x="${ex(798)}" y="${ez(2245)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8" font-weight="600" fill="#64748b" text-anchor="middle">貫通設計 · 高 480 mm</text>`
  );

  // R80 callout on Rounded SE End
  parts.push(
    `<text x="${ex(2380)}" y="${ez(2305)}" transform="rotate(-90 ${ex(2380)} ${ez(2305)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="800" fill="#57534e" text-anchor="middle">R80 圓角</text>`
  );

  // -------------------------------------------------------------------------
  // 7. Architectural Datum Triangles (FFL ±0, CL +2,550)
  // -------------------------------------------------------------------------
  parts.push(`<polygon points="${ex(2850) - 22},${ez(0)} ${ex(2850) - 29},${ez(0) + 12} ${ex(2850) - 15},${ez(0) + 12}" fill="#0f172a"/>`);
  parts.push(
    `<text x="${ex(2850) - 22}" y="${ez(0) + 42}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10" font-weight="800" fill="#0f172a" text-anchor="middle">地台面 ±0</text>`
  );
  parts.push(`<polygon points="${ex(2850) - 22},${ez(2550)} ${ex(2850) - 29},${ez(2550) - 12} ${ex(2850) - 15},${ez(2550) - 12}" fill="#0f172a"/>`);
  parts.push(
    `<text x="${ex(2850) - 22}" y="${ez(2550) - 30}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10" font-weight="800" fill="#0f172a" text-anchor="middle">CL +2,550</text>`
  );

  // -------------------------------------------------------------------------
  // 8. Multi-Tier Red Dimension Chains (#b91c1c)
  // -------------------------------------------------------------------------
  // LEFT Vertical Chain — Bike Column
  const dimLX1 = 212;
  const dimLX2 = 148;
  for (const zv of [0, 160, 2070, 2550]) {
    drawExtH(parts, ez(zv), dimLX2 - 10, ex(2850) - 20);
  }
  drawVDim(parts, 0, 160, dimLX1, '160', 'left', '#b91c1c', 10.5);
  drawVDim(parts, 160, 2070, dimLX1, '1,910*', 'left', '#b91c1c', 11);
  drawVDim(parts, 2070, 2550, dimLX1, '480', 'left', '#b91c1c', 10.5);
  drawVDim(parts, 0, 2550, dimLX2, '2,550', 'left', '#991b1b', 12);

  // Small leader note explaining 1,910* = 18 deck + 1,892 clear bike bay (placed cleanly below floor datum)
  parts.push(
    `<text x="148" y="${ez(0) + 42}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.6" font-weight="600" fill="#64748b" text-anchor="middle">*18mm 底板 ＋ 1,892 淨高</text>`
  );

  // RIGHT Vertical Chain — Display Sideboard Column
  const dimRX1 = ex(0) + 34;
  const dimRX2 = ex(0) + 102;
  if (isPlanC) {
    for (const zv of [0, 750, 950, 1500, 1750, 2070, 2550]) {
      drawExtH(parts, ez(zv), ex(0) + 6, dimRX2 + 10);
    }
    drawVDim(parts, 0, 750, dimRX1, '750', 'right', '#b91c1c', 10.5);
    drawVDim(parts, 750, 950, dimRX1, '200', 'right', '#b91c1c', 10.5);
    drawVDim(parts, 950, 1500, dimRX1, '550', 'right', '#b91c1c', 10.5);
    drawVDim(parts, 1500, 1750, dimRX1, '250', 'right', '#b91c1c', 10.5);
    drawVDim(parts, 1750, 2070, dimRX1, '320', 'right', '#b91c1c', 10.5);
    drawVDim(parts, 2070, 2550, dimRX1, '480', 'right', '#b91c1c', 10.5);
    drawVDim(parts, 0, 2550, dimRX2, '2,550', 'right', '#991b1b', 12);
  } else {
    for (const zv of [0, 892, 1620, 2070, 2550]) {
      drawExtH(parts, ez(zv), ex(0) + 6, dimRX2 + 10);
    }
    drawVDim(parts, 0, 892, dimRX1, '892', 'right', '#b91c1c', 10.5);
    drawVDim(parts, 892, 1620, dimRX1, '728', 'right', '#b91c1c', 10.5);
    drawVDim(parts, 1620, 2070, dimRX1, '450', 'right', '#b91c1c', 10.5);
    drawVDim(parts, 2070, 2550, dimRX1, '480', 'right', '#b91c1c', 10.5);
    drawVDim(parts, 0, 2550, dimRX2, '2,550', 'right', '#991b1b', 12);
    // Subtle breakdown note for lower sideboard 892 = 36 + 824 + 32
    parts.push(
      `<text x="${dimRX1 + 8}" y="${ez(400) + 22}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.8" font-weight="600" fill="#64748b">(36+824+32)</text>`
    );
  }

  // TOP Horizontal Chain — Overhead Doors & Total Run
  const dimTY1 = ez(2550) - 56;
  const dimTY2 = ez(2550) - 102;
  for (const yv of [2420, 2340, 1841, 1341, 801, 255]) {
    drawExtV(parts, ex(yv), dimTY2 - 8, ez(2550) - 24);
  }
  drawHDim(parts, 2420, 2340, dimTY1, '80', '#b91c1c', 9.5);
  drawHDim(parts, 2340, 1841, dimTY1, '499', '#b91c1c', 10.5);
  drawHDim(parts, 1841, 1341, dimTY1, '500', '#b91c1c', 10.5);
  drawHDim(parts, 1341, 801, dimTY1, '540', '#b91c1c', 10.5);
  drawHDim(parts, 801, 255, dimTY1, '546', '#b91c1c', 10.5);
  drawHDim(parts, 2420, 255, dimTY2, '2,165 mm（相連總闊度）', '#991b1b', 11.5);

  // BOTTOM Horizontal Chain — Bike Bay, Cover, Divider & Display Sideboard
  const dimBY1 = ez(0) + 60;
  const dimBY2 = ez(0) + 108;
  const dimBY3 = ez(0) + 156;
  const dispSplitY = isPlanC ? 783 : 822;
  for (const yv of [2420, 1725, 1325, 1310, dispSplitY, 255]) {
    drawExtV(parts, ex(yv), ez(0) + 26, dimBY3 + 8);
  }
  drawHDim(parts, 2420, 1725, dimBY1, '695（開放）', '#b91c1c', 10);
  drawHDim(parts, 1725, 1325, dimBY1, '400 蓋板', '#b91c1c', 10);
  if (isPlanC) {
    drawHDim(parts, 1310, 783, dimBY1, '527（左門／抽屜）', '#b91c1c', 9.2);
    drawHDim(parts, 783, 255, dimBY1, '528（右門／抽屜）', '#b91c1c', 9.2);
  } else {
    drawHDim(parts, 1310, 822, dimBY1, '488（高門）', '#b91c1c', 10);
    drawHDim(parts, 822, 255, dimBY1, '567（抽屜）', '#b91c1c', 10);
  }
  drawHDim(parts, 2420, 1325, dimBY2, '1,095 mm（單車掛牆區）', '#0369a1', 11);
  drawHDim(parts, 1310, 255, dimBY2, '1,055 mm（玄關飾櫃區）', '#5a3e2a', 11);
  drawHDim(parts, 2420, 255, dimBY3, '2,165 mm（含 15 mm 分隔板）', '#991b1b', 11.5);

  // Tiny divider indicator
  parts.push(
    `<text x="${ex(1317.5)}" y="${ez(0) + 46}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8" font-weight="800" fill="#475569" text-anchor="middle">15</text>`
  );

  // Section Subtitle at Bottom of Drawing Viewport
  parts.push(
    `<text x="914" y="1768" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#0f172a" text-anchor="middle" letter-spacing="0.8">立面圖 A — 西牆（${planTitle} · 飾櫃及公路單車掛牆區）· 列印比例 1 : 20</text>`
  );
  parts.push(
    `<text x="914" y="1792" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="500" fill="#64748b" text-anchor="middle">${
      isPlanC
        ? '方案 C 飾櫃深度：底座／抽屜／頂吊櫃 500 mm · 胡桃木中層櫃 440 mm（內縮 60 mm）· 虛線表示隱藏車輪、層板及門扇開向'
        : '方案 A 飾櫃深度：500 mm（X: 255–755 mm）· 藍／琥珀虛線表示隱藏單車車輪及櫃內層板'
    }</text>`
  );

  // -------------------------------------------------------------------------
  // 9. Right-Side Info, Key Plan & Vertical Space Utilization Schedule
  // -------------------------------------------------------------------------
  const panelX = 1796;
  const panelW = 532;

  // Card 1: Key Plan Inset
  parts.push(
    `<rect x="${panelX}" y="150" width="${panelW}" height="248" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadow)"/>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="182" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">位置示意圖 · 視線方向</text>`
  );
  parts.push(`<line x1="${panelX + 22}" y1="194" x2="${panelX + panelW - 22}" y2="194" stroke="#e2e8f0" stroke-width="1"/>`);
  // Simplified Flat 15 schematic
  const kx = panelX + 34;
  const ky = 212;
  const ks = 0.025;
  parts.push(
    `<rect x="${kx}" y="${ky}" width="${(6600 * ks).toFixed(1)}" height="${(4525 * ks).toFixed(1)}" fill="#f8fafc" stroke="#475569" stroke-width="1.6"/>`
  );
  parts.push(
    `<rect x="${kx}" y="${(ky + 4525 * ks).toFixed(1)}" width="${(2100 * ks).toFixed(1)}" height="${(2000 * ks).toFixed(1)}" fill="#f1f5f9" stroke="#64748b" stroke-width="1.2"/>`
  );
  // Highlighted Display + Bike Wall (X: 255..755, Y: 255..2420)
  parts.push(
    `<rect x="${(kx + 255 * ks).toFixed(1)}" y="${(ky + 255 * ks).toFixed(1)}" width="${(500 * ks).toFixed(1)}" height="${(2165 * ks).toFixed(1)}" fill="#f59e0b" fill-opacity="0.85" stroke="#92400e" stroke-width="1.2"/>`
  );
  // Bold VIEW arrow pointing West (-X)
  const arrY = ky + 1340 * ks;
  parts.push(
    `<line x1="${(kx + 1850 * ks).toFixed(1)}" y1="${arrY.toFixed(1)}" x2="${(kx + 920 * ks).toFixed(1)}" y2="${arrY.toFixed(1)}" stroke="#b91c1c" stroke-width="2.4"/>`
  );
  parts.push(
    `<polygon points="${(kx + 840 * ks).toFixed(1)},${arrY.toFixed(1)} ${(kx + 1060 * ks).toFixed(1)},${(arrY - 6).toFixed(1)} ${(kx + 1060 * ks).toFixed(1)},${(arrY + 6).toFixed(1)}" fill="#b91c1c"/>`
  );
  parts.push(
    `<text x="${(kx + 2050 * ks).toFixed(1)}" y="${(arrY + 4).toFixed(1)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="800" fill="#b91c1c">視角</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="242" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="12.5" font-weight="700" fill="#0f172a">西牆 · 玄關及飯廳</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="266" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="500" fill="#475569">向西（−X）望向琥珀色標示之</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="284" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="500" fill="#475569">飾櫃及單車掛牆組合</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="302" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="500" fill="#475569">（X: 255–755 mm · 深 500 mm）。</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="332" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#92400e">左方 ＝ 南面（大門方向）</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="350" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#92400e">右方 ＝ 北面（結構牆）</text>`
  );

  // Card 2: Vertical Space Utilization Schedule
  parts.push(
    `<rect x="${panelX}" y="418" width="${panelW}" height="528" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadow)"/>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="452" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">垂直空間分配（Z: 0–2,550 mm）</text>`
  );
  parts.push(`<line x1="${panelX + 22}" y1="464" x2="${panelX + panelW - 22}" y2="464" stroke="#e2e8f0" stroke-width="1"/>`);

  // Column A: Bike Bay
  parts.push(
    `<text x="${panelX + 22}" y="492" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11.5" font-weight="800" fill="#0369a1">單車掛牆區 · 闊 1,095 × 深 500 mm</text>`
  );
  const bikeRows: Array<[string, string, string, string]> = [
    ['頂部儲物吊櫃', '2,070–2,550', '480 mm', '18.8%'],
    ['單車掛牆淨空區', '183–2,070', '1,887 mm', '74.0%'],
    ['底板及防滑膠墊', '160–183', '23 mm', '0.9%'],
    ['開放式拖鞋儲物位', '0–160', '160 mm', '6.3%'],
  ];
  let ry = 516;
  for (const [name, span, hTxt, pct] of bikeRows) {
    parts.push(`<rect x="${panelX + 22}" y="${ry - 14}" width="${panelW - 44}" height="32" rx="4" fill="#f8fafc"/>`);
    parts.push(`<text x="${panelX + 32}" y="${ry + 6}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="700" fill="#1e293b">${name}</text>`);
    parts.push(`<text x="${panelX + 258}" y="${ry + 6}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.2" font-weight="600" fill="#64748b">${span}</text>`);
    parts.push(`<text x="${panelX + 412}" y="${ry + 6}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="800" fill="#0f172a" text-anchor="end">${hTxt}</text>`);
    parts.push(`<text x="${panelX + 496}" y="${ry + 6}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="800" fill="#0369a1" text-anchor="end">${pct}</text>`);
    ry += 38;
  }

  parts.push(`<line x1="${panelX + 22}" y1="${ry + 4}" x2="${panelX + panelW - 22}" y2="${ry + 4}" stroke="#e2e8f0" stroke-width="1"/>`);
  ry += 30;
  parts.push(
    `<text x="${panelX + 22}" y="${ry}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11.5" font-weight="800" fill="#5a3e2a">玄關飾櫃區 · 闊 1,055 × 深 ${isPlanC ? '500/440' : '500'} mm</text>`
  );
  ry += 24;
  const dispRows: Array<[string, string, string, string]> = isPlanC
    ? [
        ['頂部儲物吊櫃（深500）', '2,070–2,550', '480 mm', '18.8%'],
        ['胡桃木對開門（深440）', '1,750–2,070', '320 mm', '12.5%'],
        ['胡桃木上翻門（深440）', '1,500–1,750', '250 mm', '9.8%'],
        ['咖啡角開放區', '950–1,500', '550 mm', '21.6%'],
        ['雙抽屜層連檯面', '750–950', '200 mm', '7.8%'],
        ['對開高身門連腳踢板', '0–750', '750 mm', '29.4%'],
      ]
    : [
        ['頂部儲物吊櫃', '2,070–2,550', '480 mm', '18.8%'],
        ['深胡桃木中層條帶櫃', '1,620–2,070', '450 mm', '17.6%'],
        ['咖啡角開放區', '892–1,620', '728 mm', '28.5%'],
        ['胡桃木檯面', '860–892', '32 mm', '1.3%'],
        ['下部掩門／抽屜', '36–860', '824 mm', '32.3%'],
        ['深啡色腳踢板', '0–36', '36 mm', '1.4%'],
      ];
  for (const [name, span, hTxt, pct] of dispRows) {
    parts.push(`<rect x="${panelX + 22}" y="${ry - 14}" width="${panelW - 44}" height="32" rx="4" fill="#faf7f2"/>`);
    parts.push(`<text x="${panelX + 32}" y="${ry + 6}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="700" fill="#1e293b">${name}</text>`);
    parts.push(`<text x="${panelX + 258}" y="${ry + 6}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.2" font-weight="600" fill="#64748b">${span}</text>`);
    parts.push(`<text x="${panelX + 412}" y="${ry + 6}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="800" fill="#0f172a" text-anchor="end">${hTxt}</text>`);
    parts.push(`<text x="${panelX + 496}" y="${ry + 6}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="800" fill="#92400e" text-anchor="end">${pct}</text>`);
    ry += 38;
  }

  // Card 3: Fit & Clearance Verification
  parts.push(
    `<rect x="${panelX}" y="966" width="${panelW}" height="248" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadow)"/>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1000" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">尺寸及淨空核對</text>`
  );
  parts.push(`<line x1="${panelX + 22}" y1="1012" x2="${panelX + panelW - 22}" y2="1012" stroke="#e2e8f0" stroke-width="1"/>`);
  const checks: Array<[string, string]> = [
    ['前胎頂 → 吊櫃底板', '淨空 72 mm（1,998 vs 2,070）'],
    ['後胎底 → 底板膠墊', '淨空 169 mm（352 vs 183）'],
    ['40cm 蓋板遮擋車軸', '超出車軸 +45 mm（1,725 vs 1,680）'],
    ['單車取放淨闊度', '695 mm（Y 1,725–2,420）'],
    ['底部拖鞋儲物位', isPlanC ? '淨高 160 mm · 東南圓角 R80' : '淨高 160 mm · 連燈帶照明'],
    ['頂部外露東南轉角', 'R = 80 mm 米白弧形圓角'],
  ];
  let cy = 1042;
  for (const [k, v] of checks) {
    parts.push(`<text x="${panelX + 22}" y="${cy}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="700" fill="#334155">${k}</text>`);
    parts.push(`<text x="${panelX + panelW - 22}" y="${cy}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="800" fill="#059669" text-anchor="end">${v}</text>`);
    cy += 28;
  }

  // Card 4: Material Legend & Graphic Scale
  parts.push(
    `<rect x="${panelX}" y="1234" width="${panelW}" height="316" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadow)"/>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1268" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">飾面圖例及比例尺</text>`
  );
  parts.push(`<line x1="${panelX + 22}" y1="1280" x2="${panelX + panelW - 22}" y2="1280" stroke="#e2e8f0" stroke-width="1"/>`);

  const mats: Array<[string, string, string]> = [
    ['#eae4d8', '#9a9184', '啞面米白色飾面板（掩門／吊櫃）'],
    ['#5a3c28', '#2d1f16', '深胡桃木飾面（中層櫃／開放區／蓋板）'],
    ['#0f172a', '#0f172a', '結構主力牆／暗槽陰影縫'],
    ['#fef08a', '#ca8a04', '3000K 暗藏線性 LED 燈帶'],
    ['#181a1f', '#334155', 'Pinarello Dogma F12 公路單車（全黑）'],
  ];
  let my = 1312;
  for (const [fill, stroke, label] of mats) {
    parts.push(`<rect x="${panelX + 22}" y="${my - 12}" width="26" height="16" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1.1"/>`);
    parts.push(`<text x="${panelX + 60}" y="${my}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="600" fill="#334155">${label}</text>`);
    my += 30;
  }

  // Graphic Scale Bar (1:20 @ PRINT)
  const scaleX = panelX + 22;
  const scaleY = 1482;
  parts.push(
    `<text x="${scaleX}" y="${scaleY - 12}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="800" fill="#0f172a">比例尺（列印比例 1 : 20）</text>`
  );
  parts.push(`<rect x="${scaleX}" y="${scaleY}" width="${sc(250)}" height="12" fill="#0f172a"/>`);
  parts.push(`<rect x="${scaleX + sc(250)}" y="${scaleY}" width="${sc(250)}" height="12" fill="#f8fafc" stroke="#0f172a" stroke-width="1"/>`);
  parts.push(`<rect x="${scaleX + sc(500)}" y="${scaleY}" width="${sc(500)}" height="12" fill="#0f172a"/>`);
  parts.push(`<text x="${scaleX}" y="${scaleY + 28}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">0</text>`);
  parts.push(`<text x="${scaleX + sc(500)}" y="${scaleY + 28}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">0.5 m</text>`);
  parts.push(`<text x="${scaleX + sc(1000)}" y="${scaleY + 28}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">1.0 m</text>`);

  // Card 5: Design Notes Callout
  parts.push(
    `<rect x="${panelX}" y="1570" width="${panelW}" height="152" rx="10" fill="#fffbeb" stroke="#fcd34d" stroke-width="1.4"/>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1604" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="12" font-weight="800" fill="#92400e">垂直設計重點</text>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1632" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="500" fill="#78350f">• 單車墊高 160 mm，底部預留日常室內拖鞋擺放空間，</text>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1654" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="500" fill="#78350f">  同時於頂部吊櫃下保留 72 mm 安全淨空。</text>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1678" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="500" fill="#78350f">• 400 mm 胡桃木蓋板可於客廳視角遮擋單車輪緣。</text>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1700" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="500" fill="#78350f">• 頂部 2,070–2,550 貫通吊櫃將兩個區域視覺統一。</text>`
  );

  // Footer
  parts.push(`<line x1="72" y1="1844" x2="2328" y2="1844" stroke="#e2e8f0" stroke-width="1.2"/>`);
  parts.push(
    `<text x="72" y="1872" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="12" font-weight="500" fill="#64748b">匯熙苑 A座 4樓 15室 · 飾櫃及單車區西向立面圖 · 尺寸單位：毫米 (mm)</text>`
  );

  parts.push(`</svg>`);
  return parts.join('\n');
}
