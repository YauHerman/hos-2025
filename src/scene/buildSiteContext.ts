import * as THREE from 'three';
import { FLAT_METADATA } from '../data/flat15';
import {
  BLOCK_A_NORTH_RES_POLY,
  BLOCK_A_NORTH_ROOF_PLANTS,
  BLOCK_A_PODIUM_POLY,
  BLOCK_A_SW_4F_RES_POLY,
  BLOCK_A_SW_RES_POLY,
  BLOCK_A_SW_ROOF_PLANTS,
  BLOCK_B_PODIUM_POLY,
  BLOCK_B_RES_POLY,
  BLOCK_B_ROOF_PLANTS,
  COURTYARD_RETAIL_POLY,
  CRASH_GATE_SPEC,
  HO_PUI_CHANNEL_POLY,
  KAM_YEE_ROAD_POLY,
  PODIUM_DECK_OUTER_POLY,
  PODIUM_EAST_PLAY_AREA_POLY,
  PODIUM_JOGGING_TRACK_PATHS,
  PODIUM_LAWN_BEDS,
  PODIUM_PERGOLAS,
  PODIUM_PLAY_AREA_POLY,
  PODIUM_PLAY_INNER_POLY,
  PODIUM_TREES,
  PODIUM_VEHICULAR_ARCH_M,
  PODIUM_VOID_POLYS,
  RETAIL_GREEN_ROOF_BEDS,
  RETAIL_STAIR_HOOD_POLY,
  SITE_ELEVATIONS_M,
  SITE_LOT_POLY,
  SUNKEN_EVA_CENTERLINE_M,
  SUNKEN_EVA_ROAD_POLYS,
  type Pt2M,
  type RoofPlantBox,
} from '../data/wuiHeiSite';

const CX_M = FLAT_METADATA.boundsMm.centerX / 1000; // 3.35 m
const CY_M = FLAT_METADATA.boundsMm.centerY / 1000; // 2.95 m

function p2w(xM: number, yM: number, zM = 0): THREE.Vector3 {
  return new THREE.Vector3(xM - CX_M, zM, yM - CY_M);
}

function signedArea(pts: Pt2M[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return a * 0.5;
}

/**
 * Procedural Hong Kong HOS facade texture matched directly to the real Wui Hei Court photo:
 *   - 4 storeys tall (11.0 m = 4 × 2.75 m) × 4 alternating flat bays wide (19.2 m)
 *   - Bay 0: Cool dove-grey recessed spandrels + crisp white horizontal sunshade ledges
 *   - Bay 1: Bright off-white precast bay + soft grey spandrels + slender grey stair/corridor window strip
 *   - Bay 2: Signature terracotta / burnt-orange (#cf6e3c) vertical framing strips & spandrel bars
 *   - Bay 3: Warm champagne-sand / pale beige (#d5c2a8) bay with white mullions & pale taupe spandrels
 *   - Crisp white/light-silver aluminum window frames (#eef1f4) over dark slate glass
 */
function createHosFacadeTexture(): THREE.CanvasTexture {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Base crisp modern HOS off-white precast concrete
  ctx.fillStyle = '#f2f4f6';
  ctx.fillRect(0, 0, W, H);

  const floors = 4;
  const floorH = H / floors; // 256 px per 2.75 m floor
  const bays = 4;
  const bayW = W / bays; // 512 px per 4.8 m flat bay

  // Per-bay palette matching real construction photo (media_1798125834498_8cd47542.jpg)
  const bayThemes = [
    { wall: '#eef0f2', pilaster: '#9ba3aa', spandrel: '#97a0a8', fin: '#f4f6f8', accentStrip: '#8d969f', hasCorridorStrip: false },
    { wall: '#f2f4f6', pilaster: '#b5bdc4', spandrel: '#adb6be', fin: '#f5f6f8', accentStrip: '#8f98a0', hasCorridorStrip: true },
    { wall: '#f1f2f4', pilaster: '#cf6e3c', spandrel: '#cc6c3a', fin: '#f4f5f7', accentStrip: '#b65b2d', hasCorridorStrip: false },
    { wall: '#ece7df', pilaster: '#d5c2a8', spandrel: '#c8b49b', fin: '#f2eee7', accentStrip: '#b9a388', hasCorridorStrip: false },
  ] as const;

  for (let b = 0; b < bays; b++) {
    const bx = b * bayW;
    const t = bayThemes[b];

    // Bay background precast tone
    ctx.fillStyle = t.wall;
    ctx.fillRect(bx, 0, bayW, H);

    // Subtle tonal concrete grain
    for (let i = 0; i < 180; i++) {
      const rx = bx + ((i * 197) % bayW);
      const ry = (i * 353) % H;
      const rw = 24 + ((i * 37) % 42);
      const rh = 12 + ((i * 29) % 28);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(180, 188, 196, 0.08)' : 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(rx, ry, rw, rh);
    }

    // Protruding crisp vertical color-coded side cheeks / architectural fins
    ctx.fillStyle = t.pilaster;
    ctx.fillRect(bx, 0, 52, H);
    ctx.fillRect(bx + bayW - 44, 0, 44, H);

    // Bright white narrow precast return fins framing each bay
    ctx.fillStyle = t.fin;
    ctx.fillRect(bx + 52, 0, 14, H);
    ctx.fillRect(bx + bayW - 58, 0, 14, H);

    // Subtle shadow seam beside color band
    ctx.fillStyle = 'rgba(28, 34, 42, 0.18)';
    ctx.fillRect(bx + 50, 0, 2, H);
    ctx.fillRect(bx + bayW - 44, 0, 2, H);
  }

  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;

    for (let b = 0; b < bays; b++) {
      const bx = b * bayW;
      const t = bayThemes[b];

      // Slab edge line & soft overhang shadow
      ctx.fillStyle = '#d4d9de';
      ctx.fillRect(bx + 66, fy, bayW - 124, 9);
      ctx.fillStyle = 'rgba(22, 28, 36, 0.18)';
      ctx.fillRect(bx + 66, fy + 9, bayW - 124, 7);

      // Colored horizontal spandrel bar directly beneath the windows (matches photo orange/grey/sand bands!)
      ctx.fillStyle = t.spandrel;
      ctx.fillRect(bx + 66, fy + floorH - 72, bayW - 124, 62);
      ctx.fillStyle = t.accentStrip;
      ctx.fillRect(bx + 66, fy + floorH - 14, bayW - 124, 6);

      // Main 3-tier casement window (dark slate reflective glass + crisp WHITE aluminum mullions)
      const wx = bx + 84;
      const wy = fy + 40;
      const ww = t.hasCorridorStrip ? 176 : 210;
      const wh = 132;

      ctx.fillStyle = '#eef1f4';
      ctx.fillRect(wx - 7, wy - 7, ww + 14, wh + 14);
      const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      grad.addColorStop(0, '#53687c');
      grad.addColorStop(0.5, '#354352');
      grad.addColorStop(1, '#232c36');
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy, ww, wh);
      // Sky highlight streak
      ctx.fillStyle = 'rgba(225, 240, 255, 0.15)';
      ctx.beginPath();
      ctx.moveTo(wx + 8, wy);
      ctx.lineTo(wx + 68, wy);
      ctx.lineTo(wx + 20, wy + wh);
      ctx.lineTo(wx, wy + wh);
      ctx.closePath();
      ctx.fill();
      // White aluminum casement mullions
      ctx.fillStyle = '#eceff2';
      ctx.fillRect(wx + ww * 0.34 - 3, wy, 6, wh);
      ctx.fillRect(wx + ww * 0.67 - 3, wy, 6, wh);
      ctx.fillRect(wx, wy + wh * 0.3, ww, 6);
      ctx.fillRect(wx, wy + wh * 0.72, ww, 5);

      // Crisp white horizontal window sunshade ledge
      ctx.fillStyle = '#f5f7f9';
      ctx.fillRect(wx - 12, wy + wh + 7, ww + 24, 10);
      ctx.fillStyle = 'rgba(22, 28, 36, 0.22)';
      ctx.fillRect(wx - 12, wy + wh + 17, ww + 24, 5);

      // Secondary right bay window + protruding white A/C ledge hood
      const ax = bx + (t.hasCorridorStrip ? 286 : 316);
      const aw = t.hasCorridorStrip ? 104 : 122;
      const swy = fy + 40;
      const swh = 96;
      ctx.fillStyle = '#eef1f4';
      ctx.fillRect(ax - 6, swy - 6, aw + 12, swh + 12);
      const sgrad = ctx.createLinearGradient(ax, swy, ax, swy + swh);
      sgrad.addColorStop(0, '#4c6073');
      sgrad.addColorStop(1, '#26303b');
      ctx.fillStyle = sgrad;
      ctx.fillRect(ax, swy, aw, swh);
      ctx.fillStyle = '#eceff2';
      ctx.fillRect(ax + aw * 0.5 - 3, swy, 6, swh);
      ctx.fillRect(ax, swy + swh * 0.36, aw, 5);

      // White A/C projecting platform ledge & recessed dark condenser vent below
      ctx.fillStyle = '#f5f7f9';
      ctx.fillRect(ax - 8, swy + swh + 6, aw + 16, 10);
      ctx.fillStyle = '#2d333b';
      ctx.fillRect(ax + 4, swy + swh + 18, aw - 8, 28);
      for (let slat = 0; slat < 3; slat++) {
        ctx.fillStyle = '#4f5761';
        ctx.fillRect(ax + 6, swy + swh + 22 + slat * 8, aw - 12, 3);
      }

      // Optional narrow grey corridor 2×2 square window strip (seen left of orange bay in photo)
      if (t.hasCorridorStrip) {
        const cx = bx + 408;
        const cy = fy + 92;
        ctx.fillStyle = '#9aa3ac';
        ctx.fillRect(cx - 10, fy, 52, floorH);
        ctx.fillStyle = '#eef1f4';
        ctx.fillRect(cx - 2, cy - 2, 36, 42);
        ctx.fillStyle = '#26303a';
        ctx.fillRect(cx + 2, cy + 2, 28, 34);
        ctx.fillStyle = '#eef1f4';
        ctx.fillRect(cx + 14, cy + 2, 4, 34);
        ctx.fillRect(cx + 2, cy + 17, 28, 4);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Procedural 2-storey podium & colonnade texture matching Elevations 81-86:
 * dark louver coping, warm beige/timber vertical cladding, glazed shopfront bays.
 */
function createHosPodiumTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dcd0bf';
  ctx.fillRect(0, 0, W, H);

  // Upper dark charcoal louver coping band
  ctx.fillStyle = '#2c3036';
  ctx.fillRect(0, 0, W, 62);
  for (let y = 10; y < 56; y += 9) {
    ctx.fillStyle = '#4a5058';
    ctx.fillRect(0, y, W, 3);
  }

  // Mid podium warm sand/timber cladding
  ctx.fillStyle = '#cbb395';
  ctx.fillRect(0, 62, W, 198);
  for (let x = 0; x < W; x += 64) {
    ctx.fillStyle = '#dfd4c4';
    ctx.fillRect(x, 62, 18, 450);
    ctx.fillStyle = '#333840';
    ctx.fillRect(x + 24, 96, 30, 128);
    ctx.fillStyle = '#4f6477';
    ctx.fillRect(x + 28, 102, 22, 116);
  }

  // Canopy dark band
  ctx.fillStyle = '#292d33';
  ctx.fillRect(0, 260, W, 34);

  // Ground floor glazed colonnade / retail front
  ctx.fillStyle = '#e7dfd3';
  ctx.fillRect(0, 294, W, 218);
  for (let x = 0; x < W; x += 128) {
    ctx.fillStyle = '#32373e';
    ctx.fillRect(x + 14, 326, 98, 186);
    const g = ctx.createLinearGradient(0, 326, 0, 512);
    g.addColorStop(0, '#5a6f82');
    g.addColorStop(1, '#2a333c');
    ctx.fillStyle = g;
    ctx.fillRect(x + 20, 332, 86, 180);
    ctx.fillStyle = '#2a2e34';
    ctx.fillRect(x + 61, 332, 4, 180);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Kam Yee Road G/F Street-Level Arcade & Wet Market shopfront texture:
 * charcoal coping band, illuminated glazed retail bays, warm cream columns,
 * and signature terracotta/orange vertical accent fins (matches miniature model Photos 1-3).
 */
function createStreetArcadeTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Base warm stone concrete
  ctx.fillStyle = '#d6cfc2';
  ctx.fillRect(0, 0, W, H);

  // Top dark charcoal podium slab fascia & drip trim
  ctx.fillStyle = '#2d3239';
  ctx.fillRect(0, 0, W, 38);
  ctx.fillStyle = '#474e57';
  ctx.fillRect(0, 38, W, 8);

  // Shopfront & arcade bays (8 bays across 1024 px)
  const bayW = W / 8;
  for (let i = 0; i < 8; i++) {
    const x = i * bayW;
    // Terracotta accent pier on every 3rd bay (matches Kam Yee Rd frontage)
    ctx.fillStyle = i % 3 === 1 ? '#bf6433' : '#3a4048';
    ctx.fillRect(x, 46, 16, H - 46);
    ctx.fillStyle = '#e6dfd3';
    ctx.fillRect(x + 16, 46, 8, H - 46);

    // Glazed illuminated shopfront opening
    const wx = x + 26;
    const ww = bayW - 36;
    const wy = 66;
    const wh = H - 72;
    ctx.fillStyle = '#262b32';
    ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 4);

    if (i % 4 !== 3) {
      // Warm softly lit Wet Market / Retail interior glass
      const g = ctx.createLinearGradient(0, wy, 0, wy + wh);
      g.addColorStop(0, '#fff7e6');
      g.addColorStop(0.55, '#e8dfd1');
      g.addColorStop(1, '#a9b5be');
      ctx.fillStyle = g;
      ctx.fillRect(wx, wy, ww, wh);
      // Interior signage strip
      ctx.fillStyle = 'rgba(185, 102, 52, 0.35)';
      ctx.fillRect(wx + 6, wy + 10, ww - 12, 18);
    } else {
      // Recessed louvered ventilation / entrance bay
      ctx.fillStyle = '#394048';
      ctx.fillRect(wx, wy, ww, wh);
      for (let sy = wy + 10; sy < wy + wh - 6; sy += 12) {
        ctx.fillStyle = '#525a65';
        ctx.fillRect(wx + 4, sy, ww - 8, 4);
      }
    }
    // Mullions
    ctx.fillStyle = '#262b32';
    ctx.fillRect(wx + ww * 0.5 - 2, wy, 4, wh);
    ctx.fillRect(wx, wy + 40, ww, 4);
  }

  // Dark curb plinth
  ctx.fillStyle = '#565a5e';
  ctx.fillRect(0, H - 14, W, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Warm bronze/timber vertical louver facade texture for the upper Wet Market / Retail block
 * (Z = -11.8 .. -8.2 m, directly supporting the 5 green-roof lawn trays).
 */
function createTimberLouverTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#473c32';
  ctx.fillRect(0, 0, W, H);

  // Top & bottom dark bronze coping rails
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(0, 0, W, 24);
  ctx.fillRect(0, H - 18, W, 18);

  // Vertical warm cedar/bronze louver fins
  for (let x = 0; x < W; x += 12) {
    ctx.fillStyle = x % 24 === 0 ? '#9e7552' : '#856042';
    ctx.fillRect(x + 2, 24, 6, H - 42);
    ctx.fillStyle = 'rgba(255, 232, 204, 0.14)';
    ctx.fillRect(x + 2, 24, 2, H - 42);
  }

  // Subtle horizontal structural mullions
  ctx.fillStyle = '#332d28';
  ctx.fillRect(0, H * 0.48, W, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Recessed 1/F residential lift-lobby glass colonnade texture (warm inviting glow under towers).
 */
function createLobbyColonnadeTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d7cbb8';
  ctx.fillRect(0, 0, W, H);
  // Dark soffit shadow band at top
  ctx.fillStyle = '#32363c';
  ctx.fillRect(0, 0, W, 28);

  for (let x = 0; x < W; x += 128) {
    // Warm timber/sand feature wall
    ctx.fillStyle = '#c8aa86';
    ctx.fillRect(x + 8, 28, 112, H - 28);
    // Warm glowing glazed lobby screen
    const g = ctx.createLinearGradient(0, 48, 0, H);
    g.addColorStop(0, '#fff3dc');
    g.addColorStop(0.55, '#ead4b3');
    g.addColorStop(1, '#9e8d79');
    ctx.fillStyle = g;
    ctx.fillRect(x + 20, 52, 88, H - 62);
    ctx.fillStyle = '#2d3137';
    ctx.fillRect(x + 62, 52, 4, H - 62);
    ctx.fillRect(x + 18, 48, 92, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Vivid sky-blue rubberized Jogging Track (緩跑徑) texture with crisp white outer lane
 * stripes and periodic white directional chevron arrows `>>>` (matching Photos 1–3).
 */
function createJoggingTrackTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2b88c9';
  ctx.fillRect(0, 0, W, H);

  // Subtle rubber granule variation
  for (let i = 0; i < 420; i++) {
    const rx = (i * 137) % W;
    const ry = (i * 89) % H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(12,60,104,0.08)';
    ctx.fillRect(rx, ry, 4, 4);
  }

  // White crisp outer edge stripes
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 7, W, 5);
  ctx.fillRect(0, H - 12, W, 5);

  // Subtle dashed center divider
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  for (let x = 16; x < W; x += 64) {
    ctx.fillRect(x, H / 2 - 2, 26, 4);
  }

  // Directional chevrons `>>>` every 256 px
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const cx of [120, 376]) {
    for (const dx of [-18, 0, 18]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 10, H * 0.34);
      ctx.lineTo(cx + dx + 6, H * 0.5);
      ctx.lineTo(cx + dx - 10, H * 0.66);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Paved Hong Kong estate courtyard plaza tile texture.
 */
function createCourtyardGroundTexture(): THREE.CanvasTexture {
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cfc9be';
  ctx.fillRect(0, 0, S, S);

  const step = 64;
  for (let r = 0; r < S / step; r++) {
    for (let c = 0; c < S / step; c++) {
      const shade = ((r * 7 + c * 13) % 5) * 4 - 8;
      ctx.fillStyle = `rgb(${207 + shade}, ${201 + shade}, ${190 + shade})`;
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
    }
  }
  ctx.strokeStyle = 'rgba(120, 112, 100, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= S; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, S);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(S, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds vertical perimeter walls for a 2D [xM, yM] polygon with distortion-free
 * world-meter UVs aligned to zUvOrigin (so every floor aligns across all wings).
 */
function buildPerimeterWallMesh(
  ptsM: Pt2M[],
  zBottom: number,
  zTop: number,
  mat: THREE.Material,
  tileWidthM: number,
  tileHeightM: number,
  zUvOrigin = 0,
  doubleSided = false,
  castShadow = true
): THREE.Mesh {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  // Orient normals strictly outward using signed area in (xM, yM)
  const ccw = signedArea(ptsM) > 0;
  let uCursor = 0;

  for (let i = 0; i < ptsM.length; i++) {
    const [x1, y1] = ptsM[i];
    const [x2, y2] = ptsM[(i + 1) % ptsM.length];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1e-4) continue;

    // Outward normal in (xM, yM): for CCW in standard (+x right, +y down), outward left/right flips
    const nx = ccw ? dy / len : -dy / len;
    const nz = ccw ? -dx / len : dx / len;

    // Advance U continuously along the perimeter so multi-bay palettes (grey / white / orange / sand) appear properly
    const u0 = uCursor;
    uCursor += len / tileWidthM;
    const u1 = uCursor;
    const v0 = (zBottom - zUvOrigin) / tileHeightM;
    const v1 = (zTop - zUvOrigin) / tileHeightM;

    const p00 = p2w(x1, y1, zBottom);
    const p10 = p2w(x2, y2, zBottom);
    const p11 = p2w(x2, y2, zTop);
    const p01 = p2w(x1, y1, zTop);

    // Compute triangle winding to match outward normal (nx, 0, nz)
    const e1 = new THREE.Vector3().subVectors(p10, p00);
    const e2 = new THREE.Vector3().subVectors(p11, p00);
    const triN = new THREE.Vector3().crossVectors(e1, e2);
    const outN = new THREE.Vector3(nx, 0, nz);

    const pushVert = (p: THREE.Vector3, u: number, v: number) => {
      positions.push(p.x, p.y, p.z);
      normals.push(nx, 0, nz);
      uvs.push(u, v);
    };

    if (doubleSided || triN.dot(outN) >= 0) {
      pushVert(p00, u0, v0);
      pushVert(p10, u1, v0);
      pushVert(p11, u1, v1);
      pushVert(p00, u0, v0);
      pushVert(p11, u1, v1);
      pushVert(p01, u0, v1);
    } else {
      pushVert(p00, u0, v0);
      pushVert(p11, u1, v1);
      pushVert(p10, u1, v0);
      pushVert(p00, u0, v0);
      pushVert(p01, u0, v1);
      pushVert(p11, u1, v1);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a flat horizontal polygon cap at elevation zElev (meters) with optional cutout holes.
 * Mapping: shape.x = xM - CX_M, shape.y = -(yM - CY_M) -> rotated -PI/2 around X gives world (xM-CX_M, zElev, yM-CY_M).
 */
function buildHoledCapMesh(
  outerPtsM: Pt2M[],
  holePolysM: Pt2M[][],
  zElev: number,
  mat: THREE.Material,
  uvScale = 1,
  castShadow = false
): THREE.Mesh {
  const toShapePts = (pts: Pt2M[]) =>
    pts.map(([xM, yM]) => new THREE.Vector2(xM - CX_M, -(yM - CY_M)));
  const area2D = (pts: THREE.Vector2[]) => {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      a += p1.x * p2.y - p2.x * p1.y;
    }
    return a * 0.5;
  };

  const outerVec = toShapePts(outerPtsM);
  if (area2D(outerVec) < 0) outerVec.reverse();
  const shape = new THREE.Shape(outerVec);

  for (const hPoly of holePolysM) {
    const hv = toShapePts(hPoly);
    if (area2D(hv) > 0) hv.reverse(); // opposite winding for holes
    shape.holes.push(new THREE.Path(hv));
  }

  const geom = new THREE.ShapeGeometry(shape);
  if (uvScale !== 1) {
    const uvAttr = geom.getAttribute('uv');
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, uvAttr.getX(i) * uvScale, uvAttr.getY(i) * uvScale);
    }
    uvAttr.needsUpdate = true;
  }
  const mesh = new THREE.Mesh(geom, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = zElev;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a flat continuous ribbon mesh along a 2D [xM, yM] centerline (for the Jogging Track).
 */
function buildTrackRibbonMesh(
  ptsM: Pt2M[],
  widthM: number,
  zElev: number,
  mat: THREE.Material,
  repeatLenM = 8.0
): THREE.Mesh {
  const halfW = widthM * 0.5;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  let distAcc = 0;
  for (let i = 0; i < ptsM.length; i++) {
    const prev = ptsM[Math.max(0, i - 1)];
    const curr = ptsM[i];
    const next = ptsM[Math.min(ptsM.length - 1, i + 1)];
    if (i > 0) {
      distAcc += Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    }
    let tx = next[0] - prev[0];
    let ty = next[1] - prev[1];
    const tlen = Math.hypot(tx, ty) || 1;
    tx /= tlen;
    ty /= tlen;
    const nx = -ty;
    const ny = tx;

    const l = p2w(curr[0] + nx * halfW, curr[1] + ny * halfW, zElev);
    const r = p2w(curr[0] - nx * halfW, curr[1] - ny * halfW, zElev);
    positions.push(l.x, l.y, l.z, r.x, r.y, r.z);
    normals.push(0, 1, 0, 0, 1, 0);
    const u = distAcc / repeatLenM;
    uvs.push(u, 0, u, 1);

    if (i < ptsM.length - 1) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a thickened curved safety parapet wall around a closed [xM, yM] polygon rim.
 */
function buildParapetRing(
  ptsM: Pt2M[],
  zBottom: number,
  zTop: number,
  thicknessM: number,
  wallMat: THREE.Material,
  copingMat: THREE.Material,
  parent: THREE.Group,
  shadowCasters?: THREE.Mesh[]
): void {
  const h = zTop - zBottom;
  const wallH = Math.max(0.1, h - 0.12);
  for (let i = 0; i < ptsM.length; i++) {
    const [x1, y1] = ptsM[i];
    const [x2, y2] = ptsM[(i + 1) % ptsM.length];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.08) continue;
    const cx = (x1 + x2) * 0.5;
    const cy = (y1 + y2) * 0.5;
    const rot = -Math.atan2(dy, dx);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(len + thicknessM * 0.7, wallH, thicknessM), wallMat);
    wall.position.copy(p2w(cx, cy, zBottom + wallH * 0.5));
    wall.rotation.y = rot;
    wall.castShadow = true;
    wall.receiveShadow = true;
    parent.add(wall);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + thicknessM * 0.8, 0.12, thicknessM + 0.1), copingMat);
    cap.position.copy(p2w(cx, cy, zBottom + wallH + 0.06));
    cap.rotation.y = rot;
    cap.castShadow = true;
    cap.receiveShadow = true;
    parent.add(cap);
    shadowCasters?.push(wall, cap);
  }
}

/**
 * Scales a polygon slightly inward toward its centroid (for inset lit 1/F colonnade lobby cores).
 */
function scalePolyInward(pts: Pt2M[], factor = 0.84): Pt2M[] {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map(([x, y]) => [cx + (x - cx) * factor, cy + (y - cy) * factor] as const);
}

/**
 * Adds a compact stylized timber shade pergola (PE 蔭棚) sitting on the raised podium deck.
 */
function addTimberPergola(
  parent: THREE.Group,
  cx: number,
  cy: number,
  baseZ: number,
  width: number,
  depth: number,
  rotRad: number,
  postMat: THREE.Material,
  slatMat: THREE.Material,
  shadowCasters?: THREE.Mesh[]
): void {
  const grp = new THREE.Group();
  grp.position.copy(p2w(cx, cy, baseZ));
  grp.rotation.y = -rotRad;

  const h = 2.85;
  const pxOff = width * 0.5 - 0.16;
  const pzOff = depth * 0.5 - 0.16;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, 0.18), postMat);
      post.position.set(sx * pxOff, h * 0.5, sz * pzOff);
      post.castShadow = true;
      post.receiveShadow = true;
      grp.add(post);
      shadowCasters?.push(post);
    }
  }
  // Perimeter fascia beams
  for (const sz of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.22, 0.18), postMat);
    beam.position.set(0, h, sz * pzOff);
    beam.castShadow = true;
    grp.add(beam);
  }
  // Spaced warm cedar overhead roof louvers
  const slatCount = Math.max(5, Math.floor(width / 0.55));
  for (let i = 0; i < slatCount; i++) {
    const x = -width * 0.5 + (i / (slatCount - 1)) * width;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, depth + 0.3), slatMat);
    slat.position.set(x, h + 0.12, 0);
    slat.castShadow = true;
    slat.receiveShadow = true;
    grp.add(slat);
    shadowCasters?.push(slat);
  }
  parent.add(grp);
}

/**
 * Builds a flat horizontal polygon cap at elevation zElev (meters).
 * Mapping: shape.x = xM - CX_M, shape.y = -(yM - CY_M) -> rotated -PI/2 around X gives world (xM-CX_M, zElev, yM-CY_M).
 */
function buildFlatCapMesh(
  ptsM: Pt2M[],
  zElev: number,
  mat: THREE.Material,
  uvScale = 1,
  castShadow = false
): THREE.Mesh {
  const vecs = ptsM.map(([xM, yM]) => new THREE.Vector2(xM - CX_M, -(yM - CY_M)));
  let area = 0;
  for (let i = 0; i < vecs.length; i++) {
    const p1 = vecs[i];
    const p2 = vecs[(i + 1) % vecs.length];
    area += p1.x * p2.y - p2.x * p1.y;
  }
  if (area < 0) vecs.reverse(); // Guarantee CCW winding => upward (+Y) normal
  const shape = new THREE.Shape(vecs);

  const geom = new THREE.ShapeGeometry(shape);
  if (uvScale !== 1) {
    const uvAttr = geom.getAttribute('uv');
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setXY(i, uvAttr.getX(i) * uvScale, uvAttr.getY(i) * uvScale);
    }
    uvAttr.needsUpdate = true;
  }
  const mesh = new THREE.Mesh(geom, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = zElev;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  return mesh;
}

function addBuildingVolume(
  parent: THREE.Group,
  ptsM: Pt2M[],
  zBottom: number,
  zTop: number,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  tileWidthM: number,
  tileHeightM: number,
  zUvOrigin = 0,
  addBottomCap = false,
  shadowCasters?: THREE.Mesh[]
): void {
  const wallMesh = buildPerimeterWallMesh(
    ptsM,
    zBottom,
    zTop,
    wallMat,
    tileWidthM,
    tileHeightM,
    zUvOrigin,
    false,
    true
  );
  const topCap = buildFlatCapMesh(ptsM, zTop, roofMat, 1, true);
  parent.add(wallMesh, topCap);
  shadowCasters?.push(wallMesh, topCap);
  if (addBottomCap) {
    const bottomCap = buildFlatCapMesh(ptsM, zBottom, roofMat, 1, true);
    parent.add(bottomCap);
    shadowCasters?.push(bottomCap);
  }
}

function addRoofPlants(
  parent: THREE.Group,
  plants: RoofPlantBox[],
  baseZ: number,
  wallMat: THREE.Material,
  capMat: THREE.Material,
  shadowCasters?: THREE.Mesh[]
): void {
  for (const pl of plants) {
    const geom = new THREE.BoxGeometry(pl.width, pl.height, pl.depth);
    const mesh = new THREE.Mesh(geom, wallMat);
    mesh.position.copy(p2w(pl.centerX, pl.centerY, baseZ + pl.height * 0.5));
    mesh.rotation.y = -pl.rotRad;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(pl.width + 0.3, 0.28, pl.depth + 0.3), capMat);
    cap.position.copy(p2w(pl.centerX, pl.centerY, baseZ + pl.height + 0.14));
    cap.rotation.y = -pl.rotRad;
    cap.castShadow = true;
    cap.receiveShadow = true;
    parent.add(cap);
    shadowCasters?.push(mesh, cap);
  }
}

export interface BuiltWuiHeiSiteContext {
  group: THREE.Group;
  upperSwGroup: THREE.Group;
  shadowCasterMeshes: THREE.Mesh[];
}

/**
 * Builds the full dimension-accurate Wui Hei Court Block A & Block B exterior environment:
 *   - `group`: Block A NE/NW wings + core, Block A SW lower (2/F-3/F) & 4/F neighbor walls,
 *     complete 17-storey Block B, Courtyard retail block, landscaped plaza, Kam Yee Road,
 *     Ho Pui Channel, and Kam Tin distant hills.
 *   - `upperSwGroup`: Block A SW Wing 5/F-16/F + 4/F corridor slab cap (hidden automatically
 *     in Dollhouse/Top-Down orbit mode when ceiling is off, shown in Walkthrough & GLB export).
 */
export function buildWuiHeiSiteContext(
  disposables: Array<{ dispose: () => void }>
): BuiltWuiHeiSiteContext {
  const E = SITE_ELEVATIONS_M;

  const group = new THREE.Group();
  group.name = 'WuiHei_Buildings';

  const upperSwGroup = new THREE.Group();
  upperSwGroup.name = 'WuiHei_BlockA_SW_Upper';

  const shadowCasterMeshes: THREE.Mesh[] = [];

  const hosFacadeTex = createHosFacadeTexture();
  const hosPodiumTex = createHosPodiumTexture();
  const streetArcadeTex = createStreetArcadeTexture();
  const timberLouverTex = createTimberLouverTexture();
  const lobbyColonnadeTex = createLobbyColonnadeTexture();
  const joggingTrackTex = createJoggingTrackTexture();
  const courtyardTex = createCourtyardGroundTexture();
  disposables.push(
    hosFacadeTex,
    hosPodiumTex,
    streetArcadeTex,
    timberLouverTex,
    lobbyColonnadeTex,
    joggingTrackTex,
    courtyardTex
  );

  const hosFacadeMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_hos_facade',
    map: hosFacadeTex,
    roughness: 0.72,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const hosPodiumMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_hos_podium',
    map: hosPodiumTex,
    roughness: 0.78,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const streetArcadeMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_street_arcade',
    map: streetArcadeTex,
    roughness: 0.68,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const timberLouverMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_timber_louver',
    map: timberLouverTex,
    roughness: 0.74,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const lobbyMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_lobby_colonnade',
    map: lobbyColonnadeTex,
    roughness: 0.56,
    metalness: 0.1,
    emissive: '#3d2c19',
    emissiveIntensity: 0.25,
    side: THREE.DoubleSide,
  });
  const joggingTrackMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_jogging_track',
    map: joggingTrackTex,
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const voidWallMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_void_wall',
    color: '#c2c6ca',
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const parapetCreamMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_parapet_cream',
    color: '#e8eaec',
    roughness: 0.78,
    metalness: 0.04,
  });
  const playPeachMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_play_peach',
    color: '#de9a6d',
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const playCreamMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_play_cream',
    color: '#f1e3ce',
    roughness: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const pergolaPostMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_pergola_post',
    color: '#46382f',
    roughness: 0.72,
    metalness: 0.18,
  });
  const pergolaSlatMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_pergola_slat',
    color: '#9c6e49',
    roughness: 0.8,
  });
  const foliageMats = [
    new THREE.MeshStandardMaterial({ name: 'mat_ext_foliage_0', color: '#4c753e', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ name: 'mat_ext_foliage_1', color: '#618f47', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ name: 'mat_ext_foliage_2', color: '#3b6132', roughness: 0.92 }),
  ];
  const greenRoofMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_green_roof',
    color: '#73984a',
    roughness: 0.96,
  });
  const playAccentCoral = new THREE.MeshStandardMaterial({ name: 'mat_ext_play_coral', color: '#d96b43', roughness: 0.65 });
  const playAccentTeal = new THREE.MeshStandardMaterial({ name: 'mat_ext_play_teal', color: '#3e92a3', roughness: 0.65 });
  const playAccentYellow = new THREE.MeshStandardMaterial({ name: 'mat_ext_play_yellow', color: '#e5b248', roughness: 0.65 });
  disposables.push(
    streetArcadeMat,
    timberLouverMat,
    lobbyMat,
    joggingTrackMat,
    voidWallMat,
    parapetCreamMat,
    playPeachMat,
    playCreamMat,
    pergolaPostMat,
    pergolaSlatMat,
    greenRoofMat,
    playAccentCoral,
    playAccentTeal,
    playAccentYellow,
    ...foliageMats
  );
  const facadeCreamMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_facade_cream',
    color: '#f0f2f4',
    roughness: 0.82,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const facadeBeigeMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_facade_beige',
    color: '#aeb6bd',
    roughness: 0.84,
    metalness: 0.03,
  });
  const facadeDarkMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_facade_dark',
    color: '#323840',
    roughness: 0.65,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_facade_terracotta',
    color: '#cf6e3c',
    roughness: 0.68,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_roof',
    color: '#b9bec4',
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const courtyardMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_courtyard',
    map: courtyardTex,
    roughness: 0.92,
    metalness: 0.02,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_lawn',
    color: '#6e8c57',
    roughness: 0.95,
    metalness: 0.0,
  });
  const treeFoliageMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_foliage',
    color: '#527345',
    roughness: 0.9,
    metalness: 0.0,
  });
  const treeTrunkMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_trunk',
    color: '#5b4636',
    roughness: 0.95,
  });
  const roadMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_road',
    color: '#5a6068',
    roughness: 0.9,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_water',
    color: '#5e8296',
    roughness: 0.24,
    metalness: 0.25,
  });
  const terrainMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_terrain',
    color: '#a3a895',
    roughness: 0.96,
  });
  const hillMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_hills',
    color: '#6d857d',
    roughness: 0.96,
  });
  const mirrorGlassMat = new THREE.MeshPhysicalMaterial({
    name: 'mat_ext_neighbor_glass',
    color: '#4f687d',
    roughness: 0.14,
    metalness: 0.2,
    reflectivity: 0.85,
  });
  const mirrorFrostedMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_neighbor_frosted',
    color: '#cfd6dc',
    roughness: 0.65,
    metalness: 0.05,
  });

  disposables.push(
    hosFacadeMat,
    hosPodiumMat,
    facadeCreamMat,
    facadeBeigeMat,
    facadeDarkMat,
    terracottaMat,
    roofMat,
    courtyardMat,
    lawnMat,
    treeFoliageMat,
    treeTrunkMat,
    roadMat,
    waterMat,
    terrainMat,
    hillMat,
    mirrorGlassMat,
    mirrorFrostedMat
  );

  const FACADE_TILE_W = 19.2; // 4 alternating flat bays (grey / white / orange / sand)
  const FACADE_TILE_H = 11.0; // 4 × 2.75 m storeys

  // =========================================================================
  // 1. 1/F OPEN COLONNADE & TRANSFER CANOPY (Under Block A & Block B)
  // =========================================================================
  for (const podPoly of [BLOCK_A_PODIUM_POLY, BLOCK_B_PODIUM_POLY]) {
    // Inset warm-lit 1/F glazed lift-lobby core sitting atop the raised podium deck
    const corePoly = scalePolyInward(podPoly, 0.84);
    addBuildingVolume(group, corePoly, E.podiumDeck, E.podiumColonnadeTop, lobbyMat, roofMat, 10.0, 5.4, E.podiumDeck, false, shadowCasterMeshes);

    // Perimeter colonnade columns supporting the overhanging Transfer Structure deck
    const colGeom = new THREE.BoxGeometry(0.76, E.podiumColonnadeTop - E.podiumDeck, 0.76);
    for (let i = 0; i < podPoly.length; i++) {
      const [x1, y1] = podPoly[i];
      const [x2, y2] = podPoly[(i + 1) % podPoly.length];
      const len = Math.hypot(x2 - x1, y2 - y1);
      const count = Math.max(1, Math.floor(len / 6.5));
      for (let k = 0; k < count; k++) {
        const t = k / count;
        const cx = x1 + (x2 - x1) * t;
        const cy = y1 + (y2 - y1) * t;
        const col = new THREE.Mesh(colGeom, parapetCreamMat);
        col.position.copy(p2w(cx, cy, (E.podiumDeck + E.podiumColonnadeTop) * 0.5));
        col.castShadow = true;
        col.receiveShadow = true;
        group.add(col);
        shadowCasterMeshes.push(col);
      }
    }

    // Solid G/F structural plinth below the podium deck
    addBuildingVolume(group, podPoly, E.street, E.podiumDeck, streetArcadeMat, roofMat, 18.0, 5.9, E.street, false, shadowCasterMeshes);
    // Transfer Structure dark louver band + soffit underside cap
    addBuildingVolume(group, podPoly, E.podiumColonnadeTop, E.transferTop2F, facadeDarkMat, roofMat, 8.0, 1.0, E.podiumColonnadeTop, true, shadowCasterMeshes);
    // Subtle 0.35 m canopy parapet lip around outer 1/F flat roof edge (wall ring only)
    const parapetLip = buildPerimeterWallMesh(podPoly, E.transferTop2F, E.transferTop2F + 0.35, facadeCreamMat, 8.0, 1.0, E.transferTop2F, false, true);
    group.add(parapetLip);
    shadowCasterMeshes.push(parapetLip);
  }

  // =========================================================================
  // 2. BLOCK A — NE WING, NW WING & CORE (2/F-16/F Stepped Residential Footprint)
  // =========================================================================
  addBuildingVolume(group, BLOCK_A_NORTH_RES_POLY, E.transferTop2F, E.roofSlab, hosFacadeMat, roofMat, FACADE_TILE_W, FACADE_TILE_H, E.floor4F, false, shadowCasterMeshes);
  addBuildingVolume(group, BLOCK_A_NORTH_RES_POLY, E.roofSlab, E.parapetTop, facadeCreamMat, facadeDarkMat, 8.0, 1.5, E.roofSlab, false, shadowCasterMeshes);
  addRoofPlants(group, BLOCK_A_NORTH_ROOF_PLANTS, E.roofSlab, facadeCreamMat, facadeDarkMat, shadowCasterMeshes);

  // =========================================================================
  // 3. BLOCK A — SW WING LOWER (2/F-3/F) & 4/F NEIGHBORS (Flat 15 + 2.35 m lightwell OPEN)
  // =========================================================================
  addBuildingVolume(group, BLOCK_A_SW_RES_POLY, E.transferTop2F, -0.2, hosFacadeMat, roofMat, FACADE_TILE_W, FACADE_TILE_H, E.floor4F, false, shadowCasterMeshes);
  addBuildingVolume(group, BLOCK_A_SW_4F_RES_POLY, -0.2, 2.75, facadeCreamMat, roofMat, FACADE_TILE_W, FACADE_TILE_H, E.floor4F, false, shadowCasterMeshes);

  // Flat 16 mirror windows across the exact 2.35 m lightwell (traced wall at Y = 7.31, kitchen X = 2.03)
  const addLightwellWindow = (x1: number, x2: number, yWall: number, z1: number, z2: number, frosted: boolean, onXAxis: boolean) => {
    if (onXAxis) {
      const w = x2 - x1;
      const h = z2 - z1;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.04), facadeDarkMat);
      frame.position.copy(p2w((x1 + x2) * 0.5, yWall - 0.02, (z1 + z2) * 0.5));
      group.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.02), frosted ? mirrorFrostedMat : mirrorGlassMat);
      pane.position.copy(p2w((x1 + x2) * 0.5, yWall - 0.04, (z1 + z2) * 0.5));
      group.add(pane);
    } else {
      const d = x2 - x1;
      const h = z2 - z1;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.04, h + 0.08, d + 0.08), facadeDarkMat);
      frame.position.copy(p2w(yWall + 0.02, (x1 + x2) * 0.5, (z1 + z2) * 0.5));
      group.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.02, h - 0.04, d - 0.04), frosted ? mirrorFrostedMat : mirrorGlassMat);
      pane.position.copy(p2w(yWall + 0.04, (x1 + x2) * 0.5, (z1 + z2) * 0.5));
      group.add(pane);
    }
  };
  // Flat 16 mirror bathroom frosted window (X: 2.955..3.440)
  addLightwellWindow(2.955, 3.44, 7.31, 1.35, 2.2, true, true);
  // Flat 16 mirror bedroom window (X: 4.380..4.850)
  addLightwellWindow(4.38, 4.85, 7.31, 1.1, 2.2, false, true);
  // Flat 16 mirror kitchen east window (X = 2.03, Y: 6.285..6.850)
  addLightwellWindow(6.285, 6.85, 2.03, 1.1, 2.15, false, false);

  // =========================================================================
  // 4. BLOCK A — SW WING UPPER (5/F-16/F, toggled with showCeiling / Walkthrough)
  // =========================================================================
  addBuildingVolume(upperSwGroup, BLOCK_A_SW_RES_POLY, E.floor5F, E.roofSlab, hosFacadeMat, roofMat, FACADE_TILE_W, FACADE_TILE_H, E.floor4F, true, shadowCasterMeshes);
  addBuildingVolume(upperSwGroup, BLOCK_A_SW_RES_POLY, E.roofSlab, E.parapetTop, facadeCreamMat, facadeDarkMat, 8.0, 1.5, E.roofSlab, false, shadowCasterMeshes);
  addRoofPlants(upperSwGroup, BLOCK_A_SW_ROOF_PLANTS, E.roofSlab, facadeCreamMat, facadeDarkMat, shadowCasterMeshes);

  // =========================================================================
  // 5. BLOCK B — COMPLETE 3-WING STEPPED 2/F-16/F TOWER ACROSS COURTYARD
  // =========================================================================
  addBuildingVolume(group, BLOCK_B_RES_POLY, E.transferTop2F, E.roofSlab, hosFacadeMat, roofMat, FACADE_TILE_W, FACADE_TILE_H, E.floor4F, false, shadowCasterMeshes);
  addBuildingVolume(group, BLOCK_B_RES_POLY, E.roofSlab, E.parapetTop, facadeCreamMat, facadeDarkMat, 8.0, 1.5, E.roofSlab, false, shadowCasterMeshes);
  addRoofPlants(group, BLOCK_B_ROOF_PLANTS, E.roofSlab, facadeCreamMat, facadeDarkMat, shadowCasterMeshes);

  // =========================================================================
  // 6. RAISED 1/F LEISURE PODIUM, VOIDS, RETAIL GREEN ROOF & LANDSCAPED GARDENS
  // =========================================================================
  // 6a. Sculpted Raised Podium Deck Top (Z = -11.8 m) with 3 open-air cutout voids (Booklet p.5)
  const podiumDeckTop = buildHoledCapMesh(
    PODIUM_DECK_OUTER_POLY,
    PODIUM_VOID_POLYS,
    E.podiumDeck,
    courtyardMat,
    0.045,
    true
  );
  group.add(podiumDeckTop);
  shadowCasterMeshes.push(podiumDeckTop);

  // Outer G/F street-level arcade skirt wall (lit Wet Market / Retail frontage along Kam Yee Rd)
  const outerSkirt = buildPerimeterWallMesh(
    PODIUM_DECK_OUTER_POLY,
    E.street,
    E.podiumDeck,
    streetArcadeMat,
    22.0,
    5.9,
    E.street,
    true,
    true
  );
  group.add(outerSkirt);
  shadowCasterMeshes.push(outerSkirt);

  // Outer podium deck safety parapet (1.05 m tall, cream + charcoal coping)
  buildParapetRing(
    PODIUM_DECK_OUTER_POLY,
    E.podiumDeck,
    E.podiumDeck + 1.05,
    0.28,
    parapetCreamMat,
    facadeDarkMat,
    group,
    shadowCasterMeshes
  );

  // Inner shaft walls + slim curved safety parapets (0.24 m) around ALL 3 open-air voids
  for (const voidPoly of PODIUM_VOID_POLYS) {
    const shaftWall = buildPerimeterWallMesh(
      voidPoly,
      E.street,
      E.podiumDeck,
      voidWallMat,
      10.0,
      5.9,
      E.street,
      true,
      true
    );
    group.add(shaftWall);
    shadowCasterMeshes.push(shaftWall);

    buildParapetRing(
      voidPoly,
      E.podiumDeck,
      E.podiumDeck + 1.12,
      0.24,
      parapetCreamMat,
      facadeDarkMat,
      group,
      shadowCasterMeshes
    );
  }

  // Sunken G/F EVA / Carpark road apron visible inside all 3 voids
  for (const rPoly of SUNKEN_EVA_ROAD_POLYS) {
    group.add(buildFlatCapMesh(rPoly, E.street + 0.08, roadMat));
  }
  // Curved white dashed lane markings along the continuous horseshoe EVA roadway
  const evaDashMat = new THREE.MeshBasicMaterial({ color: '#dde2e7' });
  disposables.push(evaDashMat);
  let dashDistAcc = 0;
  for (let i = 0; i < SUNKEN_EVA_CENTERLINE_M.length - 1; i++) {
    const [x1, y1] = SUNKEN_EVA_CENTERLINE_M[i];
    const [x2, y2] = SUNKEN_EVA_CENTERLINE_M[i + 1];
    const segLen = Math.hypot(x2 - x1, y2 - y1);
    if (segLen < 0.2) continue;
    const rot = -Math.atan2(y2 - y1, x2 - x1);
    const steps = Math.max(1, Math.round(segLen / 4.2));
    for (let s = 0; s < steps; s++) {
      dashDistAcc += segLen / steps;
      if (Math.floor(dashDistAcc / 4.2) % 2 !== 0) continue;
      const t = (s + 0.5) / steps;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.04, 0.22), evaDashMat);
      dash.position.copy(p2w(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, E.street + 0.12));
      dash.rotation.y = rot;
      group.add(dash);
    }
  }
  // Stylized yellow-and-black striped Crash Gate (預撞閘) across the northern EVA curve
  const cgGroup = new THREE.Group();
  cgGroup.position.copy(p2w(CRASH_GATE_SPEC.centerX, CRASH_GATE_SPEC.centerY, E.street + 0.1));
  cgGroup.rotation.y = -CRASH_GATE_SPEC.rotRad;
  const cgBlackMat = new THREE.MeshStandardMaterial({ color: '#1f2329', roughness: 0.7 });
  const cgYellowMat = new THREE.MeshStandardMaterial({ color: '#f5b82e', roughness: 0.6 });
  disposables.push(cgBlackMat, cgYellowMat);
  const cgSegs = 8;
  const cgSegW = CRASH_GATE_SPEC.width / cgSegs;
  for (let i = 0; i < cgSegs; i++) {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(cgSegW, 0.28, 0.28),
      i % 2 === 0 ? cgYellowMat : cgBlackMat
    );
    bar.position.set(-CRASH_GATE_SPEC.width * 0.5 + (i + 0.5) * cgSegW, 1.05, 0);
    cgGroup.add(bar);
  }
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.35, 0.26), cgBlackMat);
    post.position.set(sx * (CRASH_GATE_SPEC.width * 0.5 - 0.13), 0.675, 0);
    cgGroup.add(post);
  }
  group.add(cgGroup);
  // Vehicular Run In/Out dark arched underpass recess on Kam Yee Road beneath podium bridge
  const [archX, archY] = PODIUM_VEHICULAR_ARCH_M;
  const archW = 10.6;
  const archH = 4.9;
  const archGroup = new THREE.Group();
  archGroup.position.copy(p2w(archX, archY, E.street));
  // Align tangent with Kam Yee Road direction
  const kamDx = KAM_YEE_ROAD_POLY[1][0] - KAM_YEE_ROAD_POLY[0][0];
  const kamDy = KAM_YEE_ROAD_POLY[1][1] - KAM_YEE_ROAD_POLY[0][1];
  archGroup.rotation.y = -Math.atan2(kamDy, kamDx);
  const darkRecess = new THREE.Mesh(
    new THREE.BoxGeometry(archW, archH, 1.4),
    new THREE.MeshStandardMaterial({ color: '#333942', roughness: 0.92 })
  );
  darkRecess.position.set(0, archH * 0.5, 0.25);
  archGroup.add(darkRecess);
  const archTrimTop = new THREE.Mesh(new THREE.BoxGeometry(archW + 1.2, 0.45, 1.7), terracottaMat);
  archTrimTop.position.set(0, archH + 0.22, 0.2);
  archGroup.add(archTrimTop);
  for (const sx of [-1, 1]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, archH + 0.45, 1.65), terracottaMat);
    pier.position.set(sx * (archW * 0.5 + 0.3), (archH + 0.45) * 0.5, 0.2);
    archGroup.add(pier);
  }
  group.add(archGroup);
  // Subtle descending carpark ramp inside Block B carpark void
  const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 14.0), roadMat);
  rampMesh.position.copy(p2w(archX + 6.0, archY - 12.0, E.street + 0.4));
  rampMesh.rotation.y = -Math.atan2(kamDy, kamDx);
  rampMesh.rotation.x = 0.09;
  group.add(rampMesh);

  // 6b. Courtyard Retail / Wet Market Block (lit G/F + timber louver upper + 5 Green Roof trays)
  addBuildingVolume(
    group,
    COURTYARD_RETAIL_POLY,
    E.street,
    E.podiumDeck,
    streetArcadeMat,
    roofMat,
    18.0,
    5.9,
    E.street,
    false,
    shadowCasterMeshes
  );
  addBuildingVolume(
    group,
    COURTYARD_RETAIL_POLY,
    E.podiumDeck,
    E.courtyardBlockTop,
    timberLouverMat,
    roofMat,
    10.0,
    3.6,
    E.podiumDeck,
    false,
    shadowCasterMeshes
  );
  buildParapetRing(
    COURTYARD_RETAIL_POLY,
    E.courtyardBlockTop,
    E.courtyardBlockTop + 0.55,
    0.32,
    facadeDarkMat,
    parapetCreamMat,
    group,
    shadowCasterMeshes
  );
  // 5 recessed modular Green Roof trays matching Brochure Page 19 & Miniature Models
  for (const gb of RETAIL_GREEN_ROOF_BEDS) {
    const curb = buildPerimeterWallMesh(gb, E.courtyardBlockTop, E.courtyardBlockTop + 0.24, parapetCreamMat, 4, 1, E.courtyardBlockTop, true, false);
    const turf = buildFlatCapMesh(gb, E.courtyardBlockTop + 0.22, greenRoofMat, 1, false);
    group.add(curb, turf);
  }
  // Staircase roof hood protruding north of retail block
  addBuildingVolume(
    group,
    RETAIL_STAIR_HOOD_POLY,
    E.podiumDeck,
    E.courtyardBlockTop + 1.0,
    facadeCreamMat,
    roofMat,
    6.0,
    4.6,
    E.podiumDeck,
    false,
    shadowCasterMeshes
  );

  // 6c. Vivid Sky-Blue Curved Jogging Track (緩跑徑) across raised podium deck & narrow diagonal bridge
  for (const trackPath of PODIUM_JOGGING_TRACK_PATHS) {
    group.add(buildTrackRibbonMesh(trackPath, 1.65, E.podiumDeck + 0.07, joggingTrackMat, 8.5));
  }

  // 6d. Central Children's / Common Play Area + Block B East Garden Play Plaza
  group.add(buildFlatCapMesh(PODIUM_PLAY_AREA_POLY, E.podiumDeck + 0.06, playPeachMat));
  group.add(buildFlatCapMesh(PODIUM_PLAY_INNER_POLY, E.podiumDeck + 0.08, playCreamMat));
  group.add(buildFlatCapMesh(PODIUM_EAST_PLAY_AREA_POLY, E.podiumDeck + 0.06, playPeachMat));

  // Stylized colorful play equipment at central Common Play Area center
  const playCx = PODIUM_PLAY_INNER_POLY.reduce((s, p) => s + p[0], 0) / PODIUM_PLAY_INNER_POLY.length;
  const playCy = PODIUM_PLAY_INNER_POLY.reduce((s, p) => s + p[1], 0) / PODIUM_PLAY_INNER_POLY.length;
  const tower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 1.4), pergolaSlatMat);
  tower.position.copy(p2w(playCx, playCy, E.podiumDeck + 1.18));
  tower.castShadow = true;
  group.add(tower);
  const towerRoof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.0, 4), playAccentCoral);
  towerRoof.position.copy(p2w(playCx, playCy, E.podiumDeck + 2.75));
  towerRoof.rotation.y = Math.PI * 0.25;
  towerRoof.castShadow = true;
  group.add(towerRoof);
  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 2.3), playAccentYellow);
  slide.position.copy(p2w(playCx + 0.4, playCy + 1.4, E.podiumDeck + 0.85));
  slide.rotation.x = 0.55;
  slide.castShadow = true;
  group.add(slide);
  const climbArch = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 8, 18, Math.PI), playAccentTeal);
  climbArch.position.copy(p2w(playCx - 1.9, playCy - 0.8, E.podiumDeck + 0.08));
  climbArch.castShadow = true;
  group.add(climbArch);
  shadowCasterMeshes.push(tower, towerRoof, slide, climbArch);

  // Park benches flanking the central play area
  const benchOffsets: Array<[number, number, number]> = [
    [-2.8, 2.2, 0.3],
    [2.6, 2.1, -0.4],
    [2.8, -2.0, 1.2],
  ];
  for (const [bx, by, brot] of benchOffsets) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.5), pergolaSlatMat);
    bench.position.copy(p2w(playCx + bx, playCy + by, E.podiumDeck + 0.3));
    bench.rotation.y = brot;
    bench.castShadow = true;
    bench.receiveShadow = true;
    group.add(bench);
  }

  // 6e. Raised Green Lawn Mounds with Concrete Planter Curbs
  for (const bed of PODIUM_LAWN_BEDS) {
    const curb = buildPerimeterWallMesh(bed, E.podiumDeck, E.podiumDeck + 0.3, parapetCreamMat, 6.0, 0.4, E.podiumDeck, true, false);
    const turf = buildFlatCapMesh(bed, E.podiumDeck + 0.28, lawnMat, 1, false);
    group.add(curb, turf);
  }

  // 6f. Timber Shade Pergolas (PE 蔭棚)
  for (const pg of PODIUM_PERGOLAS) {
    addTimberPergola(
      group,
      pg.centerX,
      pg.centerY,
      E.podiumDeck + 0.05,
      pg.width,
      pg.depth,
      pg.rotRad,
      pergolaPostMat,
      pergolaSlatMat,
      shadowCasterMeshes
    );
  }

  // 6g. Multi-Tone Lush Trees & Low Shrubs strictly on the raised 1/F podium deck
  const trunkGeom = new THREE.CylinderGeometry(0.17, 0.27, 1.0, 7);
  const crownGeom = new THREE.IcosahedronGeometry(1.0, 1);
  for (const [tx, ty, th, cr, variant] of PODIUM_TREES) {
    const mat = foliageMats[variant % foliageMats.length];
    const trunkH = th * 0.45;
    const baseZ = E.podiumDeck + 0.16;
    const trunk = new THREE.Mesh(trunkGeom, treeTrunkMat);
    trunk.scale.set(1, trunkH, 1);
    trunk.position.copy(p2w(tx, ty, baseZ + trunkH * 0.5));
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    const crown = new THREE.Mesh(crownGeom, mat);
    crown.scale.set(cr, cr * 0.82, cr);
    crown.position.copy(p2w(tx, ty, baseZ + trunkH + cr * 0.48));
    crown.castShadow = true;
    crown.receiveShadow = true;
    group.add(crown);

    // Subtle secondary lower foliage cluster for natural silhouette
    const shrub = new THREE.Mesh(crownGeom, foliageMats[(variant + 1) % foliageMats.length]);
    shrub.scale.set(cr * 0.48, cr * 0.36, cr * 0.48);
    shrub.position.copy(p2w(tx + cr * 0.42, ty - cr * 0.25, baseZ + cr * 0.28));
    shrub.castShadow = true;
    group.add(shrub);
    shadowCasterMeshes.push(trunk, crown, shrub);
  }

  // Street-level site lot apron underneath/around podium
  group.add(buildFlatCapMesh(SITE_LOT_POLY, E.street + 0.04, courtyardMat, 0.05));

  // Kam Yee Road (south) & Ho Pui Channel (north)
  group.add(buildFlatCapMesh(KAM_YEE_ROAD_POLY, E.street + 0.02, roadMat));
  group.add(buildFlatCapMesh(HO_PUI_CHANNEL_POLY, E.street + 0.02, waterMat));

  // Large Kam Tin ground apron (360 m radius)
  const terrainGeom = new THREE.CircleGeometry(360, 48);
  const terrainMesh = new THREE.Mesh(terrainGeom, terrainMat);
  terrainMesh.rotation.x = -Math.PI / 2;
  terrainMesh.position.copy(p2w(45.0, 8.0, E.street - 0.05));
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Distant low Kam Tin hills silhouette ring (12 polygonal hills at 185-285 m radius)
  const hillCount = 12;
  for (let i = 0; i < hillCount; i++) {
    const ang = (i / hillCount) * Math.PI * 2 + 0.18;
    const dist = 210 + (i % 3) * 32;
    const rBase = 55 + (i % 4) * 14;
    const hPeak = 18 + (i % 5) * 6.5;
    const hillGeom = new THREE.ConeGeometry(rBase, hPeak, 9);
    const hill = new THREE.Mesh(hillGeom, hillMat);
    hill.position.copy(
      p2w(45.0 + Math.cos(ang) * dist, 8.0 + Math.sin(ang) * dist, E.street + hPeak * 0.38)
    );
    hill.scale.set(1.35, 1.0, 0.9);
    hill.rotation.y = ang + 0.6;
    group.add(hill);
  }

  return { group, upperSwGroup, shadowCasterMeshes };
}
