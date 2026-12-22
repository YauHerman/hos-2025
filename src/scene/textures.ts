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

/** Warm engineered oak wood planks for Living / Dining / Foyer */
export function createOakFloorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#c8a882';
  ctx.fillRect(0, 0, 512, 512);

  const plankRows = 6;
  const plankH = 512 / plankRows;
  const tones = ['#c9a980', '#bfa076', '#d2b48d', '#b8966b', '#ccb089', '#c2a278'];

  for (let r = 0; r < plankRows; r++) {
    const y = r * plankH;
    const offset = (r % 2) * 180 + ((r * 73) % 90);
    for (let c = -1; c < 3; c++) {
      const x = c * 256 + offset;
      const tone = tones[(r + c + 6) % tones.length];
      ctx.fillStyle = tone;
      ctx.fillRect(x, y, 256, plankH);

      // Subtle wood grain lines
      ctx.strokeStyle = 'rgba(110, 78, 46, 0.14)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 10; g++) {
        const gy = y + 5 + (g * (plankH - 10)) / 10;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(x + 80, gy + ((g % 3) - 1) * 2, x + 170, gy - ((g % 2) - 0.5) * 2, x + 256, gy);
        ctx.stroke();
      }

      // Plank seams
      ctx.strokeStyle = 'rgba(72, 48, 28, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, 256, plankH);
    }
  }

  return finalizeTexture(canvas, 3.2, 2.8, true);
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

/** Fine warm matte wall plaster grain */
export function createWallPlasterTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256, 256);
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i++) {
    const x = (i * 131) % 256;
    const y = (i * 251) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.015)' : 'rgba(255,255,255,0.025)';
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeTexture(canvas, 2, 2, true);
}
