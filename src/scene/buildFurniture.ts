import * as THREE from 'three';
import { FLAT_METADATA } from '../data/flat15';
import type { PlanId } from '../data/plans';
import type { InteractiveFurnitureHandle } from './buildFlatScene';

const CX = FLAT_METADATA.boundsMm.centerX;
const CY = FLAT_METADATA.boundsMm.centerY;

function p2w(xMm: number, yMm: number, zMm = 0): THREE.Vector3 {
  return new THREE.Vector3((xMm - CX) / 1000, zMm / 1000, (yMm - CY) / 1000);
}

function box(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  z1: number,
  z2: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const geom = new THREE.BoxGeometry(
    Math.abs(x2 - x1) / 1000,
    Math.abs(z2 - z1) / 1000,
    Math.abs(y2 - y1) / 1000
  );
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.copy(p2w((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2));
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

/**
 * Clean, dimension-accurate 3D furniture builder matching the adjusted 3-bedroom layout:
 * - Living Room: Sofa on top wall, TV wall on bathroom wall (swapped per 1:20)
 * - Bedroom 3: Along upper facade windows (1:30)
 * - Bedroom 2: Middle window bedroom
 * - Bedroom 1: Rotated 90° next to lower facade window (2:42)
 */
export function buildNobleFurniture(
  disposables: Array<{ dispose: () => void }>,
  planId: PlanId = 'planA',
  interactiveFurniture: InteractiveFurnitureHandle[] = []
): THREE.Group {
  const g = new THREE.Group();

  const matteWhite = new THREE.MeshStandardMaterial({ color: '#f1ede5', roughness: 0.48, metalness: 0.02 });
  const creamPanel = new THREE.MeshStandardMaterial({ color: '#eae4d8', roughness: 0.52, metalness: 0.02 });
  const greigeMat = new THREE.MeshStandardMaterial({ color: '#cfc4b6', roughness: 0.55, metalness: 0.03 });
  const taupeFabric = new THREE.MeshStandardMaterial({ color: '#c4b6a6', roughness: 0.88, metalness: 0.02 });
  const beddingLight = new THREE.MeshStandardMaterial({ color: '#f3ede3', roughness: 0.85 });
  const beddingAccent = new THREE.MeshStandardMaterial({ color: '#d6cbbd', roughness: 0.82 });
  const lilacWall = new THREE.MeshStandardMaterial({ color: '#c49268', roughness: 0.58 }); // Warm honey-oak accent wall panel
  const oakSlatMat = new THREE.MeshStandardMaterial({ color: '#c49268', roughness: 0.55 });
  const darkBronzeFrame = new THREE.MeshStandardMaterial({ color: '#1e1e1e', roughness: 0.36, metalness: 0.55 });
  const darkGreyMetal = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.65 });
  const blackGlass = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15, metalness: 0.45 });
  const smokedGlass = new THREE.MeshPhysicalMaterial({
    color: '#262423',
    transparent: true,
    opacity: 0.65,
    roughness: 0.16,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  const clearGlass = new THREE.MeshPhysicalMaterial({
    color: '#eef4f8',
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const warmLed = new THREE.MeshStandardMaterial({
    color: '#fff7ed',
    emissive: '#ffb85c',
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  const coolLed = new THREE.MeshStandardMaterial({
    color: '#fffdf8',
    emissive: '#ffe9c7',
    emissiveIntensity: 1.05,
    roughness: 0.22,
  });
  const stoneWhite = new THREE.MeshStandardMaterial({ color: '#f6f5f0', roughness: 0.28, metalness: 0.04 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#c2c6c9', roughness: 0.22, metalness: 0.85 });
  const ashWood = new THREE.MeshStandardMaterial({ color: '#c99d6e', roughness: 0.5, metalness: 0.02 });
  const bikeCarbon = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.4 });
  const bikeTire = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 });
  const bikeAccent = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.3 });
  const lgSilver = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.28, metalness: 0.78 });
  const oledScreen = new THREE.MeshStandardMaterial({ color: '#05070b', roughness: 0.06, metalness: 0.25 });
  const platformOak = new THREE.MeshStandardMaterial({ color: '#c29064', roughness: 0.54, metalness: 0.03 });
  const platformTrim = new THREE.MeshStandardMaterial({ color: '#a97b55', roughness: 0.56, metalness: 0.03 });
  const pianoBlack = new THREE.MeshStandardMaterial({ color: '#14161b', roughness: 0.25, metalness: 0.2 });
  const pianoKeys = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2, metalness: 0.04 });
  const laptopScreenMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    emissive: '#38bdf8',
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });
  const accentRust = new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.72 });
  const accentBlue = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.72 });
  const accentGreen = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.72 });
  const accentGold = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.72 });
  const naggenBeige = new THREE.MeshStandardMaterial({ color: '#c4b6a6', roughness: 0.88, metalness: 0.02 });
  const pineFrame = new THREE.MeshStandardMaterial({ color: '#c99d6e', roughness: 0.52, metalness: 0.02 });
  const switchBlue = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.1 });
  const switchCoral = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.35, metalness: 0.1 });
  const soundbarCloth = new THREE.MeshStandardMaterial({ color: '#1e242b', roughness: 0.78, metalness: 0.12 });
  const purifierOled = new THREE.MeshStandardMaterial({
    color: '#090d14',
    emissive: '#22c55e',
    emissiveIntensity: 0.55,
    roughness: 0.15,
  });
  const bissaOak = new THREE.MeshStandardMaterial({ color: '#f1ede5', roughness: 0.5, metalness: 0.02 });
  const fridgeSilver = new THREE.MeshStandardMaterial({ color: '#f2f2f0', roughness: 0.28, metalness: 0.12 });
  const shoeLeather = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.7 });
  const shoeWhite = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65 });
  const rgbCyan = new THREE.MeshStandardMaterial({
    color: '#0ea5e9',
    emissive: '#38bdf8',
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const rgbMagenta = new THREE.MeshStandardMaterial({
    color: '#a855f7',
    emissive: '#c084fc',
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const ceramicCream = new THREE.MeshStandardMaterial({ color: '#fafaf9', roughness: 0.25, metalness: 0.05 });
  const plantGreen = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.78 });
  const dogmaMatteBlack = new THREE.MeshStandardMaterial({ color: '#111317', roughness: 0.64, metalness: 0.16 });
  const dogmaGlossBlack = new THREE.MeshStandardMaterial({ color: '#07090c', roughness: 0.12, metalness: 0.42 });
  const walnutWood = new THREE.MeshStandardMaterial({ color: '#6f4e35', roughness: 0.56, metalness: 0.03 });
  const espressoCap = new THREE.MeshStandardMaterial({ color: '#5a3e2a', roughness: 0.42, metalness: 0.05 });
  const blushPanel = new THREE.MeshStandardMaterial({ color: '#d6b1b3', roughness: 0.85, metalness: 0.02 });
  const blushBedding = new THREE.MeshStandardMaterial({ color: '#e5c2be', roughness: 0.84, metalness: 0.02 });
  const headboardTaupe = new THREE.MeshStandardMaterial({ color: '#8d837b', roughness: 0.88, metalness: 0.02 });
  const flutedDarkGlass = new THREE.MeshPhysicalMaterial({
    color: '#262423',
    transparent: true,
    opacity: 0.72,
    roughness: 0.18,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });
  const flutedBronzeGlass = new THREE.MeshPhysicalMaterial({
    color: '#7b5d47',
    transparent: true,
    opacity: 0.42,
    roughness: 0.16,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const whiteAppliance = new THREE.MeshStandardMaterial({ color: '#f2f2f0', roughness: 0.28, metalness: 0.12 });
  const matteBlack = new THREE.MeshStandardMaterial({ color: '#1b1b1b', roughness: 0.35, metalness: 0.45 });
  const acCoolDot = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  disposables.push(
    matteWhite,
    creamPanel,
    greigeMat,
    taupeFabric,
    beddingLight,
    beddingAccent,
    lilacWall,
    oakSlatMat,
    darkBronzeFrame,
    darkGreyMetal,
    blackGlass,
    smokedGlass,
    clearGlass,
    warmLed,
    coolLed,
    stoneWhite,
    chrome,
    ashWood,
    bikeCarbon,
    bikeTire,
    bikeAccent,
    lgSilver,
    oledScreen,
    platformOak,
    platformTrim,
    pianoBlack,
    pianoKeys,
    laptopScreenMat,
    accentRust,
    accentBlue,
    accentGreen,
    accentGold,
    naggenBeige,
    pineFrame,
    switchBlue,
    switchCoral,
    soundbarCloth,
    purifierOled,
    bissaOak,
    fridgeSilver,
    shoeLeather,
    shoeWhite,
    rgbCyan,
    rgbMagenta,
    ceramicCream,
    plantGreen,
    dogmaMatteBlack,
    dogmaGlossBlack,
    walnutWood,
    espressoCap,
    blushPanel,
    blushBedding,
    headboardTaupe,
    flutedDarkGlass,
    flutedBronzeGlass,
    whiteAppliance,
    matteBlack,
    acCoolDot
  );

  // Detailed wall-mounted split-type indoor air conditioner (Plan A)
  const addSplitAC = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    z1: number,
    z2: number,
    facing: 'south' | 'north'
  ) => {
    g.add(box(x1, y1, x2, y2, z1, z2, whiteAppliance));
    const midX = (x1 + x2) / 2;
    if (facing === 'south') {
      g.add(box(x1 + 10, y1 + 18, x2 - 10, y2 - 16, z2 - 16, z2 + 2, matteBlack)); // Top intake grille
      g.add(box(x1 + 16, y2 - 12, x2 - 16, y2 + 4, z1 + 10, z1 + 42, whiteAppliance)); // Lower motorized vane
      g.add(box(x1 + 18, y2 - 6, x2 - 18, y2 + 2, z1 + 42, z1 + 54, matteBlack)); // Air discharge slot
      g.add(box(x2 - 135, y2 - 2, x2 - 48, y2 + 3, z1 + 115, z1 + 145, blackGlass)); // Temp display bezel
      g.add(box(x2 - 64, y2 + 2, x2 - 56, y2 + 5, z1 + 126, z1 + 134, acCoolDot)); // Power dot
    } else {
      g.add(box(x1 + 10, y1 + 16, x2 - 10, y2 - 18, z2 - 16, z2 + 2, matteBlack)); // Top intake grille
      g.add(box(x1 + 16, y1 - 4, x2 - 16, y1 + 12, z1 + 10, z1 + 42, whiteAppliance)); // Lower motorized vane
      g.add(box(x1 + 18, y1 - 2, x2 - 18, y1 + 6, z1 + 42, z1 + 54, matteBlack)); // Air discharge slot
      g.add(box(midX + 265, y1 - 3, midX + 352, y1 + 2, z1 + 115, z1 + 145, blackGlass)); // Temp display bezel
      g.add(box(midX + 336, y1 - 5, midX + 344, y1 - 2, z1 + 126, z1 + 134, acCoolDot)); // Power dot
    }
  };

  const addLocalBox = (
    parent: THREE.Group,
    gx: number,
    gy: number,
    gz: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    z1: number,
    z2: number,
    mat: THREE.Material,
    furnitureId?: string
  ): THREE.Mesh => {
    const geom = new THREE.BoxGeometry(
      Math.abs(x2 - x1) / 1000,
      Math.abs(z2 - z1) / 1000,
      Math.abs(y2 - y1) / 1000
    );
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(
      ((x1 + x2) / 2 - gx) / 1000,
      ((z1 + z2) / 2 - gz) / 1000,
      ((y1 + y2) / 2 - gy) / 1000
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (furnitureId) mesh.userData = { furnitureId };
    parent.add(mesh);
    return mesh;
  };

  const tube = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    rMm: number,
    mat: THREE.Material
  ): THREE.Mesh => {
    const start = p2w(ax, ay, az);
    const end = p2w(bx, by, bz);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const geom = new THREE.CylinderGeometry(rMm / 1000, rMm / 1000, Math.max(len, 0.002), 10);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(start).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Detailed outdoor split-type A/C condenser mounted on high transom concrete hood (Z: 1880..2460)
  const addOutdoorCondenser = (x1: number, y1: number, x2: number, y2: number, zBottom: number) => {
    const midY = (y1 + y2) / 2;
    const zBody1 = zBottom + 25;
    const zBody2 = zBottom + 580;
    // Mounting feet
    g.add(box(x1 + 20, y1 + 45, x2 - 20, y1 + 95, zBottom, zBody1, darkGreyMetal));
    g.add(box(x1 + 20, y2 - 95, x2 - 20, y2 - 45, zBottom, zBody1, darkGreyMetal));
    // White painted steel casing
    g.add(box(x1, y1, x2, y2, zBody1, zBody2, whiteAppliance));
    // Top cap overhang
    g.add(box(x1 - 6, y1 - 6, x2 + 6, y2 + 6, zBody2, zBody2 + 16, whiteAppliance));
    // Recessed circular exhaust fan grille on east (+X) face
    const fanZ = (zBody1 + zBody2) / 2;
    const fanY = y1 + (y2 - y1) * 0.4;
    const outerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.018, 28), darkGreyMetal);
    outerRing.rotation.z = Math.PI / 2;
    outerRing.position.copy(p2w(x2 + 6, fanY, fanZ));
    g.add(outerRing);
    const fanInner = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 24), matteBlack);
    fanInner.rotation.z = Math.PI / 2;
    fanInner.position.copy(p2w(x2 + 8, fanY, fanZ));
    g.add(fanInner);
    const fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.026, 18), darkGreyMetal);
    fanHub.rotation.z = Math.PI / 2;
    fanHub.position.copy(p2w(x2 + 10, fanY, fanZ));
    g.add(fanHub);
    // Horizontal side grille slats on east service panel
    for (let sz = zBody1 + 90; sz < zBody2 - 60; sz += 60) {
      g.add(box(x2, y2 - 140, x2 + 8, y2 - 30, sz, sz + 18, darkGreyMetal));
    }
    // Rear louvered heat-exchanger fins facing west (-X)
    g.add(box(x1 - 8, y1 + 35, x1, y2 - 35, zBody1 + 35, zBody2 - 35, darkGreyMetal));
    // Twin insulated refrigerant pipes entering cleanly above window transom
    g.add(tube(x1 + 40, midY + 120, zBody1 + 120, 6610, midY + 120, zBody1 + 290, 12, matteBlack));
    g.add(tube(x1 + 40, midY + 165, zBody1 + 145, 6610, midY + 165, zBody1 + 315, 10, matteBlack));
  };

  if (planId === 'planB') {
    // 1. FOYER (Plan B): Full-height shoe & display cabinet (380 × 1860 × 2550 mm)
    g.add(box(255, 420, 635, 2280, 0, 860, matteWhite));
    g.add(box(255, 420, 645, 2280, 860, 895, stoneWhite));
    g.add(box(255, 420, 300, 2280, 895, 1480, oakSlatMat));
    g.add(box(310, 440, 335, 2260, 1465, 1480, warmLed, false, false));
    g.add(box(255, 420, 560, 2280, 1480, 2020, creamPanel));
    g.add(box(560, 420, 590, 2280, 1480, 2020, smokedGlass, false, false));
    g.add(box(255, 420, 635, 2280, 2020, 2550, matteWhite));

    // 2. LIVING / DINING (Sofa + Display + TV wall with wide 3-door hub)
    g.add(box(2050, 255, 3950, 1025, 0, 410, taupeFabric));
    g.add(box(2050, 255, 3950, 430, 410, 780, taupeFabric));
    g.add(box(2050, 431, 2190, 1025, 410, 620, taupeFabric));
    g.add(box(3810, 431, 3950, 1025, 410, 620, taupeFabric));

    g.add(box(1900, 2350, 2260, 2685, 0, 2550, matteWhite));
    g.add(box(1910, 2330, 2250, 2350, 40, 2510, darkBronzeFrame));
    g.add(box(1930, 2324, 2230, 2329, 60, 2490, flutedBronzeGlass, false, false));

    // TV Console: fluted honey-oak doors + center dark fluted glass door + pure white quartz top
    g.add(box(2260, 2310, 3950, 2685, 0, 390, oakSlatMat));
    g.add(box(2260, 2306, 3950, 2685, 390, 420, stoneWhite));
    g.add(box(2260, 2304, 3950, 2320, 6, 20, warmLed, false, false)); // Under-console LED glow
    g.add(box(2825, 2304, 3385, 2312, 40, 378, flutedDarkGlass, false, false)); // Center dark fluted glass
    g.add(box(2260, 2650, 3950, 2685, 420, 2020, oakSlatMat));
    // Vertical honey-oak slats across TV feature wall
    for (let sx = 2300; sx < 3930; sx += 95) {
      g.add(box(sx, 2642, sx + 32, 2650, 420, 2020, platformTrim));
    }
    g.add(box(2280, 2620, 3930, 2645, 1995, 2020, warmLed, false, false));
    g.add(box(2260, 2350, 3950, 2685, 2020, 2550, matteWhite));
    g.add(box(2480, 2605, 3680, 2645, 840, 1520, blackGlass));

    g.add(box(950, 1450, 1670, 2000, 710, 745, ashWood));
    for (const lx of [980, 1610]) {
      for (const ly of [1480, 1940]) {
        g.add(box(lx, ly, lx + 30, ly + 30, 0, 710, ashWood));
      }
    }
    for (const cy of [1310, 2030]) {
      g.add(box(1150, cy, 1470, cy + 140, 420, 455, taupeFabric));
      g.add(box(1290, cy + 50, 1330, cy + 90, 0, 420, ashWood));
    }

    // 3. BEDROOM 3 (Along Upper Windows: 1220 × 1980 mm Bed + South-Facing Wardrobe + Alcove Cabinet)
    g.add(box(5195, 255, 6415, 2235, 0, 380, platformOak));
    g.add(box(5192, 255, 5198, 2235, 12, 24, warmLed, false, false)); // Under-bed LED strip
    g.add(box(5225, 315, 6385, 2195, 380, 560, beddingLight));
    g.add(box(5225, 840, 6385, 2200, 561, 595, beddingAccent));
    g.add(box(5195, 255, 6415, 315, 560, 1220, headboardTaupe)); // Taupe padded headboard
    g.add(box(5205, 260, 6405, 278, 1220, 1236, warmLed, false, false)); // Headboard linear LED
    g.add(box(5195, 255, 6415, 580, 1860, 2550, matteWhite));
    g.add(box(4630, 255, 5185, 855, 0, 2550, matteWhite)); // South-facing wardrobe
    g.add(box(4900, 855, 4920, 862, 650, 1450, platformTrim)); // Recessed oak vertical pull
    g.add(box(5765, 2255, 6405, 2680, 620, 2550, matteWhite)); // Foot-of-bed alcove overhead cabinet
    g.add(box(6440, 500, 6680, 1080, 1880, 2230, whiteAppliance));

    // 4. BEDROOM 2 (Along Lower Windows: 910 × 1980 mm Bed + Dusty Blush Accent + Desk + Shelf)
    g.add(box(5505, 2785, 6415, 4765, 0, 380, platformOak));
    g.add(box(5502, 2785, 5508, 4765, 12, 24, warmLed, false, false)); // Under-bed LED strip
    g.add(box(5535, 2825, 6385, 4725, 380, 540, blushBedding));
    g.add(box(5535, 3480, 6385, 4725, 541, 575, beddingLight));
    g.add(box(5505, 2770, 6415, 2825, 540, 1180, blushPanel)); // Dusty blush-pink padded headboard
    g.add(box(5510, 2770, 6410, 2788, 1180, 1196, warmLed, false, false));
    g.add(box(5505, 2770, 6415, 3120, 1860, 2550, matteWhite));
    g.add(box(5045, 4000, 5495, 4760, 710, 745, platformOak));
    g.add(box(5045, 4000, 5495, 4035, 0, 710, matteWhite));
    g.add(box(5045, 4000, 5305, 4760, 1250, 2400, matteWhite));
    g.add(box(6440, 2920, 6680, 3440, 1880, 2230, whiteAppliance));

    // 5. BEDROOM 1 (Rotated 90° Vertical Bunk / Loft: 760 × 1980 mm Against Bath Wall — Warm Honey-Oak Panel)
    g.add(box(3542, 2770, 3552, 4770, 1580, 2550, lilacWall, false, true));
    g.add(box(3553, 4760, 4960, 4770, 1580, 2550, lilacWall, false, true));
    // Vertical Loft Deck (760 × 1980 mm along left wall, Z: 1480..1580)
    g.add(box(3545, 2785, 4305, 4765, 1480, 1580, platformOak));
    g.add(box(3555, 2795, 4305, 4755, 1465, 1480, warmLed, false, false)); // Under-loft warm linear LED
    g.add(box(3575, 2825, 4270, 4725, 1580, 1730, beddingLight));
    g.add(box(3575, 3440, 4270, 4725, 1731, 1760, beddingAccent));
    // Guardrail on right side of bunk (X: 4270..4305) split around ladder at Y: 3920..4300
    g.add(box(4270, 2785, 4305, 3900, 1580, 2000, oakSlatMat));
    g.add(box(4270, 4320, 4305, 4765, 1580, 2000, oakSlatMat));
    // 5-slot slatted panel at foot/head end (Y: 2785..2820)
    for (let i = 0; i < 5; i++) {
      const sx = 3575 + i * 145;
      g.add(box(sx, 2785, sx + 64, 2820, 1580, 2550, oakSlatMat));
    }
    // 5-Step Loft Ladder on east side of bunk (X: 4270..4350, Y: 3920..4300)
    g.add(box(4270, 3920, 4350, 3955, 0, 1620, oakSlatMat));
    g.add(box(4270, 4265, 4350, 4300, 0, 1620, oakSlatMat));
    for (let s = 1; s <= 5; s++) {
      const sz = s * 280;
      g.add(box(4270, 3955, 4350, 4265, sz, sz + 30, oakSlatMat));
    }
    // Under-loft Wardrobe (Y: 2785..3500) + Study Desk (Y: 3520..4760) + Chair
    g.add(box(3550, 2785, 4070, 3500, 0, 1480, matteWhite));
    g.add(box(4070, 3132, 4078, 3154, 620, 1180, platformTrim)); // Recessed oak vertical pull
    g.add(box(3550, 3520, 4070, 4760, 710, 745, platformOak));
    g.add(box(3550, 3520, 4070, 3555, 0, 710, matteWhite));
    g.add(box(3550, 4725, 4070, 4760, 0, 710, matteWhite));
    g.add(box(4110, 4050, 4430, 4400, 430, 465, taupeFabric));
    g.add(box(4250, 4205, 4290, 4245, 0, 430, matteBlack));
    // Ceiling LED ring fan
    const fanRingB = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 12, 32), coolLed);
    fanRingB.rotation.x = Math.PI / 2;
    fanRingB.position.copy(p2w(4600, 3950, 2510));
    g.add(fanRingB);

    // 6. KITCHEN (Walnut lower cabinets + white quartz + warm off-white uppers + matte black hob & hood) & 7. BATHROOM
    g.add(box(230, 4350, 755, 5550, 820, 855, stoneWhite));
    g.add(box(235, 4370, 745, 4960, 0, 820, darkGreyMetal));
    const drumB = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 24), blackGlass);
    drumB.rotation.z = Math.PI / 2;
    drumB.position.copy(p2w(755, 4665, 430));
    g.add(drumB);
    g.add(box(235, 4970, 745, 5545, 0, 820, walnutWood));
    g.add(box(235, 5120, 385, 5400, 960, 1280, stoneWhite));
    g.add(box(230, 4350, 560, 5550, 1650, 2400, matteWhite));
    g.add(box(250, 4370, 550, 5530, 1638, 1650, warmLed, false, false)); // Under-cabinet warm LED strip
    g.add(box(780, 5640, 1200, 6080, 850, 875, matteBlack));
    g.add(box(760, 5780, 1895, 6145, 1520, 1580, matteBlack));
    g.add(box(760, 5820, 1895, 6145, 1580, 2400, matteWhite));
    g.add(box(1990, 3680, 2300, 3915, 0, 2400, matteWhite));
    g.add(box(2300, 3785, 2308, 3808, 860, 1480, platformTrim));
    g.add(box(3315, 3175, 3325, 3205, 1180, 1920, warmLed, false, false));
    g.add(box(3315, 3715, 3325, 3745, 1180, 1920, warmLed, false, false));

    return g;
  }

  const isPlanC = planId === 'planC';

  // 1. FOYER (Plan A & Plan C): Handleless Matte-Cream & Dark-Walnut Coffee-Bar Sideboard (no glass vitrine) + Connected Top Cabinets (Y: 255..2420)
  // 1a-lower: Base plinth + matte cream carcass + handleless flush drawer/door fronts with dark shadow gaps (Z: 0..860)
  g.add(box(270, 255, 740, 1310, 2, 36, espressoCap)); // Base plinth
  g.add(box(255, 255, 735, 1310, 36, 860, matteWhite)); // Lower carcass
  // Left (north) 3-tier handleless cream drawers (Y: 262..820)
  for (const [dz1, dz2] of [
    [40, 298],
    [314, 574],
    [590, 842],
  ] as const) {
    g.add(box(735, 262, 755, 816, dz1, dz2, creamPanel));
    g.add(box(736, 262, 745, 816, dz2, dz2 + 16, matteBlack)); // Recessed shadow-gap finger channel
  }
  // Right (south) tall handleless cream door (Y: 828..1304)
  g.add(box(736, 816, 744, 828, 40, 854, matteBlack)); // Vertical shadow gap
  g.add(box(735, 828, 755, 1304, 40, 842, creamPanel));
  g.add(box(736, 828, 745, 1304, 842, 858, matteBlack)); // Top finger channel

  // 1a-mid: Rich dark walnut countertop + smooth walnut back & side niche + warm LED + coffee-bar details (Z: 860..1620)
  g.add(box(255, 255, 762, 1310, 860, 892, walnutWood)); // Walnut countertop
  g.add(box(255, 255, 285, 1310, 892, 1620, walnutWood)); // Walnut back panel
  g.add(box(255, 255, 752, 278, 892, 1620, walnutWood)); // North walnut side cheek
  g.add(box(255, 1288, 752, 1310, 892, 1620, walnutWood)); // South walnut side cheek
  g.add(box(315, 280, 342, 1286, 1608, 1620, warmLed, false, false)); // Concealed warm under-cabinet LED
  // Matte-black horizontal track power rail (Y: 620..1040, Z: 1210..1265)
  g.add(box(285, 620, 312, 1040, 1210, 1265, matteBlack));
  for (const py of [690, 830, 970]) {
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 16), darkGreyMetal);
    sock.rotation.z = Math.PI / 2;
    sock.position.copy(p2w(316, py, 1238));
    g.add(sock);
  }
  // Compact wall-mounted matte-black instant hot-water dispenser (Y: 360..490, Z: 1030..1285) + ceramic mug
  g.add(box(285, 360, 425, 490, 1030, 1285, matteBlack));
  g.add(box(425, 376, 431, 474, 1215, 1265, laptopScreenMat)); // Digital display screen
  g.add(box(310, 370, 455, 480, 1018, 1030, darkGreyMetal)); // Drip tray
  const waterMug = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.095, 16), ceramicCream);
  waterMug.position.copy(p2w(405, 425, 1078));
  g.add(waterMug);
  // Minimalist metallic mushroom table lamp on walnut counter (Y: 1120)
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.14, 16), chrome);
  lampStem.position.copy(p2w(520, 1120, 962));
  g.add(lampStem);
  const lampShade = new THREE.Mesh(new THREE.SphereGeometry(0.088, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), chrome);
  lampShade.position.copy(p2w(520, 1120, 1026));
  lampShade.castShadow = true;
  g.add(lampShade);

  // 1a-band: Continuous Horizontal Handleless Dark-Walnut Band Cabinet (Z: 1620..2000 — replaces glass vitrine)
  g.add(box(255, 255, 735, 1310, 1620, 2000, walnutWood));
  for (const [by1, by2] of [
    [260, 604],
    [610, 954],
    [960, 1304],
  ] as const) {
    g.add(box(735, by1, 755, by2, 1632, 1994, espressoCap));
    g.add(box(736, by1, 745, by2, 1620, 1632, matteBlack)); // Recessed underside finger pull gap
  }

  // Unified Divider Panel below Z 2000 separating sideboard from Dogma F12 bike bay (Y: 1310..1325)
  g.add(box(255, 1310, 755, 1325, 0, 2000, matteWhite));

  // 1a-top & Bike Overhead CONNECTED as ONE continuous 4-panel handleless matte-cream cabinet run (Y: 255..2420, Z: 2000..2550)
  g.add(box(255, 255, 272, 2420, 2000, 2550, matteWhite)); // Continuous back panel
  g.add(box(272, 255, 735, 272, 2000, 2550, matteWhite)); // North cheek
  g.add(box(272, 2404, 735, 2420, 2000, 2550, matteWhite)); // South cheek
  g.add(box(272, 272, 735, 2404, 2000, 2020, matteWhite)); // Bottom deck
  g.add(box(272, 272, 735, 2404, 2532, 2550, matteWhite)); // Top cap
  // Left (north) static connected sideboard top section (2 uniform handleless cream panels: Y 255..1335)
  g.add(box(272, 272, 735, 1335, 2020, 2532, matteWhite));
  g.add(box(735, 259, 755, 795, 2006, 2544, creamPanel));
  g.add(box(735, 801, 755, 1335, 2006, 2544, creamPanel));
  // Interior bike-bay dividers & gear (Y: 1335..2420, visible when south 2 connected doors open)
  g.add(box(272, 1862, 730, 1878, 2020, 2532, matteWhite)); // Center divider
  g.add(box(272, 1336, 725, 1862, 2255, 2273, matteWhite)); // Interior mid shelf (north bay)
  g.add(box(360, 1400, 410, 2340, 1994, 2000, warmLed, false, false)); // Under-cabinet LED illuminating F12
  // Cycling gear inside cabinet (visible when doors open)
  const bikeHelmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
    dogmaMatteBlack
  );
  bikeHelmet.scale.set(0.95, 0.88, 1.18);
  bikeHelmet.position.copy(p2w(500, 1560, 2052));
  g.add(bikeHelmet);
  g.add(box(445, 1445, 555, 1500, 2020, 2052, dogmaGlossBlack)); // Helmet aero visor edge
  g.add(box(405, 1695, 615, 1760, 2020, 2110, dogmaMatteBlack)); // Cycling shoe L
  g.add(box(405, 1775, 615, 1840, 2020, 2110, dogmaMatteBlack)); // Cycling shoe R
  g.add(box(350, 1960, 650, 2260, 2020, 2140, bikeCarbon)); // Spare tire box
  g.add(box(360, 1980, 640, 2280, 2140, 2240, darkGreyMetal)); // Compact tool case
  g.add(box(365, 1420, 635, 1740, 2273, 2405, dogmaMatteBlack)); // Spare helmet/kit box on upper shelf
  // Interactive pair of handleless south top doors seamlessly flush with sideboard top doors (Y: 1341..2416)
  {
    const id = 'foyer-bike-overhead-doors';
    const hitMeshes: THREE.Object3D[] = [];
    const northDoor = new THREE.Group();
    const northBase = p2w(742, 1341, 2006);
    northDoor.position.copy(northBase);
    hitMeshes.push(addLocalBox(northDoor, 742, 1341, 2006, 735, 1341, 755, 1875, 2006, 2544, creamPanel, id));
    g.add(northDoor);

    const southDoor = new THREE.Group();
    const southBase = p2w(742, 2416, 2006);
    southDoor.position.copy(southBase);
    hitMeshes.push(addLocalBox(southDoor, 742, 2416, 2006, 735, 1881, 755, 2416, 2006, 2544, creamPanel, id));
    g.add(southDoor);

    interactiveFurniture.push({
      id,
      name: 'Connected Top Overhead Cabinet Doors',
      hitMeshes,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [
        { group: northDoor, kind: 'hinge', basePos: northBase, closedRotY: 0, openRotY: Math.PI * 0.48 },
        { group: southDoor, kind: 'hinge', basePos: southBase, closedRotY: 0, openRotY: -Math.PI * 0.48 },
      ],
    });
  }

  // Floor tray & vertical wall mount channel
  g.add(box(260, 1325, 750, 2415, 1, 6, darkGreyMetal, false, true)); // Floor tray outline
  g.add(box(475, 1320, 535, 1345, 150, 1920, darkGreyMetal)); // Vertical wall tire channel
  g.add(box(490, 1345, 520, 1430, 1845, 1875, chrome)); // Top hook

  // Pinarello Dogma F12 Rim Brake — Black on Black (BoB), hanging nose-up (X: 285..725, Y: 1340..2260, Z: 180..1850)
  // Deep-section 50mm carbon aero wheelset (rim-brake tracks, NO disc rotors)
  for (const wz of [520, 1510]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.328, 0.014, 12, 32), bikeTire);
    tire.rotation.y = Math.PI / 2;
    tire.position.copy(p2w(505, 1680, wz));
    tire.castShadow = true;
    g.add(tire);
    const aeroRim = new THREE.Mesh(new THREE.TorusGeometry(0.296, 0.024, 10, 32), dogmaMatteBlack);
    aeroRim.rotation.y = Math.PI / 2;
    aeroRim.position.copy(p2w(505, 1680, wz));
    aeroRim.castShadow = true;
    g.add(aeroRim);
    const brakeTrack = new THREE.Mesh(new THREE.TorusGeometry(0.314, 0.005, 8, 32), darkGreyMetal);
    brakeTrack.rotation.y = Math.PI / 2;
    brakeTrack.position.copy(p2w(505, 1680, wz));
    g.add(brakeTrack);
    g.add(tube(458, 1680, wz, 552, 1680, wz, 14, dogmaGlossBlack)); // Gloss-black aero hub
    for (let s = 0; s < 8; s++) {
      const a = (s * Math.PI) / 8;
      const dy = Math.cos(a) * 290;
      const dz = Math.sin(a) * 290;
      g.add(tube(505, 1680 - dy, wz - dz, 505, 1680 + dy, wz + dz, 2, dogmaMatteBlack)); // Bladed black spokes
    }
  }
  // Rear 11-speed black cassette stack (drive side +X)
  for (const [cx1, cx2, r] of [
    [526, 534, 0.056],
    [534, 542, 0.044],
    [542, 550, 0.032],
  ] as const) {
    const cog = new THREE.Mesh(new THREE.CylinderGeometry(r, r, (cx2 - cx1) / 1000, 18), dogmaGlossBlack);
    cog.rotation.z = Math.PI / 2;
    cog.position.copy(p2w((cx1 + cx2) / 2, 1680, 520));
    g.add(cog);
  }

  // Signature Pinarello Dogma F12 Asymmetric Flatback Carbon Frame (Black on Black)
  g.add(tube(505, 1610, 925, 505, 1825, 1365, 24, dogmaMatteBlack)); // Flatback aero down tube
  g.add(tube(505, 1630, 965, 505, 1805, 1320, 10, dogmaGlossBlack)); // Subtle BoB gloss down-tube decal spline
  g.add(tube(505, 2080, 790, 505, 1965, 1325, 17, dogmaMatteBlack)); // Asymmetric top tube
  g.add(tube(505, 2070, 815, 505, 1975, 1295, 7, dogmaGlossBlack)); // Gloss BoB top-tube stripe
  g.add(tube(505, 1610, 925, 505, 2080, 790, 17, dogmaMatteBlack)); // Aero seat tube
  g.add(tube(505, 1825, 1365, 505, 1965, 1325, 20, dogmaGlossBlack)); // Sculpted aero head tube

  // Signature ONDA F12 S-Curved Front Fork Blades & Curved Seatstays + Chainstays
  for (const side of [-1, 1] as const) {
    // ONDA front fork 3-segment S-curve
    const f0x = 505 + side * 17;
    const f1x = 505 + side * 25;
    const f2x = 505 + side * 30;
    const f3x = 505 + side * 33;
    g.add(tube(f0x, 1825, 1365, f1x, 1785, 1418, 12, dogmaGlossBlack)); // Fork crown
    g.add(tube(f1x, 1785, 1418, f2x, 1720, 1468, 10, dogmaMatteBlack)); // Convex wave
    g.add(tube(f2x, 1720, 1468, f3x, 1680, 1510, 8.5, dogmaMatteBlack)); // Dropout leg
    // ONDA dropped seatstay 3-segment S-curve
    const s1x = 505 + side * 21;
    const s2x = 505 + side * 29;
    const s3x = 505 + side * 35;
    g.add(tube(505, 2030, 804, s1x, 1895, 705, 9, dogmaMatteBlack));
    g.add(tube(s1x, 1895, 705, s2x, 1775, 610, 8.5, dogmaMatteBlack));
    g.add(tube(s2x, 1775, 610, s3x, 1680, 520, 8, dogmaMatteBlack));
    // Deep asymmetric chainstay
    g.add(tube(505, 1610, 925, s3x, 1680, 520, 11, dogmaMatteBlack));
  }

  // Direct-Mount Rim Brake Calipers (Front & Rear)
  // Front rim brake caliper straddling front rim
  g.add(box(472, 1795, 538, 1845, 1365, 1405, dogmaGlossBlack));
  g.add(box(472, 1785, 494, 1815, 1390, 1412, dogmaMatteBlack)); // Brake pad shoe L
  g.add(box(516, 1785, 538, 1815, 1390, 1412, dogmaMatteBlack)); // Brake pad shoe R
  // Rear rim brake caliper on seatstay bridge straddling rear rim
  g.add(box(472, 1845, 538, 1895, 660, 700, dogmaGlossBlack));
  g.add(box(472, 1835, 494, 1865, 682, 704, dogmaMatteBlack)); // Brake pad shoe L
  g.add(box(516, 1835, 538, 1865, 682, 704, dogmaMatteBlack)); // Brake pad shoe R

  // 2 matte-black carbon bottle cages on down tube & seat tube
  g.add(box(482, 1745, 528, 1775, 1085, 1175, dogmaGlossBlack)); // Down tube cage
  g.add(box(482, 1805, 528, 1835, 865, 955, dogmaGlossBlack)); // Seat tube cage

  // Aero carbon seatpost & stealth black racing saddle
  g.add(tube(505, 2080, 790, 505, 2200, 756, 13, dogmaGlossBlack));
  g.add(box(455, 2190, 555, 2240, 655, 865, bikeTire));

  // MOST Talon Ultra 1-Piece Integrated Aero Carbon Cockpit (400mm wide)
  g.add(tube(505, 1965, 1325, 505, 2025, 1412, 15, dogmaGlossBlack)); // Integrated aero stem
  g.add(box(310, 2005, 700, 2042, 1400, 1422, dogmaGlossBlack)); // Flat-wing aero top bar
  for (const hx of [310, 700]) {
    g.add(tube(hx, 2025, 1412, hx, 2025, 1492, 11, dogmaGlossBlack)); // Forward ramp
    g.add(box(hx - 14, 2025, hx + 14, 2075, 1475, 1525, bikeTire)); // Shimano Dura-Ace STI rim-brake hood
    g.add(tube(hx, 2025, 1505, hx, 1955, 1525, 5, darkGreyMetal)); // Curved brake lever blade
    g.add(tube(hx, 2025, 1492, hx, 1905, 1478, 11, bikeTire)); // Compact aero drop curve
    g.add(tube(hx, 1905, 1478, hx, 1905, 1390, 11, bikeTire)); // Bar-taped drop tail
  }

  // Black Shimano Dura-Ace 4-arm crankset, pedals, rear derailleur & chain
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.008, 28), dogmaGlossBlack);
  ring.rotation.z = Math.PI / 2;
  ring.position.copy(p2w(552, 1610, 925));
  g.add(ring);
  g.add(tube(554, 1610, 925, 554, 1480, 1030, 8, dogmaGlossBlack)); // Drive crank arm
  g.add(tube(454, 1610, 925, 454, 1740, 820, 8, dogmaGlossBlack)); // Non-drive crank arm
  g.add(box(556, 1465, 595, 1495, 1015, 1045, dogmaMatteBlack)); // Right pedal
  g.add(box(413, 1725, 452, 1755, 805, 835, dogmaMatteBlack)); // Left pedal
  g.add(box(536, 1565, 556, 1625, 480, 520, dogmaGlossBlack)); // Rear derailleur cage
  g.add(tube(548, 1705, 925, 548, 1732, 520, 2.5, darkGreyMetal)); // Upper chain run
  g.add(tube(548, 1520, 925, 548, 1590, 505, 2.5, darkGreyMetal)); // Lower chain run

  // 1b. Location A — Full-Height Vertical Shoe Cabinet (IKEA BISSA 905.302.22 style, X: 1620..1900, Y: 2340..2960, Z: 0..2550)
  // Carcass (oak-effect outer shell + horizontal shelf dividers between 6 tilt-out compartments)
  g.add(box(1884, 2340, 1900, 2960, 0, 2550, bissaOak)); // East back panel
  g.add(box(1620, 2340, 1884, 2356, 0, 2550, bissaOak)); // North side panel
  g.add(box(1620, 2944, 1884, 2960, 0, 2550, bissaOak)); // South side panel
  g.add(box(1620, 2356, 1884, 2944, 2532, 2550, bissaOak)); // Top cap
  g.add(box(1634, 2356, 1884, 2944, 2, 36, platformTrim)); // Base plinth
  for (let i = 1; i < 6; i++) {
    const divZ = 38 + i * 414;
    g.add(box(1636, 2356, 1884, 2944, divZ - 6, divZ + 4, bissaOak));
  }
  // 6 individually clickable vertical tilt-out shoe compartments (hingeZ opening West -X)
  for (let idx = 0; idx < 6; idx++) {
    const id = `foyer-bissa-bin-${idx + 1}`;
    const z1 = 42 + idx * 414;
    const z2 = z1 + 398;
    const binGroup = new THREE.Group();
    const basePos = p2w(1634, 2650, z1);
    binGroup.position.copy(basePos);
    const hits: THREE.Object3D[] = [];
    const addB = (x1: number, y1: number, x2: number, y2: number, zb1: number, zb2: number, mat: THREE.Material) => {
      hits.push(addLocalBox(binGroup, 1634, 2650, z1, x1, y1, x2, y2, zb1, zb2, mat, id));
    };
    addB(1620, 2358, 1638, 2942, z1, z2, bissaOak); // Front oak fascia
    addB(1615, 2560, 1622, 2740, z2 - 34, z2 - 14, darkBronzeFrame); // Recessed finger pull slot
    addB(1638, 2364, 1860, 2374, z1, z1 + 290, matteWhite); // North cheek plate
    addB(1638, 2926, 1860, 2936, z1, z1 + 290, matteWhite); // South cheek plate
    addB(1745, 2374, 1758, 2926, z1 + 10, z1 + 275, matteWhite); // Inner vertical divider
    addB(1638, 2374, 1860, 2926, z1, z1 + 14, matteWhite); // Bottom tray
    // 2 rows of vertical shoes stored nose-down inside compartment
    const rowMats = [shoeLeather, shoeWhite, bikeCarbon];
    for (const [sy, mIdx] of [
      [2410, idx % 3],
      [2530, idx % 3],
      [2680, (idx + 1) % 3],
      [2800, (idx + 1) % 3],
    ] as const) {
      addB(1665, sy, 1730, sy + 88, z1 + 14, z1 + 235, rowMats[mIdx]);
      addB(1770, sy, 1835, sy + 88, z1 + 14, z1 + 235, rowMats[(mIdx + 1) % 3]);
    }
    g.add(binGroup);
    interactiveFurniture.push({
      id,
      name: `Shoe Cabinet Compartment ${idx + 1}`,
      hitMeshes: hits,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [{ group: binGroup, kind: 'hingeZ', basePos, closedRotZ: 0, openRotZ: 0.58 }],
    });
  }

  // 1c. Location B — 1.6 m Fridge (X: 280..880, Y: 3370..3970, Z: 0..1600) + Overhead Cabinet to Ceiling (Z: 1630..2550)
  g.add(box(280, 3370, 830, 3970, 20, 1600, fridgeSilver)); // Main chassis (30 mm rear cooling gap)
  g.add(box(295, 3385, 815, 3955, 0, 20, darkGreyMetal)); // Rubber feet / base
  g.add(box(830, 3374, 880, 3966, 545, 1595, fridgeSilver)); // Upper fridge door (facing East +X)
  g.add(box(830, 3374, 880, 3966, 25, 535, fridgeSilver)); // Lower freezer door
  g.add(box(878, 3395, 884, 3415, 580, 920, darkGreyMetal)); // Fridge pocket handle
  g.add(box(878, 3395, 884, 3415, 320, 500, darkGreyMetal)); // Freezer pocket handle
  // Overhead ceiling cabinet above fridge (Z: 1630..2550, 30 mm ventilation gap)
  g.add(box(255, 3370, 272, 3995, 1630, 2550, matteWhite)); // West back panel
  g.add(box(272, 3370, 860, 3386, 1630, 2550, matteWhite)); // North side panel
  g.add(box(272, 3979, 860, 3995, 1630, 2550, matteWhite)); // South side panel
  g.add(box(272, 3386, 860, 3979, 1630, 1648, matteWhite)); // Bottom panel
  g.add(box(272, 3386, 860, 3979, 2532, 2550, matteWhite)); // Top cap
  g.add(box(272, 3386, 855, 3979, 2075, 2093, matteWhite)); // Mid shelf
  {
    const id = 'foyer-fridge-overhead-doors';
    const hitMeshes: THREE.Object3D[] = [];
    const northDoor = new THREE.Group();
    const northBase = p2w(870, 3374, 1630);
    northDoor.position.copy(northBase);
    hitMeshes.push(addLocalBox(northDoor, 870, 3374, 1630, 860, 3374, 880, 3679, 1634, 2546, matteWhite, id));
    hitMeshes.push(addLocalBox(northDoor, 870, 3374, 1630, 880, 3650, 888, 3668, 1680, 1840, darkBronzeFrame, id));
    g.add(northDoor);

    const southDoor = new THREE.Group();
    const southBase = p2w(870, 3991, 1630);
    southDoor.position.copy(southBase);
    hitMeshes.push(addLocalBox(southDoor, 870, 3991, 1630, 860, 3685, 880, 3991, 1634, 2546, matteWhite, id));
    hitMeshes.push(addLocalBox(southDoor, 870, 3991, 1630, 880, 3696, 888, 3714, 1680, 1840, darkBronzeFrame, id));
    g.add(southDoor);

    interactiveFurniture.push({
      id,
      name: 'Fridge Overhead Cabinet Doors',
      hitMeshes,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [
        { group: northDoor, kind: 'hinge', basePos: northBase, closedRotY: 0, openRotY: Math.PI * 0.48 },
        { group: southDoor, kind: 'hinge', basePos: southBase, closedRotY: 0, openRotY: -Math.PI * 0.48 },
      ],
    });
  }

  // 1d. Location C — Small 15 cm Deep Walnut Cabinet aligned with kitchen right U-counter (X = 1750, H = 850 mm)
  g.add(box(1755, 3665, 1900, 3995, 2, 30, platformTrim)); // Plinth
  g.add(box(1755, 3665, 1900, 3995, 30, 815, walnutWood)); // Body
  g.add(box(1748, 3670, 1755, 3990, 36, 810, walnutWood)); // West door fascia
  g.add(box(1742, 3695, 1748, 3712, 590, 740, matteBlack)); // Handle
  g.add(box(1746, 3665, 1900, 3995, 815, 850, stoneWhite)); // White quartz countertop flush with kitchen (850 mm)

  // 1e. Foyer U-Shaped Overhead Cabinets Above Kitchen & Bathroom Doors (Z: 2070..2550, handleless matte cream)
  // Above Kitchen Door (X: 880..1900, Y: 3650..4000, connects flush with Fridge Overhead Cab at X=880)
  g.add(box(880, 3650, 1900, 4000, 2070, 2550, matteWhite));
  for (const [kx1, kx2] of [
    [884, 1218],
    [1224, 1558],
    [1564, 1896],
  ] as const) {
    g.add(box(kx1, 3638, kx2, 3650, 2074, 2546, creamPanel));
  }
  g.add(box(900, 3668, 1880, 3688, 2064, 2070, warmLed, false, false)); // Under-cabinet warm LED
  // Above Bathroom Door (X: 1620..1900, Y: 2960..3650, connects BISSA Shoe Cab Y=2960 to Kitchen Overhead Cab Y=3650)
  g.add(box(1620, 2960, 1900, 3650, 2070, 2550, matteWhite));
  for (const [by1, by2] of [
    [2964, 3302],
    [3308, 3646],
  ] as const) {
    g.add(box(1608, by1, 1620, by2, 2074, 2546, creamPanel));
  }
  g.add(box(1635, 2980, 1655, 3630, 2064, 2070, warmLed, false, false)); // Under-cabinet warm LED

  // 2. LIVING / DINING (TÖRNSBORG sofa-bed, Q950T, Air Purifier, extended TV + Corner Cab, Switch 2, ÅLHULT)
  // 2a. Interactive IKEA TÖRNSBORG 2-Seat Sofa-Bed (605.861.02 · 1540×950 folded -> 1540×1950 extended)
  {
    const id = 'living-tornsborg-sofa';
    const hits: THREE.Object3D[] = [];
    const addStatic = (x1: number, y1: number, x2: number, y2: number, z1: number, z2: number, mat: THREE.Material) => {
      const m = box(x1, y1, x2, y2, z1, z2, mat);
      m.userData = { furnitureId: id };
      g.add(m);
      hits.push(m);
    };

    // Static outer clear-lacquered pine frame (Plan C shifts 240mm left to widen Zone W wardrobe)
    const sx = isPlanC ? -240 : 0;
    addStatic(2580 + sx, 255, 4120 + sx, 305, 110, 375, pineFrame); // Rear rail
    // Left pine side frame & armrest
    addStatic(2580 + sx, 255, 2650 + sx, 325, 0, 590, pineFrame); // Rear leg
    addStatic(2580 + sx, 1135, 2650 + sx, 1205, 0, 590, pineFrame); // Front leg
    addStatic(2580 + sx, 255, 2650 + sx, 1205, 550, 590, pineFrame); // Top armrest rail
    addStatic(2580 + sx, 325, 2650 + sx, 1135, 120, 275, pineFrame); // Lower side rail
    // Right pine side frame & armrest
    addStatic(4050 + sx, 255, 4120 + sx, 325, 0, 590, pineFrame); // Rear leg
    addStatic(4050 + sx, 1135, 4120 + sx, 1205, 0, 590, pineFrame); // Front leg
    addStatic(4050 + sx, 255, 4120 + sx, 1205, 550, 590, pineFrame); // Top armrest rail
    addStatic(4050 + sx, 325, 4120 + sx, 1135, 120, 275, pineFrame); // Lower side rail
    // Under-base cross rail
    addStatic(2650 + sx, 305, 4050 + sx, 355, 120, 275, pineFrame);

    // Part 1: Backrest cushion (hingeX at Y=305, Z=380 -> folds flat forward to Y: 305..745, Z: 280..380)
    const backGroup = new THREE.Group();
    const backBase = p2w(3350 + sx, 305, 380);
    backGroup.position.copy(backBase);
    hits.push(addLocalBox(backGroup, 3350 + sx, 305, 380, 2652 + sx, 305, 3348 + sx, 405, 380, 820, naggenBeige, id));
    hits.push(addLocalBox(backGroup, 3350 + sx, 305, 380, 3352 + sx, 305, 4048 + sx, 405, 380, 820, naggenBeige, id));
    // Subtle center seam
    addLocalBox(backGroup, 3350 + sx, 305, 380, 3348 + sx, 310, 3352 + sx, 402, 385, 815, taupeFabric, id);
    g.add(backGroup);

    // Part 2: Main seat cushion (slides forward +335 mm to Y: 745..1505, Z: 280..380)
    const seatGroup = new THREE.Group();
    const seatBase = p2w(3350 + sx, 790, 330);
    seatGroup.position.copy(seatBase);
    hits.push(addLocalBox(seatGroup, 3350 + sx, 790, 330, 2652 + sx, 410, 3348 + sx, 1170, 280, 380, naggenBeige, id));
    hits.push(addLocalBox(seatGroup, 3350 + sx, 790, 330, 3352 + sx, 410, 4048 + sx, 1170, 280, 380, naggenBeige, id));
    addLocalBox(seatGroup, 3350 + sx, 790, 330, 3348 + sx, 415, 3352 + sx, 1165, 282, 378, taupeFabric, id);
    g.add(seatGroup);

    // Part 3: Pull-out slatted pine trundle frame (+1000 mm along +Y -> Y: 1505..2205)
    const trundleGroup = new THREE.Group();
    const trundleBase = p2w(3350 + sx, 855, 137);
    trundleGroup.position.copy(trundleBase);
    hits.push(addLocalBox(trundleGroup, 3350 + sx, 855, 137, 2652 + sx, 1165, 4048 + sx, 1205, 40, 274, pineFrame, id)); // Front fascia
    hits.push(addLocalBox(trundleGroup, 3350 + sx, 855, 137, 2652 + sx, 505, 2700 + sx, 1165, 80, 175, pineFrame, id)); // Left rail
    hits.push(addLocalBox(trundleGroup, 3350 + sx, 855, 137, 4000 + sx, 505, 4048 + sx, 1165, 80, 175, pineFrame, id)); // Right rail
    addLocalBox(trundleGroup, 3350 + sx, 855, 137, 2660 + sx, 1145, 2710 + sx, 1195, 0, 40, pineFrame, id); // Front-left foot
    addLocalBox(trundleGroup, 3350 + sx, 855, 137, 3990 + sx, 1145, 4040 + sx, 1195, 0, 40, pineFrame, id); // Front-right foot
    g.add(trundleGroup);

    // Part 4: Tucked extension mattress slab (rises +105 mm and slides +1000 mm -> Y: 1510..2198, Z: 280..380)
    const extMattGroup = new THREE.Group();
    const extMattBase = p2w(3350 + sx, 854, 225);
    extMattGroup.position.copy(extMattBase);
    hits.push(addLocalBox(extMattGroup, 3350 + sx, 854, 225, 2654 + sx, 510, 4046 + sx, 1198, 175, 275, naggenBeige, id));
    g.add(extMattGroup);

    interactiveFurniture.push({
      id,
      name: 'IKEA TÖRNSBORG Sofa-Bed (Extend)',
      hitMeshes: hits,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [
        { group: backGroup, kind: 'hingeX', basePos: backBase, closedRotX: 0, openRotX: Math.PI / 2 },
        { group: seatGroup, kind: 'slide', basePos: seatBase, slideOffsetWorld: new THREE.Vector3(0, 0, 0.335) },
        { group: trundleGroup, kind: 'slide', basePos: trundleBase, slideOffsetWorld: new THREE.Vector3(0, 0, 1.0) },
        { group: extMattGroup, kind: 'slide', basePos: extMattBase, slideOffsetWorld: new THREE.Vector3(0, 0.105, 1.0) },
      ],
    });
  }

  // 2a-left. Samsung HW-Q950T Wireless Subwoofer (Plan A: left of sofa; Plan C: tucked under Zone W study desk)
  const subX = isPlanC ? 4755 : 2335;
  const subY = isPlanC ? 295 : 270;
  g.add(box(subX + 10, subY + 10, subX + 200, subY + 393, 0, 12, bikeTire)); // Rubber feet base
  g.add(box(subX, subY, subX + 210, subY + 403, 12, 403, soundbarCloth)); // Main cabinet
  const subRing = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.014, 28), darkGreyMetal);
  subRing.rotation.z = Math.PI / 2;
  subRing.position.copy(p2w(subX - 1, subY + 201, 208));
  g.add(subRing);
  const subLens = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.016, 24), pianoBlack);
  subLens.rotation.z = Math.PI / 2;
  subLens.position.copy(p2w(subX - 2, subY + 201, 208));
  g.add(subLens);

  // 2a-right. Xiaomi Smart Air Purifier 4 Pro (Plan A only; removed in Plan C)
  if (!isPlanC) {
    g.add(box(4155, 280, 4430, 555, 0, 668, matteWhite)); // Main tower body
    g.add(box(4153, 278, 4432, 557, 45, 265, darkGreyMetal)); // Lower 360° intake band (2 mm proud to avoid Z-fighting)
    g.add(box(4175, 300, 4410, 535, 668, 680, darkGreyMetal)); // Top outlet grille recess
    for (let i = 0; i < 4; i++) {
      const sy = 325 + i * 55;
      g.add(box(4175, sy, 4410, sy + 14, 672, 682, matteWhite));
    }
    const oledRing = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.006, 24), darkGreyMetal);
    oledRing.rotation.x = Math.PI / 2;
    oledRing.position.copy(p2w(4292, 556, 515));
    g.add(oledRing);
    const oledDial = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 24), purifierOled);
    oledDial.rotation.x = Math.PI / 2;
    oledDial.position.copy(p2w(4292, 557, 515));
    g.add(oledDial);
  }

  // 2a-mid. Split-Type Indoor Air Conditioner #1 — Living Room (above sofa, top wall, facing South +Y)
  addSplitAC(isPlanC ? 2660 : 2900, 252, isPlanC ? 3560 : 3800, 467, 2145, 2440, 'south');

  if (isPlanC) {
    // 2c (Plan C). Raised TV Cabinet (H76 × D37 cm, X: 1900..4020, Y: 2320..2690) + Top Piano Drawer + Direct Soundbar + Narrower Wood Board-Game Cabinet (X: 1900..2215)
    g.add(box(2215, 2665, 4020, 2690, 760, 2550, oakSlatMat)); // Widened honey-oak feature wall behind raised TV (1805 mm)
    for (let sx = 2255; sx < 4000; sx += 95) {
      g.add(box(sx, 2656, sx + 32, 2665, 760, 2550, platformTrim));
    }
    g.add(box(2230, 2642, 4005, 2656, 2525, 2548, warmLed, false, false)); // Top ceiling cove LED
    g.add(box(1915, 2325, 4005, 2340, 6, 20, warmLed, false, false)); // Under-cabinet concealed warm LED

    // Base plinth & continuous white quartz top slab (Z: 742..760)
    g.add(box(1900, 2332, 4020, 2665, 2, 30, platformTrim));
    g.add(box(1900, 2320, 4020, 2665, 742, 760, stoneWhite));
    // Horizontal divider under piano drawer (Z: 532..548)
    g.add(box(2215, 2320, 4020, 2665, 532, 548, platformOak));

    // Left lower TV cabinet (X: 1900..2215, 315 mm wide, Z: 30..742) with single fluted honey-oak door
    g.add(box(1900, 2320, 2215, 2665, 30, 742, oakSlatMat));
    g.add(box(1906, 2317, 2209, 2320, 36, 736, oakSlatMat));
    for (let fx = 1930; fx < 2191; fx += 44) {
      g.add(box(fx, 2314, fx + 14, 2317, 44, 728, platformTrim));
    }
    g.add(box(2176, 2309, 2188, 2314, 520, 665, matteBlack));

    // Center lower TV cabinet below piano drawer (X: 2215..3540, Z: 30..532) — 3 balanced bays
    g.add(box(2215, 2320, 3540, 2665, 30, 532, oakSlatMat));
    for (const [idx, [dx1, dx2]] of ([
      [2220, 2655],
      [2661, 3095],
      [3101, 3535],
    ] as const).entries()) {
      g.add(box(dx1, 2317, dx2, 2320, 36, 526, idx === 1 ? flutedDarkGlass : oakSlatMat));
      if (idx !== 1) {
        for (let fx = dx1 + 26; fx < dx2 - 18; fx += 44) {
          g.add(box(fx, 2314, fx + 14, 2317, 44, 518, platformTrim));
        }
      }
      g.add(box((dx1 + dx2) / 2 - 70, 2311, (dx1 + dx2) / 2 + 70, 2316, 488, 504, matteBlack));
    }

    // Corner Cabinet Carcass (X: 3540..4020, Y: 2665..2945, Z: 0..2550) aligned to H760 top slab
    g.add(box(3540, 2665, 3556, 2945, 0, 2550, matteWhite));
    g.add(box(3540, 2929, 4020, 2945, 0, 2550, matteWhite));
    g.add(box(3540, 2665, 4020, 2945, 532, 548, matteWhite));
    g.add(box(3540, 2665, 4020, 2945, 742, 760, matteWhite));
    g.add(box(3540, 2665, 4020, 2945, 2530, 2550, matteWhite));
    for (const sz of [1200, 1650, 2100]) {
      g.add(box(3556, 2680, 3995, 2929, sz, sz + 18, matteWhite));
    }
    // Interactive Corner Cabinet Bottom Front Drawer (Z: 34..526, opens North -Y)
    {
      const id = 'living-corner-cab-front';
      const dGroup = new THREE.Group();
      const basePos = p2w(3780, 2320, 280);
      dGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      hits.push(addLocalBox(dGroup, 3780, 2320, 280, 3542, 2317, 4018, 2338, 34, 526, creamPanel, id));
      hits.push(addLocalBox(dGroup, 3780, 2320, 280, 3710, 2312, 3850, 2317, 486, 502, darkBronzeFrame, id));
      hits.push(addLocalBox(dGroup, 3780, 2320, 280, 3558, 2338, 4002, 2920, 42, 480, matteWhite, id));
      g.add(dGroup);
      interactiveFurniture.push({
        id,
        name: 'Corner Cabinet Bottom Front Drawer',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: dGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(0, 0, -0.35) }],
      });
    }
    // Interactive Corner Cabinet Right-Opening Upper Doors (Z: 765..2545, opens East +X)
    {
      const id = 'living-corner-cab-right';
      const doorGroup = new THREE.Group();
      const basePos = p2w(4010, 2940, 765);
      doorGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      hits.push(addLocalBox(doorGroup, 4010, 2940, 765, 4000, 2667, 4020, 2942, 765, 1655, matteWhite, id));
      hits.push(addLocalBox(doorGroup, 4010, 2940, 765, 4020, 2690, 4028, 2708, 1140, 1320, darkBronzeFrame, id));
      hits.push(addLocalBox(doorGroup, 4010, 2940, 765, 4000, 2667, 4020, 2942, 1665, 2545, matteWhite, id));
      hits.push(addLocalBox(doorGroup, 4010, 2940, 765, 4020, 2690, 4028, 2708, 1745, 1885, darkBronzeFrame, id));
      g.add(doorGroup);
      interactiveFurniture.push({
        id,
        name: 'Corner Cabinet Right Doors',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: doorGroup, kind: 'hinge', basePos, closedRotY: 0, openRotY: -Math.PI * 0.55 }],
      });
    }

    // Interactive Top-Section Half-Hidden Pull-Out Yamaha P-125 Piano Drawer (X: 2425..3795, centered at X=3110, Z: 550..740, opens North -Y)
    {
      const id = 'tvcab-piano-drawer';
      const pGroup = new THREE.Group();
      const basePos = p2w(3110, 2320, 550);
      pGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      const addP = (x1: number, y1: number, x2: number, y2: number, z1: number, z2: number, mat: THREE.Material) => {
        hits.push(addLocalBox(pGroup, 3110, 2320, 550, x1, y1, x2, y2, z1, z2, mat, id));
      };
      // Tray base & half-hidden front fascia (reveals upper keys neatly)
      addP(2425, 2320, 3795, 2650, 550, 566, matteWhite);
      addP(2425, 2320, 3795, 2340, 550, 640, platformTrim);
      addP(3005, 2314, 3215, 2320, 622, 637, darkBronzeFrame);
      // Yamaha P-125 (1326 × 295 × 166 mm, keys facing North -Y into Living Room)
      addP(2447, 2495, 3773, 2645, 566, 730, pianoBlack); // Rear main housing
      addP(2447, 2350, 2480, 2495, 566, 684, pianoBlack); // West cheek block
      addP(3740, 2350, 3773, 2495, 566, 684, pianoBlack); // East cheek block
      addP(2480, 2350, 3740, 2495, 566, 617, pianoBlack); // Lower keybed rail
      addP(2480, 2492, 3740, 2498, 667, 678, chrome); // Silver accent stripe
      addP(2500, 2535, 2800, 2625, 730, 734, darkGreyMetal); // Left speaker grille
      addP(3420, 2535, 3720, 2625, 730, 734, darkGreyMetal); // Right speaker grille
      addP(2875, 2525, 3035, 2565, 730, 735, lgSilver); // Control buttons
      addP(2480, 2352, 3740, 2494, 617, 650, pianoKeys); // 88-key white keybed
      const blackOffsets = [1, 2, 4, 5, 6];
      const semiW = 1260 / 52;
      for (let oct = 0; oct < 7; oct++) {
        for (const k of blackOffsets) {
          const kx = 2503 + (oct * 7 + k) * semiW;
          if (kx + 12 <= 3735) {
            addP(kx, 2398, kx + 12, 2492, 650, 666, pianoBlack);
          }
        }
      }
      g.add(pGroup);
      interactiveFurniture.push({
        id,
        name: 'Yamaha P-125 Piano Drawer',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: pGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(0, 0, -0.34) }],
      });
    }

    // Samsung HW-Q950T Soundbar sitting DIRECTLY on the raised TV cabinet quartz top (X: 2494..3726, centered at X=3110, Z: 760..830)
    g.add(box(2494, 2445, 3726, 2583, 760, 830, soundbarCloth));
    g.add(box(2590, 2470, 2840, 2555, 830, 833, darkGreyMetal));
    g.add(box(3380, 2470, 3630, 2555, 830, 833, darkGreyMetal));
    g.add(box(3580, 2443, 3620, 2445, 787, 800, coolLed, false, false));

    // Wall-Mounted 55" LG CX OLED TV centered above soundbar (X: 2496..3724, centered at X=3110, Z: 900..1606)
    g.add(box(2910, 2645, 3310, 2665, 1070, 1330, darkGreyMetal));
    g.add(box(2572, 2616, 3648, 2651, 900, 1188, darkGreyMetal));
    g.add(box(2500, 2612, 3720, 2616, 902, 1604, darkGreyMetal));
    g.add(box(2496, 2606, 3724, 2612, 900, 1606, oledScreen));

    // Upper Wood Board-Game Cabinet on Top of Left TV Cabinet (X: 1900..2215, 315 mm wide, Z: 760..2550)
    g.add(box(1900, 2672, 2215, 2690, 760, 2550, oakSlatMat)); // Back panel
    g.add(box(1900, 2320, 1918, 2672, 760, 2550, oakSlatMat)); // West wood cheek
    g.add(box(2197, 2320, 2215, 2672, 760, 2550, oakSlatMat)); // East wood cheek
    g.add(box(1918, 2320, 2197, 2672, 2532, 2550, oakSlatMat)); // Top cap
    // Shelves creating open Switch 2 cubby (Z: 760..980) + 4 board-game tiers (Z: 980..2532)
    for (const sz of [980, 1340, 1700, 2060]) {
      g.add(box(1918, 2328, 2197, 2672, sz, sz + 18, oakSlatMat));
    }
    g.add(box(1935, 2345, 2180, 2365, 966, 980, warmLed, false, false)); // Warm LED in Switch 2 cubby

    // Docked Nintendo Switch 2 centered inside 279mm clear open lower cubby (X: 1922..2194, Y: 2445..2515, Z: 760..876)
    g.add(box(1957, 2451, 2158, 2503, 760, 875, pianoBlack));
    g.add(box(2040, 2449, 2076, 2451, 805, 835, darkGreyMetal));
    g.add(box(1964, 2470, 2152, 2485, 772, 876, oledScreen));
    g.add(box(1922, 2468, 1964, 2487, 766, 876, bikeCarbon));
    g.add(box(2152, 2468, 2194, 2487, 766, 876, bikeCarbon));
    g.add(box(1961, 2468, 1964, 2487, 772, 870, switchBlue));
    g.add(box(2152, 2468, 2155, 2487, 772, 870, switchCoral));
    g.add(box(1937, 2463, 1949, 2468, 832, 844, darkGreyMetal));
    g.add(box(2167, 2463, 2179, 2468, 832, 844, darkGreyMetal));

    // Board-Game Boxes stacked inside the narrow 315 mm cabinet (X: 1930..2185, Z: 998..2532)
    const movedGameBoxes: Array<[number, number, number, number, number, number, THREE.Material]> = [
      // Tier 1 (Z: 998..1340) — flat stacks
      [1932, 2375, 2183, 2635, 998, 1082, accentRust],
      [1940, 2385, 2175, 2625, 1082, 1160, accentGold],
      [1936, 2380, 2179, 2630, 1160, 1236, accentBlue],
      // Tier 2 (Z: 1358..1700) — vertical spine-out
      [1932, 2375, 2008, 2630, 1358, 1605, accentBlue],
      [2016, 2380, 2092, 2625, 1358, 1590, accentRust],
      [2100, 2375, 2180, 2630, 1358, 1612, accentGold],
      // Tier 3 (Z: 1718..2060) — flat stacks
      [1934, 2380, 2182, 2625, 1718, 1805, accentGreen],
      [1944, 2390, 2174, 2615, 1805, 1885, matteWhite],
      [1938, 2382, 2178, 2628, 1885, 1968, accentRust],
      // Tier 4 (Z: 2078..2532) — vertical + top flat box
      [1936, 2385, 2012, 2628, 2078, 2338, accentBlue],
      [2020, 2390, 2096, 2625, 2078, 2320, accentGold],
      [2104, 2385, 2180, 2625, 2078, 2345, accentGreen],
      [1942, 2395, 2172, 2618, 2345, 2435, matteWhite],
    ];
    for (const [bx1, by1, bx2, by2, bz1, bz2, bmat] of movedGameBoxes) {
      g.add(box(bx1, by1, bx2, by2, bz1, bz2, bmat));
    }

    // Interactive Single Solid Fluted Wood Door for Narrow Board-Game Cabinet (opening North -Y)
    {
      const id = 'tv-boardgame-doors';
      const hitMeshes: THREE.Object3D[] = [];
      const leftDoor = new THREE.Group();
      const leftBase = p2w(1912, 2324, 984);
      leftDoor.position.copy(leftBase);
      hitMeshes.push(addLocalBox(leftDoor, 1912, 2324, 984, 1912, 2314, 2204, 2334, 984, 2544, oakSlatMat, id));
      for (let fx = 1934; fx < 2186; fx += 44) {
        addLocalBox(leftDoor, 1912, 2324, 984, fx, 2311, fx + 12, 2314, 996, 2532, platformTrim, id);
      }
      hitMeshes.push(addLocalBox(leftDoor, 1912, 2324, 984, 2174, 2306, 2186, 2314, 1220, 1440, matteBlack, id));
      g.add(leftDoor);

      interactiveFurniture.push({
        id,
        name: 'Board-Game Cabinet Wood Door',
        hitMeshes,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [
          { group: leftDoor, kind: 'hinge', basePos: leftBase, closedRotY: 0, openRotY: -Math.PI * 0.48 },
        ],
      });
    }
  } else {
  // 2c. Extended TV Cabinet (H40 × D35 cm, X: 1900..4020) + Fluted Honey-Oak Feature Wall + Wall-Mounted 55" LG CX + Soundbar Shelf + Switch 2
  // Continuous honey-oak wood-slat feature wall across Bath north wall AND corner cabinet front (Y: 2665..2690)
  g.add(box(1900, 2665, 4020, 2690, 400, 2550, oakSlatMat));
  // 3D vertical honey-oak slats across TV feature wall (modern wood style)
  for (let sx = 1940; sx < 4000; sx += 95) {
    g.add(box(sx, 2656, sx + 32, 2665, 400, 2550, platformTrim));
  }
  g.add(box(1915, 2642, 4005, 2656, 2525, 2548, warmLed, false, false)); // Top ceiling cove LED
  g.add(box(1915, 2345, 4005, 2360, 6, 20, warmLed, false, false)); // Under-cabinet concealed warm LED

  // Continuous TV Cabinet Top Cap (Pure White Quartz) & Base Plinth (X: 1900..4020, Y: 2340..2665)
  g.add(box(1900, 2340, 4020, 2665, 382, 400, stoneWhite));
  g.add(box(1900, 2350, 4020, 2665, 2, 30, platformTrim));
  // Left/Center TV Cabinet Body (X: 1900..3540) with fluted honey-oak side drawers & center dark fluted glass
  g.add(box(1900, 2340, 3540, 2665, 30, 382, oakSlatMat));
  for (const [idx, [dx1, dx2]] of ([
    [1905, 2445],
    [2450, 2990],
    [2995, 3535],
  ] as const).entries()) {
    g.add(box(dx1, 2337, dx2, 2340, 36, 378, idx === 1 ? flutedDarkGlass : oakSlatMat));
    if (idx !== 1) {
      for (let fx = dx1 + 28; fx < dx2 - 20; fx += 44) {
        g.add(box(fx, 2334, fx + 14, 2337, 42, 372, platformTrim));
      }
    }
    g.add(box((dx1 + dx2) / 2 - 70, 2331, (dx1 + dx2) / 2 + 70, 2336, 342, 358, matteBlack));
  }

  // Full-Height Corner Cabinet Carcass (X: 3540..4020, Y: 2665..2945, Z: 0..2550)
  g.add(box(3540, 2665, 3556, 2945, 0, 2550, matteWhite)); // Left panel against Bath wall
  g.add(box(3540, 2929, 4020, 2945, 0, 2550, matteWhite)); // South back panel against BR1 wall
  g.add(box(3540, 2665, 4020, 2945, 382, 400, matteWhite)); // Divider above front-opening bottom bay
  g.add(box(3540, 2665, 4020, 2945, 2530, 2550, matteWhite)); // Ceiling cap
  for (const sz of [820, 1240, 1690, 2110]) {
    g.add(box(3556, 2680, 3995, 2929, sz, sz + 18, matteWhite));
  }

  // Interactive Corner Cabinet Bottom Front Section (connected with TV cabinet, opens North -Y)
  {
    const id = 'living-corner-cab-front';
    const dGroup = new THREE.Group();
    const basePos = p2w(3780, 2340, 206);
    dGroup.position.copy(basePos);
    const hits: THREE.Object3D[] = [];
    hits.push(addLocalBox(dGroup, 3780, 2340, 206, 3542, 2337, 4018, 2358, 34, 378, creamPanel, id));
    hits.push(addLocalBox(dGroup, 3780, 2340, 206, 3710, 2332, 3850, 2337, 342, 358, darkBronzeFrame, id));
    hits.push(addLocalBox(dGroup, 3780, 2340, 206, 3558, 2358, 4002, 2920, 42, 340, matteWhite, id));
    g.add(dGroup);
    interactiveFurniture.push({
      id,
      name: 'Corner Cabinet Bottom Front Drawer',
      hitMeshes: hits,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [{ group: dGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(0, 0, -0.35) }],
    });
  }

  // Interactive Corner Cabinet Right-Opening Upper Doors (hinged at SE edge X=4010, Y=2940, opens East +X into hallway)
  {
    const id = 'living-corner-cab-right';
    const doorGroup = new THREE.Group();
    const basePos = p2w(4010, 2940, 405);
    doorGroup.position.copy(basePos);
    const hits: THREE.Object3D[] = [];
    hits.push(addLocalBox(doorGroup, 4010, 2940, 405, 4000, 2667, 4020, 2942, 405, 1695, matteWhite, id));
    hits.push(addLocalBox(doorGroup, 4010, 2940, 405, 4020, 2690, 4028, 2708, 1050, 1240, darkBronzeFrame, id));
    hits.push(addLocalBox(doorGroup, 4010, 2940, 405, 4000, 2667, 4020, 2942, 1705, 2545, matteWhite, id));
    hits.push(addLocalBox(doorGroup, 4010, 2940, 405, 4020, 2690, 4028, 2708, 1745, 1885, darkBronzeFrame, id));
    g.add(doorGroup);
    interactiveFurniture.push({
      id,
      name: 'Corner Cabinet Right Doors',
      hitMeshes: hits,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [{ group: doorGroup, kind: 'hinge', basePos, closedRotY: 0, openRotY: -Math.PI * 0.55 }],
    });
  }

  // Wall-Mounted 55" LG CX OLED TV (no stand, centered at X = 3350, 1228 × 706 × 46.9 mm)
  g.add(box(3150, 2645, 3550, 2665, 1020, 1280, darkGreyMetal)); // Slim wall mount bracket
  g.add(box(2812, 2616, 3888, 2651, 850, 1138, darkGreyMetal)); // Rear electronics hump
  g.add(box(2740, 2612, 3960, 2616, 852, 1554, darkGreyMetal)); // Slim rear bezel
  g.add(box(2736, 2606, 3964, 2612, 850, 1556, oledScreen)); // 55" 4K OLED screen

  // Wooden Open Shelf Plank Below TV + Samsung HW-Q950T Soundbar (1232 × 69.5 × 138 mm)
  g.add(box(2680, 2485, 4015, 2665, 680, 708, ashWood)); // Oak shelf plank
  g.add(box(2860, 2560, 2890, 2665, 645, 680, darkGreyMetal)); // Left shelf bracket
  g.add(box(3805, 2560, 3835, 2665, 645, 680, darkGreyMetal)); // Right shelf bracket
  g.add(box(2734, 2505, 3966, 2643, 708, 778, soundbarCloth)); // Q950T main bar
  g.add(box(2830, 2530, 3080, 2615, 778, 781, darkGreyMetal)); // Left Atmos grille
  g.add(box(3620, 2530, 3870, 2615, 778, 781, darkGreyMetal)); // Right Atmos grille
  g.add(box(3820, 2503, 3860, 2505, 735, 748, coolLed, false, false)); // Front right status LED

  // Nintendo Switch 2 (Docked on top of TV cabinet at X: 2180..2452, Y: 2460..2530, Z: 400..516)
  g.add(box(2215, 2466, 2416, 2518, 400, 515, pianoBlack)); // Dock housing
  g.add(box(2298, 2464, 2334, 2466, 445, 475, darkGreyMetal)); // Dock front emblem
  g.add(box(2222, 2485, 2410, 2500, 412, 516, oledScreen)); // Console screen body
  g.add(box(2180, 2483, 2222, 2502, 406, 516, bikeCarbon)); // Left Joy-Con 2
  g.add(box(2410, 2483, 2452, 2502, 406, 516, bikeCarbon)); // Right Joy-Con 2
  g.add(box(2219, 2483, 2222, 2502, 412, 510, switchBlue)); // Left inner rail accent
  g.add(box(2410, 2483, 2413, 2502, 412, 510, switchCoral)); // Right inner rail accent
  g.add(box(2195, 2478, 2207, 2483, 472, 484, darkGreyMetal)); // Left stick
  g.add(box(2425, 2478, 2437, 2483, 472, 484, darkGreyMetal)); // Right stick
  } // end Plan A vs Plan C TV cabinet

  // 2d. Interactive Extendable IKEA ÅLHULT Dining Table (800 × 1200 -> 1700 mm) + 4 Chairs
  {
    const id = 'living-alhult-table';
    const hits: THREE.Object3D[] = [];
    // Static north tabletop half, apron & corner legs
    const nTop = box(1125, 255, 1925, 854.5, 715, 750, ashWood);
    nTop.userData = { furnitureId: id };
    g.add(nTop);
    hits.push(nTop);
    g.add(box(1175, 305, 1875, 854.5, 655, 715, ashWood));
    for (const lx of [1145, 1850]) {
      g.add(box(lx, 275, lx + 55, 330, 0, 715, ashWood));
    }

    // Static north pair of chairs (Y: 375..795)
    g.add(box(775, 375, 1175, 795, 430, 465, greigeMat));
    g.add(box(775, 375, 815, 795, 465, 820, ashWood));
    for (const cx of [790, 1130]) {
      for (const lcy of [390, 750]) {
        g.add(box(cx, lcy, cx + 30, lcy + 30, 0, 430, ashWood));
      }
    }
    g.add(box(1875, 375, 2275, 795, 430, 465, greigeMat));
    g.add(box(2235, 375, 2275, 795, 465, 820, ashWood));
    for (const cx of [1890, 2230]) {
      for (const lcy of [390, 750]) {
        g.add(box(cx, lcy, cx + 30, lcy + 30, 0, 430, ashWood));
      }
    }

    // Part 1: South tabletop half + apron + south corner legs (slides +500 mm south)
    const southHalfGroup = new THREE.Group();
    const southHalfBase = p2w(1525, 1155, 715);
    southHalfGroup.position.copy(southHalfBase);
    hits.push(addLocalBox(southHalfGroup, 1525, 1155, 715, 1125, 855.5, 1925, 1455, 715, 750, ashWood, id));
    hits.push(addLocalBox(southHalfGroup, 1525, 1155, 715, 1175, 855.5, 1875, 1405, 655, 715, ashWood, id));
    for (const lx of [1145, 1850]) {
      hits.push(addLocalBox(southHalfGroup, 1525, 1155, 715, lx, 1380, lx + 55, 1435, 0, 715, ashWood, id));
    }
    g.add(southHalfGroup);

    // Part 2: Concealed butterfly center leaf (rises +55 mm & slides +250 mm south -> Y: 855.5..1354.5, Z: 715..750)
    const leafGroup = new THREE.Group();
    const leafBase = p2w(1525, 855, 677);
    leafGroup.position.copy(leafBase);
    hits.push(addLocalBox(leafGroup, 1525, 855, 677, 1125, 605.5, 1925, 1104.5, 660, 695, ashWood, id));
    g.add(leafGroup);

    // Part 3: South pair of chairs slide +280 mm south (Y: 1195..1615)
    const southChairsGroup = new THREE.Group();
    const southChairsBase = p2w(1525, 1125, 0);
    southChairsGroup.position.copy(southChairsBase);
    addLocalBox(southChairsGroup, 1525, 1125, 0, 775, 915, 1175, 1335, 430, 465, greigeMat, id);
    addLocalBox(southChairsGroup, 1525, 1125, 0, 775, 915, 815, 1335, 465, 820, ashWood, id);
    for (const cx of [790, 1130]) {
      for (const lcy of [930, 1290]) {
        addLocalBox(southChairsGroup, 1525, 1125, 0, cx, lcy, cx + 30, lcy + 30, 0, 430, ashWood, id);
      }
    }
    addLocalBox(southChairsGroup, 1525, 1125, 0, 1875, 915, 2275, 1335, 430, 465, greigeMat, id);
    addLocalBox(southChairsGroup, 1525, 1125, 0, 2235, 915, 2275, 1335, 465, 820, ashWood, id);
    for (const cx of [1890, 2230]) {
      for (const lcy of [930, 1290]) {
        addLocalBox(southChairsGroup, 1525, 1125, 0, cx, lcy, cx + 30, lcy + 30, 0, 430, ashWood, id);
      }
    }
    g.add(southChairsGroup);

    interactiveFurniture.push({
      id,
      name: 'IKEA ÅLHULT Dining Table (Extend)',
      hitMeshes: hits,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [
        { group: southHalfGroup, kind: 'slide', basePos: southHalfBase, slideOffsetWorld: new THREE.Vector3(0, 0, 0.5) },
        { group: leafGroup, kind: 'slide', basePos: leafBase, slideOffsetWorld: new THREE.Vector3(0, 0.055, 0.25) },
        { group: southChairsGroup, kind: 'slide', basePos: southChairsBase, slideOffsetWorld: new THREE.Vector3(0, 0, 0.28) },
      ],
    });
  }

  if (isPlanC) {
    // 2e (Plan C). Zone "W" — Widened Wardrobe (495mm) + 60 cm Study Tower w/ Under-Desk Subwoofer (X: 3900..4995, Y: 255..755, Z: 0..2550, D=50 cm, facing South +Y)
    // Carcass outer shell
    g.add(box(3900, 255, 4995, 272, 0, 2550, matteWhite)); // North back panel
    g.add(box(3900, 272, 3918, 755, 0, 2550, creamPanel)); // West side cheek
    g.add(box(4380, 272, 4398, 755, 0, 2550, creamPanel)); // Divider: 495mm Wardrobe | 600mm Study Desk
    g.add(box(4977, 272, 4995, 755, 0, 2550, creamPanel)); // East side cheek
    g.add(box(3900, 255, 4995, 755, 2532, 2550, creamPanel)); // Top ceiling cap

    // Left Column (X: 3900..4395, 495 W × 500 D × 2,550 H) — Widened Full-Height Wardrobe
    g.add(box(3918, 272, 4380, 738, 2, 36, platformTrim)); // Base plinth
    for (const sz of [340, 680, 2120]) {
      g.add(box(3918, 272, 4380, 734, sz, sz + 18, matteWhite));
    }
    g.add(box(3918, 495, 4380, 515, 2040, 2060, chrome)); // Horizontal hanging rail
    for (const [gx, gmat] of [
      [3965, accentBlue],
      [4055, stoneWhite],
      [4145, accentRust],
      [4235, darkGreyMetal],
      [4315, accentGreen],
    ] as const) {
      g.add(box(gx, 345, gx + 48, 665, 1320, 2040, gmat));
    }
    g.add(box(3960, 320, 4330, 650, 358, 495, accentGold)); // Folded stack 1
    g.add(box(3960, 320, 4330, 650, 698, 825, accentGreen)); // Folded stack 2
    // Interactive widened wardrobe door (hinged West, opens South +Y)
    {
      const id = 'zonew-wardrobe-door';
      const doorGroup = new THREE.Group();
      const basePos = p2w(3912, 745, 38);
      doorGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      hits.push(addLocalBox(doorGroup, 3912, 745, 38, 3904, 736, 4390, 756, 38, 2528, creamPanel, id));
      hits.push(addLocalBox(doorGroup, 3912, 745, 38, 4352, 756, 4368, 764, 1020, 1280, platformTrim, id));
      g.add(doorGroup);
      interactiveFurniture.push({
        id,
        name: 'Zone W Wardrobe Door',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: doorGroup, kind: 'hinge', basePos, closedRotY: 0, openRotY: Math.PI * 0.48 }],
      });
    }

    // Right Bay (X: 4395..4995, exact 600 W × 500 D × 2,550 H) — Study Desk + Pull-Out KB Tray + Under-Desk Sub + Upper Storage
    // Compact study stool tucked left beside the under-desk Q950T subwoofer (X: 4755..4965)
    g.add(box(4430, 485, 4715, 720, 428, 460, ashWood));
    for (const sx of [4450, 4669]) {
      for (const sy of [505, 674]) {
        g.add(box(sx, sy, sx + 26, sy + 26, 0, 428, darkGreyMetal));
      }
    }
    // Interactive Pull-Out Keyboard & Mouse Tray (Z: 645..720, slides South +0.28 m)
    {
      const id = 'zonew-kb-drawer';
      const kGroup = new THREE.Group();
      const basePos = p2w(4688, 755, 650);
      kGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      const addK = (x1: number, y1: number, x2: number, y2: number, z1: number, z2: number, mat: THREE.Material) => {
        hits.push(addLocalBox(kGroup, 4688, 755, 650, x1, y1, x2, y2, z1, z2, mat, id));
      };
      addK(4404, 300, 4970, 752, 650, 666, matteWhite); // Tray base
      addK(4404, 735, 4970, 755, 650, 706, ashWood); // Front fascia
      addK(4610, 755, 4766, 762, 682, 696, darkBronzeFrame); // Pull bar
      addK(4440, 415, 4935, 700, 666, 670, darkGreyMetal); // Desk mat
      addK(4475, 505, 4780, 635, 670, 688, lgSilver); // Keyboard chassis
      addK(4488, 515, 4767, 625, 688, 694, pianoKeys); // Keycaps
      addK(4830, 530, 4895, 630, 670, 698, pianoBlack); // Mouse
      g.add(kGroup);
      interactiveFurniture.push({
        id,
        name: 'Study Tower Keyboard & Mouse Tray',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: kGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(0, 0, 0.28) }],
      });
    }
    // Warm honey-oak desk surface (Z: 720..750) + Open Laptop facing South (+Y)
    g.add(box(4398, 272, 4977, 755, 720, 750, ashWood));
    g.add(box(4530, 385, 4845, 595, 750, 764, lgSilver)); // Laptop base
    g.add(box(4555, 415, 4820, 520, 764, 767, pianoBlack)); // Keys
    g.add(box(4635, 530, 4740, 582, 764, 767, darkGreyMetal)); // Trackpad
    const towerLid = new THREE.Group();
    towerLid.position.copy(p2w(4687, 385, 764));
    towerLid.rotation.x = -0.24; // Tilted slightly back facing South (+Y)
    const tLidBack = new THREE.Mesh(new THREE.BoxGeometry(0.315, 0.215, 0.008), lgSilver);
    tLidBack.position.set(0, 0.107, -0.004);
    tLidBack.castShadow = true;
    const tLidScreen = new THREE.Mesh(new THREE.BoxGeometry(0.295, 0.195, 0.003), laptopScreenMat);
    tLidScreen.position.set(0, 0.109, 0.001);
    towerLid.add(tLidBack, tLidScreen);
    g.add(towerLid);

    // Illuminated oak-slatted study niche (Z: 750..1420)
    g.add(box(4398, 272, 4977, 292, 750, 1420, oakSlatMat));
    for (let sx = 4425; sx < 4960; sx += 66) {
      g.add(box(sx, 292, sx + 22, 306, 750, 1420, platformTrim));
    }
    g.add(box(4398, 292, 4977, 505, 1120, 1138, ashWood)); // Mid study shelf
    g.add(box(4420, 320, 4955, 340, 1406, 1420, warmLed, false, false)); // Warm task LED strip
    // Niche books & ceramic cup
    g.add(box(4440, 330, 4480, 475, 1138, 1345, accentBlue));
    g.add(box(4485, 335, 4520, 475, 1138, 1325, accentGold));
    g.add(box(4526, 330, 4565, 475, 1138, 1355, accentRust));
    const deskCup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.095, 14), ceramicCream);
    deskCup.position.copy(p2w(4870, 400, 1186));
    g.add(deskCup);

    // Upper full-depth storage cabinet above study niche (Z: 1420..2532)
    g.add(box(4398, 272, 4977, 755, 1420, 1438, creamPanel));
    g.add(box(4398, 272, 4977, 738, 1960, 1978, matteWhite));
    g.add(box(4465, 340, 4880, 660, 1438, 1595, matteWhite)); // Storage bin 1
    g.add(box(4480, 355, 4870, 645, 1978, 2145, accentBlue)); // Storage bin 2
    {
      const id = 'zonew-upper-doors';
      const hitMeshes: THREE.Object3D[] = [];
      const leftDoor = new THREE.Group();
      const leftBase = p2w(4405, 745, 1426);
      leftDoor.position.copy(leftBase);
      hitMeshes.push(addLocalBox(leftDoor, 4405, 745, 1426, 4398, 736, 4684, 756, 1426, 2528, creamPanel, id));
      hitMeshes.push(addLocalBox(leftDoor, 4405, 745, 1426, 4650, 756, 4666, 764, 1510, 1730, platformTrim, id));
      g.add(leftDoor);

      const rightDoor = new THREE.Group();
      const rightBase = p2w(4985, 745, 1426);
      rightDoor.position.copy(rightBase);
      hitMeshes.push(addLocalBox(rightDoor, 4985, 745, 1426, 4690, 736, 4977, 756, 1426, 2528, creamPanel, id));
      hitMeshes.push(addLocalBox(rightDoor, 4985, 745, 1426, 4708, 756, 4724, 764, 1510, 1730, platformTrim, id));
      g.add(rightDoor);

      interactiveFurniture.push({
        id,
        name: 'Study Tower Upper Doors',
        hitMeshes,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [
          { group: leftDoor, kind: 'hinge', basePos: leftBase, closedRotY: 0, openRotY: Math.PI * 0.48 },
          { group: rightDoor, kind: 'hinge', basePos: rightBase, closedRotY: 0, openRotY: -Math.PI * 0.48 },
        ],
      });
    }
  } else {
  // 2e. CUSTOM CABINETS 1 & 2 (50cm deep, shifted west -160mm for BR3 122×190 bed, X: 4495..4995 — ALL functions preserved)
  // Carcass outer panels (1360 mm total span Y: 255..1615 -> 1330 mm clear piano bay Y: 270..1600)
  g.add(box(4495, 255, 4995, 270, 0, 2550, matteWhite)); // North side panel
  g.add(box(4495, 1600, 4995, 1615, 0, 1125, matteWhite)); // South side panel (Cab 2)
  g.add(box(4495, 270, 4995, 1600, 2, 30, platformTrim)); // Base plinth
  g.add(box(4495, 270, 4979, 1600, 765, 785, platformOak)); // Shared divider below P-125
  g.add(box(4495, 270, 4979, 1600, 975, 995, platformOak)); // Shared divider above P-125
  g.add(box(4495, 928, 4979, 942, 30, 765, matteWhite)); // Center divider (lower)
  g.add(box(4495, 928, 4979, 942, 995, 2530, matteWhite)); // Cab 1 South wardrobe wall
  // East back panels (Cab 1 full height, shared piano bay back, Cab 2 open above Z 995 for KB drawer)
  g.add(box(4979, 270, 4995, 942, 30, 2550, matteWhite));
  g.add(box(4979, 942, 4995, 1600, 30, 995, oakSlatMat)); // Honey-oak slatted back in board-game shelf bay
  g.add(box(4510, 960, 4526, 1580, 752, 765, warmLed, false, false)); // Warm LED accent inside shelf bay
  // Cab 1 top cap, interior top shelf, rod & garments
  g.add(box(4495, 270, 4979, 942, 2530, 2550, creamPanel));
  g.add(box(4515, 272, 4979, 928, 2220, 2238, matteWhite));
  g.add(box(4735, 272, 4755, 928, 2125, 2145, chrome)); // Hanging rail
  for (const [gy, gmat] of [
    [350, accentBlue],
    [475, stoneWhite],
    [600, accentRust],
    [725, darkGreyMetal],
    [835, accentGreen],
  ] as const) {
    g.add(box(4610, gy, 4880, gy + 55, 1460, 2125, gmat));
  }
  // Cab 2 Open Board-Game Shelves (Z: 30..765) facing West into Living Room
  g.add(box(4495, 942, 4979, 1600, 265, 283, creamPanel));
  g.add(box(4495, 942, 4979, 1600, 515, 533, creamPanel));
  const gameBoxes: Array<[number, number, number, number, number, number, THREE.Material]> = [
    [4540, 975, 4840, 1230, 30, 110, accentRust],
    [4550, 985, 4830, 1220, 110, 185, accentGold],
    [4540, 1265, 4860, 1550, 30, 100, accentBlue],
    [4560, 1275, 4840, 1540, 100, 175, accentGreen],
    [4550, 975, 4870, 1060, 283, 495, accentBlue],
    [4550, 1070, 4860, 1150, 283, 480, accentRust],
    [4550, 1160, 4870, 1245, 283, 500, accentGold],
    [4540, 1280, 4840, 1560, 283, 370, matteWhite],
    [4560, 975, 4850, 1260, 533, 625, accentGreen],
    [4550, 1290, 4860, 1565, 533, 610, accentRust],
    [4565, 1300, 4845, 1555, 610, 685, accentBlue],
  ];
  for (const [bx1, by1, bx2, by2, bz1, bz2, bmat] of gameBoxes) {
    g.add(box(bx1, by1, bx2, by2, bz1, bz2, bmat));
  }
  // Cab 2 Warm Oak Desk Top (Z: 1100..1125) + Open Laptop on top (facing East toward BR3)
  g.add(box(4495, 935, 4995, 1615, 1100, 1125, ashWood));
  g.add(box(4640, 1105, 4850, 1435, 1125, 1139, lgSilver)); // Laptop base
  g.add(box(4665, 1135, 4775, 1405, 1139, 1142, pianoBlack)); // Keys
  g.add(box(4785, 1215, 4840, 1325, 1139, 1142, darkGreyMetal)); // Trackpad
  const laptopLid = new THREE.Group();
  laptopLid.position.copy(p2w(4640, 1270, 1139));
  laptopLid.rotation.z = 0.24; // Tilted slightly back (~104 deg open facing East +X)
  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.22, 0.33), lgSilver);
  lidBack.position.set(-0.004, 0.11, 0);
  lidBack.castShadow = true;
  const lidScreen = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.2, 0.31), laptopScreenMat);
  lidScreen.position.set(0.001, 0.112, 0);
  laptopLid.add(lidBack, lidScreen);
  g.add(laptopLid);

  // Interactive 1: Cabinet 1 Hinged Wardrobe Doors (pair opening OUTWARD West into Living Room)
  {
    const hitMeshes: THREE.Object3D[] = [];
    const northGroup = new THREE.Group();
    const northBase = p2w(4505, 270, 995);
    northGroup.position.copy(northBase);
    hitMeshes.push(addLocalBox(northGroup, 4505, 270, 995, 4495, 270, 4515, 597, 998, 2528, matteWhite, 'cab1-wardrobe-doors'));
    hitMeshes.push(addLocalBox(northGroup, 4505, 270, 995, 4486, 560, 4495, 580, 1250, 1460, platformTrim, 'cab1-wardrobe-doors'));
    g.add(northGroup);

    const southGroup = new THREE.Group();
    const southBase = p2w(4505, 928, 995);
    southGroup.position.copy(southBase);
    hitMeshes.push(addLocalBox(southGroup, 4505, 928, 995, 4495, 601, 4515, 928, 998, 2528, matteWhite, 'cab1-wardrobe-doors'));
    hitMeshes.push(addLocalBox(southGroup, 4505, 928, 995, 4486, 618, 4495, 638, 1250, 1460, platformTrim, 'cab1-wardrobe-doors'));
    g.add(southGroup);

    interactiveFurniture.push({
      id: 'cab1-wardrobe-doors',
      name: 'Cabinet 1 Wardrobe Doors',
      hitMeshes,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [
        { group: northGroup, kind: 'hinge', basePos: northBase, closedRotY: 0, openRotY: -Math.PI * 0.46 },
        { group: southGroup, kind: 'hinge', basePos: southBase, closedRotY: 0, openRotY: Math.PI * 0.46 },
      ],
    });
  }

  // Interactive 2: Cabinet 1 Bottom 3 Drawers (opening West)
  for (const [idx, [dz1, dz2]] of (
    [
      [34, 264],
      [274, 504],
      [514, 758],
    ] as const
  ).entries()) {
    const id = `cab1-drawer-${idx + 1}`;
    const dGroup = new THREE.Group();
    const basePos = p2w(4495, 599, dz1);
    dGroup.position.copy(basePos);
    const hits: THREE.Object3D[] = [];
    hits.push(addLocalBox(dGroup, 4495, 599, dz1, 4495, 274, 4515, 924, dz1, dz2, platformTrim, id));
    hits.push(addLocalBox(dGroup, 4495, 599, dz1, 4487, 520, 4495, 678, dz2 - 42, dz2 - 22, darkBronzeFrame, id));
    hits.push(addLocalBox(dGroup, 4495, 599, dz1, 4515, 280, 4965, 918, dz1, dz2 - 30, matteWhite, id));
    g.add(dGroup);
    interactiveFurniture.push({
      id,
      name: `Cabinet 1 Bottom Drawer ${idx + 1}`,
      hitMeshes: hits,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [{ group: dGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(-0.3, 0, 0) }],
    });
  }

  // Interactive 3: Shared Middle Half-Hidden Drawer with Yamaha P-125 (1326 × 295 × 166 mm, opens West)
  {
    const id = 'cab12-piano-drawer';
    const pGroup = new THREE.Group();
    const basePos = p2w(4495, 935, 788);
    pGroup.position.copy(basePos);
    const hits: THREE.Object3D[] = [];
    const addP = (x1: number, y1: number, x2: number, y2: number, z1: number, z2: number, mat: THREE.Material) => {
      hits.push(addLocalBox(pGroup, 4495, 935, 788, x1, y1, x2, y2, z1, z2, mat, id));
    };
    // Tray base + half-hidden west fascia (leaves Z: 878..975 openly revealed)
    addP(4495, 272, 4965, 1598, 788, 804, matteWhite);
    addP(4495, 272, 4515, 1598, 788, 878, platformTrim);
    addP(4489, 830, 4495, 1040, 860, 875, darkBronzeFrame);
    // Yamaha P-125 Digital Piano (1326 × 295 × 166 mm, keys facing West toward Living Room)
    addP(4715, 272, 4865, 1598, 804, 968, pianoBlack); // Main upper housing
    addP(4570, 272, 4715, 305, 804, 922, pianoBlack); // North cheek block
    addP(4570, 1565, 4715, 1598, 804, 922, pianoBlack); // South cheek block
    addP(4570, 305, 4715, 1565, 804, 855, pianoBlack); // Lower keybed rail
    addP(4712, 305, 4718, 1565, 905, 916, chrome); // Signature P-125 silver accent line
    addP(4755, 325, 4845, 625, 968, 972, darkGreyMetal); // North speaker grille
    addP(4755, 1245, 4845, 1545, 968, 972, darkGreyMetal); // South speaker grille
    addP(4745, 700, 4785, 860, 968, 973, lgSilver); // Control panel buttons
    addP(4572, 305, 4714, 1565, 855, 888, pianoKeys); // 88-key white keybed
    // Black sharp/flat keys in 2+3 octave pattern across 7 octaves
    const blackOffsets = [1, 2, 4, 5, 6];
    const semiW = 1260 / 52;
    for (let oct = 0; oct < 7; oct++) {
      for (const k of blackOffsets) {
        const ky = 328 + (oct * 7 + k) * semiW;
        if (ky + 12 <= 1560) {
          addP(4624, ky, 4712, ky + 12, 888, 904, pianoBlack);
        }
      }
    }
    g.add(pGroup);
    interactiveFurniture.push({
      id,
      name: 'Yamaha P-125 Piano Drawer',
      hitMeshes: hits,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [{ group: pGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(-0.34, 0, 0) }],
    });
  }

  // Interactive 4: Cabinet 2 Top Half-Hidden Keyboard & Mouse Drawer (opens East toward Bedroom 3)
  {
    const id = 'cab2-kb-drawer';
    const kGroup = new THREE.Group();
    const basePos = p2w(4995, 1269, 998);
    kGroup.position.copy(basePos);
    const hits: THREE.Object3D[] = [];
    const addK = (x1: number, y1: number, x2: number, y2: number, z1: number, z2: number, mat: THREE.Material) => {
      hits.push(addLocalBox(kGroup, 4995, 1269, 998, x1, y1, x2, y2, z1, z2, mat, id));
    };
    addK(4530, 944, 4995, 1594, 998, 1014, matteWhite); // Tray base
    addK(4975, 944, 4995, 1594, 998, 1052, ashWood); // Half-hidden east fascia
    addK(4995, 1185, 5002, 1355, 1030, 1044, darkBronzeFrame); // East pull
    addK(4670, 990, 4945, 1545, 1014, 1018, darkGreyMetal); // Desk mat
    addK(4795, 1020, 4925, 1360, 1018, 1036, lgSilver); // Keyboard chassis
    addK(4805, 1035, 4915, 1345, 1036, 1044, pianoKeys); // Keycaps
    addK(4820, 1410, 4920, 1475, 1018, 1048, pianoBlack); // Mouse
    g.add(kGroup);
    interactiveFurniture.push({
      id,
      name: 'Cabinet 2 Keyboard & Mouse Drawer',
      hitMeshes: hits,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [{ group: kGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(0.28, 0, 0) }],
    });
  }
  } // end Plan A Cab 1 & Cab 2 vs Plan C Zone W Tower

  // 3. BEDROOM 3 (Full-room +350mm elevated storage cabinet platform + 122×190 mattress directly on top)
  g.add(box(5000, 250, 6415, 2165, 2, 350, platformOak)); // Main elevated storage deck
  g.add(box(6415, 450, 6465, 2610, 2, 350, platformOak)); // Window recess platform
  g.add(box(6110, 2165, 6415, 2780, 2, 350, platformOak)); // SE alcove platform
  // West riser drawer face & warm toe-kick cove LED in visible Section 3 doorway
  g.add(box(4996, 1620, 5000, 2145, 32, 335, platformTrim));
  g.add(box(4995, 1640, 4998, 2125, 315, 330, darkBronzeFrame));
  g.add(box(4995, 1620, 5000, 2145, 10, 22, warmLed, false, false));
  // Double mattress (1220 × 1900 mm) & vertical-channel taupe headboard placed directly on the +350 mm elevated floor
  g.add(box(5195, 255, 6415, 2155, 351, 550, beddingLight));
  g.add(box(6415, 450, 6465, 2155, 351, 550, beddingLight)); // Flush extension into east window recess wall (X=6465)
  g.add(box(5195, 820, 6415, 2150, 551, 585, beddingAccent));
  g.add(box(6415, 820, 6465, 2150, 551, 585, beddingAccent)); // Flush duvet extension to east window wall (X=6465)
  g.add(box(5265, 315, 5745, 565, 551, 635, stoneWhite)); // Left pillow
  g.add(box(5865, 315, 6345, 565, 551, 635, stoneWhite)); // Right pillow
  g.add(box(5195, 255, 6415, 272, 351, 1220, oakSlatMat)); // Half-height warm honey-oak backing panel
  g.add(box(5215, 272, 6395, 305, 540, 1140, headboardTaupe)); // Vertical-channel taupe padded headboard
  g.add(box(5210, 260, 6400, 276, 1220, 1236, warmLed, false, false)); // Concealed warm linear LED
  // Split-Type Indoor Air Conditioner #2 — Bedroom 3 (top wall above headboard, facing South +Y)
  addSplitAC(5405, 252, 6205, 457, 2150, 2440, 'south');
  // Outdoor Multi-Split Condenser Unit on Upper A/C Hood (topmost window transom Z: 1880..2460)
  addOutdoorCondenser(6665, 480, 7035, 1110, 1880);

  // 4. BEDROOM 2 (Bed vertical ADJACENT TO RIGHT WINDOWS -> vertical arm of "L" · Dusty Blush-Pink Accent)
  // Raised storage platform single bed (910 × 1900 mm along right window)
  g.add(box(5545, 2865, 6455, 4765, 0, 380, platformOak));
  g.add(box(5542, 2865, 5548, 4765, 12, 24, warmLed, false, false)); // Under-bed warm linear LED
  g.add(box(5575, 2905, 6415, 4725, 380, 540, blushBedding));
  g.add(box(5575, 3530, 6415, 4725, 541, 575, beddingLight));
  g.add(box(5550, 2865, 6450, 2890, 540, 1180, oakSlatMat)); // Honey-oak backing panel
  g.add(box(5570, 2890, 6430, 2925, 550, 1120, blushPanel)); // Dusty blush-pink padded headboard
  g.add(box(5560, 2875, 6440, 2892, 1180, 1196, warmLed, false, false)); // Headboard linear warm LED
  // Detailed Interactive Full-Height 2-Door Wardrobe (500 × 610 × 2550 mm, west-facing)
  g.add(box(6012, 2245, 6030, 2855, 0, 2550, creamPanel)); // East back panel
  g.add(box(5550, 2245, 6012, 2262, 0, 2550, creamPanel)); // North cheek
  g.add(box(5550, 2838, 6012, 2855, 0, 2550, creamPanel)); // South cheek
  g.add(box(5550, 2262, 6012, 2838, 2532, 2550, creamPanel)); // Top cap
  g.add(box(5550, 2262, 6012, 2838, 2, 36, platformTrim)); // Base plinth
  // Interior shelving, rod, hanging garments & bottom drawers
  g.add(box(5555, 2262, 6012, 2838, 2110, 2128, matteWhite)); // Upper luggage shelf
  g.add(box(5770, 2262, 5790, 2838, 2010, 2030, chrome)); // Hanging rail
  for (const [gy, gmat] of [
    [2325, accentBlue],
    [2445, stoneWhite],
    [2565, accentRust],
    [2685, darkGreyMetal],
  ] as const) {
    g.add(box(5640, gy, 5920, gy + 58, 1320, 2010, gmat));
  }
  g.add(box(5555, 2262, 6012, 2838, 1020, 1038, matteWhite)); // Mid shelf
  g.add(box(5620, 2320, 5920, 2540, 1038, 1185, accentGold)); // Folded stack 1
  g.add(box(5620, 2580, 5920, 2780, 1038, 1160, accentGreen)); // Folded stack 2
  for (const [dz1, dz2] of [
    [40, 340],
    [352, 660],
  ] as const) {
    g.add(box(5560, 2268, 5995, 2832, dz1, dz2, matteWhite));
    g.add(box(5554, 2268, 5564, 2832, dz1, dz2, creamPanel));
    g.add(box(5548, 2495, 5554, 2605, dz2 - 42, dz2 - 24, darkBronzeFrame));
  }
  {
    const id = 'br2-wardrobe-doors';
    const hitMeshes: THREE.Object3D[] = [];
    const northDoor = new THREE.Group();
    const northBase = p2w(5540, 2248, 38);
    northDoor.position.copy(northBase);
    hitMeshes.push(addLocalBox(northDoor, 5540, 2248, 38, 5530, 2248, 5550, 2547, 38, 2544, matteWhite, id));
    hitMeshes.push(addLocalBox(northDoor, 5540, 2248, 38, 5527, 2274, 5530, 2521, 90, 2090, creamPanel, id));
    hitMeshes.push(addLocalBox(northDoor, 5540, 2248, 38, 5527, 2274, 5530, 2521, 2125, 2505, creamPanel, id));
    hitMeshes.push(addLocalBox(northDoor, 5540, 2248, 38, 5522, 2515, 5530, 2532, 960, 1360, platformTrim, id));
    g.add(northDoor);

    const southDoor = new THREE.Group();
    const southBase = p2w(5540, 2852, 38);
    southDoor.position.copy(southBase);
    hitMeshes.push(addLocalBox(southDoor, 5540, 2852, 38, 5530, 2553, 5550, 2852, 38, 2544, matteWhite, id));
    hitMeshes.push(addLocalBox(southDoor, 5540, 2852, 38, 5527, 2579, 5530, 2826, 90, 2090, creamPanel, id));
    hitMeshes.push(addLocalBox(southDoor, 5540, 2852, 38, 5527, 2579, 5530, 2826, 2125, 2505, creamPanel, id));
    hitMeshes.push(addLocalBox(southDoor, 5540, 2852, 38, 5522, 2568, 5530, 2585, 960, 1360, platformTrim, id));
    g.add(southDoor);

    interactiveFurniture.push({
      id,
      name: 'Bedroom 2 Wardrobe Doors',
      hitMeshes,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [
        { group: northDoor, kind: 'hinge', basePos: northBase, closedRotY: 0, openRotY: -Math.PI * 0.46 },
        { group: southDoor, kind: 'hinge', basePos: southBase, closedRotY: 0, openRotY: Math.PI * 0.46 },
      ],
    });
  }
  // Split-Type Indoor Air Conditioner #4 — Bedroom 2 (south wall, facing North -Y)
  addSplitAC(5590, 4568, 6390, 4773, 2150, 2440, 'north');
  // Outdoor Multi-Split Condenser Unit on Lower A/C Hood (topmost window transom Z: 1880..2460)
  addOutdoorCondenser(6665, 3870, 7035, 4500, 1880);

  // 5. BEDROOM 1 (Bunk / Loft Bed 1900 × 1060 mm against Bathroom wall + Left Desk & Right 50cm Wardrobe — Warm Honey-Oak Style)
  // Split-Type Indoor Air Conditioner #3 — Bedroom 1 (north wall/lintel, facing South +Y)
  addSplitAC(3680, 3027, 4480, 3232, 2150, 2440, 'south');
  // Warm honey-oak upper wall cladding along left wall & south wall
  g.add(box(3542, 3705, 3552, 4770, 1580, 2550, lilacWall, false, true));
  g.add(box(3553, 4760, 5495, 4770, 1580, 2550, lilacWall, false, true));
  // Upper Loft Sleeping Deck (1900 × 1060 mm horizontal along X, Z: 1480..1580)
  g.add(box(3545, 3705, 5495, 4765, 1480, 1580, platformOak));
  g.add(box(3555, 3715, 5485, 3732, 1465, 1480, warmLed, false, false)); // Under-loft warm linear LED
  g.add(box(3580, 3745, 5455, 4730, 1580, 1730, beddingLight));
  g.add(box(4130, 3745, 5455, 4730, 1731, 1760, beddingAccent));
  // Safety guardrail east of left-mounted ladder (X: 3955..5495)
  g.add(box(3955, 3705, 5495, 3745, 1580, 2000, oakSlatMat));
  // 5-slot slatted partition panel at right end (X: 5460..5495)
  for (let i = 0; i < 5; i++) {
    const sy = 3755 + i * 195;
    g.add(box(5460, sy, 5495, sy + 85, 1580, 2550, oakSlatMat));
  }
  // 5-Step Loft Ladder on LEFT side at X: 3555..3935, Y: 3625..3705
  g.add(box(3555, 3625, 3590, 3705, 0, 1620, oakSlatMat));
  g.add(box(3900, 3625, 3935, 3705, 0, 1620, oakSlatMat));
  for (let s = 1; s <= 5; s++) {
    const sz = s * 280;
    g.add(box(3590, 3625, 3900, 3705, sz, sz + 30, oakSlatMat));
  }
  // Under-loft LEFT Open-Leg Gaming Desk (600 × 1050 mm, NO cabinet under desk) + 2×24" Monitors (1 H + 1 V) + Under-Desk PC + Racing Gaming Chair
  g.add(box(3550, 3710, 4150, 4760, 710, 745, platformOak)); // Solid oak desktop
  // Minimal matte-black steel legs (40×40 mm) & slim top apron rails — fully open underneath
  for (const lx of [3565, 4095]) {
    for (const ly of [3725, 4705]) {
      g.add(box(lx, ly, lx + 40, ly + 40, 0, 710, matteBlack));
    }
  }
  g.add(box(3565, 3725, 3595, 4745, 675, 710, matteBlack)); // Rear apron rail
  g.add(box(3605, 3725, 4095, 3755, 675, 710, matteBlack)); // North apron rail
  g.add(box(3605, 4715, 4095, 4745, 675, 710, matteBlack)); // South apron rail

  // Dual-monitor arm clamp & 2×24" monitors facing East (+X): North Landscape + South Vertical/Portrait
  g.add(box(3590, 4240, 3625, 4280, 745, 1120, darkGreyMetal)); // Vertical desk clamp post
  g.add(box(3610, 4050, 3675, 4535, 1030, 1055, darkGreyMetal)); // Articulated horizontal arm bar
  // North 24" Landscape Monitor (540 W × 315 H mm)
  {
    const monL = new THREE.Group();
    monL.position.copy(p2w(3690, 4075, 1038));
    monL.rotation.y = -0.08;
    const bodyL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.315, 0.54), pianoBlack);
    bodyL.castShadow = true;
    const screenL = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.292, 0.518), laptopScreenMat);
    screenL.position.set(0.012, 0, 0);
    monL.add(bodyL, screenL);
    g.add(monL);
  }
  // South 24" Vertical / Portrait Monitor (315 W × 540 H mm — clears desk 745 & loft underside 1480)
  {
    const monV = new THREE.Group();
    monV.position.copy(p2w(3700, 4525, 1115));
    monV.rotation.y = 0.18;
    const bodyV = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.54, 0.315), pianoBlack);
    bodyV.castShadow = true;
    const screenV = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.518, 0.292), laptopScreenMat);
    screenV.position.set(0.012, 0, 0);
    monV.add(bodyV, screenV);
    g.add(monV);
  }

  // Extended desk mat, full-size RGB mechanical keyboard & ergonomic gaming mouse (realistic 1:1 scale on 600×1050 desk)
  g.add(box(3785, 3800, 4125, 4670, 745, 749, pianoBlack)); // 340 × 870 mm extended desk mat
  g.add(box(3856, 3886, 4024, 4339, 749, 753, rgbCyan, false, false)); // Keyboard RGB glow
  g.add(box(3860, 3890, 4020, 4335, 749, 770, darkGreyMetal)); // 160 × 445 mm full-size keyboard chassis
  g.add(box(3872, 3902, 4008, 4323, 770, 778, pianoKeys)); // Keycaps
  g.add(box(3885, 4415, 4015, 4490, 749, 788, pianoBlack)); // 130 × 75 mm full-size gaming mouse
  g.add(box(3938, 4432, 3956, 4474, 787, 791, rgbMagenta, false, false)); // Mouse RGB strip

  // Mid-Tower Gaming PC Under the Desk (X: 3590..4050, Y: 4485..4705, Z: 0..465)
  g.add(box(3605, 4500, 4035, 4690, 0, 16, darkGreyMetal)); // Case feet
  g.add(box(3590, 4485, 4050, 4705, 16, 40, pianoBlack)); // Bottom
  g.add(box(3590, 4485, 4050, 4705, 445, 465, pianoBlack)); // Top
  g.add(box(3590, 4485, 3612, 4705, 40, 445, pianoBlack)); // Rear wall
  g.add(box(3590, 4685, 4050, 4705, 40, 445, pianoBlack)); // South solid panel
  g.add(box(4042, 4485, 4050, 4705, 40, 445, darkGreyMetal)); // Front mesh panel
  for (const [fz, fmat] of [
    [115, rgbCyan],
    [235, rgbMagenta],
    [355, rgbCyan],
  ] as const) {
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.008, 20), fmat);
    fan.rotation.z = Math.PI / 2;
    fan.position.copy(p2w(4052, 4595, fz));
    g.add(fan);
  }
  g.add(box(3670, 4560, 3960, 4675, 175, 215, darkGreyMetal)); // Dual-fan GPU
  g.add(box(3680, 4554, 3950, 4560, 190, 202, rgbCyan, false, false)); // GPU RGB bar
  g.add(box(3665, 4565, 3785, 4675, 260, 385, lgSilver)); // CPU tower cooler
  g.add(box(3612, 4485, 4042, 4492, 40, 445, smokedGlass, false, false)); // Tempered glass side panel

  // Racing-Style Gaming Chair (centered at X = 4400, Y = 4235, facing WEST -X)
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const ax = 4400 + Math.cos(a) * 260;
    const ay = 4235 + Math.sin(a) * 260;
    g.add(tube(4400, 4235, 58, ax, ay, 42, 16, darkGreyMetal));
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.032, 14), bikeTire);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.copy(p2w(ax, ay, 22));
    g.add(wheel);
  }
  g.add(tube(4400, 4235, 55, 4400, 4235, 420, 22, chrome)); // Gas lift cylinder
  g.add(box(4195, 4050, 4555, 4420, 420, 485, pianoBlack)); // Bucket seat cushion
  g.add(box(4195, 4015, 4555, 4060, 445, 520, bikeAccent)); // Seat bolster N
  g.add(box(4195, 4410, 4555, 4455, 445, 520, bikeAccent)); // Seat bolster S
  for (const [ay1, ay2] of [
    [3985, 4035],
    [4435, 4485],
  ] as const) {
    g.add(box(4370, ay1 + 10, 4410, ay2 - 10, 485, 645, darkGreyMetal)); // Armrest stem
    g.add(box(4260, ay1, 4515, ay2, 645, 670, darkGreyMetal)); // Padded arm top
  }
  g.add(box(4525, 4055, 4600, 4415, 485, 1210, pianoBlack)); // High ergonomic backrest
  g.add(box(4520, 4015, 4595, 4060, 760, 1080, bikeAccent)); // Shoulder wing N
  g.add(box(4520, 4410, 4595, 4455, 760, 1080, bikeAccent)); // Shoulder wing S
  g.add(box(4475, 4095, 4525, 4375, 555, 665, bikeAccent)); // Lumbar pillow
  g.add(box(4480, 4125, 4525, 4345, 1055, 1145, bikeAccent)); // Headrest pillow

  // Detailed Interactive RIGHT Under-Loft Wardrobe (500 × 1050 × 1480 mm, west-facing)
  g.add(box(5477, 3710, 5495, 4760, 0, 1480, creamPanel)); // East back panel
  g.add(box(5015, 3710, 5477, 3728, 0, 1480, creamPanel)); // North cheek
  g.add(box(5015, 4742, 5477, 4760, 0, 1480, creamPanel)); // South cheek
  g.add(box(5015, 3728, 5477, 4742, 1462, 1480, creamPanel)); // Top cap
  g.add(box(5015, 3728, 5477, 4742, 2, 36, platformTrim)); // Base plinth
  g.add(box(5015, 3728, 5477, 4742, 492, 510, matteWhite)); // Divider above lower drawers
  // 2 lower exposed drawers (Z: 38..258 & 268..488)
  for (const [dz1, dz2] of [
    [38, 258],
    [268, 488],
  ] as const) {
    g.add(box(5015, 3732, 5468, 4738, dz1, dz2 - 14, matteWhite));
    g.add(box(4995, 3720, 5015, 4750, dz1, dz2, creamPanel));
    g.add(box(4987, 4155, 4995, 4315, dz2 - 42, dz2 - 22, darkBronzeFrame));
  }
  // Upper interior hanging bay (Z: 510..1462)
  g.add(box(5235, 3728, 5255, 4742, 1340, 1360, chrome)); // Hanging rail
  for (const [gy, gmat] of [
    [3800, accentBlue],
    [3940, stoneWhite],
    [4080, accentRust],
    [4235, darkGreyMetal],
    [4380, accentGreen],
    [4540, accentGold],
  ] as const) {
    g.add(box(5105, gy, 5385, gy + 58, 740, 1340, gmat));
  }
  g.add(box(5080, 3810, 5390, 4140, 510, 625, stoneWhite)); // Folded clothes stack
  g.add(box(5090, 4310, 5385, 4630, 510, 640, accentBlue)); // Folded stack 2
  // Bypass Sliding-Door Upper Wardrobe (Z: 510..1462) on top & bottom aluminum tracks
  g.add(box(4990, 3726, 5024, 4744, 510, 520, darkGreyMetal)); // Bottom dual sliding track
  g.add(box(4990, 3726, 5024, 4744, 1456, 1466, darkGreyMetal)); // Top dual sliding track
  {
    const idN = 'br1-wardrobe-door-n';
    const doorN = new THREE.Group();
    const baseN = p2w(5015, 3985, 990);
    doorN.position.copy(baseN);
    const hitsN: THREE.Object3D[] = [];
    hitsN.push(addLocalBox(doorN, 5015, 3985, 990, 5008, 3726, 5022, 4254, 520, 1456, matteWhite, idN));
    hitsN.push(addLocalBox(doorN, 5015, 3985, 990, 5005, 3758, 5008, 4222, 558, 1418, creamPanel, idN));
    hitsN.push(addLocalBox(doorN, 5015, 3985, 990, 5001, 3752, 5008, 3768, 860, 1180, platformTrim, idN));
    g.add(doorN);
    interactiveFurniture.push({
      id: idN,
      name: 'Bedroom 1 Wardrobe Sliding Door (North)',
      hitMeshes: hitsN,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [{ group: doorN, kind: 'slide', basePos: baseN, slideOffsetWorld: new THREE.Vector3(0, 0, 0.47) }],
    });

    const idS = 'br1-wardrobe-door-s';
    const doorS = new THREE.Group();
    const baseS = p2w(4997, 4480, 990);
    doorS.position.copy(baseS);
    const hitsS: THREE.Object3D[] = [];
    hitsS.push(addLocalBox(doorS, 4997, 4480, 990, 4990, 4216, 5004, 4744, 520, 1456, matteWhite, idS));
    hitsS.push(addLocalBox(doorS, 4997, 4480, 990, 4987, 4248, 4990, 4712, 558, 1418, creamPanel, idS));
    hitsS.push(addLocalBox(doorS, 4997, 4480, 990, 4983, 4696, 4990, 4712, 860, 1180, platformTrim, idS));
    g.add(doorS);
    interactiveFurniture.push({
      id: idS,
      name: 'Bedroom 1 Wardrobe Sliding Door (South)',
      hitMeshes: hitsS,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [{ group: doorS, kind: 'slide', basePos: baseS, slideOffsetWorld: new THREE.Vector3(0, 0, -0.47) }],
    });
  }
  // Ceiling LED ring fan
  const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 12, 32), coolLed);
  fanRing.rotation.x = Math.PI / 2;
  fanRing.position.copy(p2w(4420, 3850, 2510));
  g.add(fanRing);

  // 6. KITCHEN U-SHAPED COUNTER (Plan A: Walnut lower cabinets + pure white quartz + matte black cooktop & hood)
  // Base plinths & lower base cabinets (medium-dark walnut wood grain)
  g.add(box(235, 4700, 820, 5550, 2, 30, espressoCap)); // Left under-sink plinth
  g.add(box(235, 4700, 820, 5550, 30, 815, walnutWood)); // Left under-sink cabinet
  g.add(box(820, 4708, 826, 5115, 36, 810, walnutWood)); // Sink door N
  g.add(box(820, 5125, 826, 5542, 36, 810, walnutWood)); // Sink door S
  g.add(box(826, 5085, 832, 5100, 620, 765, matteBlack)); // Handle N
  g.add(box(826, 5140, 832, 5155, 620, 765, matteBlack)); // Handle S

  g.add(box(235, 5565, 1895, 6140, 2, 30, espressoCap)); // South base plinth
  g.add(box(235, 5560, 985, 6140, 30, 815, walnutWood)); // South-west cabinet
  g.add(box(1595, 5560, 1895, 6140, 30, 815, walnutWood)); // South-east cabinet
  g.add(box(1595, 5554, 1745, 5560, 36, 810, walnutWood)); // SE door fascia

  g.add(box(1755, 4090, 1895, 5550, 2, 30, espressoCap)); // Right 15cm plinth
  g.add(box(1755, 4090, 1895, 5550, 30, 815, walnutWood)); // Right 15cm spice/pantry cabinet
  g.add(box(1749, 4100, 1755, 4815, 36, 810, walnutWood)); // Slim door N
  g.add(box(1749, 4825, 1755, 5540, 36, 810, walnutWood)); // Slim door S
  g.add(box(1743, 4780, 1749, 4796, 620, 765, matteBlack));
  g.add(box(1743, 4844, 1749, 4860, 620, 765, matteBlack));

  // Continuous U-Shaped Stone Countertop (Z: 815..850) with recessed cutout for Sink at Location B
  g.add(box(230, 4090, 830, 4840, 815, 850, stoneWhite)); // Left arm north of sink
  g.add(box(230, 4840, 330, 5440, 815, 850, stoneWhite)); // Left arm west of sink
  g.add(box(730, 4840, 830, 5440, 815, 850, stoneWhite)); // Left arm east of sink
  g.add(box(230, 5440, 830, 5550, 815, 850, stoneWhite)); // Left arm south of sink
  g.add(box(230, 5550, 1895, 6145, 815, 850, stoneWhite)); // South arm full width
  g.add(box(1750, 4090, 1895, 5550, 815, 850, stoneWhite)); // Right 15 cm slim arm

  // Location A — Under-Counter Dishwasher (600 W × 570 D × 815 H mm, X: 235..805, Y: 4100..4700)
  g.add(box(235, 4100, 805, 4700, 10, 815, darkGreyMetal)); // Body
  g.add(box(805, 4105, 822, 4695, 36, 810, fridgeSilver)); // Brushed steel front fascia
  g.add(box(822, 4110, 828, 4690, 735, 805, darkGreyMetal)); // Control panel
  g.add(box(828, 4280, 834, 4520, 745, 765, chrome)); // Handle bar

  // Location B — Recessed Stainless Kitchen Sink + Gooseneck Faucet (X: 330..730, Y: 4840..5440)
  g.add(box(330, 4840, 730, 5440, 680, 698, lgSilver)); // Basin floor
  g.add(box(330, 4840, 730, 4856, 698, 852, lgSilver)); // North wall
  g.add(box(330, 5424, 730, 5440, 698, 852, lgSilver)); // South wall
  g.add(box(330, 4856, 346, 5424, 698, 852, lgSilver)); // West wall
  g.add(box(714, 4856, 730, 5424, 698, 852, lgSilver)); // East wall
  const sinkDrain = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 20), chrome);
  sinkDrain.position.copy(p2w(530, 5140, 700));
  g.add(sinkDrain);
  g.add(box(260, 5120, 300, 5160, 850, 1120, chrome)); // Faucet stem
  g.add(box(280, 5130, 430, 5150, 1090, 1115, chrome)); // Faucet spout

  // Location C — Centered Larger Dual Induction Cooktop (730 × 450 mm) + Built-In Oven Underneath (X_center = 1290)
  g.add(box(925, 5615, 1655, 6065, 850, 862, blackGlass)); // Ceramic glass cooktop
  for (const ix of [1115, 1465]) {
    const indRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.006, 8, 32), lgSilver);
    indRing.rotation.x = Math.PI / 2;
    indRing.position.copy(p2w(ix, 5835, 864));
    g.add(indRing);
  }
  g.add(box(1160, 5630, 1420, 5655, 862, 865, coolLed, false, false)); // Front touch slider
  // Built-in oven directly under cooktop (X: 990..1590, Y: 5560..6120, Z: 175..770)
  g.add(box(990, 5560, 1590, 6120, 175, 770, darkGreyMetal)); // Oven chassis
  g.add(box(1025, 5552, 1555, 5560, 225, 665, blackGlass)); // Oven glass door
  g.add(box(1060, 5535, 1520, 5552, 695, 712, chrome)); // Bar handle
  g.add(box(995, 5554, 1585, 5560, 715, 770, pianoBlack)); // Control strip
  g.add(box(995, 5555, 1585, 5560, 36, 170, creamPanel)); // Lower warming drawer

  // Open Wall Shelves & Sleek Matte-Black Range Hood (replacing top kitchen cabinets)
  g.add(box(890, 5760, 1690, 6145, 1520, 1590, matteBlack)); // Matte black range hood
  g.add(box(1165, 5940, 1415, 6145, 1590, 2550, matteBlack)); // Chimney duct
  for (const sz of [1540, 1920]) {
    // Left wall floating oak open shelf (X: 235..505, Y: 4120..5855)
    g.add(box(235, 4120, 505, 5855, sz, sz + 28, ashWood));
    for (const by of [4320, 4980, 5640]) {
      g.add(box(235, by, 445, by + 22, sz - 65, sz, matteBlack));
    }
    // South wall floating oak open shelf left of range hood (X: 235..875, Y: 5855..6140)
    g.add(box(235, 5855, 875, 6140, sz, sz + 28, ashWood));
    for (const bx of [410, 760]) {
      g.add(box(bx, 5920, bx + 22, 6140, sz - 65, sz, matteBlack));
    }
  }
  g.add(box(245, 4140, 268, 5835, 1528, 1540, warmLed, false, false)); // Under-shelf warm LED strip
  // Open shelf kitchenware props (plates, mugs, spice jars, canisters, cookbooks)
  for (const [py, zTop, h] of [
    [4380, 1568, 95],
    [4540, 1568, 65],
    [5150, 1948, 90],
  ] as const) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, h / 1000, 20), ceramicCream);
    stack.position.copy(p2w(370, py, zTop + h / 2));
    stack.castShadow = true;
    g.add(stack);
  }
  for (const [mx, my, mz, mat] of [
    [390, 4760, 1568, accentRust],
    [400, 4880, 1568, accentBlue],
    [380, 5000, 1568, ceramicCream],
    [370, 5420, 1568, ceramicCream],
    [380, 5580, 1568, darkGreyMetal],
    [520, 5980, 1568, accentGold],
    [680, 5980, 1568, ceramicCream],
    [370, 4440, 1948, ceramicCream],
    [380, 4640, 1948, accentGreen],
    [520, 5980, 1948, accentRust],
  ] as const) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.042, 0.115, 14), mat);
    cup.position.copy(p2w(mx, my, mz + 58));
    g.add(cup);
  }
  // Glass spice jars with oak lids on lower left shelf
  for (let i = 0; i < 4; i++) {
    const jy = 5200 + i * 95;
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.11, 12), clearGlass);
    jar.position.copy(p2w(435, jy, 1568 + 55));
    g.add(jar);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.02, 12), bissaOak);
    lid.position.copy(p2w(435, jy, 1568 + 118));
    g.add(lid);
  }
  // Cookbooks on upper south shelf
  g.add(box(640, 5900, 685, 6100, 1948, 2220, accentGreen));
  g.add(box(690, 5910, 732, 6100, 1948, 2195, accentGold));
  g.add(box(738, 5905, 780, 6100, 1948, 2210, accentBlue));

  // Wall-Mounted L-Shaped Corner Open Shelf (between sink Y<=5440 and cooktop X>=925, Z: 1135..1160 — zero countertop legs)
  g.add(box(235, 5465, 455, 6135, 1135, 1160, ashWood)); // West arm oak shelf
  g.add(box(455, 5915, 900, 6135, 1135, 1160, ashWood)); // South arm oak shelf
  // Matte-black wall-mounted L-brackets anchored to west & south kitchen walls (matching upper shelves)
  for (const by of [5555, 5935]) {
    g.add(box(235, by, 247, by + 20, 1060, 1135, matteBlack)); // West wall flange
    g.add(box(235, by, 425, by + 20, 1117, 1135, matteBlack)); // Horizontal support arm
  }
  for (const bx of [515, 815]) {
    g.add(box(bx, 6123, bx + 20, 6135, 1060, 1135, matteBlack)); // South wall flange
    g.add(box(bx, 5945, bx + 20, 6135, 1117, 1135, matteBlack)); // Horizontal support arm
  }
  // Subtle concealed warm under-shelf LED strip along back corner
  g.add(box(245, 5480, 265, 6120, 1125, 1135, warmLed, false, false));
  g.add(box(265, 6105, 885, 6125, 1125, 1135, warmLed, false, false));
  // Small countertop canisters & oil bottles on L-shelf (Z: 1160+)
  const oilBottle1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.165, 14), accentGold);
  oilBottle1.position.copy(p2w(345, 5630, 1242));
  g.add(oilBottle1);
  const oilBottle2 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.145, 14), accentGreen);
  oilBottle2.position.copy(p2w(345, 5740, 1232));
  g.add(oilBottle2);
  const saltJar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.04, 0.095, 14), ceramicCream);
  saltJar.position.copy(p2w(600, 6025, 1208));
  g.add(saltJar);
  const spiceTin = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.085, 14), accentRust);
  spiceTin.position.copy(p2w(735, 6025, 1202));
  g.add(spiceTin);

  // 7. BATHROOM REMODEL (Plan A: Marked tall cabinet removed; 60×45 Washer + Water Pipes + Platform Behind Door + Top Sink + Under-Platform Cab)

  // Water supply & drain pipes in reserved 75 mm space behind washer (Y: 2775..2850)
  g.add(tube(3070, 2810, 0, 3070, 2810, 780, 18, darkGreyMetal)); // Drain standpipe
  g.add(tube(3210, 2810, 0, 3210, 2810, 780, 12, chrome)); // Supply pipe
  g.add(box(3000, 2782, 3280, 2835, 480, 620, darkGreyMetal)); // Wall valve / hose box

  // Washing Machine (600 W × 450 D × 850 H mm, X: 2845..3445, Y: 2850..3300, facing South +Y)
  g.add(box(2855, 2860, 3435, 3290, 0, 10, darkGreyMetal)); // Feet
  g.add(box(2845, 2850, 3445, 3295, 10, 850, stoneWhite)); // Chassis
  g.add(box(2845, 3295, 3445, 3302, 725, 845, darkGreyMetal)); // Upper control fascia
  g.add(box(2865, 3302, 3045, 3306, 745, 825, matteWhite)); // Detergent drawer
  const washerDial = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 20), chrome);
  washerDial.rotation.x = Math.PI / 2;
  washerDial.position.copy(p2w(3145, 3305, 785));
  g.add(washerDial);
  const drumRing = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.018, 32), chrome);
  drumRing.rotation.x = Math.PI / 2;
  drumRing.position.copy(p2w(3145, 3304, 415));
  g.add(drumRing);
  const drumGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.02, 28), blackGlass);
  drumGlass.rotation.x = Math.PI / 2;
  drumGlass.position.copy(p2w(3145, 3307, 415));
  g.add(drumGlass);

  // Continuous Espresso Wood Platform on top of washer extending all the way behind 65 cm door (Z: 855..895)
  g.add(box(2650, 2777, 3452, 3315, 855, 895, espressoCap)); // Deep right span over washer & deep cab
  g.add(box(1993, 2777, 2650, 3002, 855, 895, espressoCap)); // Slim left span behind open 65 cm door
  g.add(box(1993, 2777, 3452, 2795, 895, 945, espressoCap)); // North backsplash curb

  // Crisp White Rectangular Countertop Vessel Sink Basin + Matte Black Mixer Faucet above washer
  g.add(box(2895, 2875, 3395, 3245, 895, 920, ceramicCream)); // Basin floor
  g.add(box(2895, 2875, 3395, 2905, 920, 1020, ceramicCream)); // North rim
  g.add(box(2895, 3215, 3395, 3245, 920, 1020, ceramicCream)); // South rim
  g.add(box(2895, 2905, 2925, 3215, 920, 1020, ceramicCream)); // West rim
  g.add(box(3365, 2905, 3395, 3215, 920, 1020, ceramicCream)); // East rim
  g.add(box(3130, 2815, 3160, 2845, 895, 1115, matteBlack)); // Matte black faucet stem
  g.add(box(3134, 2835, 3156, 2945, 1085, 1105, matteBlack)); // Matte black faucet spout

  // North-Wall LED Mirror Cabinet with Integrated Warm Oak Open Shelf Niche
  g.add(box(2630, 2782, 3450, 2895, 1220, 1980, platformTrim));
  g.add(box(2635, 2895, 3255, 2902, 1225, 1975, chrome)); // Main mirror leaf
  g.add(box(3258, 2790, 3442, 2895, 1228, 1972, oakSlatMat)); // Open warm oak shelf niche
  g.add(box(3264, 2795, 3438, 2890, 1590, 1608, platformTrim)); // Niche mid shelf
  g.add(box(2636, 2902, 2654, 2908, 1235, 1965, warmLed, false, false)); // Left 3000K LED strip
  g.add(box(3426, 2902, 3444, 2908, 1235, 1965, warmLed, false, false)); // Right 3000K LED strip

  // Under-Platform Walnut Storage Cabinet (using all empty space under platform)
  g.add(box(1993, 2782, 2840, 2990, 2, 30, espressoCap)); // Base plinth (rear slim)
  g.add(box(2650, 2990, 2840, 3295, 2, 30, espressoCap)); // Base plinth (deep side)
  g.add(box(2650, 2782, 2840, 3300, 30, 855, walnutWood)); // Deep cabinet beside washer
  g.add(box(2654, 3300, 2836, 3306, 36, 850, walnutWood)); // Deep cab south fascia
  g.add(box(2670, 3306, 2686, 3312, 620, 770, matteBlack)); // Handle
  g.add(box(1993, 2782, 2650, 2992, 30, 855, walnutWood)); // Slim cabinet behind 65 cm door
  g.add(box(1998, 2992, 2318, 2998, 36, 850, walnutWood)); // Slim door L
  g.add(box(2324, 2992, 2646, 2998, 36, 850, walnutWood)); // Slim door R
  g.add(box(2290, 2998, 2304, 3004, 620, 760, matteBlack)); // Pull L
  g.add(box(2338, 2998, 2352, 3004, 620, 760, matteBlack)); // Pull R

  return g;
}
