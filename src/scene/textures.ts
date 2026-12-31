import * as THREE from 'three';

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  srgb = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rescales a BoxGeometry's UV attribute on all 6 faces so 1 UV unit = 1 meter.
 * Eliminates texture stretching across floors, walls, and varied furniture dimensions.
 */
export function applyMeterBoxUVs(
  geom: THREE.BoxGeometry,
  w: number,
  h: number,
  d: number
): THREE.BoxGeometry {
  const uv = geom.getAttribute('uv');
  if (!uv) return geom;
  const scales: Array<[number, number]> = [
    [d, h], // +X
    [d, h], // -X
    [w, d], // +Y
    [w, d], // -Y
    [w, h], // +Z
    [w, h], // -Z
  ];
  for (let face = 0; face < 6; face++) {
    const [su, sv] = scales[face];
    const base = face * 4;
    for (let i = 0; i < 4; i++) {
      uv.setXY(base + i, uv.getX(base + i) * su, uv.getY(base + i) * sv);
    }
  }
  uv.needsUpdate = true;
  return geom;
}

export type PbrSlot =
  | 'oak_floor'
  | 'honey_oak'
  | 'walnut_wood'
  | 'plaster_wall'
  | 'sofa_fabric'
  | 'linen_cloth'
  | 'marble_tile'
  | 'ceramic_tile';

const PBR_TILE_SIZE_M: Record<PbrSlot, number> = {
  oak_floor: 1.6,
  honey_oak: 0.9,
  walnut_wood: 0.9,
  plaster_wall: 1.8,
  sofa_fabric: 0.35,
  linen_cloth: 0.4,
  marble_tile: 1.2,
  ceramic_tile: 0.9,
};

type PbrMapKind = 'albedo' | 'normal' | 'roughness';

const pbrLoader = new THREE.TextureLoader();
const pbrTextureCache = new Map<string, THREE.Texture>();
const pbrPendingCallbacks = new Map<string, Array<(tex: THREE.Texture) => void>>();

function configurePbrTexture(
  tex: THREE.Texture,
  slot: PbrSlot,
  kind: PbrMapKind
): THREE.Texture {
  const inv = 1 / PBR_TILE_SIZE_M[slot];
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(inv, inv);
  tex.anisotropy = 4;
  tex.colorSpace = kind === 'albedo' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function loadSharedPbrTexture(
  slot: PbrSlot,
  kind: PbrMapKind,
  onReady: (tex: THREE.Texture) => void
): void {
  const key = `${slot}/${kind}`;
  const cached = pbrTextureCache.get(key);
  if (cached) {
    const img = cached.image as HTMLImageElement | undefined;
    if (img && img.complete && img.naturalWidth > 0) {
      onReady(cached);
      return;
    }
  }

  const pending = pbrPendingCallbacks.get(key);
  if (pending) {
    pending.push(onReady);
    return;
  }

  pbrPendingCallbacks.set(key, [onReady]);
  const baseUrl = import.meta.env.BASE_URL ?? './';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const url = `${normalizedBase}textures/${slot}/${kind}.webp`;

  pbrLoader.load(
    url,
    (loaded) => {
      configurePbrTexture(loaded, slot, kind);
      pbrTextureCache.set(key, loaded);
      const callbacks = pbrPendingCallbacks.get(key) ?? [];
      pbrPendingCallbacks.delete(key);
      for (const cb of callbacks) cb(loaded);
    },
    undefined,
    () => {
      // Keep procedural canvas / solid color fallback cleanly on load failure.
      pbrPendingCallbacks.delete(key);
    }
  );
}

export interface ApplyPbrMapsOptions {
  albedo?: boolean;
  normal?: boolean;
  roughness?: boolean;
  normalScale?: number;
  roughnessValue?: number;
  colorOnLoad?: string;
  envMapIntensity?: number;
  isDisposed?: () => boolean;
}

/**
 * Progressively binds cached WebP PBR maps (albedo / normal / roughness) onto a
 * MeshStandardMaterial or MeshPhysicalMaterial. Maps are only assigned after
 * image decoding completes to avoid black flashes or incomplete GLTFExporter textures.
 */
export function applyPbrMaps(
  mat: THREE.MeshStandardMaterial,
  slot: PbrSlot,
  opts: ApplyPbrMapsOptions = {}
): void {
  const {
    albedo = true,
    normal = true,
    roughness = true,
    normalScale = 0.35,
    roughnessValue,
    colorOnLoad,
    envMapIntensity,
    isDisposed,
  } = opts;

  if (envMapIntensity !== undefined) {
    mat.envMapIntensity = envMapIntensity;
  }

  const applyCommonOnLoad = () => {
    if (envMapIntensity !== undefined) {
      mat.envMapIntensity = envMapIntensity;
    }
    mat.needsUpdate = true;
  };

  if (albedo) {
    loadSharedPbrTexture(slot, 'albedo', (tex) => {
      if (isDisposed?.()) return;
      mat.map = tex;
      if (colorOnLoad !== undefined) {
        mat.color.set(colorOnLoad);
      }
      applyCommonOnLoad();
    });
  }

  if (normal) {
    loadSharedPbrTexture(slot, 'normal', (tex) => {
      if (isDisposed?.()) return;
      mat.normalMap = tex;
      mat.normalScale.set(normalScale, normalScale);
      applyCommonOnLoad();
    });
  }

  if (roughness) {
    loadSharedPbrTexture(slot, 'roughness', (tex) => {
      if (isDisposed?.()) return;
      mat.roughnessMap = tex;
      if (roughnessValue !== undefined) {
        mat.roughness = roughnessValue;
      }
      applyCommonOnLoad();
    });
  }
}

/** Light warm natural oak / pale sandy beige straight planks (Modern Wood Style) */
export function createOakFloorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#dfd1ba';
  ctx.fillRect(0, 0, 512, 512);

  const plankRows = 6;
  const plankH = 512 / plankRows;
  const tones = ['#dfd1ba', '#d9c9b0', '#e3d7c3', '#d4c2a5', '#ddd0b8', '#d7c6aa'];

  for (let r = 0; r < plankRows; r++) {
    const y = r * plankH;
    const offset = (r % 2) * 180 + ((r * 73) % 90);
    for (let c = -1; c < 3; c++) {
      const x = c * 256 + offset;
      const tone = tones[(r + c + 6) % tones.length];
      ctx.fillStyle = tone;
      ctx.fillRect(x, y, 256, plankH);

      // Soft low-contrast natural wood grain lines
      ctx.strokeStyle = 'rgba(130, 102, 72, 0.09)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 10; g++) {
        const gy = y + 5 + (g * (plankH - 10)) / 10;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(x + 80, gy + ((g % 3) - 1) * 1.6, x + 170, gy - ((g % 2) - 0.5) * 1.6, x + 256, gy);
        ctx.stroke();
      }

      // Fine subtle plank seams
      ctx.strokeStyle = 'rgba(110, 88, 62, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, 256, plankH);
    }
  }

  return finalizeTexture(canvas, 1 / 1.6, 1 / 1.6, true);
}

/** Large-format satin white ceramic wall tiles with subtle warm-grey marble veining */
export function createMarbleTileTexture(
  repeatX = 1 / 1.2,
  repeatY = 1 / 1.2
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#f0efea';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tile-to-tile tonal variance (2×2 large-format slabs)
  const step = 256;
  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const alpha = ((gx * 3 + gy * 5) % 3) * 0.012;
      ctx.fillStyle = `rgba(200, 196, 189, ${alpha})`;
      ctx.fillRect(gx * step, gy * step, step, step);
    }
  }

  // Soft diagonal warm-grey marble veins
  ctx.lineCap = 'round';
  const veins: Array<{ x1: number; y1: number; cx1: number; cy1: number; cx2: number; cy2: number; x2: number; y2: number; w: number; a: number }> = [
    { x1: 0, y1: 90, cx1: 140, cy1: 160, cx2: 260, cy2: 60, x2: 512, y2: 195, w: 3.5, a: 0.22 },
    { x1: 40, y1: 240, cx1: 180, cy1: 190, cx2: 330, cy2: 310, x2: 512, y2: 255, w: 2.2, a: 0.17 },
    { x1: 0, y1: 410, cx1: 160, cy1: 350, cx2: 350, cy2: 470, x2: 512, y2: 380, w: 3.0, a: 0.2 },
    { x1: 120, y1: 0, cx1: 190, cy1: 130, cx2: 270, cy2: 240, x2: 360, y2: 512, w: 1.6, a: 0.14 },
    { x1: 340, y1: 0, cx1: 310, cy1: 120, cx2: 430, cy2: 230, x2: 480, y2: 512, w: 1.3, a: 0.12 },
  ];
  for (const v of veins) {
    ctx.strokeStyle = `rgba(200, 196, 189, ${v.a})`;
    ctx.lineWidth = v.w;
    ctx.beginPath();
    ctx.moveTo(v.x1, v.y1);
    ctx.bezierCurveTo(v.cx1, v.cy1, v.cx2, v.cy2, v.x2, v.y2);
    ctx.stroke();
  }

  // Fine grout seams
  ctx.strokeStyle = '#d6d2c9';
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= 2; i++) {
    const pos = i * step;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();
  }

  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/** Matte ceramic floor/wall tiles for Kitchen and Bathroom */
export function createTileTexture(
  baseHex: string,
  groutHex: string,
  gridCount = 4,
  repeat = 1 / 1.2
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const step = 512 / gridCount;
  // Subtle per-tile tonal variation
  for (let gx = 0; gx < gridCount; gx++) {
    for (let gy = 0; gy < gridCount; gy++) {
      const alpha = ((gx * 7 + gy * 13) % 5) * 0.015;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.fillRect(gx * step, gy * step, step, step);
    }
  }

  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 4;
  for (let i = 0; i <= gridCount; i++) {
    const pos = i * step;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();
  }

  return finalizeTexture(canvas, repeat, repeat, true);
}

/** Bare concrete screed for HOS Bare Handover mode */
export function createConcreteScreedTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#9ca3af';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 3500; i++) {
    const x = (i * 197) % 512;
    const y = (i * 313) % 512;
    const shade = (i % 2 === 0 ? 255 : 40);
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.05)`;
    ctx.fillRect(x, y, 3, 3);
  }

  return finalizeTexture(canvas, 1 / 1.5, 1 / 1.5, true);
}

/** Fine warm off-white / soft cream matte wall plaster grain */
export function createWallPlasterTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = (i * 131) % 256;
    const y = (i * 251) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.015)' : 'rgba(255,255,255,0.025)';
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeTexture(canvas, 1 / 1.8, 1 / 1.8, true);
}

function drawTravertineGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number
): void {
  // Subtle organic sedimentary streaks characteristic of honed warm sand-beige travertine
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  for (let i = 0; i < 24; i++) {
    const sy = y + ((i * 37 + seed * 19) % h);
    const bandH = 2 + ((i * 13 + seed) % 9);
    const isLight = (i + seed) % 2 === 0;
    ctx.fillStyle = isLight ? 'rgba(250, 245, 236, 0.16)' : 'rgba(155, 136, 108, 0.09)';
    ctx.fillRect(x, sy, w, bandH);
  }

  for (let i = 0; i < 14; i++) {
    const sy = y + ((i * 53 + seed * 29) % h);
    const cx1 = x + w * (0.25 + ((i * 7 + seed) % 20) / 100);
    const cx2 = x + w * (0.65 + ((i * 11 + seed) % 20) / 100);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(250, 245, 236, 0.22)' : 'rgba(145, 126, 98, 0.12)';
    ctx.lineWidth = 0.8 + (i % 3) * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, sy);
    ctx.bezierCurveTo(cx1, sy + ((i % 3) - 1) * 6, cx2, sy - ((i % 2) - 0.5) * 6, x + w, sy + ((i % 5) - 2) * 2);
    ctx.stroke();
  }

  // Fine mineral pores
  for (let i = 0; i < 360; i++) {
    const px = x + ((i * 173 + seed * 41) % Math.max(1, Math.floor(w)));
    const py = y + ((i * 257 + seed * 67) % Math.max(1, Math.floor(h)));
    const pw = 1 + (i % 5);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 250, 240, 0.12)' : 'rgba(130, 112, 86, 0.08)';
    ctx.fillRect(px, py, pw, 1.5);
  }
  ctx.restore();
}

/** Large-format 600×1200 mm vertical matte warm sand-beige travertine wall slabs (Japandi Spa) */
export function createTravertineWallTexture(
  repeatX = 1 / 1.2,
  repeatY = 1 / 1.2
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const tones = ['#dfd3c0', '#d7cab5'];
  const colW = 256;

  for (let c = 0; c < 2; c++) {
    const x = c * colW;
    ctx.fillStyle = tones[c];
    ctx.fillRect(x, 0, colW, 512);
    drawTravertineGrain(ctx, x, 0, colW, 512, c + 1);
  }

  // Minimal hairline grout seams (2 tall vertical slabs per repeat)
  ctx.strokeStyle = '#c5b8a3';
  ctx.lineWidth = 1.6;
  for (const gx of [0, 256, 512]) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 512);
    ctx.stroke();
  }
  for (const gy of [0, 512]) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(512, gy);
    ctx.stroke();
  }

  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/** Slip-resistant 600×600 mm matte warm travertine porcelain floor tiles (Japandi Spa) */
export function createTravertineFloorTexture(
  repeatX = 1 / 1.2,
  repeatY = 1 / 1.2
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  const tones = ['#d6c8b2', '#cfc1aa', '#ddd1bd', '#d4c5ae'];
  const step = 256;

  for (let gx = 0; gx < 2; gx++) {
    for (let gy = 0; gy < 2; gy++) {
      const idx = gx * 2 + gy;
      ctx.fillStyle = tones[idx];
      ctx.fillRect(gx * step, gy * step, step, step);
      drawTravertineGrain(ctx, gx * step, gy * step, step, step, idx + 10);
    }
  }

  // Fine matte stone grain for slip-resistant feel
  for (let i = 0; i < 2400; i++) {
    const px = (i * 193) % 512;
    const py = (i * 307) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 252, 244, 0.05)' : 'rgba(110, 94, 72, 0.05)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Thin warm-beige grout lines
  ctx.strokeStyle = '#bfb19b';
  ctx.lineWidth = 2.0;
  for (let i = 0; i <= 2; i++) {
    const pos = i * step;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();
  }

  return finalizeTexture(canvas, repeatX, repeatY, true);
}

/** Grout-free honed cream-beige travertine sintered-stone slab for vanity countertop & upstand */
export function createTravertineSlabTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#e3d8c4';
  ctx.fillRect(0, 0, 512, 512);
  drawTravertineGrain(ctx, 0, 0, 512, 512, 23);
  return finalizeTexture(canvas, 1 / 1.0, 1 / 1.0, true);
}
