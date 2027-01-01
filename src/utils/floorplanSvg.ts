import {
  EXTERIOR_FEATURES,
  FIXTURES,
  FLAT_METADATA,
  PIPE_DUCT,
  WINDOWS,
} from '../data/flat15';
import { getPlanConfig, type PlanId } from '../data/plans';

/**
 * Generates a high-precision architectural presentation SVG of Wui Hei Court Block A 4/F Flat 15
 * for either Plan A (preserved) or Plan B (rotated BR1 bunk + aligned 3-door hub).
 */
export function buildFloorPlanSvg(planId: PlanId = 'planA'): string {
  const plan = getPlanConfig(planId);
  const W = 2400;
  const H = 1900;

  const scale = 0.195;
  const ox = 250;
  const oy = 315;
  const px = (mm: number) => +(ox + mm * scale).toFixed(2);
  const py = (mm: number) => +(oy + mm * scale).toFixed(2);
  const sc = (mm: number) => +(mm * scale).toFixed(2);

  const svgParts: string[] = [];
  svgParts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);

  svgParts.push(`
  <defs>
    <pattern id="woodPlanks" width="60" height="14" patternUnits="userSpaceOnUse">
      <rect width="60" height="14" fill="#efe7da"/>
      <path d="M0 14 H60 M30 0 V14" stroke="#dfd2bd" stroke-width="0.8"/>
    </pattern>
    <pattern id="bathTiles" width="24" height="24" patternUnits="userSpaceOnUse">
      <rect width="24" height="24" fill="#e4ddd0"/>
      <path d="M24 0 V24 M0 24 H24" stroke="#cfc6b4" stroke-width="0.9"/>
    </pattern>
    <pattern id="kitTiles" width="26" height="26" patternUnits="userSpaceOnUse">
      <rect width="26" height="26" fill="#dbd2c3"/>
      <path d="M26 0 V26 M0 26 H26" stroke="#c5b9a6" stroke-width="0.9"/>
    </pattern>
    <pattern id="partitionHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="#64748b"/>
      <line x1="0" y1="0" x2="0" y2="8" stroke="#94a3b8" stroke-width="2.2"/>
    </pattern>
    <pattern id="nonAlterableHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="#991b1b"/>
      <line x1="0" y1="0" x2="0" y2="8" stroke="#fca5a5" stroke-width="2.2"/>
    </pattern>
    <pattern id="partyHatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <rect width="10" height="10" fill="#334155"/>
      <line x1="0" y1="0" x2="0" y2="10" stroke="#64748b" stroke-width="2.5"/>
    </pattern>
    <filter id="cardShadow" x="-4%" y="-4%" width="108%" height="108%">
      <feDropShadow dx="0" dy="4" stdDeviation="10" flood-color="#0f172a" flood-opacity="0.08"/>
    </filter>
  </defs>`);

  svgParts.push(`<rect width="${W}" height="${H}" fill="#faf8f4"/>`);
  svgParts.push(`<rect x="36" y="36" width="${W - 72}" height="${H - 72}" fill="none" stroke="#d6d0c4" stroke-width="2"/>`);

  // Title Header Bar
  svgParts.push(`
    <g transform="translate(80, 72)">
      <text x="0" y="34" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="33" font-weight="800" fill="#0f172a" letter-spacing="0.4">
        匯熙苑 · A座 4樓 15室 — ${plan.shortLabel}
      </text>
      <text x="0" y="68" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="18.5" font-weight="500" fill="#475569">
        ${plan.subtitle} · 原圖結構依據：居屋 2025 售樓簡介第 6 頁 · 淨樓底高度：2,550 mm
      </text>
      <line x1="0" y1="88" x2="1520" y2="88" stroke="#cbd5e1" stroke-width="1.5"/>
    </g>
  `);

  // Context Labels
  svgParts.push(`
    <text x="${px(-170)}" y="${py(1450)}" transform="rotate(-90 ${px(-170)} ${py(1450)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="16" font-weight="600" fill="#94a3b8" letter-spacing="2.5" text-anchor="middle">公共走廊</text>
    <text x="${px(3200)}" y="${py(-460)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="15" font-weight="600" fill="#94a3b8" letter-spacing="2" text-anchor="middle">電錶房及升降機大堂</text>
    <text x="${px(1050)}" y="${py(6550)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="15" font-weight="600" fill="#94a3b8" letter-spacing="2" text-anchor="middle">16室（毗鄰單位）</text>
    <text x="${px(4300)}" y="${py(5850)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="15" font-weight="600" fill="#94a3b8" letter-spacing="2" text-anchor="middle">通風井</text>
  `);

  // 1. ROOM FLOOR FILLS
  for (const room of plan.rooms) {
    const fill =
      room.floorType === 'oak'
        ? 'url(#woodPlanks)'
        : room.floorType === 'tile_bath'
          ? 'url(#bathTiles)'
          : 'url(#kitTiles)';
    for (const r of room.rects) {
      svgParts.push(
        `<rect x="${px(r.x1)}" y="${py(r.y1)}" width="${sc(r.x2 - r.x1)}" height="${sc(r.y2 - r.y1)}" fill="${fill}"/>`
      );
    }
  }

  // Subtle zone divider between Living and Foyer
  svgParts.push(
    `<line x1="${px(250)}" y1="${py(2690)}" x2="${px(1900)}" y2="${py(2690)}" stroke="#cbbba6" stroke-width="1.5" stroke-dasharray="7 6"/>`
  );

  // =========================================================================
  // 2. FURNITURE & FIXTURES (Architectural 2D Plan Symbols)
  // =========================================================================
  if (planId === 'planB') {
    // 2a. Foyer Full-Height Shoe & Display Cabinet (Plan B: X: 255..635, Y: 420..2280)
    svgParts.push(
      `<rect x="${px(255)}" y="${py(420)}" width="${sc(380)}" height="${sc(1860)}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<line x1="${px(305)}" y1="${py(420)}" x2="${px(305)}" y2="${py(2280)}" stroke="#94a3b8" stroke-width="1"/>`
    );
    svgParts.push(
      `<text x="${px(455)}" y="${py(1350)}" transform="rotate(-90 ${px(455)} ${py(1350)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="700" fill="#475569" text-anchor="middle">鞋櫃／飾櫃</text>`
    );

    // 2b. Living/Dining (Plan B: open 3-door hub + sofa shifted left)
    svgParts.push(
      `<rect x="${px(2050)}" y="${py(255)}" width="${sc(1900)}" height="${sc(770)}" rx="5" fill="#e5dfd5" stroke="#475569" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<rect x="${px(2050)}" y="${py(255)}" width="${sc(1900)}" height="${sc(175)}" fill="#d4ccc0" stroke="#475569" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<text x="${px(3000)}" y="${py(740)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="12" font-weight="700" fill="#334155" text-anchor="middle">梳化（1900×770）</text>`
    );

    svgParts.push(
      `<rect x="${px(1900)}" y="${py(2330)}" width="${sc(360)}" height="${sc(355)}" fill="#f8fafc" stroke="#3b2e26" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<line x1="${px(1900)}" y1="${py(2330)}" x2="${px(2260)}" y2="${py(2685)}" stroke="#cbd5e1" stroke-width="1"/>`
    );
    svgParts.push(
      `<rect x="${px(2260)}" y="${py(2310)}" width="${sc(1690)}" height="${sc(375)}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<rect x="${px(2480)}" y="${py(2605)}" width="${sc(1200)}" height="${sc(50)}" fill="#0f172a"/>`
    );
    svgParts.push(
      `<text x="${px(3105)}" y="${py(2485)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#475569" text-anchor="middle">電視及電視櫃（1690×375）</text>`
    );

    svgParts.push(
      `<rect x="${px(1150)}" y="${py(1310)}" width="${sc(320)}" height="${sc(140)}" rx="3" fill="#e2e8f0" stroke="#475569" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<rect x="${px(1150)}" y="${py(2030)}" width="${sc(320)}" height="${sc(140)}" rx="3" fill="#e2e8f0" stroke="#475569" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<rect x="${px(950)}" y="${py(1450)}" width="${sc(720)}" height="${sc(550)}" rx="4" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<text x="${px(1310)}" y="${py(1745)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="700" fill="#334155" text-anchor="middle">餐枱</text>`
    );

    // 2d. BEDROOM 3 (Plan B: 1220×1980 bed along upper windows + wardrobe + alcove cabinet)
    svgParts.push(
      `<rect x="${px(4630)}" y="${py(255)}" width="${sc(555)}" height="${sc(600)}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<line x1="${px(4630)}" y1="${py(255)}" x2="${px(5185)}" y2="${py(855)}" stroke="#cbd5e1" stroke-width="1.1"/>`
    );
    svgParts.push(
      `<line x1="${px(5185)}" y1="${py(255)}" x2="${px(4630)}" y2="${py(855)}" stroke="#cbd5e1" stroke-width="1.1"/>`
    );
    svgParts.push(
      `<text x="${px(4908)}" y="${py(560)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="700" fill="#475569" text-anchor="middle">衣櫃</text>`
    );
    svgParts.push(
      `<rect x="${px(5195)}" y="${py(255)}" width="${sc(1220)}" height="${sc(1980)}" fill="#f8fafc" stroke="#334155" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<rect x="${px(5225)}" y="${py(315)}" width="${sc(1160)}" height="${sc(1880)}" rx="4" fill="#ffffff" stroke="#475569" stroke-width="1.4"/>`
    );
    svgParts.push(
      `<rect x="${px(5320)}" y="${py(340)}" width="${sc(420)}" height="${sc(260)}" rx="4" fill="#f1f5f9" stroke="#64748b" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<rect x="${px(5860)}" y="${py(340)}" width="${sc(420)}" height="${sc(260)}" rx="4" fill="#f1f5f9" stroke="#64748b" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<line x1="${px(5225)}" y1="${py(840)}" x2="${px(6385)}" y2="${py(840)}" stroke="#94a3b8" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<text x="${px(5805)}" y="${py(1480)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#475569" text-anchor="middle">雙人床（1220×1980）</text>`
    );
    svgParts.push(
      `<rect x="${px(5765)}" y="${py(2255)}" width="${sc(640)}" height="${sc(425)}" fill="#ffffff" stroke="#334155" stroke-width="1.4" stroke-dasharray="5 3"/>`
    );
    svgParts.push(
      `<text x="${px(6085)}" y="${py(2480)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="700" fill="#475569" text-anchor="middle">儲物櫃</text>`
    );

    // 2e. BEDROOM 2 (Plan B: 910×1980 bed along lower windows + desk + 600mm hinged door vestibule)
    svgParts.push(
      `<rect x="${px(5505)}" y="${py(2785)}" width="${sc(910)}" height="${sc(1980)}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<rect x="${px(5535)}" y="${py(2825)}" width="${sc(850)}" height="${sc(1900)}" rx="4" fill="#f7e9e7" stroke="#8d6e63" stroke-width="1.4"/>`
    );
    svgParts.push(
      `<rect x="${px(5715)}" y="${py(2855)}" width="${sc(490)}" height="${sc(290)}" rx="4" fill="#ffffff" stroke="#64748b" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<line x1="${px(5535)}" y1="${py(3480)}" x2="${px(6385)}" y2="${py(3480)}" stroke="#94a3b8" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<text x="${px(5960)}" y="${py(4120)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="700" fill="#475569" text-anchor="middle">單人床（910×1980）</text>`
    );
    svgParts.push(
      `<rect x="${px(5045)}" y="${py(4000)}" width="${sc(450)}" height="${sc(760)}" fill="#ffffff" stroke="#334155" stroke-width="1.5"/>`
    );
    svgParts.push(
      `<text x="${px(5270)}" y="${py(4390)}" transform="rotate(-90 ${px(5270)} ${py(4390)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="700" fill="#475569" text-anchor="middle">書桌（450×760）</text>`
    );

    // 2f. BEDROOM 1 (Plan B: Rotated 90° Vertical Bunk / Loft 760×1980 in Left Alcove Against Bath Wall)
    svgParts.push(
      `<rect x="${px(3550)}" y="${py(2785)}" width="${sc(520)}" height="${sc(715)}" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>`
    );
    svgParts.push(
      `<text x="${px(3810)}" y="${py(3155)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="700" fill="#475569" text-anchor="middle">衣櫃</text>`
    );
    svgParts.push(
      `<rect x="${px(3550)}" y="${py(3520)}" width="${sc(520)}" height="${sc(1240)}" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>`
    );
    svgParts.push(
      `<text x="${px(3810)}" y="${py(4150)}" transform="rotate(-90 ${px(3810)} ${py(4150)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="700" fill="#475569" text-anchor="middle">書桌（520×1240）</text>`
    );
    // 5-step Loft Ladder on east side of vertical bunk (X: 4270..4350, Y: 3920..4300)
    svgParts.push(
      `<rect x="${px(4270)}" y="${py(3920)}" width="${sc(80)}" height="${sc(380)}" fill="#ede7dc" stroke="#334155" stroke-width="1.4"/>`
    );
    for (let i = 1; i <= 4; i++) {
      svgParts.push(
        `<line x1="${px(4270)}" y1="${py(3920 + i * 76)}" x2="${px(4350)}" y2="${py(3920 + i * 76)}" stroke="#334155" stroke-width="1.2"/>`
      );
    }
    // Dashed Vertical Loft Deck outline (X: 3545..4305, Y: 2785..4765)
    svgParts.push(
      `<rect x="${px(3545)}" y="${py(2785)}" width="${sc(760)}" height="${sc(1980)}" fill="none" stroke="#7c3aed" stroke-width="1.8" stroke-dasharray="7 5"/>`
    );
    svgParts.push(
      `<text x="${px(4175)}" y="${py(3800)}" transform="rotate(-90 ${px(4175)} ${py(3800)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="700" fill="#6d28d9" text-anchor="middle">高架床（760×1980 · 高1480）</text>`
    );
  } else {
  const isPlanC = planId === 'planC';
  // 2a. Plan A & Plan C Foyer: Handleless Cream/Walnut Sideboard + Connected Top Overhead Cabinets (Y: 255..2420) + Dogma F12 Bay
  svgParts.push(
    `<rect x="${px(255)}" y="${py(255)}" width="${sc(500)}" height="${sc(1055)}" fill="#f3e8da" stroke="#5a3e2a" stroke-width="1.8"/>`
  );
  svgParts.push(
    `<line x1="${px(735)}" y1="${py(255)}" x2="${px(735)}" y2="${py(1310)}" stroke="#78350f" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<text x="${px(495)}" y="${py(780)}" transform="rotate(-90 ${px(495)} ${py(780)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.2" font-weight="700" fill="#5a3e2a" text-anchor="middle">飾櫃（500×1055）</text>`
  );
  if (isPlanC) {
    svgParts.push(
      `<path d="M ${px(255)} ${py(1325)} H ${px(755)} V ${py(2340)} Q ${px(755)} ${py(2420)} ${px(675)} ${py(2420)} H ${px(255)} Z" fill="#f0f9ff" stroke="#0369a1" stroke-width="1.6" stroke-dasharray="6 4"/>`
    );
  } else {
    svgParts.push(
      `<rect x="${px(255)}" y="${py(1325)}" width="${sc(500)}" height="${sc(1095)}" fill="#f0f9ff" stroke="#0369a1" stroke-width="1.6" stroke-dasharray="6 4"/>`
    );
  }
  // 40 cm (400 mm) front walnut wheel-cover panel flush with display cabinet
  svgParts.push(
    `<rect x="${px(735)}" y="${py(1325)}" width="${sc(20)}" height="${sc(400)}" fill="#6f4e35" stroke="#3b2e26" stroke-width="1.2"/>`
  );
  // Connected top overhead cabinet spanning continuously over Sideboard + Bike Bay (Y: 255..2420, rounded SE R=80)
  svgParts.push(
    `<path d="M ${px(255)} ${py(255)} H ${px(755)} V ${py(2340)} Q ${px(755)} ${py(2420)} ${px(675)} ${py(2420)} H ${px(255)} Z" fill="none" stroke="#475569" stroke-width="1.3" stroke-dasharray="6 3"/>`
  );
  // Top-down schematic road bike icon inside 500×1100 bay (vertical wheels/frame + 420mm drop bars)
  svgParts.push(
    `<line x1="${px(505)}" y1="${py(1380)}" x2="${px(505)}" y2="${py(2060)}" stroke="#1e293b" stroke-width="3.2" stroke-linecap="round"/>`
  );
  svgParts.push(
    `<line x1="${px(295)}" y1="${py(1540)}" x2="${px(715)}" y2="${py(1540)}" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>`
  );
  svgParts.push(
    `<rect x="${px(295)}" y="${py(1540)}" width="${sc(22)}" height="${sc(110)}" rx="3" fill="#1e293b"/>`
  );
  svgParts.push(
    `<rect x="${px(693)}" y="${py(1540)}" width="${sc(22)}" height="${sc(110)}" rx="3" fill="#1e293b"/>`
  );
  svgParts.push(
    `<ellipse cx="${px(505)}" cy="${py(1960)}" rx="${sc(55)}" ry="${sc(70)}" fill="#334155"/>`
  );
  svgParts.push(
    `<text x="${px(505)}" y="${py(2210)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="800" fill="#0369a1" text-anchor="middle">DOGMA F12</text>`
  );
  svgParts.push(
    `<text x="${px(505)}" y="${py(2295)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.4" font-weight="700" fill="#0369a1" text-anchor="middle">墊高160拖鞋位 · 400木蓋板</text>`
  );

  // Location A — Shoe Cabinet (Plan A: IKEA BISSA 280×620×2550, R=45 NW/SW; Plan C: Full-height 610×380×2550 aligned north w/ D=340 TV cab, R=60 NW/SW)
  if (isPlanC) {
    svgParts.push(
      `<path d="M ${px(1580)} ${py(2350)} H ${px(1900)} V ${py(2960)} H ${px(1580)} Q ${px(1520)} ${py(2960)} ${px(1520)} ${py(2900)} V ${py(2410)} Q ${px(1520)} ${py(2350)} ${px(1580)} ${py(2350)} Z" fill="#d8b384" stroke="#6f4e35" stroke-width="1.6"/>`
    );
    svgParts.push(
      `<line x1="${px(1542)}" y1="${py(2410)}" x2="${px(1542)}" y2="${py(2900)}" stroke="#92400e" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<line x1="${px(1520)}" y1="${py(2655)}" x2="${px(1542)}" y2="${py(2655)}" stroke="#92400e" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<line x1="${px(1542)}" y1="${py(2410)}" x2="${px(1900)}" y2="${py(2960)}" stroke="#c2a382" stroke-width="0.9"/>`
    );
    svgParts.push(
      `<line x1="${px(1900)}" y1="${py(2350)}" x2="${px(1542)}" y2="${py(2900)}" stroke="#c2a382" stroke-width="0.9"/>`
    );
    svgParts.push(
      `<text x="${px(1720)}" y="${py(2655)}" transform="rotate(-90 ${px(1720)} ${py(2655)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.6" font-weight="800" fill="#5a3e2a" text-anchor="middle">條子鞋櫃</text>`
    );
    svgParts.push(
      `<text x="${px(1795)}" y="${py(2655)}" transform="rotate(-90 ${px(1795)} ${py(2655)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.0" font-weight="700" fill="#78350f" text-anchor="middle">610×380 · H2550</text>`
    );
  } else {
    svgParts.push(
      `<path d="M ${px(1665)} ${py(2340)} H ${px(1900)} V ${py(2960)} H ${px(1665)} Q ${px(1620)} ${py(2960)} ${px(1620)} ${py(2915)} V ${py(2385)} Q ${px(1620)} ${py(2340)} ${px(1665)} ${py(2340)} Z" fill="#f3e4cf" stroke="#78350f" stroke-width="1.6"/>`
    );
    svgParts.push(
      `<line x1="${px(1640)}" y1="${py(2385)}" x2="${px(1640)}" y2="${py(2915)}" stroke="#92400e" stroke-width="1.1"/>`
    );
    svgParts.push(
      `<text x="${px(1750)}" y="${py(2650)}" transform="rotate(-90 ${px(1750)} ${py(2650)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.4" font-weight="800" fill="#78350f" text-anchor="middle">鞋櫃</text>`
    );
    svgParts.push(
      `<text x="${px(1818)}" y="${py(2650)}" transform="rotate(-90 ${px(1818)} ${py(2650)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.4" font-weight="700" fill="#92400e" text-anchor="middle">280×620 · H2550</text>`
    );
  }

  // Location B — 1.6 m Fridge (X: 280..880, Y: 3370..3970) + Overhead Ceiling Cabinet (dashed X: 255..880, Y: 3370..3995)
  svgParts.push(
    `<rect x="${px(255)}" y="${py(3370)}" width="${sc(625)}" height="${sc(625)}" fill="none" stroke="#475569" stroke-width="1.2" stroke-dasharray="5 3"/>`
  );
  svgParts.push(
    `<rect x="${px(280)}" y="${py(3370)}" width="${sc(600)}" height="${sc(600)}" rx="4" fill="#cbd5e1" stroke="#334155" stroke-width="1.6"/>`
  );
  svgParts.push(
    `<line x1="${px(830)}" y1="${py(3370)}" x2="${px(830)}" y2="${py(3970)}" stroke="#475569" stroke-width="1.1"/>`
  );
  svgParts.push(
    `<text x="${px(555)}" y="${py(3640)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="800" fill="#0f172a" text-anchor="middle">雪櫃（高1600）</text>`
  );
  svgParts.push(
    `<text x="${px(555)}" y="${py(3745)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.4" font-weight="700" fill="#334155" text-anchor="middle">連頂吊櫃（高2550）</text>`
  );

  // Location C — Plan A: Small 14.5 cm Deep Cabinet; Plan C: Fluted Honey-Oak Grab-and-Go Foyer Hook Wall
  if (!isPlanC) {
    svgParts.push(
      `<rect x="${px(1755)}" y="${py(3665)}" width="${sc(145)}" height="${sc(330)}" fill="#f8fafc" stroke="#475569" stroke-width="1.5"/>`
    );
    svgParts.push(
      `<text x="${px(1827)}" y="${py(3830)}" transform="rotate(-90 ${px(1827)} ${py(3830)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="800" fill="#334155" text-anchor="middle">薄櫃 145</text>`
    );
  } else {
    svgParts.push(
      `<rect x="${px(1855)}" y="${py(3670)}" width="${sc(45)}" height="${sc(325)}" fill="#d8b384" stroke="#6f4e35" stroke-width="1.4"/>`
    );
    for (const hy of [3745, 3832, 3915]) {
      svgParts.push(
        `<line x1="${px(1825)}" y1="${py(hy)}" x2="${px(1855)}" y2="${py(hy)}" stroke="#334155" stroke-width="1.6"/>`
      );
      svgParts.push(
        `<circle cx="${px(1825)}" cy="${py(hy)}" r="${sc(12)}" fill="#334155"/>`
      );
    }
    svgParts.push(
      `<text x="${px(1790)}" y="${py(3830)}" transform="rotate(-90 ${px(1790)} ${py(3830)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.8" font-weight="800" fill="#5a3e2a" text-anchor="middle">掛牆掛鈎</text>`
    );
  }

  // U-Shaped Overhead Cabinets Above Kitchen Door & Bathroom Door (dashed, Z: 2070..2550)
  svgParts.push(
    `<rect x="${px(880)}" y="${py(3650)}" width="${sc(1020)}" height="${sc(350)}" fill="#f8fafc" fill-opacity="0.32" stroke="#475569" stroke-width="1.3" stroke-dasharray="5 3"/>`
  );
  svgParts.push(
    `<text x="${px(1390)}" y="${py(3795)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7" font-weight="800" fill="#334155" text-anchor="middle">廚房門上吊櫃</text>`
  );
  svgParts.push(
    `<rect x="${px(1620)}" y="${py(2960)}" width="${sc(280)}" height="${sc(690)}" fill="#f8fafc" fill-opacity="0.32" stroke="#475569" stroke-width="1.3" stroke-dasharray="5 3"/>`
  );
  svgParts.push(
    `<text x="${px(1760)}" y="${py(3305)}" transform="rotate(-90 ${px(1760)} ${py(3305)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.8" font-weight="800" fill="#334155" text-anchor="middle">浴室門上吊櫃</text>`
  );

  // 2b. Living/Dining: IKEA TÖRNSBORG Sofa-Bed (aligned dead-on with TV at X_center=3350)
  const sfx = 0;
  // Dashed extended sofa-bed outline
  svgParts.push(
    `<rect x="${px(2580 + sfx)}" y="${py(1205)}" width="${sc(1540)}" height="${sc(1000)}" rx="5" fill="#f5f0e6" fill-opacity="0.38" stroke="#b45309" stroke-width="1.6" stroke-dasharray="7 5"/>`
  );
  svgParts.push(
    `<text x="${px(3350 + sfx)}" y="${py(1690)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10" font-weight="800" fill="#92400e" text-anchor="middle">梳化床展開區</text>`
  );
  svgParts.push(
    `<text x="${px(3350 + sfx)}" y="${py(1795)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="700" fill="#92400e" text-anchor="middle">(1540×1950 · 605.861.02)</text>`
  );

  // IKEA TÖRNSBORG 2-Seat Sofa-Bed folded
  svgParts.push(
    `<rect x="${px(2580 + sfx)}" y="${py(255)}" width="${sc(1540)}" height="${sc(950)}" rx="4" fill="#dfd7c8" stroke="#475569" stroke-width="1.8"/>`
  );
  svgParts.push(
    `<rect x="${px(2580 + sfx)}" y="${py(255)}" width="${sc(70)}" height="${sc(950)}" fill="#d4b282" stroke="#78350f" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<rect x="${px(4050 + sfx)}" y="${py(255)}" width="${sc(70)}" height="${sc(950)}" fill="#d4b282" stroke="#78350f" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<rect x="${px(2650 + sfx)}" y="${py(255)}" width="${sc(1400)}" height="${sc(155)}" fill="#cfc5b4" stroke="#475569" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<line x1="${px(3350 + sfx)}" y1="${py(410)}" x2="${px(3350 + sfx)}" y2="${py(1205)}" stroke="#94a3b8" stroke-width="1.1"/>`
  );
  svgParts.push(
    `<text x="${px(3350 + sfx)}" y="${py(775)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11" font-weight="800" fill="#334155" text-anchor="middle">TÖRNSBORG 梳化床</text>`
  );
  svgParts.push(
    `<text x="${px(3350 + sfx)}" y="${py(885)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.2" font-weight="700" fill="#475569" text-anchor="middle">(1540×950)</text>`
  );

  // Samsung HW-Q950T Wireless Subwoofer (Plan A: left of sofa X=2335; Plan C: between sofa & 60×50 wardrobe X=4152)
  {
    const sbX = isPlanC ? 4152 : 2335;
    svgParts.push(
      `<rect x="${px(sbX)}" y="${py(270)}" width="${sc(210)}" height="${sc(403)}" rx="4" fill="#1e293b" stroke="#0f172a" stroke-width="1.5"/>`
    );
    svgParts.push(
      `<circle cx="${px(sbX + 105)}" cy="${py(471)}" r="${sc(60)}" fill="none" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 2"/>`
    );
    svgParts.push(
      `<text x="${px(sbX + 105)}" y="${py(471)}" transform="rotate(-90 ${px(sbX + 105)} ${py(471)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="800" fill="#f8fafc" text-anchor="middle">低音炮</text>`
    );
  }

  // Xiaomi Smart Air Purifier 4 Pro (Plan A only; removed in Plan C)
  if (!isPlanC) {
    svgParts.push(
      `<rect x="${px(4155)}" y="${py(280)}" width="${sc(275)}" height="${sc(275)}" rx="6" fill="#f8fafc" stroke="#334155" stroke-width="1.6"/>`
    );
    svgParts.push(
      `<circle cx="${px(4292)}" cy="${py(418)}" r="${sc(82)}" fill="#e2e8f0" stroke="#475569" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<circle cx="${px(4292)}" cy="${py(418)}" r="${sc(22)}" fill="#22c55e"/>`
    );
    svgParts.push(
      `<text x="${px(4292)}" y="${py(625)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.3" font-weight="800" fill="#0f172a" text-anchor="middle">空氣清新機</text>`
    );
    svgParts.push(
      `<text x="${px(4292)}" y="${py(705)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.8" font-weight="700" fill="#475569" text-anchor="middle">4 PRO</text>`
    );
  }

  if (isPlanC) {
    // Elevated TV Cabinet (H710 · D340, X: 1900..4020, Y: 2350..2690, NE R45) + Rounded Board-Game Cab + Enclosed Piano Drawer + Hinged Doors + Direct Soundbar
    svgParts.push(
      `<path d="M ${px(1900)} ${py(2350)} H ${px(3975)} Q ${px(4020)} ${py(2350)} ${px(4020)} ${py(2395)} V ${py(2690)} H ${px(1900)} Z" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>`
    );
    // Left 500mm Open Study Desk (X: 1900..2400, Y: 2350..2690) + Wall-Mounted Board-Game Cabinet (dashed Z1650+, NE R45)
    svgParts.push(
      `<rect x="${px(1900)}" y="${py(2350)}" width="${sc(500)}" height="${sc(340)}" fill="#f8fafc" stroke="#78350f" stroke-width="1.5"/>`
    );
    svgParts.push(
      `<path d="M ${px(1900)} ${py(2350)} H ${px(2355)} Q ${px(2400)} ${py(2350)} ${px(2400)} ${py(2395)} V ${py(2665)} H ${px(1900)} Z" fill="#d8b384" fill-opacity="0.28" stroke="#78350f" stroke-width="1.3" stroke-dasharray="5 3"/>`
    );
    // Open laptop indicator on study desk + 2 floating open shelves note
    svgParts.push(
      `<rect x="${px(1995)}" y="${py(2420)}" width="${sc(310)}" height="${sc(195)}" rx="3" fill="#e2e8f0" stroke="#334155" stroke-width="1"/>`
    );
    svgParts.push(
      `<text x="${px(2150)}" y="${py(2395)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="5.6" font-weight="800" fill="#5a3e2a" text-anchor="middle">掛牆櫃 高1650+ · R45</text>`
    );
    svgParts.push(
      `<text x="${px(2150)}" y="${py(2535)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="5.4" font-weight="700" fill="#1e293b" text-anchor="middle">手提電腦 · 兩層架</text>`
    );
    svgParts.push(
      `<text x="${px(2150)}" y="${py(2645)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="5.4" font-weight="700" fill="#475569" text-anchor="middle">500×340 · 抽屜</text>`
    );

    // West enclosed sheet-music cubby (X: 2400..2596)
    svgParts.push(
      `<rect x="${px(2400)}" y="${py(2350)}" width="${sc(196)}" height="${sc(332)}" fill="#f3eadc" fill-opacity="0.65" stroke="#78350f" stroke-width="0.9"/>`
    );
    // Dashed enclosed Yamaha P-125 pull-out drawer inside top section of TV cabinet (X: 2600..3966, Y: 2365..2665)
    svgParts.push(
      `<rect x="${px(2600)}" y="${py(2365)}" width="${sc(1366)}" height="${sc(300)}" fill="none" stroke="#0f172a" stroke-width="1.2" stroke-dasharray="5 3"/>`
    );
    // Hinged door front meeting line ticks (2400 | 2970 | 3540 | 3970)
    for (const dx of [2970, 3540, 3970]) {
      svgParts.push(
        `<line x1="${px(dx)}" y1="${py(2350)}" x2="${px(dx)}" y2="${py(2376)}" stroke="#334155" stroke-width="1"/>`
      );
    }
    // Direct-mounted Q950T soundbar on top of elevated TV cabinet + wall-mounted 55" LG CX (aligned dead-on w/ sofa at X=3350)
    svgParts.push(
      `<rect x="${px(2734)}" y="${py(2455)}" width="${sc(1232)}" height="${sc(138)}" rx="3" fill="#1e293b" stroke="#0f172a" stroke-width="1"/>`
    );
    svgParts.push(
      `<rect x="${px(2736)}" y="${py(2610)}" width="${sc(1228)}" height="${sc(48)}" fill="#05070b"/>`
    );
    svgParts.push(
      `<text x="${px(3350)}" y="${py(2415)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.9" font-weight="800" fill="#1e293b" text-anchor="middle">LG CX 55吋 + Q950T + P-125 圍邊琴架（高710·深340·無手柄）</text>`
    );

    // Full-height corner cabinet pocket (connected to elevated TV cab, fluted honey-oak handleless, NE R35 rounded, SE flush square against BR1 wall)
    svgParts.push(
      `<rect x="${px(3540)}" y="${py(2690)}" width="${sc(480)}" height="${sc(255)}" fill="#e6cfb2" stroke="#5c3d22" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<line x1="${px(3540)}" y1="${py(2690)}" x2="${px(4020)}" y2="${py(2945)}" stroke="#cbd5e1" stroke-width="1"/>`
    );
    svgParts.push(
      `<line x1="${px(4020)}" y1="${py(2690)}" x2="${px(3540)}" y2="${py(2945)}" stroke="#cbd5e1" stroke-width="1"/>`
    );
    svgParts.push(
      `<line x1="${px(4020)}" y1="${py(2700)}" x2="${px(4020)}" y2="${py(2945)}" stroke="#b45309" stroke-width="2.6"/>`
    );
    svgParts.push(
      `<text x="${px(3770)}" y="${py(2790)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="800" fill="#3b2e26" text-anchor="middle">轉角櫃</text>`
    );
    svgParts.push(
      `<text x="${px(3770)}" y="${py(2875)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.1" font-weight="700" fill="#92400e" text-anchor="middle">右側開 · NE R35</text>`
    );
  } else {
  // Extended TV Cabinet (X: 1900..4020, Y: 2340..2690, H400 × D350) + Full-Height Corner Cabinet (X: 3540..4020, Y: 2690..2945)
  svgParts.push(
    `<rect x="${px(1900)}" y="${py(2340)}" width="${sc(2120)}" height="${sc(350)}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>`
  );
  svgParts.push(
    `<line x1="${px(3540)}" y1="${py(2340)}" x2="${px(3540)}" y2="${py(2690)}" stroke="#64748b" stroke-width="1.4" stroke-dasharray="4 3"/>`
  );
  // Full-height corner cabinet pocket (front-accessible bottom + right-opening upper doors)
  svgParts.push(
    `<rect x="${px(3540)}" y="${py(2690)}" width="${sc(480)}" height="${sc(255)}" fill="#f8fafc" stroke="#3b2e26" stroke-width="1.8"/>`
  );
  svgParts.push(
    `<line x1="${px(3540)}" y1="${py(2690)}" x2="${px(4020)}" y2="${py(2945)}" stroke="#cbd5e1" stroke-width="1"/>`
  );
  svgParts.push(
    `<line x1="${px(4020)}" y1="${py(2690)}" x2="${px(3540)}" y2="${py(2945)}" stroke="#cbd5e1" stroke-width="1"/>`
  );
  svgParts.push(
    `<line x1="${px(4020)}" y1="${py(2690)}" x2="${px(4020)}" y2="${py(2945)}" stroke="#b45309" stroke-width="2.6"/>`
  );
  svgParts.push(
    `<text x="${px(3780)}" y="${py(2790)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="800" fill="#3b2e26" text-anchor="middle">轉角櫃</text>`
  );
  svgParts.push(
    `<text x="${px(3780)}" y="${py(2875)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.4" font-weight="700" fill="#92400e" text-anchor="middle">右側開</text>`
  );

  // Wooden open shelf plank + Samsung HW-Q950T soundbar + Wall-mounted 55" LG CX TV
  svgParts.push(
    `<rect x="${px(2680)}" y="${py(2485)}" width="${sc(1335)}" height="${sc(180)}" fill="#e8d5bc" stroke="#92400e" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<rect x="${px(2734)}" y="${py(2505)}" width="${sc(1232)}" height="${sc(138)}" rx="3" fill="#1e293b" stroke="#0f172a" stroke-width="1"/>`
  );
  svgParts.push(
    `<rect x="${px(2736)}" y="${py(2610)}" width="${sc(1228)}" height="${sc(48)}" fill="#05070b"/>`
  );
  // Nintendo Switch 2 (docked) on top of TV cabinet
  svgParts.push(
    `<rect x="${px(2180)}" y="${py(2460)}" width="${sc(272)}" height="${sc(70)}" rx="3" fill="#1e293b" stroke="#0f172a" stroke-width="1"/>`
  );
  svgParts.push(
    `<rect x="${px(2180)}" y="${py(2472)}" width="${sc(34)}" height="${sc(46)}" rx="2" fill="#38bdf8"/>`
  );
  svgParts.push(
    `<rect x="${px(2418)}" y="${py(2472)}" width="${sc(34)}" height="${sc(46)}" rx="2" fill="#fb7185"/>`
  );
  svgParts.push(
    `<text x="${px(2316)}" y="${py(2420)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.5" font-weight="800" fill="#0f172a" text-anchor="middle">SWITCH 2</text>`
  );
  svgParts.push(
    `<text x="${px(3348)}" y="${py(2430)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="800" fill="#1e293b" text-anchor="middle">LG CX 55吋 + Q950T · 電視櫃（高400·深350）</text>`
  );
  } // end isPlanC TV cabinet

  // 2c. IKEA ÅLHULT Dining Table (800 × 1200 -> 1700 mm extended) + 4 Chairs (Plan C expanded w/ 60 mm chair gaps)
  const ddx = isPlanC ? 140 : 0;
  const dLcx = isPlanC ? 30 : 0;
  const dRcx = isPlanC ? 250 : 0;
  // Dashed extended table area
  svgParts.push(
    `<rect x="${px(1125 + ddx)}" y="${py(1455)}" width="${sc(800)}" height="${sc(500)}" rx="5" fill="#f3eadc" fill-opacity="0.45" stroke="#92400e" stroke-width="1.6" stroke-dasharray="7 5"/>`
  );
  svgParts.push(
    `<text x="${px(1525 + ddx)}" y="${py(1685)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.6" font-weight="800" fill="#92400e" text-anchor="middle">展開區</text>`
  );
  svgParts.push(
    `<text x="${px(1525 + ddx)}" y="${py(1775)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8" font-weight="700" fill="#92400e" text-anchor="middle">(800×1700)</text>`
  );
  for (const cy of [375, 915]) {
    svgParts.push(
      `<rect x="${px(775 + dLcx)}" y="${py(cy)}" width="${sc(400)}" height="${sc(420)}" rx="4" fill="#e2e8f0" stroke="#475569" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<line x1="${px(815 + dLcx)}" y1="${py(cy)}" x2="${px(815 + dLcx)}" y2="${py(cy + 420)}" stroke="#94a3b8" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<rect x="${px(1875 + dRcx)}" y="${py(cy)}" width="${sc(400)}" height="${sc(420)}" rx="4" fill="#e2e8f0" stroke="#475569" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<line x1="${px(2235 + dRcx)}" y1="${py(cy)}" x2="${px(2235 + dRcx)}" y2="${py(cy + 420)}" stroke="#94a3b8" stroke-width="1.2"/>`
    );
  }
  svgParts.push(
    `<rect x="${px(1125 + ddx)}" y="${py(255)}" width="${sc(800)}" height="${sc(1200)}" rx="5" fill="#f3eadc" stroke="#57412b" stroke-width="1.8"/>`
  );
  svgParts.push(
    `<line x1="${px(1525 + ddx)}" y1="${py(255)}" x2="${px(1525 + ddx)}" y2="${py(1455)}" stroke="#d6c5ad" stroke-width="1"/>`
  );
  svgParts.push(
    `<text x="${px(1525 + ddx)}" y="${py(820)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10" font-weight="800" fill="#334155" text-anchor="middle">ÅLHULT</text>`
  );
  svgParts.push(
    `<text x="${px(1525 + ddx)}" y="${py(930)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="700" fill="#475569" text-anchor="middle">(800×1200)</text>`
  );

  if (isPlanC) {
    // 2c2 (Plan C). Zone "W" — Full-Height 60 × 50 cm Wardrobe flush next to Bedroom 3 (X: 4395..4995, Y: 255..755)
    svgParts.push(
      `<rect x="${px(4395)}" y="${py(255)}" width="${sc(600)}" height="${sc(500)}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<line x1="${px(4395)}" y1="${py(255)}" x2="${px(4995)}" y2="${py(755)}" stroke="#cbd5e1" stroke-width="1.1"/>`
    );
    svgParts.push(
      `<line x1="${px(4995)}" y1="${py(255)}" x2="${px(4395)}" y2="${py(755)}" stroke="#cbd5e1" stroke-width="1.1"/>`
    );
    svgParts.push(
      `<line x1="${px(4395)}" y1="${py(735)}" x2="${px(4995)}" y2="${py(735)}" stroke="#334155" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<line x1="${px(4695)}" y1="${py(735)}" x2="${px(4695)}" y2="${py(755)}" stroke="#334155" stroke-width="1.2"/>`
    );
    svgParts.push(
      `<text x="${px(4695)}" y="${py(485)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="800" fill="#334155" text-anchor="middle">衣櫃</text>`
    );
    svgParts.push(
      `<text x="${px(4695)}" y="${py(575)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.4" font-weight="700" fill="#475569" text-anchor="middle">600×500</text>`
    );
  } else {
  // 2c2. Custom Cabinets 1 & 2 (50cm deep, shifted west -160mm for BR3 122×190 bed, X: 4495..4995)
  svgParts.push(
    `<rect x="${px(4495)}" y="${py(255)}" width="${sc(500)}" height="${sc(680)}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>`
  );
  svgParts.push(
    `<line x1="${px(4495)}" y1="${py(255)}" x2="${px(4995)}" y2="${py(935)}" stroke="#cbd5e1" stroke-width="1.1"/>`
  );
  svgParts.push(
    `<line x1="${px(4995)}" y1="${py(255)}" x2="${px(4495)}" y2="${py(935)}" stroke="#cbd5e1" stroke-width="1.1"/>`
  );
  svgParts.push(
    `<text x="${px(4785)}" y="${py(575)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.5" font-weight="800" fill="#334155" text-anchor="middle">1號櫃</text>`
  );
  svgParts.push(
    `<text x="${px(4785)}" y="${py(675)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.5" font-weight="700" fill="#475569" text-anchor="middle">衣櫃</text>`
  );
  svgParts.push(
    `<rect x="${px(4495)}" y="${py(935)}" width="${sc(500)}" height="${sc(680)}" fill="#f3eadc" stroke="#57412b" stroke-width="1.8"/>`
  );
  svgParts.push(
    `<rect x="${px(4670)}" y="${py(1105)}" width="${sc(210)}" height="${sc(330)}" rx="3" fill="#e2e8f0" stroke="#334155" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<text x="${px(4785)}" y="${py(1045)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8" font-weight="800" fill="#334155" text-anchor="middle">2號櫃（高1125）</text>`
  );
  svgParts.push(
    `<text x="${px(4775)}" y="${py(1285)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.5" font-weight="700" fill="#1e293b" text-anchor="middle">手提電腦</text>`
  );
  svgParts.push(
    `<text x="${px(4785)}" y="${py(1535)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="700" fill="#57412b" text-anchor="middle">桌遊／鍵盤</text>`
  );
  // Dashed shared Yamaha P-125 piano drawer & east KB drawer indicators
  svgParts.push(
    `<rect x="${px(4505)}" y="${py(272)}" width="${sc(295)}" height="${sc(1326)}" fill="none" stroke="#0f172a" stroke-width="1.1" stroke-dasharray="5 3"/>`
  );
  svgParts.push(
    `<text x="${px(4550)}" y="${py(935)}" transform="rotate(-90 ${px(4550)} ${py(935)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="800" fill="#0f172a" text-anchor="middle">YAMAHA P-125</text>`
  );
  } // end isPlanC Zone W vs Cab 1 & 2

  // 2d. BEDROOM 3 (Full-room +350mm elevated storage cabinet floor + direct 1220×1900 mattress)
  svgParts.push(
    `<rect x="${px(5000)}" y="${py(250)}" width="${sc(1415)}" height="${sc(1915)}" fill="#f5ebd9" stroke="#b58d63" stroke-width="1.8"/>`
  );
  svgParts.push(
    `<rect x="${px(6110)}" y="${py(2165)}" width="${sc(305)}" height="${sc(615)}" fill="#f5ebd9" stroke="#b58d63" stroke-width="1.4"/>`
  );
  if (isPlanC) {
    // SE alcove trapdoor dashed outline + west hinge bar
    svgParts.push(
      `<rect x="${px(6132)}" y="${py(2190)}" width="${sc(261)}" height="${sc(565)}" fill="#fef3c7" fill-opacity="0.28" stroke="#92400e" stroke-width="1.1" stroke-dasharray="4 3"/>`
    );
    svgParts.push(
      `<line x1="${px(6132)}" y1="${py(2190)}" x2="${px(6132)}" y2="${py(2755)}" stroke="#78350f" stroke-width="2.2"/>`
    );
    // Floating platform Qi charger & small bedside lamp icons (north end)
    svgParts.push(
      `<circle cx="${px(6225)}" cy="${py(2255)}" r="${sc(46)}" fill="#1e293b" stroke="#64748b" stroke-width="0.9"/>`
    );
    svgParts.push(
      `<circle cx="${px(6255)}" cy="${py(2405)}" r="${sc(58)}" fill="#fffbeb" stroke="#a16207" stroke-width="1"/>`
    );
    // Ceiling/west-wall clothes hanging rail line (west of curtain X=6398)
    svgParts.push(
      `<line x1="${px(6110)}" y1="${py(2475)}" x2="${px(6375)}" y2="${py(2475)}" stroke="#334155" stroke-width="1.6"/>`
    );
    svgParts.push(
      `<circle cx="${px(6375)}" cy="${py(2475)}" r="${sc(14)}" fill="#334155"/>`
    );
    // Concise rotated labels inside alcove
    svgParts.push(
      `<text x="${px(6212)}" y="${py(2620)}" transform="rotate(-90 ${px(6212)} ${py(2620)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="5.7" font-weight="800" fill="#334155" text-anchor="middle">掛衣／充電台</text>`
    );
    svgParts.push(
      `<text x="${px(6318)}" y="${py(2620)}" transform="rotate(-90 ${px(6318)} ${py(2620)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="5.6" font-weight="800" fill="#92400e" text-anchor="middle">地台暗門</text>`
    );
  }
  // Double Mattress directly on elevated floor (1220 × 1900 mm, flush into east window recess X=6465)
  // Plan C shifts west edge to X=5245 to reserve 65mm curtain pocket between BR3 sliding door (5180) and bed
  const br3mx = isPlanC ? 5245 : 5195;
  const br3MatPoly = [
    `${px(br3mx)},${py(255)}`,
    `${px(6415)},${py(255)}`,
    `${px(6415)},${py(450)}`,
    `${px(6465)},${py(450)}`,
    `${px(6465)},${py(2155)}`,
    `${px(br3mx)},${py(2155)}`,
  ].join(' ');
  svgParts.push(
    `<polygon points="${br3MatPoly}" fill="#ffffff" stroke="#475569" stroke-width="1.6"/>`
  );
  svgParts.push(
    `<rect x="${px(br3mx + 65)}" y="${py(315)}" width="${sc(480)}" height="${sc(250)}" rx="4" fill="#f1f5f9" stroke="#64748b" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<rect x="${px(isPlanC ? 5890 : 5865)}" y="${py(315)}" width="${sc(480)}" height="${sc(250)}" rx="4" fill="#f1f5f9" stroke="#64748b" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<line x1="${px(br3mx)}" y1="${py(820)}" x2="${px(6465)}" y2="${py(820)}" stroke="#94a3b8" stroke-width="1.2"/>`
  );
  if (isPlanC) {
    // Two west-facing pull-out under-bed storage drawers (dashed overlay above mattress: Y: 768..1452 & 1458..2142)
    for (const [dy1, dy2, lbl] of [
      [768, 1452, '← 抽屜 1'],
      [1458, 2142, '← 抽屜 2'],
    ] as const) {
      svgParts.push(
        `<rect x="${px(5000)}" y="${py(dy1)}" width="${sc(600)}" height="${sc(dy2 - dy1)}" fill="#fef3c7" fill-opacity="0.26" stroke="#92400e" stroke-width="1.3" stroke-dasharray="5 3"/>`
      );
      svgParts.push(
        `<line x1="${px(5000)}" y1="${py(dy1)}" x2="${px(5000)}" y2="${py(dy2)}" stroke="#78350f" stroke-width="2.6"/>`
      );
      svgParts.push(
        `<text x="${px(5435)}" y="${py((dy1 + dy2) / 2)}" transform="rotate(-90 ${px(5435)} ${py((dy1 + dy2) / 2)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="800" fill="#78350f" text-anchor="middle">${lbl}</text>`
      );
    }
  }
  if (isPlanC) {
    const drawCurtainWave = (x1: number, y1: number, x2: number, y2: number, waves: number, ampMm = 26) => {
      const pts: string[] = [];
      for (let i = 0; i <= waves * 2; i++) {
        const t = i / (waves * 2);
        const dir = i % 2 === 0 ? -1 : 1;
        if (Math.abs(x2 - x1) >= Math.abs(y2 - y1)) {
          pts.push(`${px(x1 + (x2 - x1) * t)},${py((y1 + y2) / 2 + dir * ampMm)}`);
        } else {
          pts.push(`${px((x1 + x2) / 2 + dir * ampMm)},${py(y1 + (y2 - y1) * t)}`);
        }
      }
      svgParts.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="#b45309" stroke-width="1.5" stroke-linejoin="round"/>`);
    };
    drawCurtainWave(4385, 4820, 4845, 4820, 6, 20); // BR1 south window curtain
    drawCurtainWave(6425, 2875, 6425, 4570, 14, 24); // BR2 east window curtain
    drawCurtainWave(6425, 458, 6425, 2602, 16, 24); // BR3 east window curtain
    drawCurtainWave(5212, 262, 5212, 2154, 15, 22); // BR3 sliding-door privacy curtain
  }
  svgParts.push(
    `<text x="${px(5805)}" y="${py(1440)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#475569" text-anchor="middle">床褥（1220×1900）</text>`
  );
  svgParts.push(
    `<text x="${px(5805)}" y="${py(1555)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.5" font-weight="700" fill="#92400e" text-anchor="middle">設於 +350mm 儲物地台</text>`
  );

  // 2e. BEDROOM 2 (Bed vertical ADJACENT TO RIGHT WINDOWS -> vertical arm of "L", 910 × 1900 mm · Blush Accent)
  svgParts.push(
    `<rect x="${px(5545)}" y="${py(2865)}" width="${sc(910)}" height="${sc(1900)}" fill="#ffffff" stroke="#334155" stroke-width="1.8"/>`
  );
  svgParts.push(
    `<rect x="${px(5575)}" y="${py(2905)}" width="${sc(840)}" height="${sc(1820)}" rx="4" fill="#f7e9e7" stroke="#8d6e63" stroke-width="1.4"/>`
  );
  svgParts.push(
    `<rect x="${px(5755)}" y="${py(2935)}" width="${sc(490)}" height="${sc(290)}" rx="4" fill="#ffffff" stroke="#64748b" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<line x1="${px(5575)}" y1="${py(3530)}" x2="${px(6415)}" y2="${py(3530)}" stroke="#94a3b8" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<text x="${px(5995)}" y="${py(4150)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9.5" font-weight="700" fill="#475569" text-anchor="middle">單人床（910×1900）</text>`
  );
  // Full-height 50cm deep west-facing wardrobe between north wall and BR2 bed (500 × 610 mm)
  svgParts.push(
    `<rect x="${px(5530)}" y="${py(2245)}" width="${sc(500)}" height="${sc(610)}" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>`
  );
  svgParts.push(
    `<line x1="${px(5552)}" y1="${py(2245)}" x2="${px(5552)}" y2="${py(2855)}" stroke="#334155" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<line x1="${px(5530)}" y1="${py(2550)}" x2="${px(5552)}" y2="${py(2550)}" stroke="#334155" stroke-width="1.2"/>`
  );
  svgParts.push(
    `<line x1="${px(5552)}" y1="${py(2245)}" x2="${px(6030)}" y2="${py(2855)}" stroke="#cbd5e1" stroke-width="1.1"/>`
  );
  svgParts.push(
    `<line x1="${px(6030)}" y1="${py(2245)}" x2="${px(5552)}" y2="${py(2855)}" stroke="#cbd5e1" stroke-width="1.1"/>`
  );
  svgParts.push(
    `<text x="${px(5790)}" y="${py(2515)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="9" font-weight="700" fill="#475569" text-anchor="middle">衣櫃</text>`
  );
  svgParts.push(
    `<text x="${px(5790)}" y="${py(2595)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.5" font-weight="700" fill="#475569" text-anchor="middle">(500×610)</text>`
  );

  // 2f. BEDROOM 1 (Bunk / Loft Bed 1900 × 1060 mm: left gaming desk + 2 monitors + under-desk PC + gaming chair + right 50cm wardrobe)
  svgParts.push(
    `<rect x="${px(3550)}" y="${py(3710)}" width="${sc(600)}" height="${sc(1050)}" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>`
  );
  // Dual 24" monitors along west desk edge (North Landscape 540mm + South Vertical 315mm)
  svgParts.push(
    `<rect x="${px(3666)}" y="${py(3805)}" width="${sc(48)}" height="${sc(540)}" rx="2" transform="rotate(5 ${px(3690)} ${py(4075)})" fill="#0f172a"/>`
  );
  svgParts.push(
    `<rect x="${px(3676)}" y="${py(4368)}" width="${sc(48)}" height="${sc(315)}" rx="2" transform="rotate(-10 ${px(3700)} ${py(4525)})" fill="#0f172a"/>`
  );
  // Keyboard & mouse schematic (full-size 160×445 keyboard, 130×75 mouse)
  svgParts.push(
    `<rect x="${px(3860)}" y="${py(3890)}" width="${sc(160)}" height="${sc(445)}" rx="2" fill="#cbd5e1" stroke="#334155" stroke-width="1"/>`
  );
  svgParts.push(
    `<rect x="${px(3885)}" y="${py(4415)}" width="${sc(130)}" height="${sc(75)}" rx="3" fill="#1e293b"/>`
  );
  // Dashed under-desk PC tower
  svgParts.push(
    `<rect x="${px(3590)}" y="${py(4485)}" width="${sc(460)}" height="${sc(220)}" rx="3" fill="#e2e8f0" fill-opacity="0.55" stroke="#0369a1" stroke-width="1.2" stroke-dasharray="4 2"/>`
  );
  svgParts.push(
    `<text x="${px(3820)}" y="${py(4610)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.8" font-weight="800" fill="#0369a1" text-anchor="middle">PC</text>`
  );
  svgParts.push(
    `<text x="${px(3795)}" y="${py(4180)}" transform="rotate(-90 ${px(3795)} ${py(4180)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.2" font-weight="800" fill="#475569" text-anchor="middle">書桌 · 雙 24吋 螢幕</text>`
  );
  // Sculpted top-down racing gaming chair facing west (-X)
  svgParts.push(
    `<rect x="${px(4195)}" y="${py(4015)}" width="${sc(405)}" height="${sc(440)}" rx="6" fill="#1e293b" stroke="#0f172a" stroke-width="1.3"/>`
  );
  svgParts.push(
    `<rect x="${px(4195)}" y="${py(4015)}" width="${sc(405)}" height="${sc(52)}" rx="2" fill="#dc2626"/>`
  );
  svgParts.push(
    `<rect x="${px(4195)}" y="${py(4403)}" width="${sc(405)}" height="${sc(52)}" rx="2" fill="#dc2626"/>`
  );
  svgParts.push(
    `<rect x="${px(4520)}" y="${py(4055)}" width="${sc(75)}" height="${sc(360)}" rx="2" fill="#dc2626"/>`
  );
  // Right under-loft 50cm wardrobe with west-facing bypass SLIDING doors
  svgParts.push(
    `<rect x="${px(4995)}" y="${py(3710)}" width="${sc(500)}" height="${sc(1050)}" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>`
  );
  svgParts.push(
    `<rect x="${px(5008)}" y="${py(3726)}" width="${sc(14)}" height="${sc(528)}" fill="#cbd5e1" stroke="#334155" stroke-width="1.1"/>`
  );
  svgParts.push(
    `<rect x="${px(4990)}" y="${py(4216)}" width="${sc(14)}" height="${sc(528)}" fill="#e2e8f0" stroke="#334155" stroke-width="1.1"/>`
  );
  svgParts.push(
    `<text x="${px(5260)}" y="${py(4185)}" transform="rotate(-90 ${px(5260)} ${py(4185)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.4" font-weight="700" fill="#475569" text-anchor="middle">衣櫃（500×1050）</text>`
  );
  svgParts.push(
    `<text x="${px(5360)}" y="${py(4185)}" transform="rotate(-90 ${px(5360)} ${py(4185)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="700" fill="#0369a1" text-anchor="middle">三扇趟門</text>`
  );
  // 5-step Loft Ladder shifted LEFT (X: 3555..3935, Y: 3625..3705)
  svgParts.push(
    `<rect x="${px(3555)}" y="${py(3625)}" width="${sc(380)}" height="${sc(80)}" fill="#ede7dc" stroke="#334155" stroke-width="1.4"/>`
  );
  for (let i = 1; i <= 4; i++) {
    svgParts.push(
      `<line x1="${px(3555 + i * 76)}" y1="${py(3625)}" x2="${px(3555 + i * 76)}" y2="${py(3705)}" stroke="#334155" stroke-width="1.2"/>`
    );
  }
  // Dashed Upper Loft Deck outline (X: 3545..5495, Y: 3705..4765)
  svgParts.push(
    `<rect x="${px(3545)}" y="${py(3705)}" width="${sc(1950)}" height="${sc(1060)}" fill="none" stroke="#7c3aed" stroke-width="1.8" stroke-dasharray="7 5"/>`
  );
  svgParts.push(
    `<text x="${px(4520)}" y="${py(3865)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#6d28d9" text-anchor="middle">高架床（1900×1060 · 高1480）</text>`
  );

  // 2g. Plan A: 4 Wall-Mounted Split-Type Air Conditioners (overhead dashed symbols)
  const drawSplitAC = (x1: number, y1: number, x2: number, y2: number, ventY: number) => {
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    svgParts.push(
      `<rect x="${px(x1)}" y="${py(y1)}" width="${sc(x2 - x1)}" height="${sc(y2 - y1)}" rx="3" fill="#f0f9ff" fill-opacity="0.88" stroke="#0284c7" stroke-width="1.5" stroke-dasharray="5 3"/>`
    );
    svgParts.push(
      `<line x1="${px(x1 + 35)}" y1="${py(ventY)}" x2="${px(x2 - 35)}" y2="${py(ventY)}" stroke="#0369a1" stroke-width="1.3"/>`
    );
    svgParts.push(
      `<text x="${px(cx)}" y="${py(cy + 14)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="800" fill="#0369a1" text-anchor="middle">分體冷氣</text>`
    );
  };
  drawSplitAC(2900, 255, 3800, 465, 425); // Living room top wall (above sofa, centered at X=3350)
  drawSplitAC(5405, 255, 6205, 455, 415); // Bedroom 3 top wall (above headboard)
  drawSplitAC(3680, 3030, 4480, 3230, 3190); // Bedroom 1 north wall (above door lintel)
  drawSplitAC(5590, 4570, 6390, 4770, 4610); // Bedroom 2 south wall

  } // end planA vs planB furniture

  // 2h. BATHROOM FIXTURES + Tall White Storage Cabinet
  const sh = FIXTURES.shower;
  const ch = sh.chamferMm;
  const showerPoly = [
    `${px(sh.x1)},${py(sh.y1)}`,
    `${px(sh.x2 - ch)},${py(sh.y1)}`,
    `${px(sh.x2)},${py(sh.y1 + ch)}`,
    `${px(sh.x2)},${py(sh.y2)}`,
    `${px(sh.x1)},${py(sh.y2)}`,
  ].join(' ');
  svgParts.push(`<polygon points="${showerPoly}" fill="#bcc7d2" stroke="#334155" stroke-width="2"/>`);
  svgParts.push(`<circle cx="${px(sh.x1 + 320)}" cy="${py(sh.y2 - 320)}" r="7" fill="none" stroke="#475569" stroke-width="1.8"/>`);
  svgParts.push(`<circle cx="${px(sh.x1 + 320)}" cy="${py(sh.y2 - 320)}" r="2" fill="#475569"/>`);
  // Tall cabinet just above shower (Plan B only; removed in Plan A)
  if (planId === 'planB') {
    svgParts.push(
      `<rect x="${px(1990)}" y="${py(3680)}" width="${sc(310)}" height="${sc(235)}" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>`
    );
  }

  const wc = FIXTURES.toilet;
  svgParts.push(
    `<rect x="${px(wc.centerX - 190)}" y="${py(wc.backY - 190)}" width="${sc(380)}" height="${sc(180)}" rx="5" fill="#ffffff" stroke="#334155" stroke-width="2"/>`
  );
  svgParts.push(
    `<ellipse cx="${px(wc.centerX)}" cy="${py(wc.backY - 390)}" rx="${sc(175)}" ry="${sc(230)}" fill="#ffffff" stroke="#334155" stroke-width="2"/>`
  );
  svgParts.push(
    `<ellipse cx="${px(wc.centerX)}" cy="${py(wc.backY - 405)}" rx="${sc(115)}" ry="${sc(155)}" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.3"/>`
  );

  if (planId === 'planB') {
    const van = FIXTURES.vanity;
    svgParts.push(
      `<rect x="${px(van.rightX - van.depthMm)}" y="${py(van.centerY - van.widthMm / 2)}" width="${sc(van.depthMm)}" height="${sc(van.widthMm)}" rx="6" fill="#ffffff" stroke="#334155" stroke-width="2"/>`
    );
    svgParts.push(
      `<ellipse cx="${px(van.rightX - van.depthMm / 2 - 20)}" cy="${py(van.centerY)}" rx="${sc(135)}" ry="${sc(195)}" fill="#f8fafc" stroke="#64748b" stroke-width="1.5"/>`
    );
    svgParts.push(`<circle cx="${px(van.rightX - 70)}" cy="${py(van.centerY)}" r="4.5" fill="#334155"/>`);
  } else {
    // Water tube service space behind washer (X: 2845..3450, Y: 2775..2850)
    svgParts.push(
      `<rect x="${px(2845)}" y="${py(2775)}" width="${sc(605)}" height="${sc(75)}" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.1" stroke-dasharray="4 2"/>`
    );
    svgParts.push(`<circle cx="${px(3070)}" cy="${py(2812)}" r="3.2" fill="#475569"/>`);
    svgParts.push(`<circle cx="${px(3210)}" cy="${py(2812)}" r="2.8" fill="#0284c7"/>`);
    // Washing machine under platform (600×450 mm, X: 2845..3445, Y: 2850..3300)
    svgParts.push(
      `<rect x="${px(2845)}" y="${py(2850)}" width="${sc(600)}" height="${sc(450)}" fill="#cbd5e1" fill-opacity="0.7" stroke="#334155" stroke-width="1.4" stroke-dasharray="5 3"/>`
    );
    // Under-platform storage cabinet footprints
    svgParts.push(
      `<rect x="${px(2650)}" y="${py(2782)}" width="${sc(190)}" height="${sc(518)}" fill="#f3eadc" fill-opacity="0.7" stroke="#78350f" stroke-width="1.1" stroke-dasharray="4 2"/>`
    );
    svgParts.push(
      `<rect x="${px(1993)}" y="${py(2782)}" width="${sc(657)}" height="${sc(210)}" fill="#f3eadc" fill-opacity="0.7" stroke="#78350f" stroke-width="1.1" stroke-dasharray="4 2"/>`
    );
    // Continuous L-shaped walnut/espresso platform extending all the way behind the 65 cm door
    const platPoly = [
      `${px(1993)},${py(2777)}`,
      `${px(3452)},${py(2777)}`,
      `${px(3452)},${py(3315)}`,
      `${px(2650)},${py(3315)}`,
      `${px(2650)},${py(3002)}`,
      `${px(1993)},${py(3002)}`,
    ].join(' ');
    svgParts.push(
      `<polygon points="${platPoly}" fill="#e8dfd3" fill-opacity="0.72" stroke="#5a3e2a" stroke-width="2"/>`
    );
    // Countertop sink basin & chrome faucet over washer
    svgParts.push(
      `<rect x="${px(2895)}" y="${py(2875)}" width="${sc(500)}" height="${sc(370)}" rx="8" fill="#ffffff" stroke="#334155" stroke-width="1.6"/>`
    );
    svgParts.push(
      `<rect x="${px(2925)}" y="${py(2905)}" width="${sc(440)}" height="${sc(310)}" rx="6" fill="#f1f5f9" stroke="#64748b" stroke-width="1.1"/>`
    );
    svgParts.push(`<circle cx="${px(3145)}" cy="${py(2830)}" r="3.6" fill="#334155"/>`);
    svgParts.push(
      `<text x="${px(3145)}" y="${py(3060)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.8" font-weight="800" fill="#1e293b" text-anchor="middle">洗手盆／洗衣機</text>`
    );
    svgParts.push(
      `<text x="${px(3145)}" y="${py(3145)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.2" font-weight="700" fill="#475569" text-anchor="middle">（600×450 連喉位）</text>`
    );
    svgParts.push(
      `<text x="${px(2322)}" y="${py(2915)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.8" font-weight="800" fill="#78350f" text-anchor="middle">地台下櫃</text>`
    );
    svgParts.push(
      `<text x="${px(2745)}" y="${py(3090)}" transform="rotate(-90 ${px(2745)} ${py(3090)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.2" font-weight="800" fill="#78350f" text-anchor="middle">地台下櫃</text>`
    );
  }

  // 2i. KITCHEN FIXTURES (Plan B: L-shape washer/hob/sink; Plan A: U-shape DW/sink/centered dual induction+oven/15cm right arm)
  if (planId === 'planB') {
    svgParts.push(
      `<rect x="${px(230)}" y="${py(4350)}" width="${sc(525)}" height="${sc(1200)}" fill="#e2e8f0" stroke="#334155" stroke-width="1.8"/>`
    );
    svgParts.push(
      `<rect x="${px(250)}" y="${py(4380)}" width="${sc(480)}" height="${sc(570)}" rx="4" fill="#64748b" stroke="#1e293b" stroke-width="1.4"/>`
    );
    svgParts.push(
      `<text x="${px(490)}" y="${py(4680)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="700" fill="#ffffff" text-anchor="middle">洗衣機</text>`
    );

    const kc = FIXTURES.kitchenCounter;
    svgParts.push(
      `<rect x="${px(kc.x1)}" y="${py(kc.y1)}" width="${sc(kc.x2 - kc.x1)}" height="${sc(kc.y2 - kc.y1)}" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>`
    );
    // 2-burner gas hob
    svgParts.push(
      `<rect x="${px(780)}" y="${py(5640)}" width="${sc(420)}" height="${sc(440)}" rx="4" fill="#0f172a" stroke="#334155" stroke-width="1.4"/>`
    );
    svgParts.push(`<circle cx="${px(900)}" cy="${py(5860)}" r="9" fill="none" stroke="#94a3b8" stroke-width="1.5"/>`);
    svgParts.push(`<circle cx="${px(1080)}" cy="${py(5860)}" r="9" fill="none" stroke="#94a3b8" stroke-width="1.5"/>`);
    // Sink basin
    svgParts.push(
      `<rect x="${px(kc.sinkCenterX - 210)}" y="${py(kc.sinkCenterY - 190)}" width="${sc(420)}" height="${sc(380)}" rx="6" fill="#334155" stroke="#0f172a" stroke-width="1.6"/>`
    );
  } else {
    // Continuous L-shaped counter polygon (60cm left, 60cm south)
    const lPoly = [
      `${px(230)},${py(4090)}`,
      `${px(830)},${py(4090)}`,
      `${px(830)},${py(5550)}`,
      `${px(1895)},${py(5550)}`,
      `${px(1895)},${py(6145)}`,
      `${px(230)},${py(6145)}`,
    ].join(' ');
    svgParts.push(`<polygon points="${lPoly}" fill="#e2e8f0" stroke="#334155" stroke-width="2"/>`);

    // Location A — Under-counter Dishwasher (X: 245..815, Y: 4105..4700)
    svgParts.push(
      `<rect x="${px(245)}" y="${py(4105)}" width="${sc(570)}" height="${sc(595)}" rx="4" fill="#cbd5e1" stroke="#334155" stroke-width="1.4" stroke-dasharray="5 3"/>`
    );
    svgParts.push(
      `<text x="${px(530)}" y="${py(4375)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.2" font-weight="800" fill="#0f172a" text-anchor="middle">洗碗機</text>`
    );
    svgParts.push(
      `<text x="${px(530)}" y="${py(4475)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.4" font-weight="700" fill="#475569" text-anchor="middle">檯面下嵌</text>`
    );

    // Location B — Single-bowl Stainless Sink + Faucet (X: 330..730, Y: 4840..5440)
    svgParts.push(
      `<rect x="${px(330)}" y="${py(4840)}" width="${sc(400)}" height="${sc(600)}" rx="6" fill="#334155" stroke="#0f172a" stroke-width="1.6"/>`
    );
    svgParts.push(
      `<rect x="${px(352)}" y="${py(4865)}" width="${sc(356)}" height="${sc(550)}" rx="4" fill="#475569" stroke="#94a3b8" stroke-width="1"/>`
    );
    svgParts.push(`<circle cx="${px(280)}" cy="${py(5140)}" r="4.2" fill="#0f172a"/>`);
    svgParts.push(
      `<text x="${px(530)}" y="${py(5155)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="8.5" font-weight="800" fill="#f8fafc" text-anchor="middle">星盆</text>`
    );

    // Location C — Centered Larger Dual Induction Cooktop + Under-Cooktop Oven (X_center = 1290)
    svgParts.push(
      `<rect x="${px(990)}" y="${py(5560)}" width="${sc(600)}" height="${sc(560)}" fill="none" stroke="#64748b" stroke-width="1.2" stroke-dasharray="4 3"/>`
    );
    svgParts.push(
      `<rect x="${px(925)}" y="${py(5615)}" width="${sc(730)}" height="${sc(450)}" rx="5" fill="#0f172a" stroke="#334155" stroke-width="1.5"/>`
    );
    for (const ix of [1115, 1465]) {
      svgParts.push(`<circle cx="${px(ix)}" cy="${py(5835)}" r="${sc(110)}" fill="none" stroke="#94a3b8" stroke-width="1.6"/>`);
      svgParts.push(`<circle cx="${px(ix)}" cy="${py(5835)}" r="${sc(58)}" fill="none" stroke="#64748b" stroke-width="1.1"/>`);
    }
    svgParts.push(
      `<text x="${px(1290)}" y="${py(6015)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="7.2" font-weight="800" fill="#e2e8f0" text-anchor="middle">雙頭電磁爐＋焗爐</text>`
    );

    if (planId !== 'planC') {
      // Wall-Mounted L-Shaped Corner Open Shelf (between sink and induction cooktop)
      const shelfPoly = [
        `${px(235)},${py(5465)}`,
        `${px(455)},${py(5465)}`,
        `${px(455)},${py(5915)}`,
        `${px(900)},${py(5915)}`,
        `${px(900)},${py(6135)}`,
        `${px(235)},${py(6135)}`,
      ].join(' ');
      svgParts.push(
        `<polygon points="${shelfPoly}" fill="#e8d5bc" fill-opacity="0.72" stroke="#92400e" stroke-width="1.3" stroke-dasharray="4 2"/>`
      );
      svgParts.push(
        `<text x="${px(345)}" y="${py(5795)}" transform="rotate(-90 ${px(345)} ${py(5795)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.0" font-weight="800" fill="#78350f" text-anchor="middle">掛牆 L 形層架</text>`
      );
    } else {
      // Plan C: Electric Water Kettle (beside sink) + Electric Rice Cooker (SW corner)
      svgParts.push(
        `<rect x="${px(290)}" y="${py(5618)}" width="${sc(34)}" height="${sc(34)}" rx="2" fill="#1e293b"/>`
      );
      svgParts.push(
        `<line x1="${px(472)}" y1="${py(5635)}" x2="${px(502)}" y2="${py(5635)}" stroke="#475569" stroke-width="2.4" stroke-linecap="round"/>`
      );
      svgParts.push(
        `<circle cx="${px(400)}" cy="${py(5635)}" r="${sc(88)}" fill="#cbd5e1" stroke="#334155" stroke-width="1.5"/>`
      );
      svgParts.push(
        `<circle cx="${px(400)}" cy="${py(5635)}" r="${sc(64)}" fill="#e2e8f0" stroke="#64748b" stroke-width="1"/>`
      );
      svgParts.push(
        `<text x="${px(400)}" y="${py(5639)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="5.6" font-weight="800" fill="#0f172a" text-anchor="middle">電熱水壺</text>`
      );

      svgParts.push(
        `<rect x="${px(555)}" y="${py(5765)}" width="${sc(260)}" height="${sc(300)}" rx="${sc(36)}" fill="#f8fafc" stroke="#334155" stroke-width="1.6"/>`
      );
      svgParts.push(
        `<rect x="${px(590)}" y="${py(5855)}" width="${sc(190)}" height="${sc(175)}" rx="${sc(20)}" fill="#1e293b" stroke="#475569" stroke-width="1"/>`
      );
      svgParts.push(
        `<rect x="${px(615)}" y="${py(5782)}" width="${sc(140)}" height="${sc(52)}" rx="2" fill="#0f172a"/>`
      );
      svgParts.push(
        `<text x="${px(685)}" y="${py(5952)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.4" font-weight="800" fill="#f8fafc" text-anchor="middle">電飯煲</text>`
      );
    }
  }

  // =========================================================================
  // 3. EXTERIOR FEATURES (Architectural Fins & A/C Hoods)
  // =========================================================================
  for (const ext of EXTERIOR_FEATURES) {
    const isHood = ext.kind === 'ac_hood';
    svgParts.push(
      `<rect x="${px(ext.x1)}" y="${py(ext.y1)}" width="${sc(ext.x2 - ext.x1)}" height="${sc(ext.y2 - ext.y1)}" fill="${isHood ? '#f8fafc' : '#1e293b'}" stroke="#0f172a" stroke-width="${isHood ? '2' : '1.5'}"/>`
    );
    if (isHood) {
      svgParts.push(
        `<text x="${px((ext.x1 + ext.x2) / 2)}" y="${py((ext.y1 + ext.y2) / 2 + 30)}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="12" font-weight="700" fill="#475569" text-anchor="middle">A/C</text>`
      );
    }
  }
  // Middle 375mm architectural louver frame between upper & lower A/C hoods
  svgParts.push(`
    <rect x="${px(6615)}" y="${py(1150)}" width="${sc(375)}" height="${sc(2680)}" fill="none" stroke="#334155" stroke-width="1.6"/>
    <line x1="${px(6765)}" y1="${py(1150)}" x2="${px(6765)}" y2="${py(3830)}" stroke="#334155" stroke-width="1.2"/>
    <rect x="${px(6615)}" y="${py(2610)}" width="${sc(375)}" height="${sc(260)}" fill="#cbd5e1" fill-opacity="0.4" stroke="#334155" stroke-width="1.2"/>
  `);
  // Architectural feature outer bracket at X = 7690 (matches HOS Booklet Page 6)
  svgParts.push(`
    <line x1="${px(7690)}" y1="${py(125)}" x2="${px(7690)}" y2="${py(4900)}" stroke="#475569" stroke-width="1.4"/>
    <line x1="${px(7140)}" y1="${py(125)}" x2="${px(7690)}" y2="${py(125)}" stroke="#475569" stroke-width="1.4"/>
    <line x1="${px(7140)}" y1="${py(4900)}" x2="${px(7690)}" y2="${py(4900)}" stroke="#475569" stroke-width="1.4"/>
    <rect x="${px(7690) - 12}" y="${py(2512) - 165}" width="24" height="330" fill="#faf8f4"/>
    <text x="${px(7690) + 5}" y="${py(2512)}" transform="rotate(-90 ${px(7690) + 5} ${py(2512)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14" font-weight="600" fill="#475569" letter-spacing="1.2" text-anchor="middle">建築裝飾線條</text>
  `);

  // =========================================================================
  // 4. WALLS (cut at +1200mm) & WINDOWS
  // =========================================================================
  for (const wb of plan.wallBoxes) {
    if (wb.zBottom > 1200) continue;
    const isWood = wb.finish === 'wood';
    const fill = isWood
      ? '#c48a54'
      : wb.kind === 'structural'
        ? '#1e293b'
        : wb.kind === 'non_alterable'
          ? 'url(#nonAlterableHatch)'
          : wb.kind === 'party'
            ? 'url(#partyHatch)'
            : 'url(#partitionHatch)';
    const stroke = isWood ? '#78350f' : wb.kind === 'non_alterable' ? '#7f1d1d' : '#0f172a';
    svgParts.push(
      `<rect x="${px(wb.x1)}" y="${py(wb.y1)}" width="${sc(wb.x2 - wb.x1)}" height="${sc(wb.y2 - wb.y1)}" fill="${fill}" stroke="${stroke}" stroke-width="1"/>`
    );
  }

  for (const win of WINDOWS) {
    // BR3 upper A/C pane shares the exact footprint of BR3 lower A/C pane at the +1200mm cut plane
    if (win.id === 'win-br3-ac-upper') continue;
    const x = px(win.x1);
    const y = py(win.y1);
    const w = sc(win.x2 - win.x1);
    const h = sc(win.y2 - win.y1);
    // BR2 A/C window sits high above solid wall (Z: 1880..2350) — overlay dashed indicator over the wall
    if (win.highTransomOnly && win.id === 'win-br2-ac-upper') {
      svgParts.push(
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#bae6fd" fill-opacity="0.45" stroke="#0369a1" stroke-width="1.4" stroke-dasharray="4 3"/>`
      );
      svgParts.push(
        `<text x="${(x + w / 2).toFixed(1)}" y="${(y + h / 2).toFixed(1)}" transform="rotate(-90 ${(x + w / 2).toFixed(1)} ${(y + h / 2).toFixed(1)})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="6.2" font-weight="800" fill="#0c4a6e" text-anchor="middle" dominant-baseline="central">HI A/C</text>`
      );
      continue;
    }
    svgParts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e0f2fe" stroke="#0369a1" stroke-width="2"/>`);
    if (win.orientation === 'east') {
      svgParts.push(`<line x1="${x + w * 0.35}" y1="${y}" x2="${x + w * 0.35}" y2="${y + h}" stroke="#0284c7" stroke-width="1.8"/>`);
      svgParts.push(`<line x1="${x + w * 0.65}" y1="${y}" x2="${x + w * 0.65}" y2="${y + h}" stroke="#0284c7" stroke-width="1.8"/>`);
      for (let i = 1; i < win.panels; i++) {
        const my = y + (h * i) / win.panels;
        svgParts.push(`<line x1="${x}" y1="${my}" x2="${x + w}" y2="${my}" stroke="#0f172a" stroke-width="2.5"/>`);
      }
    } else {
      svgParts.push(`<line x1="${x}" y1="${y + h * 0.35}" x2="${x + w}" y2="${y + h * 0.35}" stroke="#0284c7" stroke-width="1.8"/>`);
      svgParts.push(`<line x1="${x}" y1="${y + h * 0.65}" x2="${x + w}" y2="${y + h * 0.65}" stroke="#0284c7" stroke-width="1.8"/>`);
    }
  }

  // Pipe duct [X]
  const pd = PIPE_DUCT;
  svgParts.push(
    `<rect x="${px(pd.x1)}" y="${py(pd.y1)}" width="${sc(pd.x2 - pd.x1)}" height="${sc(pd.y2 - pd.y1)}" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>`
  );
  svgParts.push(`<line x1="${px(pd.x1)}" y1="${py(pd.y1)}" x2="${px(pd.x2)}" y2="${py(pd.y2)}" stroke="#0f172a" stroke-width="1.6"/>`);
  svgParts.push(`<line x1="${px(pd.x2)}" y1="${py(pd.y1)}" x2="${px(pd.x1)}" y2="${py(pd.y2)}" stroke="#0f172a" stroke-width="1.6"/>`);

  // =========================================================================
  // 5. DOORS (Hinged Swings + Glass Sliding Tracks)
  // =========================================================================
  const drawDoorTag = (xMm: number, yMm: number, label: string, tone: 'wood' | 'glass' = 'glass') => {
    const w = Math.max(48, label.length * 6.4 + 14);
    const bg = tone === 'wood' ? '#fffbeb' : '#f0f9ff';
    const border = tone === 'wood' ? '#d97706' : '#38bdf8';
    const color = tone === 'wood' ? '#92400e' : '#0369a1';
    svgParts.push(`
      <g transform="translate(${px(xMm)}, ${py(yMm)})">
        <rect x="${-w / 2}" y="-9.5" width="${w}" height="19" rx="4" fill="${bg}" fill-opacity="0.95" stroke="${border}" stroke-width="1.2"/>
        <text x="0" y="3.5" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="10.5" font-weight="800" fill="${color}" text-anchor="middle">${label}</text>
      </g>
    `);
  };

  // 5a. Main Entrance (bottom-hinged at 250, 3340 swinging inward +X per Booklet p.6 — slate grey finish)
  {
    const hx = px(250);
    const hy = py(3340);
    const r = sc(900);
    svgParts.push(`<rect x="${hx}" y="${hy - sc(45)}" width="${r}" height="${sc(45)}" fill="#6d7074" stroke="#334155" stroke-width="1.5"/>`);
    svgParts.push(`<path d="M ${hx} ${hy - r} A ${r} ${r} 0 0 1 ${hx + r} ${hy}" fill="none" stroke="#475569" stroke-width="1.6" stroke-dasharray="6 4"/>`);
    drawDoorTag(680, 3000, '大門 900 mm', 'wood');
  }
  // 5b. Bathroom Door (Plan B: 800mm at 2860; Plan A: 650mm at 3010)
  if (planId === 'planB') {
    const hx = px(1985);
    const hy = py(2860);
    const r = sc(800);
    svgParts.push(`<rect x="${hx}" y="${hy}" width="${r}" height="${sc(38)}" fill="#b45309" stroke="#78350f" stroke-width="1.5"/>`);
    svgParts.push(`<path d="M ${hx + r} ${hy} A ${r} ${r} 0 0 1 ${hx} ${hy + r}" fill="none" stroke="#92400e" stroke-width="1.6" stroke-dasharray="6 4"/>`);
    drawDoorTag(2385, 3040, '800 mm', 'wood');
  } else {
    const hx = px(1985);
    const hy = py(3010);
    const r = sc(650);
    svgParts.push(`<rect x="${hx}" y="${hy}" width="${r}" height="${sc(38)}" fill="#b45309" stroke="#78350f" stroke-width="1.5"/>`);
    svgParts.push(`<path d="M ${hx + r} ${hy} A ${r} ${r} 0 0 1 ${hx} ${hy + r}" fill="none" stroke="#92400e" stroke-width="1.6" stroke-dasharray="6 4"/>`);
    drawDoorTag(2310, 3230, '650 mm', 'wood');
  }
  // 5c. Kitchen Door (Restored original 850mm wood hinged fire door in all plans)
  {
    const hx = px(1755);
    const hy = py(4085);
    const r = sc(850);
    svgParts.push(`<rect x="${hx - sc(42)}" y="${hy}" width="${sc(42)}" height="${r}" fill="#b45309" stroke="#78350f" stroke-width="1.5"/>`);
    svgParts.push(`<path d="M ${hx - r} ${hy} A ${r} ${r} 0 0 0 ${hx} ${hy + r}" fill="none" stroke="#92400e" stroke-width="1.6" stroke-dasharray="6 4"/>`);
    drawDoorTag(1330, 3910, '廚房門 850 mm', 'wood');
  }
  if (planId === 'planB') {
    // 5d. Bedroom 3 Clear-Glass Sliding Door (X: 4550..4625, Y: 1080..1880)
    svgParts.push(
      `<rect x="${px(4574)}" y="${py(1080)}" width="${sc(28)}" height="${sc(800)}" fill="#bae6fd" stroke="#3b2e26" stroke-width="2"/>`
    );
    svgParts.push(
      `<line x1="${px(4588)}" y1="${py(1180)}" x2="${px(4588)}" y2="${py(1530)}" stroke="#3b2e26" stroke-width="1.6"/>`
    );
    drawDoorTag(4365, 1520, '800 mm', 'glass');
    // 5e. Bedroom 2 Frosted-Glass Hinged Door (hinged at 5040, 2345, width 600mm, swings +X inward)
    {
      const hx = px(5040);
      const hy = py(2345);
      const r = sc(600);
      svgParts.push(`<rect x="${hx}" y="${hy}" width="${r}" height="${sc(36)}" fill="#cbd5e1" stroke="#3b2e26" stroke-width="1.6"/>`);
      svgParts.push(`<path d="M ${hx + r} ${hy} A ${r} ${r} 0 0 1 ${hx} ${hy + r}" fill="none" stroke="#475569" stroke-width="1.6" stroke-dasharray="6 4"/>`);
      drawDoorTag(4775, 2645, '600 mm', 'glass');
    }
    // 5f. Bedroom 1 Frosted-Glass Hinged Door (hinged at 4965, 3145, width 560mm, swings +Y inward)
    {
      const hx = px(4965);
      const hy = py(3145);
      const r = sc(560);
      svgParts.push(`<rect x="${hx - sc(36)}" y="${hy}" width="${sc(36)}" height="${r}" fill="#cbd5e1" stroke="#3b2e26" stroke-width="1.6"/>`);
      svgParts.push(`<path d="M ${hx - r} ${hy} A ${r} ${r} 0 0 0 ${hx} ${hy + r}" fill="none" stroke="#475569" stroke-width="1.6" stroke-dasharray="6 4"/>`);
      drawDoorTag(4685, 2975, '560 mm', 'glass');
    }
  } else {
    // 5d. Bedroom 3 Full-Height Warm Natural Wood 3-Section Sliding Door on +350mm floor (X: 5005..5180)
    svgParts.push(
      `<rect x="${px(5005)}" y="${py(250)}" width="${sc(175)}" height="${sc(1915)}" fill="#f5e8d8" fill-opacity="0.78" stroke="#8c5a32" stroke-width="1.6"/>`
    );
    for (const [tx, py1] of [
      [5009, 268],
      [5067, 880],
      [5125, 1493],
    ]) {
      svgParts.push(
        `<rect x="${px(tx)}" y="${py(py1)}" width="${sc(52)}" height="${sc(654)}" fill="#dbeafe" stroke="#8c5a32" stroke-width="1.9"/>`
      );
    }
    svgParts.push(
      `<line x1="${px(5151)}" y1="${py(1600)}" x2="${px(5151)}" y2="${py(2020)}" stroke="#8c5a32" stroke-width="1.6"/>`
    );
    drawDoorTag(4735, 1810, '三扇趟門 1915 mm', 'glass');
    // 5e. Bedroom 2 Frosted-Glass Hinged Door (top-hinged at 4825, 2270, width 650mm, swings +X)
    {
      const hx = px(4825);
      const hy = py(2270);
      const r = sc(650);
      svgParts.push(`<rect x="${hx}" y="${hy}" width="${r}" height="${sc(36)}" fill="#cbd5e1" stroke="#3b2e26" stroke-width="1.6"/>`);
      svgParts.push(`<path d="M ${hx + r} ${hy} A ${r} ${r} 0 0 1 ${hx} ${hy + r}" fill="none" stroke="#475569" stroke-width="1.6" stroke-dasharray="6 4"/>`);
      drawDoorTag(4565, 2595, '650 mm', 'glass');
    }
    // 5f. Bedroom 1 Frosted-Glass Hinged Door (right-hinged at 4680, 3025, width 650mm, swings +Y)
    {
      const hx = px(4680);
      const hy = py(3025);
      const r = sc(650);
      svgParts.push(`<rect x="${hx - sc(36)}" y="${hy}" width="${sc(36)}" height="${r}" fill="#cbd5e1" stroke="#3b2e26" stroke-width="1.6"/>`);
      svgParts.push(`<path d="M ${hx - r} ${hy} A ${r} ${r} 0 0 0 ${hx} ${hy + r}" fill="none" stroke="#475569" stroke-width="1.6" stroke-dasharray="6 4"/>`);
      drawDoorTag(4355, 2855, '650 mm', 'glass');
    }
  }

  // =========================================================================
  // 6. ROOM LABELS
  // =========================================================================
  const drawRoomLabel = (xMm: number, yMm: number, title: string, area: string, w = 148) => {
    svgParts.push(`
      <g transform="translate(${px(xMm)}, ${py(yMm)})">
        <rect x="${-w / 2}" y="-24" width="${w}" height="48" rx="7" fill="#ffffff" fill-opacity="0.9" stroke="#cbd5e1" stroke-width="1"/>
        <text x="0" y="-4" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="800" fill="#0f172a" text-anchor="middle">${title}</text>
        <text x="0" y="15" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="11.5" font-weight="700" fill="#0369a1" text-anchor="middle">${area}</text>
      </g>
    `);
  };
  if (planId === 'planB') {
    drawRoomLabel(2700, 1580, '客／飯廳', '11.01 m² · 118.5 呎', 150);
    drawRoomLabel(1420, 3420, '玄關', '2.16 m² · 23.3 呎', 128);
    drawRoomLabel(4910, 1460, '睡房 3（主人房）', '3.82 m² · 41.1 呎', 118);
    drawRoomLabel(5275, 3420, '睡房 2', '3.13 m² · 33.7 呎', 100);
    drawRoomLabel(4690, 4440, '睡房 1（高架床）', '2.63 m² · 28.3 呎', 118);
    drawRoomLabel(2720, 3420, '浴室', '2.94 m² · 31.6 呎', 128);
    drawRoomLabel(1160, 4960, '廚房', '3.28 m² · 35.3 呎', 128);
  } else {
    drawRoomLabel(2250, 1780, '客／飯廳', '11.77 m² · 126.7 呎', 132);
    drawRoomLabel(1320, 3560, '玄關', '2.16 m² · 23.3 呎', 120);
    drawRoomLabel(5805, 980, '睡房 3（地台房）', '3.01 m² · 32.4 呎', 116);
    drawRoomLabel(5180, 3250, '睡房 2', '3.06 m² · 33.0 呎', 104);
    drawRoomLabel(4085, 3395, '睡房 1（高架床）', '2.93 m² · 31.5 呎', 116);
    drawRoomLabel(2930, 3660, '浴室', '2.94 m² · 31.6 呎', 124);
    drawRoomLabel(1290, 4880, '廚房', '3.28 m² · 35.3 呎', 118);
  }

  // =========================================================================
  // 7. ARCHITECTURAL DIMENSION CHAINS (Page 6 Envelope + 3-Bedroom Partitions)
  // =========================================================================
  const dimColor = '#b91c1c';
  const drawHDim = (x1: number, x2: number, yRef: number, yLine: number, label: string, labelAbove = true) => {
    const X1 = px(x1), X2 = px(x2), YL = py(yLine), YR = py(yRef);
    const mid = (X1 + X2) / 2;
    const ty = labelAbove ? YL - 8 : YL + 18;
    svgParts.push(`
      <line x1="${X1}" y1="${YR}" x2="${X1}" y2="${YL + (YL < YR ? -8 : 8)}" stroke="${dimColor}" stroke-width="1" stroke-opacity="0.6"/>
      <line x1="${X2}" y1="${YR}" x2="${X2}" y2="${YL + (YL < YR ? -8 : 8)}" stroke="${dimColor}" stroke-width="1" stroke-opacity="0.6"/>
      <line x1="${X1}" y1="${YL}" x2="${X2}" y2="${YL}" stroke="${dimColor}" stroke-width="1.5"/>
      <line x1="${X1 - 4}" y1="${YL + 4}" x2="${X1 + 4}" y2="${YL - 4}" stroke="${dimColor}" stroke-width="1.8"/>
      <line x1="${X2 - 4}" y1="${YL + 4}" x2="${X2 + 4}" y2="${YL - 4}" stroke="${dimColor}" stroke-width="1.8"/>
      <rect x="${mid - 23}" y="${ty - 13}" width="46" height="16" rx="3" fill="#faf8f4" fill-opacity="0.88"/>
      <text x="${mid}" y="${ty}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="${dimColor}" text-anchor="middle">${label}</text>
    `);
  };

  const drawVDim = (y1: number, y2: number, xRef: number, xLine: number, label: string, labelLeft = true) => {
    const Y1 = py(y1), Y2 = py(y2), XL = px(xLine), XR = px(xRef);
    const mid = (Y1 + Y2) / 2;
    const tx = labelLeft ? XL - 10 : XL + 10;
    svgParts.push(`
      <line x1="${XR}" y1="${Y1}" x2="${XL + (XL < XR ? -8 : 8)}" y2="${Y1}" stroke="${dimColor}" stroke-width="1" stroke-opacity="0.6"/>
      <line x1="${XR}" y1="${Y2}" x2="${XL + (XL < XR ? -8 : 8)}" y2="${Y2}" stroke="${dimColor}" stroke-width="1" stroke-opacity="0.6"/>
      <line x1="${XL}" y1="${Y1}" x2="${XL}" y2="${Y2}" stroke="${dimColor}" stroke-width="1.5"/>
      <line x1="${XL - 4}" y1="${Y1 + 4}" x2="${XL + 4}" y2="${Y1 - 4}" stroke="${dimColor}" stroke-width="1.8"/>
      <line x1="${XL - 4}" y1="${Y2 + 4}" x2="${XL + 4}" y2="${Y2 - 4}" stroke="${dimColor}" stroke-width="1.8"/>
      <text x="${tx}" y="${mid}" transform="rotate(-90 ${tx} ${mid})" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="${dimColor}" text-anchor="middle">${label}</text>
    `);
  };

  // Top external chain
  drawHDim(0, 250, 0, -210, '250');
  drawHDim(250, 6415, 0, -210, '6165');
  drawHDim(6415, 6615, 0, -210, '200');
  drawHDim(6615, 6990, 0, -210, '375');

  if (planId === 'planB') {
    drawHDim(250, 4550, 1180, 1180, '4300');
    drawHDim(4625, 6415, 1780, 1780, '1790');
    drawHDim(250, 1900, 2900, 2900, '1650', false);
    drawHDim(1985, 3455, 2180, 2180, '1470');
    drawHDim(3540, 4355, 2980, 2980, '815');
    drawHDim(4405, 4965, 3960, 3960, '560');
    drawHDim(5040, 6415, 3760, 3760, '1375');
  } else {
    // New Living vs BR3 split horizontal dimensions
    drawHDim(250, 5000, 2265, 2265, '4750');
    drawHDim(5180, 6465, 2060, 2060, '1285');

    // Foyer, Bath, TV Cab, BR1 & BR2 horizontal widths
    drawHDim(250, 1900, 3190, 3190, '1650', false);
    drawHDim(1985, 3455, 3420, 3420, '1470', false);
    drawHDim(3540, 4750, 3585, 3585, '1210', false);
    drawHDim(5535, 6465, 3360, 3360, '930', false);
  }

  // Bottom exterior chain + official 295 mm structural pier callout above kitchen window
  drawHDim(1755, 2050, 5025, 5130, '295', true);
  drawHDim(0, 225, 5280, 5280, '225', false);
  drawHDim(225, 1900, 5280, 5280, '1675', false);
  drawHDim(1900, 2050, 5280, 5280, '150', false);
  drawHDim(2050, 6415, 5280, 5280, '4365', false);
  drawHDim(6415, 6615, 5025, 5280, '200', false);

  // Left vertical chain
  drawVDim(0, 250, 0, -320, '250');
  drawVDim(250, 4000, 0, -320, '3750');
  drawVDim(4000, 4085, 0, -320, '85');
  drawVDim(4085, 6150, 0, -320, '2065');
  drawVDim(6150, 6250, 0, -320, '100');

  // Interior vertical dimensions
  drawVDim(2775, 4775, 3370, 3370, '2000');
  if (planId === 'planB') {
    drawVDim(255, 2235, 6320, 6320, '1980');
    drawVDim(2785, 4765, 6320, 6320, '1980');
    drawVDim(3145, 4775, 4470, 4470, '1630', false);
  } else {
    drawVDim(255, 2155, 6320, 6320, '1900');
    drawVDim(2865, 4765, 5635, 5635, '1900', false);
    drawVDim(3025, 4775, 3630, 3630, '1750', false);
  }

  // Right vertical chain
  drawVDim(0, 250, 7140, 7460, '250', false);
  drawVDim(250, 4775, 7140, 7460, '4525', false);
  drawVDim(4775, 5025, 7140, 7460, '250', false);

  // =========================================================================
  // 8. RIGHT SIDEBAR: COMPASS, SPACE SCHEDULE (3 BEDROOMS), LEGEND, SCALE
  // =========================================================================
  const sx = 1785;

  // 8a. Orientation Card
  svgParts.push(`
    <g transform="translate(${sx}, 75)" filter="url(#cardShadow)">
      <rect x="0" y="0" width="535" height="215" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="26" y="36" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="15.5" font-weight="800" fill="#0f172a" letter-spacing="1">坐向及採光分析</text>
      <g transform="translate(105, 126)">
        <circle cx="0" cy="0" r="56" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="0" cy="0" r="42" fill="none" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3 3"/>
        <g transform="rotate(${FLAT_METADATA.northAngleOnPlanDeg})">
          <polygon points="0,-48 -12,-6 0,-15 12,-6" fill="#dc2626"/>
          <polygon points="0,48 -12,6 0,15 12,6" fill="#94a3b8"/>
          <text x="0" y="-56" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="15" font-weight="900" fill="#dc2626" text-anchor="middle">北</text>
        </g>
      </g>
      <text x="195" y="86" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="15.5" font-weight="700" fill="#1e293b">主外牆坐向：東東南（120°）</text>
      <text x="195" y="112" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13.5" fill="#475569">睡房 2 及睡房 3 享有東向</text>
      <text x="195" y="132" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13.5" fill="#475569">早晨陽光；睡房 1 設獨立</text>
      <text x="195" y="152" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13.5" fill="#475569">南向通風井採光窗。</text>
      <text x="195" y="182" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="600" fill="#0369a1">玻璃房門及趟門可將自然</text>
      <text x="195" y="200" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" font-weight="600" fill="#0369a1">採光引入客廳位置。</text>
    </g>
  `);

  // 8b. Space Schedule Card (3 Bedrooms)
  const areas = plan.areas;
  svgParts.push(`
    <g transform="translate(${sx}, 312)" filter="url(#cardShadow)">
      <rect x="0" y="0" width="535" height="445" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="26" y="38" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="15.5" font-weight="800" fill="#0f172a" letter-spacing="1">${plan.shortLabel} — 三房間隔面積一覽</text>
      <line x1="26" y1="54" x2="509" y2="54" stroke="#e2e8f0" stroke-width="1.5"/>

      <g font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5">
        <text x="26" y="84" font-weight="700" fill="#1e293b">客／飯廳及玄關</text>
        <text x="509" y="84" font-weight="700" fill="#0f172a" text-anchor="end">${areas.livingAndFoyerSqm.toFixed(2)} m²（${areas.livingAndFoyerSqft} 呎）</text>
        <text x="26" y="104" font-size="12" fill="#64748b">${
          planId === 'planB'
            ? '客廳闊 4,300 mm · 梳化 1900×770 · 電視牆及三門中樞'
            : planId === 'planC'
              ? '高身電視琴櫃（P-125）· 掛牆桌遊櫃 · 條子弧形鞋櫃'
              : 'TÖRNSBORG 梳化床 · ÅLHULT 餐枱 · 55吋 LG CX · 空氣清新機'
        }</text>

        <text x="26" y="138" font-weight="700" fill="#1e293b">睡房 3（主人房 · 沿上窗）</text>
        <text x="509" y="138" font-weight="700" fill="#0f172a" text-anchor="end">${areas.bedroom3Sqm.toFixed(2)} m²（${areas.bedroom3Sqft} 呎）</text>
        <text x="26" y="158" font-size="12" fill="#64748b">${
          planId === 'planB'
            ? '靠窗雙人床（1220×1980）· 600mm 衣櫃及凹位櫃'
            : planId === 'planC'
              ? '+350mm 地台（雙抽屜＋凹位暗門）· 掛衣充電台 · 1220×1900 床褥'
              : '+350mm 儲物地台 · 雙人床褥 1220×1900 · 三扇木框玻璃趟門'
        }</text>

        <text x="26" y="192" font-weight="700" fill="#1e293b">睡房 2（靠右大窗）</text>
        <text x="509" y="192" font-weight="700" fill="#0f172a" text-anchor="end">${areas.bedroom2Sqm.toFixed(2)} m²（${areas.bedroom2Sqft} 呎）</text>
        <text x="26" y="212" font-size="12" fill="#64748b">${
          planId === 'planB'
            ? '靠下窗單人床（910×1980）· 書桌 450×760 · 600mm 掩門'
            : '單人床（910×1900）· 50cm 深西向衣櫃 · 650mm 房門'
        }</text>

        <text x="26" y="246" font-weight="700" fill="#1e293b">睡房 1（高架床 · 靠左牆）</text>
        <text x="509" y="246" font-weight="700" fill="#0f172a" text-anchor="end">${areas.bedroom1Sqm.toFixed(2)} m²（${areas.bedroom1Sqft} 呎）</text>
        <text x="26" y="266" font-size="12" fill="#64748b">${
          planId === 'planB'
            ? '左牆凹位高架床（760×1980）· 560mm 掩門'
            : '高架床（1900×1060）· 雙 24吋 螢幕書桌 · 趟門衣櫃 · 650mm 房門'
        }</text>

        <text x="26" y="300" font-weight="700" fill="#1e293b">廚房及浴室</text>
        <text x="509" y="300" font-weight="700" fill="#0f172a" text-anchor="end">${(areas.kitchenSqm + areas.bathroomSqm).toFixed(2)} m²（${(areas.kitchenSqft + areas.bathroomSqft).toFixed(1)} 呎）</text>
        <text x="26" y="320" font-size="12" fill="#64748b">${
          planId === 'planB'
            ? `廚房（${areas.kitchenSqft.toFixed(1)} 呎）· 浴室淋浴間、坐廁及鏡櫃（${areas.bathroomSqft.toFixed(1)} 呎）`
            : 'L形廚房（開放層架／洗碗機／雙頭電磁爐＋焗爐）· 浴室 60×45 洗衣機'
        }</text>

        <line x1="26" y1="344" x2="509" y2="344" stroke="#cbd5e1" stroke-width="1.5"/>

        <text x="26" y="376" font-size="15.5" font-weight="800" fill="#0f172a">室內淨可用面積</text>
        <text x="509" y="376" font-size="15.5" font-weight="800" fill="#0369a1" text-anchor="end">${areas.internalTotalSqm.toFixed(2)} m²（約 ${Math.round(areas.internalTotalSqft)} 呎）</text>

        <text x="26" y="408" font-size="14.5" font-weight="700" fill="#334155">預算實用面積（居屋官方參考）</text>
        <text x="509" y="408" font-size="14.5" font-weight="700" fill="#334155" text-anchor="end">約 ${areas.saleableEstSqm.toFixed(1)} m²（約 ${areas.saleableEstSqft} 呎）</text>

        <text x="26" y="432" font-size="12.5" fill="#64748b">淨樓底高度：2,550 mm（2.55 m）· 樓板：160–250 mm</text>
      </g>
    </g>
  `);

  // 8c. Wall & Symbol Legend Card
  svgParts.push(`
    <g transform="translate(${sx}, 780)" filter="url(#cardShadow)">
      <rect x="0" y="0" width="535" height="${planId !== 'planB' ? 338 : 320}" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="26" y="38" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="15.5" font-weight="800" fill="#0f172a" letter-spacing="1">圖例及間隔牆身指引</text>
      <line x1="26" y1="54" x2="509" y2="54" stroke="#e2e8f0" stroke-width="1.5"/>

      <rect x="26" y="76" width="44" height="22" fill="#1e293b" stroke="#0f172a" stroke-width="1"/>
      <text x="86" y="93" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="#1e293b">結構主力牆（承重牆 · 不可改動）</text>
      ${
        planId !== 'planB'
          ? `
      <rect x="26" y="110" width="44" height="22" fill="url(#nonAlterableHatch)" stroke="#7f1d1d" stroke-width="1"/>
      <text x="86" y="127" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="#991b1b">廚廁間隔牆（85 mm · 不可改動）</text>

      <rect x="26" y="144" width="44" height="22" fill="url(#partitionHatch)" stroke="#0f172a" stroke-width="1"/>
      <text x="86" y="161" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="#334155">新增 75 mm 睡房間牆（可改動）</text>

      <rect x="26" y="178" width="44" height="22" fill="url(#partyHatch)" stroke="#0f172a" stroke-width="1"/>
      <text x="86" y="195" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="#334155">16室共用分隔牆（100 mm）</text>

      <rect x="26" y="212" width="44" height="22" fill="#bae6fd" stroke="#3b2e26" stroke-width="2"/>
      <text x="86" y="229" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="#0369a1">玻璃趟門／磨砂玻璃房門</text>

      <rect x="26" y="246" width="44" height="22" fill="none" stroke="#7c3aed" stroke-width="2" stroke-dasharray="6 4"/>
      <text x="86" y="263" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="#6d28d9">睡房 1 高架床平台（+1,480 mm）</text>

      <rect x="26" y="282" width="24" height="24" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>
      <line x1="26" y1="282" x2="50" y2="306" stroke="#0f172a" stroke-width="1.3"/>
      <line x1="50" y1="282" x2="26" y2="306" stroke="#0f172a" stroke-width="1.3"/>
      <text x="86" y="300" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="600" fill="#475569">喉管槽 [X]（浴室外牆位置）</text>`
          : `
      <rect x="26" y="114" width="44" height="22" fill="url(#partitionHatch)" stroke="#0f172a" stroke-width="1"/>
      <text x="86" y="131" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="#334155">新增 75mm 及現有 85mm 間隔牆</text>

      <rect x="26" y="152" width="44" height="22" fill="url(#partyHatch)" stroke="#0f172a" stroke-width="1"/>
      <text x="86" y="169" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="#334155">16室共用分隔牆（100 mm）</text>

      <rect x="26" y="190" width="44" height="22" fill="#bae6fd" stroke="#3b2e26" stroke-width="2"/>
      <text x="86" y="207" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="#0369a1">玻璃趟門／磨砂玻璃房門</text>

      <rect x="26" y="228" width="44" height="22" fill="none" stroke="#7c3aed" stroke-width="2" stroke-dasharray="6 4"/>
      <text x="86" y="245" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="700" fill="#6d28d9">睡房 1 高架床平台（+1,480 mm）</text>

      <rect x="26" y="266" width="24" height="24" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>
      <line x1="26" y1="266" x2="50" y2="290" stroke="#0f172a" stroke-width="1.3"/>
      <line x1="50" y1="266" x2="26" y2="290" stroke="#0f172a" stroke-width="1.3"/>
      <text x="86" y="284" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="600" fill="#475569">喉管槽 [X]（浴室外牆位置）</text>`
      }
    </g>
  `);

  // 8d. Graphic Scale Bar
  const oneM = sc(1000);
  svgParts.push(`
    <g transform="translate(${sx}, 1125)" filter="url(#cardShadow)">
      <rect x="0" y="0" width="535" height="125" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5"/>
      <text x="26" y="36" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="15" font-weight="800" fill="#0f172a" letter-spacing="1">比例尺（列印比例 1 : 50）</text>
      <g transform="translate(26, 56)">
        <rect x="0" y="0" width="${oneM * 0.5}" height="16" fill="#0f172a"/>
        <rect x="${oneM * 0.5}" y="0" width="${oneM * 0.5}" height="16" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>
        <rect x="${oneM}" y="0" width="${oneM}" height="16" fill="#0f172a"/>
        <text x="0" y="36" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14" font-weight="700" fill="#334155" text-anchor="middle">0</text>
        <text x="${oneM * 0.5}" y="36" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14" font-weight="700" fill="#334155" text-anchor="middle">0.5m</text>
        <text x="${oneM}" y="36" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14" font-weight="700" fill="#334155" text-anchor="middle">1m</text>
        <text x="${oneM * 2}" y="36" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14" font-weight="700" fill="#334155" text-anchor="middle">2m</text>
      </g>
    </g>
  `);

  // 8e. Noble Design Reference Card
  svgParts.push(`
    <g transform="translate(${sx}, 1275)">
      <rect x="0" y="0" width="535" height="90" rx="12" fill="#fffbeb" stroke="#fcd34d" stroke-width="1.5"/>
      <text x="26" y="36" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14.5" font-weight="800" fill="#92400e">三房現代木系室內設計配置</text>
      <text x="26" y="62" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="13" fill="#78350f">包含訂造衣櫃、儲物地台床、高架床書桌及條子電視特色牆。</text>
    </g>
  `);

  svgParts.push(`
    <text x="80" y="${H - 58}" font-family="'Microsoft JhengHei', 'PingFang TC', 'Noto Sans TC', 'Inter', sans-serif" font-size="14" fill="#64748b">
      匯熙苑 A座 4樓 15室 · 三房間隔平面圖 · 尺寸單位：毫米 (mm)
    </text>
  `);

  svgParts.push(`</svg>`);
  return svgParts.join('\n');
}
