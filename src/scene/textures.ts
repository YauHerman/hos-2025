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
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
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

  return finalizeTexture(canvas, 3.2, 2.8, true);
}

/** Large-format satin white ceramic wall tiles with subtle warm-grey marble veining */
export function createMarbleTileTexture(repeatX = 2.6, repeatY = 2.2): THREE.CanvasTexture {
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
  repeat = 3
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

  return finalizeTexture(canvas, 4, 4, true);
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
  return finalizeTexture(canvas, 2, 2, true);
}
