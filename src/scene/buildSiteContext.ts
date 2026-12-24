import * as THREE from 'three';
import { FLAT_METADATA } from '../data/flat15';
import {
  BLOCK_A_NE_FIN_SEGMENTS,
  BLOCK_A_NORTH_CORE_POLY,
  BLOCK_A_NORTH_ROOF_PLANTS,
  BLOCK_A_NW_WING_POLY,
  BLOCK_A_SW_FLAT15_BAY_POLY,
  BLOCK_A_SW_FLAT16_KIT_4F_POLY,
  BLOCK_A_SW_KITCHEN_SPINE_POLY,
  BLOCK_A_SW_ROOF_PLANTS,
  BLOCK_A_SW_SOUTH_BLOCK_POLY,
  BLOCK_A_SW_WEST_STRIP_POLY,
  BLOCK_B_FIN_SEGMENTS,
  BLOCK_B_FULL_POLY,
  BLOCK_B_ROOF_PLANTS,
  COURTYARD_PLANTERS,
  COURTYARD_RETAIL_POLY,
  COURTYARD_TREES,
  HO_PUI_CHANNEL_POLY,
  KAM_YEE_ROAD_POLY,
  SITE_ELEVATIONS_M,
  SITE_LOT_POLY,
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
 * Procedural Hong Kong HOS facade texture modeled after the Wui Hei Court photo
 * and Brochure Elevations 81-86:
 *   - 4 storeys tall (11.0 m = 4 × 2.75 m) × 2 typical flat bays wide (9.6 m)
 *   - Warm cream/ivory precast panels + sand-beige vertical corner/column bands
 *   - Charcoal-bronze casement frames + reflective slate-blue sky glazing
 *   - Signature warm terracotta / burnt-orange horizontal A/C bay bars
 */
function createHosFacadeTexture(): THREE.CanvasTexture {
  const W = 1024;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Base warm cream precast wall
  ctx.fillStyle = '#ece4d7';
  ctx.fillRect(0, 0, W, H);

  // Subtle concrete panel tonal grain
  for (let i = 0; i < 650; i++) {
    const rx = (i * 197) % W;
    const ry = (i * 353) % H;
    const rw = 20 + ((i * 37) % 44);
    const rh = 12 + ((i * 29) % 30);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(205, 192, 173, 0.14)' : 'rgba(255, 250, 242, 0.12)';
    ctx.fillRect(rx, ry, rw, rh);
  }

  const floors = 4;
  const floorH = H / floors; // 256 px per 2.75 m floor
  const bays = 2;
  const bayW = W / bays; // 512 px per 4.8 m flat bay

  // Continuous sand-beige vertical column pilasters between flat bays
  for (let b = 0; b < bays; b++) {
    const bx = b * bayW;
    ctx.fillStyle = '#d7c3a8';
    ctx.fillRect(bx, 0, 56, H);
    ctx.fillRect(bx + bayW - 34, 0, 34, H);
    // Thin dark architectural vertical accent strip
    ctx.fillStyle = '#33363b';
    ctx.fillRect(bx + 54, 0, 5, H);
    ctx.fillRect(bx + bayW - 39, 0, 5, H);
  }

  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;

    // Subtle horizontal slab joint shadow line
    ctx.fillStyle = '#c8bdad';
    ctx.fillRect(0, fy, W, 8);
    ctx.fillStyle = 'rgba(30, 34, 40, 0.16)';
    ctx.fillRect(0, fy + 8, W, 5);

    // Precast horizontal panel groove
    ctx.fillStyle = 'rgba(130, 120, 108, 0.28)';
    ctx.fillRect(0, fy + floorH - 2, W, 2);

    const hasTerracottaBand = f % 2 === 0;

    for (let b = 0; b < bays; b++) {
      const bx = b * bayW;

      // Subtle vertical cream/beige panel break
      ctx.fillStyle = 'rgba(130, 120, 108, 0.2)';
      ctx.fillRect(bx + 292, fy + 8, 2, floorH - 10);

      // --- Left Main Living / Bedroom Double Casement Window ---
      const wx = bx + 78;
      const wy = fy + 44;
      const ww = 196;
      const wh = 128;

      // Outer charcoal-bronze window reveal & frame
      ctx.fillStyle = '#2b2f35';
      ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
      // Reflective cool Hong Kong sky glazing
      const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      grad.addColorStop(0, '#5a7690');
      grad.addColorStop(0.55, '#3b5165');
      grad.addColorStop(1, '#26323e');
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy, ww, wh);
      // Soft diagonal sky reflection band
      ctx.fillStyle = 'rgba(220, 238, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(wx + 10, wy);
      ctx.lineTo(wx + 74, wy);
      ctx.lineTo(wx + 24, wy + wh);
      ctx.lineTo(wx, wy + wh);
      ctx.closePath();
      ctx.fill();
      // Interior subtle curtain/blind hint on alternating windows
      if ((f + b) % 3 === 0) {
        ctx.fillStyle = 'rgba(235, 226, 210, 0.22)';
        ctx.fillRect(wx + 4, wy + 4, 48, wh - 8);
      }
      // Casement mullions
      ctx.fillStyle = '#272b30';
      ctx.fillRect(wx + ww * 0.34, wy, 6, wh);
      ctx.fillRect(wx + ww * 0.67, wy, 6, wh);
      ctx.fillRect(wx, wy + wh * 0.28, ww, 5);
      // Window sill drip molding
      ctx.fillStyle = '#dfd4c4';
      ctx.fillRect(wx - 10, wy + wh + 6, ww + 20, 7);

      // --- Right A/C Hood + Signature Terracotta Accent + Secondary Window ---
      const ax = bx + 314;
      const aw = 148;
      // Secondary room/kitchen window
      const swy = fy + 44;
      const swh = 94;
      ctx.fillStyle = '#2b2f35';
      ctx.fillRect(ax - 5, swy - 5, aw + 10, swh + 10);
      const sgrad = ctx.createLinearGradient(ax, swy, ax, swy + swh);
      sgrad.addColorStop(0, '#516a82');
      sgrad.addColorStop(1, '#293542');
      ctx.fillStyle = sgrad;
      ctx.fillRect(ax, swy, aw, swh);
      ctx.fillStyle = '#272b30';
      ctx.fillRect(ax + aw * 0.5 - 3, swy, 6, swh);
      ctx.fillRect(ax, swy + swh * 0.35, aw, 5);

      // Recessed dark A/C louver hood directly beneath secondary window
      const ly = swy + swh + 14;
      const lh = 52;
      ctx.fillStyle = '#2f3339';
      ctx.fillRect(ax - 4, ly, aw + 8, lh);
      for (let slat = 0; slat < 5; slat++) {
        ctx.fillStyle = slat % 2 === 0 ? '#494e56' : '#23272c';
        ctx.fillRect(ax, ly + 6 + slat * 9, aw, 4);
      }

      // Signature warm terracotta/burnt-orange accent band (from photo & Elevations 81-86)
      if (hasTerracottaBand) {
        ctx.fillStyle = '#be6431';
        ctx.fillRect(bx + 70, fy + floorH - 36, ww + 12, 18);
        ctx.fillStyle = '#a35124';
        ctx.fillRect(ax - 4, ly + lh + 6, aw + 8, 12);
      } else {
        ctx.fillStyle = '#d3bea3';
        ctx.fillRect(bx + 70, fy + floorH - 34, ww + 12, 12);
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
  doubleSided = false
): THREE.Mesh {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  // Orient normals strictly outward using signed area in (xM, yM)
  const ccw = signedArea(ptsM) > 0;
  let uAccum = 0;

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

    const u0 = uAccum / tileWidthM;
    const u1 = (uAccum + len) / tileWidthM;
    const v0 = (zBottom - zUvOrigin) / tileHeightM;
    const v1 = (zTop - zUvOrigin) / tileHeightM;
    uAccum += len;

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
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a flat horizontal polygon cap at elevation zElev (meters).
 * Mapping: shape.x = xM - CX_M, shape.y = -(yM - CY_M) -> rotated -PI/2 around X gives world (xM-CX_M, zElev, yM-CY_M).
 */
function buildFlatCapMesh(ptsM: Pt2M[], zElev: number, mat: THREE.Material, uvScale = 1): THREE.Mesh {
  const shape = new THREE.Shape();
  ptsM.forEach(([xM, yM], idx) => {
    const sx = xM - CX_M;
    const sy = -(yM - CY_M);
    if (idx === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  });
  shape.closePath();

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
  addBottomCap = false
): void {
  parent.add(buildPerimeterWallMesh(ptsM, zBottom, zTop, wallMat, tileWidthM, tileHeightM, zUvOrigin));
  parent.add(buildFlatCapMesh(ptsM, zTop, roofMat));
  if (addBottomCap) {
    parent.add(buildFlatCapMesh(ptsM, zBottom, roofMat));
  }
}

function addRoofPlants(
  parent: THREE.Group,
  plants: RoofPlantBox[],
  baseZ: number,
  wallMat: THREE.Material,
  capMat: THREE.Material
): void {
  for (const pl of plants) {
    const geom = new THREE.BoxGeometry(pl.width, pl.height, pl.depth);
    const mesh = new THREE.Mesh(geom, wallMat);
    mesh.position.copy(p2w(pl.centerX, pl.centerY, baseZ + pl.height * 0.5));
    mesh.rotation.y = -pl.rotRad;
    parent.add(mesh);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(pl.width + 0.3, 0.28, pl.depth + 0.3), capMat);
    cap.position.copy(p2w(pl.centerX, pl.centerY, baseZ + pl.height + 0.14));
    cap.rotation.y = -pl.rotRad;
    parent.add(cap);
  }
}

/**
 * Adds protruding 3D vertical architectural fins & subtle terracotta horizontal accents
 * along courtyard-facing facades for realistic relief depth from Flat 15's windows.
 */
function addFacadeReliefFins(
  parent: THREE.Group,
  segments: Array<readonly [Pt2M, Pt2M]>,
  zBottom: number,
  zTop: number,
  spacingM: number,
  finDepthM: number,
  finThickM: number,
  creamMat: THREE.Material,
  beigeMat: THREE.Material,
  darkMat: THREE.Material,
  terracottaMat: THREE.Material,
  referenceCenterM: Pt2M
): void {
  const height = zTop - zBottom;
  const finGeom = new THREE.BoxGeometry(finThickM, height, finDepthM);
  const bandGeom = new THREE.BoxGeometry(finThickM + 0.06, 0.32, finDepthM + 0.06);

  for (const [a, b] of segments) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 3) continue;

    // Choose normal pointing toward referenceCenterM (courtyard interior)
    let nx = -dy / len;
    let ny = dx / len;
    const midX = (a[0] + b[0]) * 0.5;
    const midY = (a[1] + b[1]) * 0.5;
    if (nx * (referenceCenterM[0] - midX) + ny * (referenceCenterM[1] - midY) < 0) {
      nx = -nx;
      ny = -ny;
    }

    const rotY = -Math.atan2(dy, dx);
    const count = Math.max(2, Math.floor(len / spacingM));

    for (let i = 1; i < count; i++) {
      const t = i / count;
      const fx = a[0] + dx * t + nx * (finDepthM * 0.5);
      const fy = a[1] + dy * t + ny * (finDepthM * 0.5);
      const fin = new THREE.Mesh(finGeom, i % 2 === 0 ? creamMat : beigeMat);
      fin.position.copy(p2w(fx, fy, (zBottom + zTop) * 0.5));
      fin.rotation.y = rotY;
      parent.add(fin);

      // Subtle dark coping cap at roof parapet level
      const cap = new THREE.Mesh(bandGeom, darkMat);
      cap.position.copy(p2w(fx, fy, zTop - 0.16));
      cap.rotation.y = rotY;
      parent.add(cap);
    }

    // Subtle terracotta accent rails on every 2nd residential floor along courtyard facade
    const railLen = len * 0.14;
    const railGeom = new THREE.BoxGeometry(railLen, 0.24, 0.28);
    for (let floorZ = zBottom + 2.75 * 1.12; floorZ < zTop - 1.5; floorZ += 5.5) {
      for (let i = 1; i < count; i += 2) {
        const t = (i + 0.5) / count;
        if (t >= 0.94) continue;
        const rx = a[0] + dx * t + nx * 0.14;
        const ry = a[1] + dy * t + ny * 0.14;
        const rail = new THREE.Mesh(railGeom, terracottaMat);
        rail.position.copy(p2w(rx, ry, floorZ));
        rail.rotation.y = rotY;
        parent.add(rail);
      }
    }
  }
}

export interface BuiltWuiHeiSiteContext {
  group: THREE.Group;
  upperSwGroup: THREE.Group;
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

  const hosFacadeTex = createHosFacadeTexture();
  const hosPodiumTex = createHosPodiumTexture();
  const courtyardTex = createCourtyardGroundTexture();
  disposables.push(hosFacadeTex, hosPodiumTex, courtyardTex);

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
  const facadeCreamMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_facade_cream',
    color: '#ece4d7',
    roughness: 0.82,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const facadeBeigeMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_facade_beige',
    color: '#d7c3a8',
    roughness: 0.84,
    metalness: 0.03,
  });
  const facadeDarkMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_facade_dark',
    color: '#2c3036',
    roughness: 0.65,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_facade_terracotta',
    color: '#be6431',
    roughness: 0.68,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    name: 'mat_ext_roof',
    color: '#9e9b93',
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
    color: '#484d54',
    roughness: 0.92,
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

  const FACADE_TILE_W = 9.6; // 2 typical flat bays
  const FACADE_TILE_H = 11.0; // 4 × 2.75 m storeys

  // =========================================================================
  // 1. BLOCK A — NE WING + CORE & NW WING (Always visible when exterior ON)
  // =========================================================================
  for (const poly of [BLOCK_A_NORTH_CORE_POLY, BLOCK_A_NW_WING_POLY]) {
    addBuildingVolume(group, poly, E.street, E.podiumColonnadeTop, hosPodiumMat, roofMat, 14.0, 11.3, E.street);
    addBuildingVolume(group, poly, E.podiumColonnadeTop, E.transferTop2F, facadeDarkMat, roofMat, 8.0, 1.0, E.podiumColonnadeTop);
    addBuildingVolume(group, poly, E.transferTop2F, E.roofSlab, hosFacadeMat, roofMat, FACADE_TILE_W, FACADE_TILE_H, E.floor4F);
    addBuildingVolume(group, poly, E.roofSlab, E.parapetTop, facadeCreamMat, facadeDarkMat, 8.0, 1.5, E.roofSlab);
  }
  addRoofPlants(group, BLOCK_A_NORTH_ROOF_PLANTS, E.roofSlab, facadeCreamMat, facadeDarkMat);
  addFacadeReliefFins(
    group,
    BLOCK_A_NE_FIN_SEGMENTS,
    E.transferTop2F,
    E.roofSlab,
    5.8,
    0.55,
    0.26,
    facadeCreamMat,
    facadeBeigeMat,
    facadeDarkMat,
    terracottaMat,
    [40.0, 20.0]
  );

  // =========================================================================
  // 2. BLOCK A — SW WING LOWER (2/F-3/F + Podium, lightwell carved open!)
  // =========================================================================
  const swLowerPolys = [
    BLOCK_A_SW_WEST_STRIP_POLY,
    BLOCK_A_SW_FLAT15_BAY_POLY,
    BLOCK_A_SW_KITCHEN_SPINE_POLY,
    BLOCK_A_SW_SOUTH_BLOCK_POLY,
  ];
  for (const poly of swLowerPolys) {
    addBuildingVolume(group, poly, E.street, E.podiumColonnadeTop, hosPodiumMat, roofMat, 14.0, 11.3, E.street);
    addBuildingVolume(group, poly, E.podiumColonnadeTop, E.transferTop2F, facadeDarkMat, roofMat, 8.0, 1.0, E.podiumColonnadeTop);
    addBuildingVolume(group, poly, E.transferTop2F, -0.2, hosFacadeMat, roofMat, FACADE_TILE_W, FACADE_TILE_H, E.floor4F);
  }
  // Lightwell floor deck right under Flat 15's south windows at 2/F level
  const lightwellFloor: Pt2M[] = [
    [2.05, 5.025],
    [7.14, 5.025],
    [7.14, 7.375],
    [2.05, 7.375],
  ];
  group.add(buildFlatCapMesh(lightwellFloor, E.transferTop2F, roofMat));

  // =========================================================================
  // 3. BLOCK A — SW WING 4/F NEIGHBORS (leaves Flat 15 + 2.35m lightwell OPEN)
  // =========================================================================
  for (const poly of [BLOCK_A_SW_WEST_STRIP_POLY, BLOCK_A_SW_FLAT16_KIT_4F_POLY, BLOCK_A_SW_SOUTH_BLOCK_POLY]) {
    addBuildingVolume(group, poly, -0.2, 2.75, facadeCreamMat, roofMat, FACADE_TILE_W, FACADE_TILE_H, E.floor4F);
  }

  // Flat 16 mirror windows across the exact 2.35 m lightwell (Y = 7.375, facing -Y into Flat 15)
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
  addLightwellWindow(2.955, 3.44, 7.375, 1.35, 2.2, true, true);
  // Flat 16 mirror bedroom window (X: 4.380..4.850)
  addLightwellWindow(4.38, 4.85, 7.375, 1.1, 2.2, false, true);
  // Flat 16 mirror kitchen east window (X = 2.05, Y: 6.285..7.080)
  addLightwellWindow(6.285, 7.08, 2.05, 1.1, 2.15, false, false);

  // Also add vertical architectural fins on Flat 16..19 lower & 4/F east face
  addFacadeReliefFins(
    group,
    [[[7.14, 7.375], [7.14, 22.13]]],
    E.transferTop2F,
    2.75,
    4.9,
    0.5,
    0.24,
    facadeCreamMat,
    facadeBeigeMat,
    facadeDarkMat,
    terracottaMat,
    [40.0, 14.0]
  );

  // =========================================================================
  // 4. BLOCK A — SW WING UPPER (5/F-16/F, toggled with showCeiling / Walkthrough)
  // =========================================================================
  for (const poly of swLowerPolys) {
    addBuildingVolume(upperSwGroup, poly, E.floor5F, E.roofSlab, hosFacadeMat, roofMat, FACADE_TILE_W, FACADE_TILE_H, E.floor4F, true);
    addBuildingVolume(upperSwGroup, poly, E.roofSlab, E.parapetTop, facadeCreamMat, facadeDarkMat, 8.0, 1.5, E.roofSlab);
  }
  addRoofPlants(upperSwGroup, BLOCK_A_SW_ROOF_PLANTS, E.roofSlab, facadeCreamMat, facadeDarkMat);
  // Matching vertical architectural fins above Flat 15 (5/F-16/F)
  addFacadeReliefFins(
    upperSwGroup,
    [[[6.62, 0.0], [6.62, 5.025]], [[7.14, 7.375], [7.14, 22.13]]],
    E.floor5F,
    E.roofSlab,
    4.9,
    0.52,
    0.24,
    facadeCreamMat,
    facadeBeigeMat,
    facadeDarkMat,
    terracottaMat,
    [40.0, 10.0]
  );

  // =========================================================================
  // 5. BLOCK B — COMPLETE 17-STOREY 3-WING TOWER ACROSS COURTYARD (~64-70 m)
  // =========================================================================
  addBuildingVolume(group, BLOCK_B_FULL_POLY, E.street, E.podiumColonnadeTop, hosPodiumMat, roofMat, 14.0, 11.3, E.street);
  addBuildingVolume(group, BLOCK_B_FULL_POLY, E.podiumColonnadeTop, E.transferTop2F, facadeDarkMat, roofMat, 8.0, 1.0, E.podiumColonnadeTop);
  addBuildingVolume(group, BLOCK_B_FULL_POLY, E.transferTop2F, E.roofSlab, hosFacadeMat, roofMat, FACADE_TILE_W, FACADE_TILE_H, E.floor4F);
  addBuildingVolume(group, BLOCK_B_FULL_POLY, E.roofSlab, E.parapetTop, facadeCreamMat, facadeDarkMat, 8.0, 1.5, E.roofSlab);
  addRoofPlants(group, BLOCK_B_ROOF_PLANTS, E.roofSlab, facadeCreamMat, facadeDarkMat);
  addFacadeReliefFins(
    group,
    BLOCK_B_FIN_SEGMENTS,
    E.transferTop2F,
    E.roofSlab,
    5.8,
    0.58,
    0.28,
    facadeCreamMat,
    facadeBeigeMat,
    facadeDarkMat,
    terracottaMat,
    [15.0, 5.0]
  );

  // =========================================================================
  // 6. COURTYARD RETAIL BLOCK, LANDSCAPED PLAZA, ROADS & KAM TIN HORIZON
  // =========================================================================
  addBuildingVolume(
    group,
    COURTYARD_RETAIL_POLY,
    E.street,
    E.courtyardBlockTop,
    hosPodiumMat,
    roofMat,
    14.0,
    9.5,
    E.street
  );
  // Dark charcoal parapet coping around retail block roof
  addBuildingVolume(
    group,
    COURTYARD_RETAIL_POLY,
    E.courtyardBlockTop,
    E.courtyardBlockTop + 0.45,
    facadeDarkMat,
    roofMat,
    10.0,
    0.5,
    E.courtyardBlockTop
  );
  // Subtle rooftop skylight / planter frames on courtyard retail roof (Page 19)
  const retailRot = -Math.atan2(48.04 - 31.68, 37.21 - 5.14);
  for (const offset of [-10.0, 0.0, 10.0]) {
    const ux = Math.cos(-retailRot);
    const uy = Math.sin(-retailRot);
    const sx = 25.74 + ux * offset;
    const sy = 30.91 + uy * offset;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.5, 11.5), lawnMat);
    pad.position.copy(p2w(sx, sy, E.courtyardBlockTop + 0.48));
    pad.rotation.y = retailRot;
    group.add(pad);
  }

  // Site lot courtyard apron
  group.add(buildFlatCapMesh(SITE_LOT_POLY, E.street + 0.05, courtyardMat, 0.05));

  // Landscaped lawn planters
  for (const planter of COURTYARD_PLANTERS) {
    group.add(buildFlatCapMesh(planter, E.street + 0.14, lawnMat));
  }

  // Stylized courtyard trees (trunk + spherical foliage crown)
  const trunkGeom = new THREE.CylinderGeometry(0.18, 0.28, 1.0, 7);
  const crownGeom = new THREE.IcosahedronGeometry(1.0, 1);
  for (const [tx, ty, th, cr] of COURTYARD_TREES) {
    const trunkH = th * 0.48;
    const trunk = new THREE.Mesh(trunkGeom, treeTrunkMat);
    trunk.scale.set(1, trunkH, 1);
    trunk.position.copy(p2w(tx, ty, E.street + 0.1 + trunkH * 0.5));
    group.add(trunk);

    const crown = new THREE.Mesh(crownGeom, treeFoliageMat);
    crown.scale.set(cr, cr * 0.85, cr);
    crown.position.copy(p2w(tx, ty, E.street + 0.1 + trunkH + cr * 0.5));
    group.add(crown);
  }

  // Kam Yee Road (south) & Ho Pui Channel (north)
  group.add(buildFlatCapMesh(KAM_YEE_ROAD_POLY, E.street + 0.02, roadMat));
  group.add(buildFlatCapMesh(HO_PUI_CHANNEL_POLY, E.street + 0.02, waterMat));

  // Large Kam Tin ground apron (360 m radius)
  const terrainGeom = new THREE.CircleGeometry(360, 48);
  const terrainMesh = new THREE.Mesh(terrainGeom, terrainMat);
  terrainMesh.rotation.x = -Math.PI / 2;
  terrainMesh.position.copy(p2w(45.0, 8.0, E.street - 0.05));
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

  return { group, upperSwGroup };
}
