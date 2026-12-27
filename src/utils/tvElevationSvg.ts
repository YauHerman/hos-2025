/**
 * South-Facing Interior Elevation SVG Generator (2400 × 1900)
 * TV Cabinet Wall + Open Study Niche / Wall-Mounted 掛牆桌遊櫃 + 弧形條子鞋櫃
 * All coordinates in millimeters, sourced directly from src/scene/buildFurniture.ts:
 *   - Corridor Context:  X = 4,020..4,380 (east hallway to BR1 & BR2)
 *   - Elevated TV Console: X = 2,400..4,020 (Plan C H710 D340 / Plan A H400 D350)
 *   - Study / Games:     X = 1,900..2,400 (Plan C open study + Z1650–2550 wall cab R45)
 *   - Shoe Cabinet Side: X = 1,520..1,900 (Plan C 380D fluted R60 / Plan A 280D BISSA R45)
 *   - Foyer Context:     X = 1,320..1,520 (walkway toward entrance)
 *   - Clear Ceiling:     Z = 0..2,550 mm
 */

import type { PlanId } from '../data/plans';

const W = 2400;
const H = 1900;
const SCALE = 0.43;
const X_LEFT = 4380;
const X_RIGHT = 1320;
const ORIGIN_X = 250;
const FLOOR_Y = 1475;

const tx = (xMm: number): number => +(ORIGIN_X + (X_LEFT - xMm) * SCALE).toFixed(2);
const tz = (zMm: number): number => +(FLOOR_Y - zMm * SCALE).toFixed(2);
const sc = (mm: number): number => +(mm * SCALE).toFixed(2);

function drawHDim(
  parts: string[],
  x1Mm: number,
  x2Mm: number,
  dimY: number,
  label: string,
  color = '#b91c1c',
  fontSize = 10.5
) {
  const px1 = tx(x1Mm);
  const px2 = tx(x2Mm);
  const lx = Math.min(px1, px2);
  const rx = Math.max(px1, px2);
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
    `<rect x="${(cx - estW / 2).toFixed(1)}" y="${(dimY - fontSize - 5).toFixed(1)}" width="${estW.toFixed(1)}" height="${fontSize + 6}" rx="2" fill="#faf8f4" fill-opacity="0.93"/>`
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
  fontSize = 10.5
) {
  const y1 = tz(z1Mm);
  const y2 = tz(z2Mm);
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
  const txPos = side === 'left' ? dimX - 9 : dimX + 9;
  const anchor = side === 'left' ? 'end' : 'start';
  const estW = [...label].reduce((s, ch) => s + (ch.charCodeAt(0) > 127 ? fontSize * 1.04 : fontSize * 0.58), 0) + 10;
  const rx = side === 'left' ? txPos - estW + 4 : txPos - 4;
  parts.push(
    `<rect x="${rx.toFixed(1)}" y="${(cy - fontSize / 2 - 2).toFixed(1)}" width="${estW.toFixed(1)}" height="${fontSize + 5}" rx="2" fill="#faf8f4" fill-opacity="0.93"/>`
  );
  parts.push(
    `<text x="${txPos}" y="${(cy + fontSize * 0.36).toFixed(1)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="${fontSize}" font-weight="800" fill="${color}" text-anchor="${anchor}">${label}</text>`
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

export function buildTvCabinetElevationSvg(planId: PlanId = 'planC'): string {
  const isPlanC = planId !== 'planA';
  const planTitle = isPlanC ? '方案 C' : '方案 A';
  const shoeWestX = isPlanC ? 1520 : 1620;
  const shoeCurveR = isPlanC ? 60 : 45;
  const shoeWidth = 1900 - shoeWestX;
  const parts: string[] = [];

  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);
  parts.push(`<defs>
    <pattern id="slabHatchTv" width="14" height="14" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="14" stroke="#64748b" stroke-width="1.6" stroke-opacity="0.38"/>
    </pattern>
    <linearGradient id="oakBackingGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#c9976c"/>
      <stop offset="50%" stop-color="#be8b60"/>
      <stop offset="100%" stop-color="#ad7a50"/>
    </linearGradient>
    <linearGradient id="curvedShoeGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#c49268"/>
      <stop offset="45%" stop-color="#b47f55"/>
      <stop offset="78%" stop-color="#8c5f3b"/>
      <stop offset="100%" stop-color="#6b472b"/>
    </linearGradient>
    <linearGradient id="oledGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="28%" stop-color="#0b0f17"/>
      <stop offset="65%" stop-color="#05070b"/>
      <stop offset="100%" stop-color="#172030"/>
    </linearGradient>
    <linearGradient id="flutedGlassGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#27272a"/>
      <stop offset="50%" stop-color="#18181b"/>
      <stop offset="100%" stop-color="#27272a"/>
    </linearGradient>
    <linearGradient id="ledGlowDownTv" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fde68a" stop-opacity="0.62"/>
      <stop offset="100%" stop-color="#fde68a" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="ledGlowUpTv" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="#fde68a" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#fde68a" stop-opacity="0"/>
    </linearGradient>
    <filter id="cardShadowTv" x="-4%" y="-4%" width="108%" height="108%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#0f172a" flood-opacity="0.06"/>
    </filter>
  </defs>`);

  // Paper Background
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#faf8f4"/>`);

  // Sheet Header
  parts.push(
    `<text x="72" y="78" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="31" font-weight="900" fill="#0f172a" letter-spacing="0.4">匯熙苑 · A座 4樓 15室 — 電視櫃及玄關鞋櫃南向立面圖（${planTitle}）</text>`
  );
  parts.push(
    `<text x="72" y="110" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="16" font-weight="500" fill="#475569">${
      isPlanC
        ? '南向立面（望向 +Y）· 高身電視琴櫃（深340·掩門·R45）＋ 圍邊 P-125 琴架 ＋ 開放書桌 ＋ 掛牆桌遊櫃（R45）＋ 弧形鞋櫃（R60）'
        : '南向立面（望向 +Y）· 低身電視櫃（高40）＋ Switch 2 ＋ Soundbar 層板 ＋ 55吋 LG CX OLED ＋ 條子特色牆 ＋ BISSA 鞋櫃（R45）'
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
      `<line x1="${tx(X_LEFT) - 8}" y1="${tz(zg)}" x2="${tx(X_RIGHT) + 12}" y2="${tz(zg)}" stroke="#94a3b8" stroke-width="0.7" stroke-dasharray="4 6" stroke-opacity="0.45"/>`
    );
  }

  // -------------------------------------------------------------------------
  // 1. Structural Context: Ceiling Slab, Floor Slab, East Corridor & West Foyer
  // -------------------------------------------------------------------------
  // Ceiling slab (above Z=2550)
  parts.push(
    `<rect x="${tx(X_LEFT)}" y="${tz(2550) - 24}" width="${sc(X_LEFT - X_RIGHT)}" height="24" fill="#cbd5e1"/>`
  );
  parts.push(
    `<rect x="${tx(X_LEFT)}" y="${tz(2550) - 24}" width="${sc(X_LEFT - X_RIGHT)}" height="24" fill="url(#slabHatchTv)"/>`
  );
  parts.push(
    `<line x1="${tx(X_LEFT)}" y1="${tz(2550)}" x2="${tx(X_RIGHT)}" y2="${tz(2550)}" stroke="#0f172a" stroke-width="2.2"/>`
  );

  // Floor slab (below Z=0)
  parts.push(
    `<rect x="${tx(X_LEFT)}" y="${tz(0)}" width="${sc(X_LEFT - X_RIGHT)}" height="26" fill="#cbd5e1"/>`
  );
  parts.push(
    `<rect x="${tx(X_LEFT)}" y="${tz(0)}" width="${sc(X_LEFT - X_RIGHT)}" height="26" fill="url(#slabHatchTv)"/>`
  );
  parts.push(
    `<line x1="${tx(X_LEFT)}" y1="${tz(0)}" x2="${tx(X_RIGHT)}" y2="${tz(0)}" stroke="#0f172a" stroke-width="2.4"/>`
  );

  // Left Context: Corridor opening toward Bedrooms 1 & 2 (X: 4020..4380)
  parts.push(
    `<rect x="${tx(4380)}" y="${tz(2550)}" width="${sc(360)}" height="${sc(2550)}" fill="#ece8df" stroke="#cbd5e1" stroke-width="1"/>`
  );
  // Subtle recessed doorway silhouette in distance
  parts.push(
    `<rect x="${tx(4330)}" y="${tz(2050)}" width="${sc(245)}" height="${sc(2050)}" fill="#e2ddd3" stroke="#94a3b8" stroke-width="1" stroke-dasharray="5 4"/>`
  );
  parts.push(
    `<text x="${tx(4200)}" y="${tz(1320)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="800" fill="#64748b" text-anchor="middle">走廊通道</text>`
  );
  parts.push(
    `<text x="${tx(4200)}" y="${tz(1260)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="600" fill="#64748b" text-anchor="middle">通往睡房 1 及 2</text>`
  );
  parts.push(
    `<text x="${tx(4200)}" y="${tz(1120)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.6" font-weight="700" fill="#b45309" text-anchor="middle">← 轉角高櫃</text>`
  );
  parts.push(
    `<text x="${tx(4200)}" y="${tz(1065)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="600" fill="#b45309" text-anchor="middle">右側開門</text>`
  );
  parts.push(
    `<text x="${tx(4200)}" y="${tz(1015)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="600" fill="#b45309" text-anchor="middle">向東 (+X)</text>`
  );

  // Right Context: Foyer walkway passage (X: 1320..shoeWestX)
  parts.push(
    `<rect x="${tx(shoeWestX)}" y="${tz(2550)}" width="${sc(shoeWestX - X_RIGHT)}" height="${sc(2550)}" fill="#f3f0ea" stroke="#cbd5e1" stroke-width="1"/>`
  );
  parts.push(
    `<text x="${tx((shoeWestX + X_RIGHT) / 2)}" y="${tz(1290)}" transform="rotate(-90 ${tx((shoeWestX + X_RIGHT) / 2)} ${tz(1290)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="800" fill="#94a3b8" text-anchor="middle" letter-spacing="1.4">玄關通道</text>`
  );

  // -------------------------------------------------------------------------
  // 2. Unified Fluted Honey-Oak TV Feature Wall (X: 1900..3985 Plan C / 4020 Plan A)
  // -------------------------------------------------------------------------
  const wallBaseZ = isPlanC ? 710 : 400;
  const wallEastX = isPlanC ? 3985 : 4020;
  parts.push(
    `<rect x="${tx(wallEastX)}" y="${tz(2550)}" width="${sc(wallEastX - 1900)}" height="${sc(2550 - wallBaseZ)}" fill="url(#oakBackingGrad)" stroke="#7c5230" stroke-width="1.2"/>`
  );
  // 3D vertical honey-oak slats (width 32 mm, pitch 95 mm)
  const slatStart = isPlanC ? 1965 : 1940;
  const slatEnd = isPlanC ? 3955 : 4000;
  for (let sx = slatStart; sx < slatEnd; sx += 95) {
    parts.push(
      `<rect x="${tx(sx + 32)}" y="${tz(2550)}" width="${sc(32)}" height="${sc(2550 - wallBaseZ)}" fill="#9b6e46" fill-opacity="0.72"/>`
    );
    parts.push(
      `<line x1="${tx(sx)}" y1="${tz(2550)}" x2="${tx(sx)}" y2="${tz(wallBaseZ)}" stroke="#5c3d22" stroke-width="0.65" stroke-opacity="0.5"/>`
    );
  }
  // Top ceiling cove LED strip (Plan C stops at X=2415 before wall-mounted cabinet & X=3975 before R35 pillar)
  const coveX1 = isPlanC ? 2415 : 1915;
  const coveX2 = isPlanC ? 3975 : 4005;
  parts.push(
    `<rect x="${tx(coveX2)}" y="${tz(2525)}" width="${sc(coveX2 - coveX1)}" height="${sc(240)}" fill="url(#ledGlowDownTv)"/>`
  );
  parts.push(
    `<rect x="${tx(coveX2)}" y="${tz(2548)}" width="${sc(coveX2 - coveX1)}" height="${sc(23)}" fill="#fef08a" stroke="#eab308" stroke-width="0.7"/>`
  );

  // Under-cabinet concealed warm floor LED glow (Z: 6..20)
  parts.push(
    `<rect x="${tx(coveX2)}" y="${tz(42)}" width="${sc(coveX2 - 1915)}" height="${sc(42)}" fill="url(#ledGlowUpTv)"/>`
  );
  parts.push(
    `<rect x="${tx(coveX2)}" y="${tz(20)}" width="${sc(coveX2 - 1915)}" height="${sc(14)}" fill="#fef08a"/>`
  );

  if (isPlanC) {
    // -----------------------------------------------------------------------
    // 3. Plan C Elevated TV Cabinet (X: 2400..4020, Z: 0..710, D = 340 mm, Hinged Doors, R45 NE)
    // -----------------------------------------------------------------------
    // Corner cabinet upper R35 NE curved pillar visible at corridor edge (X: 3985..4020, Z: 710..2550)
    parts.push(
      `<rect x="${tx(4020)}" y="${tz(2550)}" width="${sc(35)}" height="${sc(1840)}" fill="#f1ede5" stroke="#94a3b8" stroke-width="1"/>`
    );
    parts.push(
      `<text x="${tx(4002)}" y="${tz(2100)}" transform="rotate(-90 ${tx(4002)} ${tz(2100)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.4" font-weight="800" fill="#64748b" text-anchor="middle">R35 圓角</text>`
    );

    // Base plinth (Z: 2..30)
    parts.push(
      `<rect x="${tx(4008)}" y="${tz(30)}" width="${sc(2108)}" height="${sc(28)}" fill="#5a3c28" stroke="#2d1f16" stroke-width="0.9"/>`
    );
    // Lower carcass shadow gap backing (X: 2400..4020, Z: 30..482)
    parts.push(
      `<rect x="${tx(4020)}" y="${tz(482)}" width="${sc(1620)}" height="${sc(452)}" fill="#1e1e1e"/>`
    );
    // Rounded NE corner pillar of lower TV cabinet (X: 3975..4020, R45, Z: 30..482)
    parts.push(
      `<rect x="${tx(4020)}" y="${tz(482)}" width="${sc(45)}" height="${sc(452)}" fill="#dfd7c8" stroke="#9a9184" stroke-width="0.9"/>`
    );
    // Corner Cabinet Bottom Front Hinged Door (X: 3542..3970, Z: 36..476, hinged East)
    parts.push(
      `<rect x="${tx(3970)}" y="${tz(476)}" width="${sc(428)}" height="${sc(440)}" fill="#eae4d8" stroke="#9a9184" stroke-width="1"/>`
    );
    // Dashed elevation hinge-swing lines (hinged at X=3970, opens at handle side X=3542)
    parts.push(
      `<polyline points="${tx(3970)},${tz(476)} ${tx(3542)},${tz(256)} ${tx(3970)},${tz(36)}" fill="none" stroke="#9a9184" stroke-width="0.9" stroke-dasharray="4 3"/>`
    );
    // Vertical dark-bronze handle (left/west side of door)
    parts.push(
      `<rect x="${tx(3578)}" y="${tz(430)}" width="${sc(12)}" height="${sc(150)}" rx="2" fill="#1e1e1e"/>`
    );
    parts.push(
      `<text x="${tx(3756)}" y="${tz(268)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.4" font-weight="800" fill="#475569" text-anchor="middle">轉角櫃</text>`
    );
    parts.push(
      `<text x="${tx(3756)}" y="${tz(222)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.4" font-weight="700" fill="#64748b" text-anchor="middle">前開掩門</text>`
    );
    parts.push(
      `<text x="${tx(3756)}" y="${tz(178)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.8" font-weight="600" fill="#94a3b8" text-anchor="middle">(428×440 · R45)</text>`
    );

    // Lower TV East Bay — Hinged Fluted Honey-Oak Door (X: 2974..3534, Z: 36..476, hinged East)
    parts.push(
      `<rect x="${tx(3534)}" y="${tz(476)}" width="${sc(560)}" height="${sc(440)}" fill="#c49268" stroke="#5c3d22" stroke-width="1"/>`
    );
    for (let fx = 3000; fx < 3516; fx += 44) {
      parts.push(
        `<rect x="${tx(fx + 14)}" y="${tz(466)}" width="${sc(14)}" height="${sc(420)}" fill="#8f633e" fill-opacity="0.72"/>`
      );
    }
    // Dashed elevation hinge-swing lines (hinged at East X=3534)
    parts.push(
      `<polyline points="${tx(3534)},${tz(476)} ${tx(2974)},${tz(256)} ${tx(3534)},${tz(36)}" fill="none" stroke="#fef3c7" stroke-width="0.9" stroke-dasharray="4 3" stroke-opacity="0.72"/>`
    );
    // Vertical matte-black handle near center meeting stile
    parts.push(
      `<rect x="${tx(3012)}" y="${tz(430)}" width="${sc(12)}" height="${sc(150)}" rx="2" fill="#0f172a"/>`
    );
    parts.push(
      `<rect x="${tx(3254) - 66}" y="${tz(256) - 14}" width="132" height="36" rx="4" fill="#6e4b30" fill-opacity="0.9"/>`
    );
    parts.push(
      `<text x="${tx(3254)}" y="${tz(256)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="800" fill="#fef3c7" text-anchor="middle">條子橡木掩門</text>`
    );
    parts.push(
      `<text x="${tx(3254)}" y="${tz(211)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="600" fill="#fde68a" text-anchor="middle">560 × 440</text>`
    );

    // Lower TV West Bay — Hinged Dark Fluted Glass AV Media Door (X: 2406..2966, Z: 36..476, hinged West)
    parts.push(
      `<rect x="${tx(2966)}" y="${tz(476)}" width="${sc(560)}" height="${sc(440)}" fill="url(#flutedGlassGrad)" stroke="#0f172a" stroke-width="1.4"/>`
    );
    for (let gx = 2426; gx < 2960; gx += 22) {
      parts.push(
        `<line x1="${tx(gx)}" y1="${tz(474)}" x2="${tx(gx)}" y2="${tz(38)}" stroke="#52525b" stroke-width="0.9" stroke-opacity="0.45"/>`
      );
    }
    // Dashed elevation hinge-swing lines (hinged at West X=2406)
    parts.push(
      `<polyline points="${tx(2406)},${tz(476)} ${tx(2966)},${tz(256)} ${tx(2406)},${tz(36)}" fill="none" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="4 3" stroke-opacity="0.65"/>`
    );
    // Vertical matte-black handle near center meeting stile
    parts.push(
      `<rect x="${tx(2940)}" y="${tz(430)}" width="${sc(12)}" height="${sc(150)}" rx="2" fill="#0f172a" stroke="#64748b" stroke-width="0.6"/>`
    );
    parts.push(
      `<text x="${tx(2686)}" y="${tz(256)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="800" fill="#e2e8f0" text-anchor="middle">長虹玻璃掩門</text>`
    );
    parts.push(
      `<text x="${tx(2686)}" y="${tz(211)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="600" fill="#94a3b8" text-anchor="middle">影音設備格</text>`
    );

    // Horizontal oak divider under piano drawer (Z: 482..498)
    parts.push(
      `<rect x="${tx(4020)}" y="${tz(498)}" width="${sc(1620)}" height="${sc(16)}" fill="#b08056" stroke="#5c3d22" stroke-width="0.8"/>`
    );

    // Piano Drawer Cavity Enclosure (Z: 498..692):
    //   West sheet-music cubby (X: 2400..2596) + East enclosing cheek & R45 NE pillar (X: 3970..4020)
    parts.push(
      `<rect x="${tx(4020)}" y="${tz(692)}" width="${sc(1620)}" height="${sc(194)}" fill="#261c15"/>`
    );
    // West enclosed sheet-music cubby (X: 2400..2596)
    parts.push(
      `<rect x="${tx(2596)}" y="${tz(692)}" width="${sc(196)}" height="${sc(194)}" fill="#4c3525" stroke="#2d1f16" stroke-width="0.9"/>`
    );
    parts.push(`<rect x="${tx(2456)}" y="${tz(662)}" width="${sc(20)}" height="${sc(164)}" fill="#1d4ed8"/>`);
    parts.push(`<rect x="${tx(2484)}" y="${tz(650)}" width="${sc(22)}" height="${sc(152)}" fill="#eae4d8" stroke="#64748b" stroke-width="0.5"/>`);
    parts.push(`<rect x="${tx(2510)}" y="${tz(658)}" width="${sc(20)}" height="${sc(160)}" fill="#b45309"/>`);
    parts.push(
      `<text x="${tx(2538)}" y="${tz(558)}" transform="rotate(-90 ${tx(2538)} ${tz(558)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.1" font-weight="700" fill="#fde68a" text-anchor="middle">琴譜格</text>`
    );
    // Stationary cavity side cheeks enclosing the piano bay
    parts.push(
      `<rect x="${tx(2596)}" y="${tz(692)}" width="${sc(18)}" height="${sc(194)}" fill="#b08056" stroke="#5c3d22" stroke-width="0.7"/>`
    );
    parts.push(
      `<rect x="${tx(3988)}" y="${tz(692)}" width="${sc(18)}" height="${sc(194)}" fill="#b08056" stroke="#5c3d22" stroke-width="0.7"/>`
    );
    // Outer NE rounded corner strip on piano tier (X: 3988..4020, R45)
    parts.push(
      `<rect x="${tx(4020)}" y="${tz(692)}" width="${sc(32)}" height="${sc(194)}" fill="url(#curvedShoeGrad)" stroke="#5c3d22" stroke-width="0.8"/>`
    );
    // Enclosed drawer side walls (X: 2600..2615 West, 3951..3966 East, Z: 500..684)
    parts.push(
      `<rect x="${tx(2615)}" y="${tz(684)}" width="${sc(15)}" height="${sc(184)}" fill="#9b6e46" stroke="#442d1a" stroke-width="0.8"/>`
    );
    parts.push(
      `<rect x="${tx(3966)}" y="${tz(684)}" width="${sc(15)}" height="${sc(184)}" fill="#9b6e46" stroke="#442d1a" stroke-width="0.8"/>`
    );
    // Piano upper body visible behind half-hidden fascia (X: 2620..3946)
    parts.push(
      `<rect x="${tx(3946)}" y="${tz(680)}" width="${sc(1326)}" height="${sc(90)}" fill="#14161b" stroke="#334155" stroke-width="0.8"/>`
    );
    // Silver accent stripe + speakers
    parts.push(
      `<rect x="${tx(3913)}" y="${tz(628)}" width="${sc(1260)}" height="${sc(11)}" fill="#cbd5e1"/>`
    );
    // 88-key white/black keybed visible cleanly (X: 2653..3913, Z: 585..617)
    parts.push(
      `<rect x="${tx(3913)}" y="${tz(617)}" width="${sc(1260)}" height="${sc(32)}" fill="#f8fafc" stroke="#64748b" stroke-width="0.6"/>`
    );
    const semiW = 1260 / 52;
    const blackOffsets = [1, 2, 4, 5, 6];
    for (let k = 1; k < 52; k++) {
      const kx = 2653 + k * semiW;
      parts.push(
        `<line x1="${tx(kx)}" y1="${tz(617)}" x2="${tx(kx)}" y2="${tz(585)}" stroke="#94a3b8" stroke-width="0.45"/>`
      );
    }
    for (let oct = 0; oct < 7; oct++) {
      for (const b of blackOffsets) {
        const bx = 2676 + (oct * 7 + b) * semiW;
        if (bx + 12 <= 3908) {
          parts.push(
            `<rect x="${tx(bx + 12)}" y="${tz(617)}" width="${sc(12)}" height="${sc(18)}" fill="#0f172a"/>`
          );
        }
      }
    }
    // Half-hidden wood drawer fascia (X: 2600..3966, Z: 500..590) + center pull handle
    parts.push(
      `<rect x="${tx(3966)}" y="${tz(590)}" width="${sc(1366)}" height="${sc(90)}" fill="#8f633e" stroke="#442d1a" stroke-width="1"/>`
    );
    parts.push(
      `<rect x="${tx(3388)}" y="${tz(587)}" width="${sc(210)}" height="${sc(15)}" rx="2" fill="#0f172a"/>`
    );
    parts.push(
      `<text x="${tx(3283)}" y="${tz(540)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.0" font-weight="800" fill="#fef3c7" text-anchor="middle">Yamaha P-125 圍邊拉出式抽屜（1,326 × 295 · 兩側封板）</text>`
    );

    // Continuous Pure White Quartz Countertop / Study Desk Slab (X: 1900..4020, Z: 692..710, NE R45)
    parts.push(
      `<rect x="${tx(4020)}" y="${tz(710)}" width="${sc(2120)}" height="${sc(18)}" fill="#f8fafc" stroke="#64748b" stroke-width="1.1"/>`
    );

    // Samsung HW-Q950T Soundbar sitting DIRECTLY on quartz top (X: 2734..3966, Z: 710..780)
    parts.push(
      `<rect x="${tx(3966)}" y="${tz(780)}" width="${sc(1232)}" height="${sc(70)}" rx="4" fill="#181a1f" stroke="#475569" stroke-width="1"/>`
    );
    parts.push(
      `<rect x="${tx(3860)}" y="${tz(750)}" width="${sc(40)}" height="${sc(13)}" rx="2" fill="#38bdf8"/>`
    );
    parts.push(
      `<text x="${tx(3350)}" y="${tz(736)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8" font-weight="700" fill="#cbd5e1" text-anchor="middle">Samsung HW-Q950T Soundbar（1,232 × 70）</text>`
    );

    // Wall-Mounted 55" LG CX OLED TV elevated +5 cm (X: 2736..3964, Z: 850..1556)
    parts.push(
      `<rect x="${tx(3964)}" y="${tz(1556)}" width="${sc(1228)}" height="${sc(706)}" rx="4" fill="url(#oledGrad)" stroke="#475569" stroke-width="1.6"/>`
    );
    // Subtle diagonal glass sheen
    parts.push(
      `<polygon points="${tx(3920)},${tz(1530)} ${tx(3550)},${tz(1530)} ${tx(3820)},${tz(880)} ${tx(3920)},${tz(880)}" fill="#ffffff" fill-opacity="0.04"/>`
    );
    parts.push(
      `<text x="${tx(3350)}" y="${tz(1225)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#e2e8f0" text-anchor="middle" letter-spacing="0.6">55吋 LG CX OLED 電視</text>`
    );
    parts.push(
      `<text x="${tx(3350)}" y="${tz(1170)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="600" fill="#94a3b8" text-anchor="middle">1,228 × 706 mm · 升高 5 cm · 高 850–1,556</text>`
    );

    // Vertical centerline aligned to Sofa (X = 3,350)
    parts.push(
      `<line x1="${tx(3350)}" y1="${tz(2550)}" x2="${tx(3350)}" y2="${tz(0)}" stroke="#38bdf8" stroke-width="0.9" stroke-dasharray="7 5" stroke-opacity="0.65"/>`
    );
    parts.push(
      `<rect x="${tx(3350) - 64}" y="${tz(1615) - 12}" width="128" height="18" rx="3" fill="#0f172a" fill-opacity="0.78"/>`
    );
    parts.push(
      `<text x="${tx(3350)}" y="${tz(1615)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.6" font-weight="800" fill="#7dd3fc" text-anchor="middle">梳化置中軸線 X=3,350</text>`
    );

    // -----------------------------------------------------------------------
    // 4. Plan C 500 mm Open Study Niche + Rounded Wall-Mounted 掛牆桌遊櫃 (X: 1900..2400)
    // -----------------------------------------------------------------------
    // Lower Study Base Carcass (Z: 30..692)
    parts.push(
      `<rect x="${tx(2400)}" y="${tz(692)}" width="${sc(500)}" height="${sc(662)}" fill="#1e1e1e"/>`
    );
    // 3 Interactive Pull-Out Fluted Oak Drawers (Z: 34..212, 220..398, 406..584)
    for (const [idx, [dz1, dz2]] of (
      [
        [34, 212],
        [220, 398],
        [406, 584],
      ] as const
    ).entries()) {
      parts.push(
        `<rect x="${tx(2394)}" y="${tz(dz2)}" width="${sc(488)}" height="${sc(dz2 - dz1)}" fill="#c49268" stroke="#5c3d22" stroke-width="0.9"/>`
      );
      for (let fx = 1930; fx < 2376; fx += 44) {
        parts.push(
          `<rect x="${tx(fx + 14)}" y="${tz(dz2 - 8)}" width="${sc(14)}" height="${sc(dz2 - dz1 - 16)}" fill="#8f633e" fill-opacity="0.72"/>`
        );
      }
      parts.push(
        `<rect x="${tx(2220)}" y="${tz(dz2 - 22)}" width="${sc(140)}" height="${sc(14)}" rx="2" fill="#0f172a"/>`
      );
      parts.push(
        `<text x="${tx(2150)}" y="${tz((dz1 + dz2) / 2 - 14)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8" font-weight="800" fill="#fef3c7" text-anchor="middle">抽屜 ${idx + 1}</text>`
      );
    }
    // Half-Hidden KB & Mouse Pull-Out Drawer (Z: 595..688)
    parts.push(
      `<rect x="${tx(2380)}" y="${tz(648)}" width="${sc(460)}" height="${sc(53)}" fill="#d4b282" stroke="#5c3d22" stroke-width="0.9"/>`
    );
    parts.push(
      `<rect x="${tx(2220)}" y="${tz(640)}" width="${sc(140)}" height="${sc(14)}" rx="2" fill="#0f172a"/>`
    );
    parts.push(
      `<rect x="${tx(2255)}" y="${tz(670)}" width="${sc(310)}" height="${sc(14)}" rx="2" fill="#e2e8f0" stroke="#64748b" stroke-width="0.6"/>`
    );
    parts.push(
      `<rect x="${tx(2353)}" y="${tz(670)}" width="${sc(65)}" height="${sc(16)}" rx="4" fill="#181a1f"/>`
    );

    // Open Laptop on Z=710 desktop (X: 1995..2305)
    parts.push(
      `<rect x="${tx(2305)}" y="${tz(724)}" width="${sc(310)}" height="${sc(14)}" rx="2" fill="#94a3b8"/>`
    );
    parts.push(
      `<rect x="${tx(2305)}" y="${tz(925)}" width="${sc(310)}" height="${sc(201)}" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="1"/>`
    );
    parts.push(
      `<rect x="${tx(2292)}" y="${tz(912)}" width="${sc(284)}" height="${sc(175)}" rx="2" fill="#0ea5e9" fill-opacity="0.82"/>`
    );
    parts.push(
      `<text x="${tx(2150)}" y="${tz(825)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8" font-weight="800" fill="#f8fafc" text-anchor="middle">手提電腦</text>`
    );

    // Floating Open Shelf 1 (X: 1900..2390, Z: 1040..1060, R35 NE) — Docked Nintendo Switch 2 + Mug
    parts.push(
      `<rect x="${tx(2390)}" y="${tz(1060)}" width="${sc(490)}" height="${sc(20)}" fill="#d4a97d" stroke="#5c3d22" stroke-width="1"/>`
    );
    // Switch 2 dock + Joy-Cons
    parts.push(
      `<rect x="${tx(2210)}" y="${tz(1176)}" width="${sc(42)}" height="${sc(110)}" rx="4" fill="#1e293b"/>`
    );
    parts.push(
      `<rect x="${tx(1980)}" y="${tz(1176)}" width="${sc(42)}" height="${sc(110)}" rx="4" fill="#1e293b"/>`
    );
    parts.push(
      `<rect x="${tx(2174)}" y="${tz(1175)}" width="${sc(201)}" height="${sc(115)}" rx="2" fill="#090b10" stroke="#475569" stroke-width="0.7"/>`
    );
    parts.push(
      `<rect x="${tx(2171)}" y="${tz(1170)}" width="${sc(5)}" height="${sc(98)}" fill="#fb7185"/>`
    );
    parts.push(
      `<rect x="${tx(1980)}" y="${tz(1170)}" width="${sc(5)}" height="${sc(98)}" fill="#38bdf8"/>`
    );
    // Mug
    parts.push(
      `<rect x="${tx(2340)}" y="${tz(1155)}" width="${sc(70)}" height="${sc(95)}" rx="4" fill="#f5f0e6" stroke="#64748b" stroke-width="0.8"/>`
    );
    parts.push(
      `<text x="${tx(2145)}" y="${tz(1208)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="800" fill="#fef3c7" text-anchor="middle">Switch 2 及水杯</text>`
    );

    // Floating Open Shelf 2 (X: 1900..2390, Z: 1350..1370, R35 NE) — Books + Notebooks + Potted Plant
    parts.push(
      `<rect x="${tx(2390)}" y="${tz(1370)}" width="${sc(490)}" height="${sc(20)}" fill="#d4a97d" stroke="#5c3d22" stroke-width="1"/>`
    );
    parts.push(`<rect x="${tx(1973)}" y="${tz(1565)}" width="${sc(28)}" height="${sc(195)}" fill="#1d4ed8"/>`);
    parts.push(`<rect x="${tx(2002)}" y="${tz(1548)}" width="${sc(26)}" height="${sc(178)}" fill="#b45309"/>`);
    parts.push(`<rect x="${tx(2033)}" y="${tz(1572)}" width="${sc(28)}" height="${sc(202)}" fill="#eae4d8" stroke="#64748b" stroke-width="0.6"/>`);
    parts.push(`<rect x="${tx(2060)}" y="${tz(1535)}" width="${sc(24)}" height="${sc(165)}" fill="#ca8a04"/>`);
    parts.push(`<rect x="${tx(2235)}" y="${tz(1408)}" width="${sc(130)}" height="${sc(38)}" fill="#b8aa98" stroke="#57534e" stroke-width="0.6"/>`);
    parts.push(`<rect x="${tx(2225)}" y="${tz(1440)}" width="${sc(110)}" height="${sc(32)}" fill="#4d7c0f"/>`);
    parts.push(`<rect x="${tx(2355)}" y="${tz(1455)}" width="${sc(80)}" height="${sc(85)}" rx="4" fill="#f5f0e6" stroke="#64748b" stroke-width="0.8"/>`);
    parts.push(`<circle cx="${tx(2315)}" cy="${tz(1495)}" r="${sc(52)}" fill="#3f6212"/>`);
    parts.push(
      `<text x="${tx(2145)}" y="${tz(1596)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="800" fill="#fef3c7" text-anchor="middle">書籍及擺設</text>`
    );

    // Wall-Mounted Rounded-Corner 掛牆桌遊櫃 (X: 1900..2400, Z: 1650..2550, H=900 mm, R45 NE)
    parts.push(
      `<rect x="${tx(2345)}" y="${tz(1638)}" width="${sc(425)}" height="${sc(140)}" fill="url(#ledGlowDownTv)"/>`
    );
    parts.push(
      `<rect x="${tx(2345)}" y="${tz(1650)}" width="${sc(425)}" height="${sc(12)}" fill="#fef08a"/>`
    );
    parts.push(
      `<rect x="${tx(2400)}" y="${tz(2550)}" width="${sc(500)}" height="${sc(900)}" fill="#5c3d22" stroke="#2d1f16" stroke-width="1.3"/>`
    );
    // Curved fluted NE corner strip (X: 2355..2400, R45)
    parts.push(
      `<rect x="${tx(2400)}" y="${tz(2550)}" width="${sc(45)}" height="${sc(900)}" fill="url(#curvedShoeGrad)" stroke="#442d1a" stroke-width="1"/>`
    );
    parts.push(
      `<text x="${tx(2377)}" y="${tz(2100)}" transform="rotate(-90 ${tx(2377)} ${tz(2100)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.4" font-weight="800" fill="#fef3c7" text-anchor="middle">R45 圓角</text>`
    );
    // Double fluted hinged wood doors stopping before R45 curve (Z: 1654..2544)
    for (const [dx1, dx2, hx] of [
      [1912, 2129, 2102],
      [2135, 2352, 2150],
    ] as const) {
      parts.push(
        `<rect x="${tx(dx2)}" y="${tz(2544)}" width="${sc(dx2 - dx1)}" height="${sc(890)}" fill="#c49268" stroke="#5c3d22" stroke-width="1"/>`
      );
      for (let fx = dx1 + 22; fx < dx2 - 18; fx += 44) {
        parts.push(
          `<rect x="${tx(fx + 12)}" y="${tz(2532)}" width="${sc(12)}" height="${sc(866)}" fill="#8f633e" fill-opacity="0.72"/>`
        );
      }
      parts.push(
        `<rect x="${tx(hx + 12)}" y="${tz(1915)}" width="${sc(12)}" height="${sc(200)}" rx="2" fill="#0f172a"/>`
      );
    }
    // Subtle dashed X-ray mid shelf
    parts.push(
      `<line x1="${tx(2352)}" y1="${tz(2099)}" x2="${tx(1918)}" y2="${tz(2099)}" stroke="#0369a1" stroke-width="1.2" stroke-dasharray="5 4" stroke-opacity="0.78"/>`
    );
    parts.push(
      `<rect x="${tx(2132) - 96}" y="${tz(2320) - 14}" width="192" height="42" rx="4" fill="#6e4b30" fill-opacity="0.92"/>`
    );
    parts.push(
      `<text x="${tx(2132)}" y="${tz(2320)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.6" font-weight="800" fill="#fef3c7" text-anchor="middle">掛牆桌遊儲物櫃</text>`
    );
    parts.push(
      `<text x="${tx(2132)}" y="${tz(2275)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="600" fill="#fde68a" text-anchor="middle">500×340 · H=900 (Z 1,650–2,550)</text>`
    );

    // Alignment callout: +94 mm above TV top (Z=1,650 vs Z=1,556)
    parts.push(
      `<line x1="${tx(2736)}" y1="${tz(1556)}" x2="${tx(2370)}" y2="${tz(1556)}" stroke="#0369a1" stroke-width="0.9" stroke-dasharray="3 2"/>`
    );
    parts.push(
      `<line x1="${tx(2480)}" y1="${tz(1650)}" x2="${tx(2380)}" y2="${tz(1650)}" stroke="#0369a1" stroke-width="0.9" stroke-dasharray="3 2"/>`
    );
    parts.push(
      `<text x="${tx(2565)}" y="${tz(1608)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.8" font-weight="800" fill="#0369a1" text-anchor="middle">高於電視頂 +94 mm</text>`
    );
  } else {
    // -----------------------------------------------------------------------
    // 3b. Plan A Low TV Cabinet (X: 1900..4020, Z: 0..400, D = 350 mm)
    // -----------------------------------------------------------------------
    parts.push(
      `<rect x="${tx(4020)}" y="${tz(30)}" width="${sc(2120)}" height="${sc(28)}" fill="#5a3c28"/>`
    );
    parts.push(
      `<rect x="${tx(4020)}" y="${tz(382)}" width="${sc(2120)}" height="${sc(352)}" fill="#1e1e1e"/>`
    );
    // Corner front drawer (cream, X: 3542..4018)
    parts.push(
      `<rect x="${tx(4018)}" y="${tz(378)}" width="${sc(476)}" height="${sc(344)}" fill="#eae4d8" stroke="#9a9184" stroke-width="1"/>`
    );
    parts.push(
      `<text x="${tx(3780)}" y="${tz(205)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.6" font-weight="800" fill="#475569" text-anchor="middle">轉角櫃</text>`
    );
    // 3 lower bays (X: 2995..3535 oak, 2450..2990 glass, 1905..2445 oak)
    for (const [idx, [bx1, bx2]] of (
      [
        [2995, 3535],
        [2450, 2990],
        [1905, 2445],
      ] as const
    ).entries()) {
      parts.push(
        `<rect x="${tx(bx2)}" y="${tz(378)}" width="${sc(bx2 - bx1)}" height="${sc(342)}" fill="${idx === 1 ? 'url(#flutedGlassGrad)' : '#c49268'}" stroke="#334155" stroke-width="0.9"/>`
      );
      parts.push(
        `<rect x="${tx((bx1 + bx2) / 2 + 70)}" y="${tz(358)}" width="${sc(140)}" height="${sc(16)}" rx="2" fill="#0f172a"/>`
      );
    }
    // Pure white quartz top (Z: 382..400)
    parts.push(
      `<rect x="${tx(4020)}" y="${tz(400)}" width="${sc(2120)}" height="${sc(18)}" fill="#f8fafc" stroke="#64748b" stroke-width="1.1"/>`
    );
    // Docked Switch 2 (X: 2180..2452, Z: 400..516)
    parts.push(`<rect x="${tx(2452)}" y="${tz(516)}" width="${sc(42)}" height="${sc(110)}" rx="4" fill="#1e293b"/>`);
    parts.push(`<rect x="${tx(2222)}" y="${tz(516)}" width="${sc(42)}" height="${sc(110)}" rx="4" fill="#1e293b"/>`);
    parts.push(`<rect x="${tx(2416)}" y="${tz(515)}" width="${sc(201)}" height="${sc(115)}" rx="2" fill="#090b10"/>`);
    parts.push(
      `<text x="${tx(2316)}" y="${tz(548)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.4" font-weight="800" fill="#fef3c7" text-anchor="middle">SWITCH 2</text>`
    );
    // Oak open shelf plank (X: 2680..4015, Z: 680..708) + Q950T Soundbar (Z: 708..778)
    parts.push(
      `<rect x="${tx(4015)}" y="${tz(708)}" width="${sc(1335)}" height="${sc(28)}" fill="#d4a97d" stroke="#5c3d22" stroke-width="1"/>`
    );
    parts.push(
      `<rect x="${tx(3966)}" y="${tz(778)}" width="${sc(1232)}" height="${sc(70)}" rx="4" fill="#181a1f" stroke="#475569" stroke-width="1"/>`
    );
    parts.push(
      `<text x="${tx(3350)}" y="${tz(734)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8" font-weight="700" fill="#cbd5e1" text-anchor="middle">Q950T Soundbar（橡木層板）</text>`
    );
    // Wall-mounted 55" LG CX OLED TV (X: 2736..3964, Z: 850..1556)
    parts.push(
      `<rect x="${tx(3964)}" y="${tz(1556)}" width="${sc(1228)}" height="${sc(706)}" rx="4" fill="url(#oledGrad)" stroke="#475569" stroke-width="1.6"/>`
    );
    parts.push(
      `<text x="${tx(3350)}" y="${tz(1225)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#e2e8f0" text-anchor="middle">55吋 LG CX OLED 電視</text>`
    );
    parts.push(
      `<text x="${tx(3350)}" y="${tz(1170)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="600" fill="#94a3b8" text-anchor="middle">1,228 × 706 mm · 掛牆安裝 · 高 850–1,556</text>`
    );
  }

  // -------------------------------------------------------------------------
  // 5. Full-Height Shoe Cabinet Side Facing Living Room (Plan C: R60 fluted / Plan A: R45 BISSA)
  // -------------------------------------------------------------------------
  if (isPlanC) {
    // North straight fluted honey-oak side (X: 1580..1900)
    parts.push(
      `<rect x="${tx(1900)}" y="${tz(2550)}" width="${sc(320)}" height="${sc(2550)}" fill="#c49268" stroke="#5c3d22" stroke-width="1.2"/>`
    );
    for (const sx of [1600, 1695, 1790]) {
      parts.push(
        `<rect x="${tx(sx + 32)}" y="${tz(2550)}" width="${sc(32)}" height="${sc(2550)}" fill="#8f633e" fill-opacity="0.78"/>`
      );
    }
    // Curved fluted tambour NW corner (X: 1520..1580, R60)
    parts.push(
      `<rect x="${tx(1580)}" y="${tz(2550)}" width="${sc(60)}" height="${sc(2550)}" fill="url(#curvedShoeGrad)" stroke="#5c3d22" stroke-width="1.1"/>`
    );
    // Dashed X-ray door split at Z=2070 (entrance face split)
    parts.push(
      `<line x1="${tx(1900)}" y1="${tz(2070)}" x2="${tx(1520)}" y2="${tz(2070)}" stroke="#fef3c7" stroke-width="1.1" stroke-dasharray="5 4" stroke-opacity="0.8"/>`
    );
    parts.push(
      `<text x="${tx(1740)}" y="${tz(1280)}" transform="rotate(-90 ${tx(1740)} ${tz(1280)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="800" fill="#fef3c7" text-anchor="middle" letter-spacing="0.8">鞋櫃側面（深 380 · 高 2,550）</text>`
    );
    parts.push(
      `<text x="${tx(1550)}" y="${tz(2290)}" transform="rotate(-90 ${tx(1550)} ${tz(2290)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="800" fill="#fef3c7" text-anchor="middle">R60 圓角</text>`
    );
  } else {
    parts.push(
      `<rect x="${tx(1900)}" y="${tz(2550)}" width="${sc(235)}" height="${sc(2550)}" fill="#e6cfa8" stroke="#78350f" stroke-width="1.2"/>`
    );
    parts.push(
      `<rect x="${tx(1665)}" y="${tz(2550)}" width="${sc(45)}" height="${sc(2550)}" fill="url(#curvedShoeGrad)" stroke="#78350f" stroke-width="1"/>`
    );
    parts.push(
      `<text x="${tx(1782)}" y="${tz(1280)}" transform="rotate(-90 ${tx(1782)} ${tz(1280)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="800" fill="#5a3e2a" text-anchor="middle">BISSA 鞋櫃（深 280）</text>`
    );
    parts.push(
      `<text x="${tx(1642)}" y="${tz(2300)}" transform="rotate(-90 ${tx(1642)} ${tz(2300)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.6" font-weight="800" fill="#fef3c7" text-anchor="middle">R45</text>`
    );
  }

  // -------------------------------------------------------------------------
  // 6. Architectural Datum Triangles (FFL ±0, CL +2,550)
  // -------------------------------------------------------------------------
  parts.push(`<polygon points="${tx(X_LEFT) - 22},${tz(0)} ${tx(X_LEFT) - 29},${tz(0) + 12} ${tx(X_LEFT) - 15},${tz(0) + 12}" fill="#0f172a"/>`);
  parts.push(
    `<text x="${tx(X_LEFT) - 22}" y="${tz(0) + 42}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10" font-weight="800" fill="#0f172a" text-anchor="middle">地台面 ±0</text>`
  );
  parts.push(`<polygon points="${tx(X_LEFT) - 22},${tz(2550)} ${tx(X_LEFT) - 29},${tz(2550) - 12} ${tx(X_LEFT) - 15},${tz(2550) - 12}" fill="#0f172a"/>`);
  parts.push(
    `<text x="${tx(X_LEFT) - 22}" y="${tz(2550) - 30}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10" font-weight="800" fill="#0f172a" text-anchor="middle">CL +2,550</text>`
  );

  // -------------------------------------------------------------------------
  // 7. Multi-Tier Red Dimension Chains (#b91c1c)
  // -------------------------------------------------------------------------
  // LEFT Vertical Chain — TV Column
  const dimLX1 = 192;
  const dimLX2 = 132;
  if (isPlanC) {
    for (const zv of [0, 498, 710, 850, 1556, 2550]) {
      drawExtH(parts, tz(zv), dimLX2 - 8, tx(X_LEFT) - 6);
    }
    drawVDim(parts, 0, 498, dimLX1, '498', 'left', '#b91c1c', 10);
    drawVDim(parts, 498, 710, dimLX1, '212', 'left', '#b91c1c', 9.5);
    drawVDim(parts, 710, 850, dimLX1, '140', 'left', '#b91c1c', 9);
    drawVDim(parts, 850, 1556, dimLX1, '706', 'left', '#b91c1c', 10);
    drawVDim(parts, 1556, 2550, dimLX1, '994', 'left', '#b91c1c', 10);
    drawVDim(parts, 0, 2550, dimLX2, '2,550', 'left', '#991b1b', 12);
  } else {
    for (const zv of [0, 400, 708, 850, 1556, 2550]) {
      drawExtH(parts, tz(zv), dimLX2 - 8, tx(X_LEFT) - 6);
    }
    drawVDim(parts, 0, 400, dimLX1, '400', 'left', '#b91c1c', 10);
    drawVDim(parts, 400, 708, dimLX1, '308', 'left', '#b91c1c', 9.5);
    drawVDim(parts, 708, 850, dimLX1, '142', 'left', '#b91c1c', 9);
    drawVDim(parts, 850, 1556, dimLX1, '706', 'left', '#b91c1c', 10);
    drawVDim(parts, 1556, 2550, dimLX1, '994', 'left', '#b91c1c', 10);
    drawVDim(parts, 0, 2550, dimLX2, '2,550', 'left', '#991b1b', 12);
  }

  // RIGHT Vertical Chain — Study / Board-Game Column (Plan C) or Shoe Cab (Plan A)
  const dimRX1 = tx(X_RIGHT) + 32;
  const dimRX2 = tx(X_RIGHT) + 100;
  if (isPlanC) {
    for (const zv of [0, 595, 710, 1060, 1370, 1650, 2550]) {
      drawExtH(parts, tz(zv), tx(1900) + 4, dimRX2 + 8);
    }
    drawVDim(parts, 0, 595, dimRX1, '595', 'right', '#b91c1c', 9.8);
    drawVDim(parts, 595, 710, dimRX1, '115', 'right', '#b91c1c', 9);
    drawVDim(parts, 710, 1060, dimRX1, '350', 'right', '#b91c1c', 9.5);
    drawVDim(parts, 1060, 1370, dimRX1, '310', 'right', '#b91c1c', 9.5);
    drawVDim(parts, 1370, 1650, dimRX1, '280', 'right', '#b91c1c', 9.5);
    drawVDim(parts, 1650, 2550, dimRX1, '900', 'right', '#b91c1c', 10);
    drawVDim(parts, 0, 2550, dimRX2, '2,550', 'right', '#991b1b', 12);
  } else {
    for (const zv of [0, 2550]) {
      drawExtH(parts, tz(zv), tx(X_RIGHT) + 6, dimRX2 + 8);
    }
    drawVDim(parts, 0, 2550, dimRX2, '2,550', 'right', '#991b1b', 12);
  }

  // TOP Horizontal Chain
  const dimTY1 = tz(2550) - 56;
  const dimTY2 = tz(2550) - 104;
  if (isPlanC) {
    for (const xv of [4020, 3964, 2736, 2400, 1900, 1520]) {
      drawExtV(parts, tx(xv), dimTY2 - 8, tz(2550) - 24);
    }
    drawHDim(parts, 3964, 2736, dimTY1, '1,228 (55" TV)', '#b91c1c', 9.8);
    drawHDim(parts, 2736, 2400, dimTY1, '336', '#b91c1c', 9.2);
    drawHDim(parts, 2400, 1900, dimTY1, '500（掛牆櫃）', '#b91c1c', 9.5);
    drawHDim(parts, 1900, 1520, dimTY1, '380（鞋櫃）', '#b91c1c', 9.5);
    drawHDim(parts, 4020, 1520, dimTY2, '2,500 mm（電視牆＋書桌＋鞋櫃總闊）', '#991b1b', 11.5);
  } else {
    for (const xv of [4020, 3964, 2736, 1900, 1620]) {
      drawExtV(parts, tx(xv), dimTY2 - 8, tz(2550) - 24);
    }
    drawHDim(parts, 3964, 2736, dimTY1, '1,228 (55" TV)', '#b91c1c', 9.8);
    drawHDim(parts, 2736, 1900, dimTY1, '836', '#b91c1c', 9.8);
    drawHDim(parts, 1900, 1620, dimTY1, '280', '#b91c1c', 9.5);
    drawHDim(parts, 4020, 1620, dimTY2, '2,400 mm（電視牆＋BISSA 鞋櫃總闊）', '#991b1b', 11.5);
  }

  // BOTTOM Horizontal Chain
  const dimBY1 = tz(0) + 60;
  const dimBY2 = tz(0) + 108;
  const dimBY3 = tz(0) + 156;
  if (isPlanC) {
    for (const xv of [4020, 3540, 2970, 2400, 1900, 1520]) {
      drawExtV(parts, tx(xv), tz(0) + 26, dimBY3 + 8);
    }
    drawHDim(parts, 4020, 3540, dimBY1, '480（轉角）', '#b91c1c', 9.2);
    drawHDim(parts, 3540, 2970, dimBY1, '570（橡木）', '#b91c1c', 9.2);
    drawHDim(parts, 2970, 2400, dimBY1, '570（玻璃）', '#b91c1c', 9.2);
    drawHDim(parts, 2400, 1900, dimBY1, '500（書桌）', '#b91c1c', 9.2);
    drawHDim(parts, 1900, 1520, dimBY1, '380（R60）', '#b91c1c', 9.2);
    drawHDim(parts, 4020, 2400, dimBY2, '1,620 mm（高身電視琴櫃）', '#5a3e2a', 10.6);
    drawHDim(parts, 2400, 1520, dimBY2, '880 mm（書桌＋鞋櫃）', '#0369a1', 10.6);
    drawHDim(parts, 4020, 1520, dimBY3, '2,500 mm (X: 1,520–4,020)', '#991b1b', 11.5);
  } else {
    for (const xv of [4020, 3540, 1900, 1620]) {
      drawExtV(parts, tx(xv), tz(0) + 26, dimBY3 + 8);
    }
    drawHDim(parts, 4020, 3540, dimBY1, '480（轉角）', '#b91c1c', 9.5);
    drawHDim(parts, 3540, 1900, dimBY1, '1,640（三格地櫃）', '#b91c1c', 9.8);
    drawHDim(parts, 1900, 1620, dimBY1, '280（R45）', '#b91c1c', 9.5);
    drawHDim(parts, 4020, 1900, dimBY2, '2,120 mm（低身電視櫃）', '#5a3e2a', 10.8);
    drawHDim(parts, 4020, 1620, dimBY3, '2,400 mm (X: 1,620–4,020)', '#991b1b', 11.5);
  }

  // Section Subtitle at Bottom of Drawing Viewport
  parts.push(
    `<text x="914" y="1768" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#0f172a" text-anchor="middle" letter-spacing="0.8">立面圖 B — 客廳南牆（${planTitle} · 電視櫃、開放書桌及鞋櫃）· 列印比例 1 : 21</text>`
  );
  parts.push(
    `<text x="914" y="1792" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="500" fill="#64748b" text-anchor="middle">${
      isPlanC
        ? '深度：電視／書桌／掛牆櫃 340 mm（配合 295 mm P-125 預留走線空隙）· 鞋櫃（闊 610 × 深 380 mm）· 全數掩門連圓角 R45/R35/R60'
        : '深度：電視櫃 350 mm · BISSA 鞋櫃（闊 620 × 南北深 280 mm）· 55吋 LG CX 掛牆電視及 Q950T 橡木層板'
    }</text>`
  );

  // -------------------------------------------------------------------------
  // 8. Right-Side Info, Key Plan & Vertical Space Utilization Schedule
  // -------------------------------------------------------------------------
  const panelX = 1796;
  const panelW = 532;

  // Card 1: Key Plan Inset
  parts.push(
    `<rect x="${panelX}" y="150" width="${panelW}" height="248" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadowTv)"/>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="182" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">位置示意圖 · 視線方向</text>`
  );
  parts.push(`<line x1="${panelX + 22}" y1="194" x2="${panelX + panelW - 22}" y2="194" stroke="#e2e8f0" stroke-width="1"/>`);
  const kx = panelX + 34;
  const ky = 212;
  const ks = 0.025;
  parts.push(
    `<rect x="${kx}" y="${ky}" width="${(6600 * ks).toFixed(1)}" height="${(4525 * ks).toFixed(1)}" fill="#f8fafc" stroke="#475569" stroke-width="1.6"/>`
  );
  parts.push(
    `<rect x="${kx}" y="${(ky + 4525 * ks).toFixed(1)}" width="${(2100 * ks).toFixed(1)}" height="${(2000 * ks).toFixed(1)}" fill="#f1f5f9" stroke="#64748b" stroke-width="1.2"/>`
  );
  // Highlighted TV + Study + Shoe wall (X: shoeWestX..4020, Y: 2350..2690 Plan C / 2320..2690 Plan A)
  const keyCabY = isPlanC ? 2350 : 2340;
  const keyCabD = 2690 - keyCabY;
  parts.push(
    `<rect x="${(kx + shoeWestX * ks).toFixed(1)}" y="${(ky + keyCabY * ks).toFixed(1)}" width="${((4020 - shoeWestX) * ks).toFixed(1)}" height="${(keyCabD * ks).toFixed(1)}" fill="#f59e0b" fill-opacity="0.88" stroke="#92400e" stroke-width="1.2"/>`
  );
  // Bold VIEW arrow pointing South (+Y)
  const arrX = kx + 2960 * ks;
  parts.push(
    `<line x1="${arrX.toFixed(1)}" y1="${(ky + 1150 * ks).toFixed(1)}" x2="${arrX.toFixed(1)}" y2="${(ky + 2050 * ks).toFixed(1)}" stroke="#b91c1c" stroke-width="2.4"/>`
  );
  parts.push(
    `<polygon points="${arrX.toFixed(1)},${(ky + 2200 * ks).toFixed(1)} ${(arrX - 6).toFixed(1)},${(ky + 1950 * ks).toFixed(1)} ${(arrX + 6).toFixed(1)},${(ky + 1950 * ks).toFixed(1)}" fill="#b91c1c"/>`
  );
  parts.push(
    `<text x="${arrX.toFixed(1)}" y="${(ky + 950 * ks).toFixed(1)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.2" font-weight="800" fill="#b91c1c" text-anchor="middle">視角</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="242" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="12.5" font-weight="700" fill="#0f172a">客廳南牆 · 電視及影音區</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="266" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="500" fill="#475569">從梳化向南（+Y）望向琥珀色標示之</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="284" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="500" fill="#475569">電視櫃、書桌及鞋櫃組合</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="302" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="500" fill="#475569">（X: ${shoeWestX.toLocaleString()}–4,020 mm）。</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="332" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#92400e">左方 ＝ 東面（睡房走廊）</text>`
  );
  parts.push(
    `<text x="${panelX + 230}" y="350" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#92400e">右方 ＝ 西面（玄關／鞋櫃）</text>`
  );

  // Card 2: Vertical Space Utilization Schedule
  parts.push(
    `<rect x="${panelX}" y="418" width="${panelW}" height="528" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadowTv)"/>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="452" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">垂直空間分配（Z: 0–2,550 mm）</text>`
  );
  parts.push(`<line x1="${panelX + 22}" y1="464" x2="${panelX + panelW - 22}" y2="464" stroke="#e2e8f0" stroke-width="1"/>`);

  // Column A: TV Column
  parts.push(
    `<text x="${panelX + 22}" y="492" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11.5" font-weight="800" fill="#5a3e2a">電視櫃主區 · ${isPlanC ? '闊 1,620 × 深 340' : '闊 2,120 × 深 350'} mm</text>`
  );
  const tvRows: Array<[string, string, string, string]> = isPlanC
    ? [
        ['條子特色牆＋暗藏燈槽', '1,556–2,550', '994 mm', '39.0%'],
        ['55吋 LG CX OLED 電視', '850–1,556', '706 mm', '27.7%'],
        ['Q950T 音響及散熱間距', '710–850', '140 mm', '5.5%'],
        ['Yamaha P-125 圍邊琴架', '498–710', '212 mm', '8.3%'],
        ['下部掩門電視及轉角櫃', '0–498', '498 mm', '19.5%'],
      ]
    : [
        ['條子特色牆＋暗藏燈槽', '1,556–2,550', '994 mm', '39.0%'],
        ['55吋 LG CX OLED 電視', '850–1,556', '706 mm', '27.7%'],
        ['橡木層板＋Q950T 音響', '680–850', '170 mm', '6.7%'],
        ['留白牆面／Switch 2', '400–680', '280 mm', '11.0%'],
        ['低身電視櫃（高400）', '0–400', '400 mm', '15.7%'],
      ];
  let ry = 516;
  for (const [name, span, hTxt, pct] of tvRows) {
    parts.push(`<rect x="${panelX + 22}" y="${ry - 14}" width="${panelW - 44}" height="31" rx="4" fill="#faf7f2"/>`);
    parts.push(`<text x="${panelX + 32}" y="${ry + 5}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="700" fill="#1e293b">${name}</text>`);
    parts.push(`<text x="${panelX + 258}" y="${ry + 5}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10" font-weight="600" fill="#64748b">${span}</text>`);
    parts.push(`<text x="${panelX + 412}" y="${ry + 5}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.6" font-weight="800" fill="#0f172a" text-anchor="end">${hTxt}</text>`);
    parts.push(`<text x="${panelX + 496}" y="${ry + 5}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.6" font-weight="800" fill="#92400e" text-anchor="end">${pct}</text>`);
    ry += 36;
  }

  parts.push(`<line x1="${panelX + 22}" y1="${ry + 4}" x2="${panelX + panelW - 22}" y2="${ry + 4}" stroke="#e2e8f0" stroke-width="1"/>`);
  ry += 30;
  parts.push(
    `<text x="${panelX + 22}" y="${ry}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11.5" font-weight="800" fill="#0369a1">${
      isPlanC ? '開放式書桌及掛牆桌遊櫃 · 闊 500 × 深 340 mm' : '玄關鞋櫃區 · 闊 280 × 深 620 mm'
    }</text>`
  );
  ry += 24;
  const sideRows: Array<[string, string, string, string]> = isPlanC
    ? [
        ['掛牆桌遊儲物櫃（R45）', '1,650–2,550', '900 mm', '35.3%'],
        ['上層開放格（擺設·R35）', '1,370–1,650', '280 mm', '11.0%'],
        ['中層開放格（Switch 2）', '1,060–1,370', '310 mm', '12.2%'],
        ['書桌層（手提電腦）', '710–1,060', '350 mm', '13.7%'],
        ['鍵盤／滑鼠拉出抽屜', '595–710', '115 mm', '4.5%'],
        ['底部三層橡木抽屜', '0–595', '595 mm', '23.3%'],
      ]
    : [
        ['BISSA 上層 4–6 格', '1,284–2,550', '1,266 mm', '49.6%'],
        ['BISSA 下層 1–3 格', '38–1,284', '1,246 mm', '48.9%'],
        ['底部腳踢板', '0–38', '38 mm', '1.5%'],
      ];
  for (const [name, span, hTxt, pct] of sideRows) {
    parts.push(`<rect x="${panelX + 22}" y="${ry - 14}" width="${panelW - 44}" height="31" rx="4" fill="#f8fafc"/>`);
    parts.push(`<text x="${panelX + 32}" y="${ry + 5}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="700" fill="#1e293b">${name}</text>`);
    parts.push(`<text x="${panelX + 258}" y="${ry + 5}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10" font-weight="600" fill="#64748b">${span}</text>`);
    parts.push(`<text x="${panelX + 412}" y="${ry + 5}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.6" font-weight="800" fill="#0f172a" text-anchor="end">${hTxt}</text>`);
    parts.push(`<text x="${panelX + 496}" y="${ry + 5}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.6" font-weight="800" fill="#0369a1" text-anchor="end">${pct}</text>`);
    ry += 36;
  }

  // Card 3: Ergonomics & Alignment Verification
  parts.push(
    `<rect x="${panelX}" y="966" width="${panelW}" height="248" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadowTv)"/>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1000" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">人體工學及對齊核對</text>`
  );
  parts.push(`<line x1="${panelX + 22}" y1="1012" x2="${panelX + panelW - 22}" y2="1012" stroke="#e2e8f0" stroke-width="1"/>`);
  const checks: Array<[string, string]> = isPlanC
    ? [
        ['電視／音響／梳化置中', '對齊 X = 3,350 mm'],
        ['電視底 → 音響頂間距', '70 mm（850 vs 780）'],
        ['掛牆櫃 → 電視頂間距', '+94 mm（1,650 vs 1,556）'],
        ['P-125 圍邊琴架深度', '深 340（295＋20 餘量）'],
        ['下部電視櫃門片設計', '全數改用對開互動掩門'],
        ['轉角圓角半徑', `電視/掛牆 R45 · 轉角 R35 · 鞋櫃 R${shoeCurveR}`],
      ]
    : [
        ['電視／音響／梳化置中', '對齊 X = 3,350 mm'],
        ['電視底 → 音響頂間距', '72 mm（850 vs 778）'],
        ['低身電視櫃尺寸', '高 400 × 深 350 mm'],
        ['Switch 2 底座位置', '左側石英石面（2,180–2,452）'],
        ['轉角高櫃設計', '前開抽屜＋東側對開門'],
        ['鞋櫃入口弧形轉角', `R = ${shoeCurveR} mm 橡木圓角`],
      ];
  let cy = 1042;
  for (const [k, v] of checks) {
    parts.push(`<text x="${panelX + 22}" y="${cy}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="700" fill="#334155">${k}</text>`);
    parts.push(`<text x="${panelX + panelW - 22}" y="${cy}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.6" font-weight="800" fill="#059669" text-anchor="end">${v}</text>`);
    cy += 28;
  }

  // Card 4: Material Legend & Graphic Scale
  parts.push(
    `<rect x="${panelX}" y="1234" width="${panelW}" height="316" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.3" filter="url(#cardShadowTv)"/>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1268" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="800" fill="#0f172a" letter-spacing="0.5">飾面圖例及比例尺</text>`
  );
  parts.push(`<line x1="${panelX + 22}" y1="1280" x2="${panelX + panelW - 22}" y2="1280" stroke="#e2e8f0" stroke-width="1"/>`);
  const mats: Array<[string, string, string]> = [
    ['#c49268', '#5c3d22', '條子蜂蜜橡木（電視牆／櫃門／弧形鞋櫃）'],
    ['#eae4d8', '#9a9184', '啞面米白色面板（轉角高櫃前抽屜）'],
    ['#f8fafc', '#64748b', '純白石英石檯面／書桌面板'],
    ['#18181b', '#475569', '55吋 LG CX OLED／Q950T／長虹黑玻璃'],
    ['#fef08a', '#ca8a04', '3000K 暗藏燈槽及工作照明燈帶'],
  ];
  let my = 1312;
  for (const [fill, stroke, label] of mats) {
    parts.push(`<rect x="${panelX + 22}" y="${my - 12}" width="26" height="16" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1.1"/>`);
    parts.push(`<text x="${panelX + 60}" y="${my}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="600" fill="#334155">${label}</text>`);
    my += 30;
  }

  // Graphic Scale Bar (1:21 @ PRINT)
  const scaleX = panelX + 22;
  const scaleY = 1482;
  parts.push(
    `<text x="${scaleX}" y="${scaleY - 12}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="800" fill="#0f172a">比例尺（列印比例 1 : 21）</text>`
  );
  parts.push(`<rect x="${scaleX}" y="${scaleY}" width="${sc(250)}" height="12" fill="#0f172a"/>`);
  parts.push(`<rect x="${scaleX + sc(250)}" y="${scaleY}" width="${sc(250)}" height="12" fill="#f8fafc" stroke="#0f172a" stroke-width="1"/>`);
  parts.push(`<rect x="${scaleX + sc(500)}" y="${scaleY}" width="${sc(500)}" height="12" fill="#0f172a"/>`);
  parts.push(`<text x="${scaleX}" y="${scaleY + 28}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">0</text>`);
  parts.push(`<text x="${scaleX + sc(500)}" y="${scaleY + 28}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">0.5 m</text>`);
  parts.push(`<text x="${scaleX + sc(1000)}" y="${scaleY + 28}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#334155" text-anchor="middle">1.0 m</text>`);

  // Card 5: Design Notes
  parts.push(
    `<rect x="${panelX}" y="1570" width="${panelW}" height="152" rx="10" fill="#fffbeb" stroke="#fcd34d" stroke-width="1.4"/>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1604" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="12" font-weight="800" fill="#92400e">電視牆設計重點</text>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1632" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="500" fill="#78350f">${
      isPlanC
        ? '• 電視升高 5 cm 至 850–1,556，連帶加高地櫃與琴架。'
        : '• 400 mm 低身電視櫃令客廳空間感更輕盈通透。'
    }</text>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1654" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="500" fill="#78350f">${
      isPlanC
        ? '• 電視櫃縮減至 340 mm 深，配合 295 mm 琴身剛剛好。'
        : '• Q950T Soundbar 置於懸浮橡木層板上，緊貼電視下方。'
    }</text>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1678" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="500" fill="#78350f">${
      isPlanC
        ? '• P-125 抽屜兩側及後方加設圍板，全數櫃門改為掩門。'
        : '• 轉角高櫃充分善用電視牆後方空間，增加儲物量。'
    }</text>`
  );
  parts.push(
    `<text x="${panelX + 22}" y="1700" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.8" font-weight="500" fill="#78350f">${
      isPlanC
        ? `• 電視/掛牆櫃 R45、轉角櫃 R35、鞋櫃 R${shoeCurveR} 圓角防撞收口。`
        : `• 鞋櫃總闊度：${shoeWidth} mm · 入口側採用 R${shoeCurveR} mm 圓角收口。`
    }</text>`
  );

  // Footer
  parts.push(`<line x1="72" y1="1844" x2="2328" y2="1844" stroke="#e2e8f0" stroke-width="1.2"/>`);
  parts.push(
    `<text x="72" y="1872" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="12" font-weight="500" fill="#64748b">匯熙苑 A座 4樓 15室 · 電視櫃區南向立面圖（${planTitle}）· 尺寸單位：毫米 (mm)</text>`
  );

  parts.push(`</svg>`);
  return parts.join('\n');
}
