import * as THREE from 'three';
import type { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { FLAT_METADATA } from '../data/flat15';
import type { PlanId } from '../data/plans';
import type { InteractiveFurnitureHandle } from './buildFlatScene';
import { createPlanarMirror } from './planarMirror';
import { applyMeterBoxUVs, applyPbrMaps, createTravertineSlabTexture } from './textures';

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
  const w = Math.abs(x2 - x1) / 1000;
  const h = Math.abs(z2 - z1) / 1000;
  const d = Math.abs(y2 - y1) / 1000;
  const geom = applyMeterBoxUVs(new THREE.BoxGeometry(w, h, d), w, h, d);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.copy(p2w((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2));
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function roundedBox(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  z1: number,
  z2: number,
  mat: THREE.Material,
  radii: { nw?: number; ne?: number; se?: number; sw?: number },
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const xMin = (Math.min(x1, x2) - CX) / 1000;
  const xMax = (Math.max(x1, x2) - CX) / 1000;
  const yMin = -(Math.max(y1, y2) - CY) / 1000; // South (+Y in plan)
  const yMax = -(Math.min(y1, y2) - CY) / 1000; // North (-Y in plan)
  const rNW = (radii.nw ?? 0) / 1000;
  const rNE = (radii.ne ?? 0) / 1000;
  const rSE = (radii.se ?? 0) / 1000;
  const rSW = (radii.sw ?? 0) / 1000;

  const shape = new THREE.Shape();
  shape.moveTo(xMin + rSW, yMin);
  shape.lineTo(xMax - rSE, yMin);
  if (rSE > 0) shape.absarc(xMax - rSE, yMin + rSE, rSE, -Math.PI / 2, 0, false);
  shape.lineTo(xMax, yMax - rNE);
  if (rNE > 0) shape.absarc(xMax - rNE, yMax - rNE, rNE, 0, Math.PI / 2, false);
  shape.lineTo(xMin + rNW, yMax);
  if (rNW > 0) shape.absarc(xMin + rNW, yMax - rNW, rNW, Math.PI / 2, Math.PI, false);
  shape.lineTo(xMin, yMin + rSW);
  if (rSW > 0) shape.absarc(xMin + rSW, yMin + rSW, rSW, Math.PI, Math.PI * 1.5, false);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.abs(z2 - z1) / 1000,
    bevelEnabled: false,
    curveSegments: 24,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = Math.min(z1, z2) / 1000;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function curvedArcStrip(
  cxMm: number,
  cyMm: number,
  rInMm: number,
  rOutMm: number,
  startRad: number,
  endRad: number,
  z1: number,
  z2: number,
  mat: THREE.Material,
  curveSegments = 20,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const cx = (cxMm - CX) / 1000;
  const cy = -(cyMm - CY) / 1000;
  const rIn = rInMm / 1000;
  const rOut = rOutMm / 1000;

  const shape = new THREE.Shape();
  shape.absarc(cx, cy, rOut, startRad, endRad, false);
  shape.absarc(cx, cy, rIn, endRad, startRad, true);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.abs(z2 - z1) / 1000,
    bevelEnabled: false,
    curveSegments,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = Math.min(z1, z2) / 1000;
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
  interactiveFurniture: InteractiveFurnitureHandle[] = [],
  isDisposed?: () => boolean,
  planarMirrors: Reflector[] = []
): THREE.Group {
  const g = new THREE.Group();

  const applyHoneyOak = (mat: THREE.MeshStandardMaterial) => {
    applyPbrMaps(mat, 'honey_oak', {
      albedo: true,
      normal: true,
      roughness: true,
      normalScale: 0.35,
      roughnessValue: 0.92,
      envMapIntensity: 0.7,
      isDisposed,
    });
  };
  const applyWalnut = (mat: THREE.MeshStandardMaterial, colorOnLoad: string) => {
    applyPbrMaps(mat, 'walnut_wood', {
      albedo: true,
      normal: true,
      roughness: true,
      normalScale: 0.35,
      roughnessValue: 0.88,
      colorOnLoad,
      envMapIntensity: 0.75,
      isDisposed,
    });
  };
  const applySofaFabric = (mat: THREE.MeshPhysicalMaterial) => {
    applyPbrMaps(mat, 'sofa_fabric', {
      albedo: true,
      normal: true,
      roughness: true,
      normalScale: 0.5,
      roughnessValue: 1.0,
      envMapIntensity: 0.5,
      isDisposed,
    });
  };
  const applyLinen = (mat: THREE.MeshPhysicalMaterial) => {
    applyPbrMaps(mat, 'linen_cloth', {
      albedo: true,
      normal: true,
      roughness: true,
      normalScale: 0.42,
      roughnessValue: 1.0,
      envMapIntensity: 0.45,
      isDisposed,
    });
  };

  const matteWhite = new THREE.MeshStandardMaterial({ name: 'mat_matte_white', color: '#f1ede5', roughness: 0.48, metalness: 0.02, envMapIntensity: 0.6 });
  const creamPanel = new THREE.MeshStandardMaterial({ name: 'mat_cream_panel', color: '#eae4d8', roughness: 0.52, metalness: 0.02, envMapIntensity: 0.6 });
  const greigeMat = new THREE.MeshStandardMaterial({ name: 'mat_greige_panel', color: '#cfc4b6', roughness: 0.55, metalness: 0.03, envMapIntensity: 0.6 });
  const taupeFabric = new THREE.MeshPhysicalMaterial({ name: 'mat_taupe_fabric', color: '#c4b6a6', roughness: 0.88, metalness: 0.0, sheen: 0.55, sheenRoughness: 0.65, envMapIntensity: 0.5 });
  applySofaFabric(taupeFabric);
  const beddingLight = new THREE.MeshPhysicalMaterial({ name: 'mat_linen_bedding', color: '#f3ede3', roughness: 0.86, metalness: 0.0, sheen: 0.5, sheenRoughness: 0.7, envMapIntensity: 0.45 });
  applyLinen(beddingLight);
  const beddingAccent = new THREE.MeshPhysicalMaterial({ name: 'mat_linen_accent', color: '#d6cbbd', roughness: 0.84, metalness: 0.0, sheen: 0.5, sheenRoughness: 0.7, envMapIntensity: 0.45 });
  applyLinen(beddingAccent);
  const lilacWall = new THREE.MeshStandardMaterial({ name: 'mat_honey_oak', color: '#c49268', roughness: 0.58, envMapIntensity: 0.7 }); // Warm honey-oak accent wall panel
  applyHoneyOak(lilacWall);
  const oakSlatMat = new THREE.MeshStandardMaterial({ name: 'mat_honey_oak_slat', color: '#c49268', roughness: 0.55, envMapIntensity: 0.7 });
  applyHoneyOak(oakSlatMat);
  const darkBronzeFrame = new THREE.MeshStandardMaterial({ name: 'mat_dark_metal', color: '#1e1e1e', roughness: 0.3, metalness: 0.75, envMapIntensity: 1.05 });
  const darkGreyMetal = new THREE.MeshStandardMaterial({ name: 'mat_dark_metal', color: '#334155', roughness: 0.28, metalness: 0.78, envMapIntensity: 1.05 });
  const blackGlass = new THREE.MeshPhysicalMaterial({ name: 'mat_black_glass', color: '#0f172a', roughness: 0.1, metalness: 0.35, clearcoat: 0.85, clearcoatRoughness: 0.08, envMapIntensity: 1.25 });
  const smokedGlass = new THREE.MeshPhysicalMaterial({
    name: 'mat_smoked_glass',
    color: '#262423',
    transparent: true,
    opacity: 0.65,
    roughness: 0.14,
    metalness: 0.12,
    ior: 1.5,
    reflectivity: 0.9,
    clearcoat: 0.55,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide,
  });
  const clearGlass = new THREE.MeshPhysicalMaterial({
    name: 'mat_clear_glass',
    color: '#eef4f8',
    transparent: true,
    opacity: 0.28,
    roughness: 0.06,
    metalness: 0.08,
    ior: 1.5,
    reflectivity: 0.9,
    clearcoat: 0.55,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide,
  });
  const warmLed = new THREE.MeshStandardMaterial({
    name: 'mat_warm_led',
    color: '#fff7ed',
    emissive: '#ffb85c',
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  const coolLed = new THREE.MeshStandardMaterial({
    name: 'mat_cool_led',
    color: '#fffdf8',
    emissive: '#ffe9c7',
    emissiveIntensity: 1.05,
    roughness: 0.22,
  });
  const stoneWhite = new THREE.MeshStandardMaterial({ name: 'mat_stone_white', color: '#f6f5f0', roughness: 0.28, metalness: 0.04, envMapIntensity: 0.85 });
  const chrome = new THREE.MeshStandardMaterial({ name: 'mat_chrome', color: '#d4d8dc', roughness: 0.16, metalness: 0.92, envMapIntensity: 1.25 });
  const ashWood = new THREE.MeshStandardMaterial({ name: 'mat_honey_oak_table', color: '#c99d6e', roughness: 0.5, metalness: 0.02, envMapIntensity: 0.7 });
  applyHoneyOak(ashWood);
  const bikeCarbon = new THREE.MeshStandardMaterial({ name: 'mat_dogma_matte', color: '#1e293b', roughness: 0.3, metalness: 0.4, envMapIntensity: 0.9 });
  const bikeTire = new THREE.MeshStandardMaterial({ name: 'mat_bike_tire', color: '#111827', roughness: 0.85 });
  const bikeAccent = new THREE.MeshStandardMaterial({ name: 'mat_accent_red', color: '#dc2626', roughness: 0.35, metalness: 0.3 });
  const lgSilver = new THREE.MeshStandardMaterial({ name: 'mat_brushed_metal', color: '#64748b', roughness: 0.26, metalness: 0.85, envMapIntensity: 1.1 });
  const oledScreen = new THREE.MeshPhysicalMaterial({ name: 'mat_oled_screen', color: '#05070b', roughness: 0.06, metalness: 0.22, clearcoat: 0.85, clearcoatRoughness: 0.06, envMapIntensity: 1.25 });
  const platformOak = new THREE.MeshStandardMaterial({ name: 'mat_honey_oak_platform', color: '#c29064', roughness: 0.54, metalness: 0.03, envMapIntensity: 0.7 });
  applyHoneyOak(platformOak);
  const platformTrim = new THREE.MeshStandardMaterial({ name: 'mat_honey_oak_trim', color: '#a97b55', roughness: 0.56, metalness: 0.03, envMapIntensity: 0.7 });
  applyHoneyOak(platformTrim);
  const pianoBlack = new THREE.MeshPhysicalMaterial({ name: 'mat_piano_black', color: '#14161b', roughness: 0.14, metalness: 0.2, clearcoat: 0.85, clearcoatRoughness: 0.08, envMapIntensity: 1.25 });
  const pianoKeys = new THREE.MeshStandardMaterial({ name: 'mat_piano_keys', color: '#f8fafc', roughness: 0.2, metalness: 0.04 });
  const laptopScreenMat = new THREE.MeshStandardMaterial({
    name: 'mat_laptop_screen',
    color: '#0f172a',
    emissive: '#38bdf8',
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });
  const accentRust = new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.72 });
  const accentBlue = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.72 });
  const accentGreen = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.72 });
  const accentGold = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.72 });
  const naggenBeige = new THREE.MeshPhysicalMaterial({ name: 'mat_taupe_fabric', color: '#c4b6a6', roughness: 0.88, metalness: 0.0, sheen: 0.55, sheenRoughness: 0.65, envMapIntensity: 0.5 });
  applySofaFabric(naggenBeige);
  const pineFrame = new THREE.MeshStandardMaterial({ name: 'mat_honey_oak_frame', color: '#c99d6e', roughness: 0.52, metalness: 0.02, envMapIntensity: 0.7 });
  applyHoneyOak(pineFrame);
  const switchBlue = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.1 });
  const switchCoral = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.35, metalness: 0.1 });
  const soundbarCloth = new THREE.MeshPhysicalMaterial({ name: 'mat_soundbar_cloth', color: '#1e242b', roughness: 0.82, metalness: 0.04, sheen: 0.55, sheenRoughness: 0.65, envMapIntensity: 0.5 });
  applySofaFabric(soundbarCloth);
  const purifierOled = new THREE.MeshStandardMaterial({
    name: 'mat_oled_screen',
    color: '#090d14',
    emissive: '#22c55e',
    emissiveIntensity: 0.55,
    roughness: 0.15,
  });
  const bissaOak = new THREE.MeshStandardMaterial({ name: 'mat_cream_panel', color: '#f1ede5', roughness: 0.5, metalness: 0.02, envMapIntensity: 0.6 });
  const fridgeSilver = new THREE.MeshStandardMaterial({ name: 'mat_white_appliance', color: '#f2f2f0', roughness: 0.28, metalness: 0.12, envMapIntensity: 0.85 });
  const shoeLeather = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.7 });
  const shoeWhite = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65 });
  const rgbCyan = new THREE.MeshStandardMaterial({
    name: 'mat_rgb_cyan',
    color: '#0ea5e9',
    emissive: '#38bdf8',
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const rgbMagenta = new THREE.MeshStandardMaterial({
    name: 'mat_rgb_magenta',
    color: '#a855f7',
    emissive: '#c084fc',
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const ceramicCream = new THREE.MeshStandardMaterial({ name: 'mat_porcelain', color: '#fafaf9', roughness: 0.25, metalness: 0.05, envMapIntensity: 0.85 });
  const plantGreen = new THREE.MeshStandardMaterial({ name: 'mat_plant_green', color: '#166534', roughness: 0.78 });
  const dogmaMatteBlack = new THREE.MeshStandardMaterial({ name: 'mat_dogma_matte', color: '#111317', roughness: 0.64, metalness: 0.16 });
  const dogmaGlossBlack = new THREE.MeshPhysicalMaterial({ name: 'mat_dogma_gloss', color: '#07090c', roughness: 0.1, metalness: 0.35, clearcoat: 0.85, clearcoatRoughness: 0.08, envMapIntensity: 1.25 });
  const walnutWood = new THREE.MeshStandardMaterial({ name: 'mat_walnut_wood', color: '#6f4e35', roughness: 0.56, metalness: 0.03, envMapIntensity: 0.75 });
  applyWalnut(walnutWood, '#926d52');
  const espressoCap = new THREE.MeshStandardMaterial({ name: 'mat_espresso_wood', color: '#5a3e2a', roughness: 0.42, metalness: 0.05, envMapIntensity: 0.75 });
  applyWalnut(espressoCap, '#7d5a40');
  const blushPanel = new THREE.MeshPhysicalMaterial({ name: 'mat_blush_fabric', color: '#d6b1b3', roughness: 0.86, metalness: 0.0, sheen: 0.55, sheenRoughness: 0.65, envMapIntensity: 0.5 });
  applySofaFabric(blushPanel);
  const blushBedding = new THREE.MeshPhysicalMaterial({ name: 'mat_blush_bedding', color: '#e5c2be', roughness: 0.85, metalness: 0.0, sheen: 0.5, sheenRoughness: 0.7, envMapIntensity: 0.45 });
  applyLinen(blushBedding);
  const headboardTaupe = new THREE.MeshPhysicalMaterial({ name: 'mat_headboard_taupe', color: '#8d837b', roughness: 0.88, metalness: 0.0, sheen: 0.55, sheenRoughness: 0.65, envMapIntensity: 0.5 });
  applySofaFabric(headboardTaupe);
  const flutedDarkGlass = new THREE.MeshPhysicalMaterial({
    name: 'mat_fluted_dark_glass',
    color: '#262423',
    transparent: true,
    opacity: 0.72,
    roughness: 0.16,
    metalness: 0.2,
    ior: 1.5,
    reflectivity: 0.9,
    clearcoat: 0.55,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide,
  });
  const flutedBronzeGlass = new THREE.MeshPhysicalMaterial({
    name: 'mat_fluted_bronze_glass',
    color: '#7b5d47',
    transparent: true,
    opacity: 0.42,
    roughness: 0.14,
    metalness: 0.12,
    ior: 1.5,
    reflectivity: 0.9,
    clearcoat: 0.55,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide,
  });
  const whiteAppliance = new THREE.MeshStandardMaterial({ name: 'mat_white_appliance', color: '#f2f2f0', roughness: 0.28, metalness: 0.12, envMapIntensity: 0.85 });
  const matteBlack = new THREE.MeshStandardMaterial({ name: 'mat_matte_black', color: '#1b1b1b', roughness: 0.34, metalness: 0.72, envMapIntensity: 1.05 });
  const acCoolDot = new THREE.MeshStandardMaterial({
    name: 'mat_rgb_cyan',
    color: '#bae6fd',
    emissive: '#38bdf8',
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const curtainLinen = new THREE.MeshPhysicalMaterial({
    name: 'mat_curtain_linen',
    color: '#ede6da',
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.5,
    sheenRoughness: 0.7,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
  });
  applyLinen(curtainLinen);
  const curtainPleat = new THREE.MeshPhysicalMaterial({
    name: 'mat_curtain_pleat',
    color: '#d8cec0',
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.5,
    sheenRoughness: 0.7,
    envMapIntensity: 0.45,
    side: THREE.DoubleSide,
  });
  applyLinen(curtainPleat);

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
    acCoolDot,
    curtainLinen,
    curtainPleat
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
    g.add(box(6440, 3910, 6680, 4490, 1880, 2260, whiteAppliance));

    // 5. BEDROOM 1 (Rotated 90° Vertical Bunk / Loft: 760 × 1980 mm Against Bath Wall — Warm Honey-Oak Panel)
    g.add(box(3542, 2770, 3552, 4770, 1580, 2550, lilacWall, false, true));
    g.add(box(3553, 4760, 4380, 4770, 1580, 2550, lilacWall, false, true));
    g.add(box(4850, 4760, 4960, 4770, 1580, 2550, lilacWall, false, true));
    g.add(box(4380, 4760, 4850, 4770, 2350, 2550, lilacWall, false, true));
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

  // 1. FOYER (Plan A & Plan C): Handleless Matte-Cream & Dark-Walnut Coffee-Bar Sideboard + Connected Top Cabinets (Y: 255..2420)
  if (isPlanC) {
    // 1a-lower (Plan C): Hollow bottom cabinets H750 (2 interactive tall doors) + 2 interactive pull-out drawers H200 (counter top Z=950)
    g.add(box(270, 255, 740, 1310, 2, 36, espressoCap)); // Base plinth
    // Hollow bottom cabinet carcass (Z: 36..750)
    g.add(box(255, 255, 272, 1310, 36, 750, matteWhite)); // Back panel
    g.add(box(272, 255, 735, 272, 36, 750, matteWhite)); // North side cheek
    g.add(box(272, 1293, 735, 1310, 36, 750, matteWhite)); // South side cheek
    g.add(box(272, 775, 735, 791, 36, 750, matteWhite)); // Center vertical divider
    g.add(box(272, 272, 735, 1293, 36, 54, matteWhite)); // Bottom deck
    g.add(box(272, 272, 735, 1293, 734, 750, matteWhite)); // Top divider under drawer cavity
    g.add(box(272, 272, 720, 775, 385, 401, matteWhite)); // North interior mid shelf
    g.add(box(272, 791, 720, 1293, 385, 401, matteWhite)); // South interior mid shelf
    // Interior storage boxes & tableware visible when tall doors open
    g.add(box(330, 315, 650, 560, 54, 240, accentGold));
    g.add(box(330, 580, 650, 745, 54, 210, creamPanel));
    g.add(box(330, 835, 650, 1080, 54, 260, taupeFabric));
    g.add(box(340, 1105, 650, 1265, 54, 225, matteWhite));
    g.add(box(350, 330, 640, 580, 401, 560, creamPanel));
    const lowerPlateStack = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.11, 20), ceramicCream);
    lowerPlateStack.position.copy(p2w(490, 960, 456));
    g.add(lowerPlateStack);
    g.add(box(360, 1090, 640, 1255, 401, 575, accentBlue));

    // Interactive Bottom Tall Double Doors (Z: 40..734, swinging outward East +X)
    {
      const id = 'display-bottom-doors';
      const hitMeshes: THREE.Object3D[] = [];
      const northDoor = new THREE.Group();
      const northBase = p2w(745, 266, 40);
      northDoor.position.copy(northBase);
      hitMeshes.push(addLocalBox(northDoor, 745, 266, 40, 735, 262, 755, 777, 40, 734, creamPanel, id));
      g.add(northDoor);

      const southDoor = new THREE.Group();
      const southBase = p2w(745, 1300, 40);
      southDoor.position.copy(southBase);
      hitMeshes.push(addLocalBox(southDoor, 745, 1300, 40, 735, 789, 755, 1304, 40, 734, creamPanel, id));
      g.add(southDoor);

      interactiveFurniture.push({
        id,
        name: '飾櫃底部對開高門',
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

    // Hollow drawer cavity (Z: 750..922)
    g.add(box(255, 255, 272, 1310, 750, 922, matteWhite)); // Back panel
    g.add(box(272, 255, 735, 272, 750, 922, matteWhite)); // North cheek
    g.add(box(272, 1293, 735, 1310, 750, 922, matteWhite)); // South cheek
    g.add(box(272, 775, 735, 791, 750, 922, matteWhite)); // Center divider
    g.add(box(736, 777, 744, 789, 40, 922, matteBlack)); // Center vertical shadow gap

    // 2 Independently Interactive Pull-Out Drawers (sliding outward East +X by 320 mm)
    for (const [id, name, dy1, dy2, boxY1, boxY2] of [
      ['display-drawer-north', '飾櫃上層抽屜（右）', 262, 777, 280, 765],
      ['display-drawer-south', '飾櫃上層抽屜（左）', 789, 1304, 800, 1285],
    ] as const) {
      const dGroup = new THREE.Group();
      const basePos = p2w(745, (dy1 + dy2) / 2, 832);
      dGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      const addD = (x1: number, y1: number, x2: number, y2: number, z1: number, z2: number, mat: THREE.Material) => {
        hits.push(addLocalBox(dGroup, 745, (dy1 + dy2) / 2, 832, x1, y1, x2, y2, z1, z2, mat, id));
      };
      addD(735, dy1, 755, dy2, 756, 908, creamPanel); // Front fascia
      addD(295, boxY1, 735, boxY2, 762, 776, matteWhite); // Drawer bottom
      addD(295, boxY1, 735, boxY1 + 14, 776, 888, matteWhite); // Side N
      addD(295, boxY2 - 14, 735, boxY2, 776, 888, matteWhite); // Side S
      addD(295, boxY1, 309, boxY2, 776, 888, matteWhite); // Back
      addD(510, boxY1 + 14, 522, boxY2 - 14, 776, 855, platformOak); // Organizer divider
      addD(309, (boxY1 + boxY2) / 2 - 6, 735, (boxY1 + boxY2) / 2 + 6, 776, 855, platformOak); // Cross divider
      g.add(dGroup);
      interactiveFurniture.push({
        id,
        name,
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: dGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(0.32, 0, 0) }],
      });
    }

    g.add(box(255, 255, 762, 1310, 922, 950, walnutWood)); // Walnut countertop (top at exact Z=950)

    // 1a-mid (Plan C): Open coffee-bar niche (H550, Z: 950..1500), cheeks aligned to D440 bands above (X: 255..695)
    g.add(box(255, 255, 285, 1310, 950, 1500, walnutWood)); // Back panel
    g.add(box(255, 255, 695, 278, 950, 1500, walnutWood)); // North walnut side cheek (D440)
    g.add(box(255, 1288, 695, 1310, 950, 1500, walnutWood)); // South walnut side cheek (D440)
    g.add(box(315, 280, 342, 1286, 1488, 1500, warmLed, false, false)); // Concealed warm LED under lift band

    // Centered matte-black horizontal track power rail (centered at Y=782 -> Y: 562..1002, Z: 1200..1255)
    g.add(box(285, 562, 312, 1002, 1200, 1255, matteBlack));
    for (const py of [642, 782, 922]) {
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 16), darkGreyMetal);
      sock.rotation.z = Math.PI / 2;
      sock.position.copy(p2w(316, py, 1228));
      g.add(sock);
    }

    // Left (Y=1145, X=490): Sculptural Japandi Akari Lantern Table Lamp
    const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.065, 24), espressoCap);
    lanternBase.position.copy(p2w(490, 1145, 982));
    lanternBase.castShadow = true;
    g.add(lanternBase);
    const lanternCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.032, 0.014, 20), accentGold);
    lanternCollar.position.copy(p2w(490, 1145, 1022));
    g.add(lanternCollar);
    const lanternGlowCore = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 16), warmLed);
    lanternGlowCore.position.copy(p2w(490, 1145, 1145));
    g.add(lanternGlowCore);
    const lanternShade = new THREE.Mesh(new THREE.SphereGeometry(0.088, 22, 16), beddingLight);
    lanternShade.scale.set(1, 1.32, 1);
    lanternShade.position.copy(p2w(490, 1145, 1145));
    lanternShade.castShadow = true;
    g.add(lanternShade);
    for (const [rz, rr] of [
      [1095, 0.080],
      [1145, 0.089],
      [1195, 0.080],
    ] as const) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.003, 8, 28), darkBronzeFrame);
      rib.rotation.x = Math.PI / 2;
      rib.position.copy(p2w(490, 1145, rz));
      g.add(rib);
    }
    const lanternCap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.016, 20), espressoCap);
    lanternCap.position.copy(p2w(490, 1145, 1262));
    g.add(lanternCap);

    // Center (Y: 635..930, X: 375..625): Walnut Serving Tray + Pour-Over Coffee Set
    g.add(box(375, 635, 625, 930, 950, 964, platformOak));
    g.add(box(375, 635, 625, 645, 964, 976, espressoCap));
    g.add(box(375, 920, 625, 930, 964, 976, espressoCap));
    g.add(box(375, 645, 385, 920, 964, 976, espressoCap));
    g.add(box(615, 645, 625, 920, 964, 976, espressoCap));
    // Matte-black gooseneck kettle (Y=840, X=485)
    const kettleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.058, 0.125, 22), matteBlack);
    kettleBody.position.copy(p2w(485, 840, 1026));
    kettleBody.castShadow = true;
    g.add(kettleBody);
    const kettleKnob = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), walnutWood);
    kettleKnob.position.copy(p2w(485, 840, 1096));
    g.add(kettleKnob);
    g.add(tube(485, 788, 985, 485, 745, 1068, 5, matteBlack)); // Gooseneck spout lower
    g.add(tube(485, 745, 1068, 485, 738, 1092, 4.5, matteBlack)); // Gooseneck spout tip
    g.add(tube(485, 895, 1068, 485, 916, 1048, 5.5, matteBlack)); // Handle upper
    g.add(tube(485, 916, 1048, 485, 898, 998, 5.5, matteBlack)); // Handle lower
    // Smoked-glass coffee server carafe (Y=715, X=490)
    const carafeCoffee = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.045, 20), espressoCap);
    carafeCoffee.position.copy(p2w(490, 715, 986));
    g.add(carafeCoffee);
    const carafeGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.047, 0.108, 22), smokedGlass);
    carafeGlass.position.copy(p2w(490, 715, 1018));
    g.add(carafeGlass);
    // 2 stoneware cups (Y=675 & Y=760, X=578)
    const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.060, 18), ceramicCream);
    cup1.position.copy(p2w(578, 675, 994));
    g.add(cup1);
    const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.060, 18), taupeFabric);
    cup2.position.copy(p2w(578, 760, 994));
    g.add(cup2);

    // Right (Y: 325..565): Stacked Art Books + Fluted Ceramic Vase w/ Botanical Stems + Brass Catch-All Dish
    g.add(box(395, 330, 585, 525, 950, 978, creamPanel)); // Lower hardcover book
    g.add(box(405, 340, 575, 515, 978, 1002, accentRust)); // Upper hardcover book
    // Ceramic vase resting on books (Y=415, X=455)
    const vaseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.042, 0.145, 22), ceramicCream);
    vaseBody.position.copy(p2w(455, 415, 1074));
    vaseBody.castShadow = true;
    g.add(vaseBody);
    const vaseNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.030, 0.045, 20), ceramicCream);
    vaseNeck.position.copy(p2w(455, 415, 1168));
    g.add(vaseNeck);
    for (const [ty, tz, tx] of [
      [380, 1320, 442],
      [428, 1335, 468],
      [452, 1295, 440],
    ] as const) {
      g.add(tube(455, 415, 1180, tx, ty, tz, 2.6, walnutWood));
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), accentGreen);
      leaf.position.copy(p2w(tx, ty, tz));
      g.add(leaf);
    }
    // Small brass-rimmed catch-all dish (Y=530, X=565)
    const dishBase = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.014, 22), darkBronzeFrame);
    dishBase.position.copy(p2w(565, 530, 957));
    g.add(dishBase);
    const dishRim = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.004, 8, 24), accentGold);
    dishRim.rotation.x = Math.PI / 2;
    dishRim.position.copy(p2w(565, 530, 964));
    g.add(dishRim);

    // 1a-band-lower (Plan C): Hollow H250 × D440 dark-walnut band cabinet (Z: 1500..1750, X: 255..695) + Interactive Lift Door
    g.add(box(255, 255, 272, 1310, 1500, 1750, walnutWood)); // Back
    g.add(box(272, 255, 675, 272, 1500, 1750, walnutWood)); // North cheek
    g.add(box(272, 1293, 675, 1310, 1500, 1750, walnutWood)); // South cheek
    g.add(box(272, 272, 675, 1293, 1500, 1516, walnutWood)); // Bottom
    g.add(box(272, 272, 675, 1293, 1734, 1750, walnutWood)); // Top
    // Interior coffee canisters & bowls
    for (const [cy, mat] of [
      [380, matteBlack],
      [510, accentGold],
      [640, ceramicCream],
    ] as const) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 18), mat);
      can.position.copy(p2w(460, cy, 1586));
      g.add(can);
    }
    const bowlStack = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.052, 0.09, 20), ceramicCream);
    bowlStack.position.copy(p2w(460, 960, 1561));
    g.add(bowlStack);
    g.add(box(350, 1080, 580, 1255, 1516, 1650, creamPanel));

    {
      const id = 'display-walnut-lift-door';
      const liftGroup = new THREE.Group();
      const basePos = p2w(685, 782, 1744);
      liftGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [
        addLocalBox(liftGroup, 685, 782, 1744, 675, 260, 695, 1304, 1512, 1744, espressoCap, id),
      ];
      g.add(liftGroup);
      interactiveFurniture.push({
        id,
        name: '飾櫃胡桃木上翻門',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: liftGroup, kind: 'hingeZ', basePos, closedRotZ: 0, openRotZ: Math.PI * 0.48 }],
      });
    }

    // 1a-band-upper (Plan C): Hollow H320 × D440 dark-walnut band cabinets (Z: 1750..2070, X: 255..695) + Interactive 2 Hinged Doors
    g.add(box(255, 255, 272, 1310, 1750, 2070, walnutWood)); // Back
    g.add(box(272, 255, 675, 272, 1750, 2070, walnutWood)); // North cheek
    g.add(box(272, 1293, 675, 1310, 1750, 2070, walnutWood)); // South cheek
    g.add(box(272, 775, 675, 791, 1750, 2070, walnutWood)); // Center divider
    g.add(box(272, 272, 675, 1293, 1750, 1766, walnutWood)); // Bottom
    g.add(box(272, 272, 675, 1293, 2054, 2070, walnutWood)); // Top
    // Interior storage bins & glassware
    g.add(box(330, 320, 610, 560, 1766, 1930, taupeFabric));
    g.add(box(330, 585, 610, 745, 1766, 1920, creamPanel));
    for (const gy of [880, 965, 1050]) {
      const tumbler = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.11, 16), smokedGlass);
      tumbler.position.copy(p2w(460, gy, 1821));
      g.add(tumbler);
    }
    g.add(box(330, 1115, 610, 1265, 1766, 1945, accentGold));

    {
      const id = 'display-walnut-hinged-doors';
      const hitMeshes: THREE.Object3D[] = [];
      const northDoor = new THREE.Group();
      const northBase = p2w(685, 264, 1762);
      northDoor.position.copy(northBase);
      hitMeshes.push(addLocalBox(northDoor, 685, 264, 1762, 675, 260, 695, 777, 1762, 2064, espressoCap, id));
      g.add(northDoor);

      const southDoor = new THREE.Group();
      const southBase = p2w(685, 1300, 1762);
      southDoor.position.copy(southBase);
      hitMeshes.push(addLocalBox(southDoor, 685, 1300, 1762, 675, 789, 695, 1304, 1762, 2064, espressoCap, id));
      g.add(southDoor);

      interactiveFurniture.push({
        id,
        name: '飾櫃胡桃木對開門',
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
  } else {
  // 1a-lower (Plan A): Base plinth + matte cream carcass + handleless flush drawer/door fronts with dark shadow gaps (Z: 0..860)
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

  // 1a-band: Continuous Horizontal Handleless Dark-Walnut Band Cabinet (Z: 1620..2070 — flush w/ raised overhead cab)
  g.add(box(255, 255, 735, 1310, 1620, 2070, walnutWood));
  for (const [by1, by2] of [
    [260, 604],
    [610, 954],
    [960, 1304],
  ] as const) {
    g.add(box(735, by1, 755, by2, 1632, 2064, espressoCap));
    g.add(box(736, by1, 745, by2, 1620, 1632, matteBlack)); // Recessed underside finger pull gap
  }
  } // end Plan C vs Plan A sideboard

  // Unified Divider Panel below Z 2070 separating sideboard from Dogma F12 bike bay (Y: 1310..1325)
  g.add(box(255, 1310, 755, 1325, 0, 2070, matteWhite));

  // 1a-top & Bike Overhead CONNECTED as ONE continuous 4-panel handleless matte-cream cabinet run (Y: 255..2420, Z: 2070..2550)
  // Exposed SE vertical edge (X=755, Y=2420) rounded with R=80 mm centered at (675, 2340)
  g.add(box(255, 255, 272, 2420, 2070, 2550, matteWhite)); // Continuous back panel
  g.add(box(272, 255, 735, 272, 2070, 2550, matteWhite)); // North cheek
  g.add(box(272, 2402, 675, 2420, 2070, 2550, creamPanel)); // South straight cheek stopping at arc start (X=675)
  g.add(curvedArcStrip(675, 2340, 62, 80, -Math.PI / 2, 0, 2070, 2550, creamPanel, 24)); // Curved SE quarter-round cream shell
  g.add(box(272, 272, 735, 2340, 2070, 2090, creamPanel)); // Main bottom deck stopping at Y=2340
  g.add(box(272, 272, 735, 2340, 2532, 2550, creamPanel)); // Main top cap stopping at Y=2340
  g.add(roundedBox(272, 2340, 755, 2420, 2070, 2090, creamPanel, { se: 80 })); // Rounded SE bottom end cap
  g.add(roundedBox(272, 2340, 755, 2420, 2532, 2550, creamPanel, { se: 80 })); // Rounded SE top end cap
  // Left (north) connected sideboard top section (Y: 255..1335, Z: 2070..2550) — hollow & interactable in Plan C
  if (isPlanC) {
    g.add(box(272, 790, 730, 806, 2090, 2532, matteWhite)); // Center vertical divider
    g.add(box(272, 272, 725, 1335, 2305, 2321, matteWhite)); // Interior mid shelf
    g.add(box(350, 320, 640, 600, 2090, 2245, accentGold));
    g.add(box(350, 860, 640, 1140, 2090, 2255, accentBlue));
    g.add(box(355, 360, 635, 680, 2321, 2465, matteWhite));
    g.add(box(355, 880, 635, 1210, 2321, 2460, taupeFabric));
    {
      const id = 'display-top-overhead-doors';
      const hitMeshes: THREE.Object3D[] = [];
      const northDoor = new THREE.Group();
      const northBase = p2w(742, 263, 2076);
      northDoor.position.copy(northBase);
      hitMeshes.push(addLocalBox(northDoor, 742, 263, 2076, 735, 259, 755, 795, 2076, 2544, creamPanel, id));
      g.add(northDoor);

      const southDoor = new THREE.Group();
      const southBase = p2w(742, 1331, 2076);
      southDoor.position.copy(southBase);
      hitMeshes.push(addLocalBox(southDoor, 742, 1331, 2076, 735, 801, 755, 1335, 2076, 2544, creamPanel, id));
      g.add(southDoor);

      interactiveFurniture.push({
        id,
        name: '飾櫃頂部儲物吊櫃門',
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
  } else {
    g.add(box(272, 272, 735, 1335, 2090, 2532, matteWhite));
    g.add(box(735, 259, 755, 795, 2076, 2544, creamPanel));
    g.add(box(735, 801, 755, 1335, 2076, 2544, creamPanel));
  }
  // Interior bike-bay dividers & gear (Y: 1335..2340, visible when south 2 connected doors open)
  g.add(box(272, 1830, 730, 1846, 2090, 2532, matteWhite)); // Center divider
  g.add(box(272, 1336, 725, 1830, 2305, 2323, matteWhite)); // Interior mid shelf (north bay)
  g.add(box(360, 1400, 410, 2310, 2064, 2070, warmLed, false, false)); // Under-cabinet LED illuminating F12
  // Cycling gear inside cabinet (visible when doors open)
  const bikeHelmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
    dogmaMatteBlack
  );
  bikeHelmet.scale.set(0.95, 0.88, 1.18);
  bikeHelmet.position.copy(p2w(500, 1560, 2122));
  g.add(bikeHelmet);
  g.add(box(445, 1445, 555, 1500, 2090, 2122, dogmaGlossBlack)); // Helmet aero visor edge
  g.add(box(405, 1695, 615, 1760, 2090, 2180, dogmaMatteBlack)); // Cycling shoe L
  g.add(box(405, 1775, 615, 1840, 2090, 2180, dogmaMatteBlack)); // Cycling shoe R
  g.add(box(350, 1960, 650, 2260, 2090, 2210, bikeCarbon)); // Spare tire box
  g.add(box(360, 1980, 640, 2280, 2210, 2310, darkGreyMetal)); // Compact tool case
  g.add(box(365, 1420, 635, 1740, 2323, 2455, dogmaMatteBlack)); // Spare helmet/kit box on upper shelf
  // Interactive pair of handleless south top doors seamlessly stopping 4 mm before R=80 rounded SE corner (Y: 1341..2336)
  {
    const id = 'foyer-bike-overhead-doors';
    const hitMeshes: THREE.Object3D[] = [];
    const northDoor = new THREE.Group();
    const northBase = p2w(742, 1341, 2076);
    northDoor.position.copy(northBase);
    hitMeshes.push(addLocalBox(northDoor, 742, 1341, 2076, 735, 1341, 755, 1835, 2076, 2544, creamPanel, id));
    g.add(northDoor);

    const southDoor = new THREE.Group();
    const southBase = p2w(742, 2336, 2076);
    southDoor.position.copy(southBase);
    hitMeshes.push(addLocalBox(southDoor, 742, 2336, 2076, 735, 1841, 755, 2336, 2076, 2544, creamPanel, id));
    g.add(southDoor);

    interactiveFurniture.push({
      id,
      name: '相連頂部儲物吊櫃門',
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

  // Elevated bike-bay wooden base deck (Z: 160..178) leaving 16 cm open slipper cubby (Z: 0..160) underneath
  if (isPlanC) {
    g.add(roundedBox(255, 1325, 755, 2420, 160, 178, walnutWood, { se: 80 })); // Floating elevated shelf w/ R=80 rounded SE corner
    g.add(roundedBox(270, 1335, 735, 2402, 178, 183, darkGreyMetal, { se: 65 }, false, true)); // Protective mat matched to curve
  } else {
    g.add(box(255, 1325, 755, 2415, 160, 178, walnutWood)); // Floating elevated shelf
    g.add(box(270, 1335, 735, 2405, 178, 183, darkGreyMetal, false, true)); // Protective mat on raised deck
  }
  g.add(box(300, 1380, 330, 2360, 154, 160, warmLed, false, false)); // Under-shelf recessed LED illuminating slippers
  // 3 neat pairs of indoor slippers on the oak floor inside the 16 cm slipper bay
  const slipperMats = [taupeFabric, creamPanel, shoeWhite];
  [1520, 1780, 2060].forEach((sy, idx) => {
    const sm = slipperMats[idx % slipperMats.length];
    for (const dy of [-46, 46]) {
      g.add(box(430, sy + dy - 34, 670, sy + dy + 34, 2, 16, shoeWhite)); // Cushioned sole
      g.add(box(485, sy + dy - 32, 600, sy + dy + 32, 16, 48, sm)); // Open-toe strap upper
    }
  });

  // 40 cm wide vertical walnut wheel-cover panel flush with display cabinet (X: 735..755, Y: 1325..1725, Z: 160..2070)
  g.add(box(735, 1325, 755, 1719, 160, 2070, walnutWood)); // Main 40 cm wheel cover panel
  g.add(box(735, 1719, 755, 1725, 160, 2070, espressoCap)); // Exposed south edge trim

  // Elevated vertical wall mount channel & top hook (+160 mm)
  g.add(box(475, 1325, 535, 1350, 310, 2060, darkGreyMetal)); // Vertical wall tire channel
  g.add(box(490, 1350, 520, 1435, 2005, 2035, chrome)); // Top hook

  // Pinarello Dogma F12 Rim Brake — Black on Black (BoB), hanging nose-up (+160 mm elevated, Z: 338..2012)
  // Deep-section 50mm carbon aero wheelset (rim-brake tracks, NO disc rotors)
  const bikeHeroGroup = new THREE.Group();
  bikeHeroGroup.name = 'Hero_RoadBike_DogmaF12';
  for (const wz of [520, 1510]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.328, 0.014, 12, 32), bikeTire);
    tire.rotation.y = Math.PI / 2;
    tire.position.copy(p2w(505, 1680, wz));
    tire.castShadow = true;
    bikeHeroGroup.add(tire);
    const aeroRim = new THREE.Mesh(new THREE.TorusGeometry(0.296, 0.024, 10, 32), dogmaMatteBlack);
    aeroRim.rotation.y = Math.PI / 2;
    aeroRim.position.copy(p2w(505, 1680, wz));
    aeroRim.castShadow = true;
    bikeHeroGroup.add(aeroRim);
    const brakeTrack = new THREE.Mesh(new THREE.TorusGeometry(0.314, 0.005, 8, 32), darkGreyMetal);
    brakeTrack.rotation.y = Math.PI / 2;
    brakeTrack.position.copy(p2w(505, 1680, wz));
    bikeHeroGroup.add(brakeTrack);
    bikeHeroGroup.add(tube(458, 1680, wz, 552, 1680, wz, 14, dogmaGlossBlack)); // Gloss-black aero hub
    for (let s = 0; s < 8; s++) {
      const a = (s * Math.PI) / 8;
      const dy = Math.cos(a) * 290;
      const dz = Math.sin(a) * 290;
      bikeHeroGroup.add(tube(505, 1680 - dy, wz - dz, 505, 1680 + dy, wz + dz, 2, dogmaMatteBlack)); // Bladed black spokes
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
    bikeHeroGroup.add(cog);
  }

  // Signature Pinarello Dogma F12 Asymmetric Flatback Carbon Frame (Black on Black)
  bikeHeroGroup.add(tube(505, 1610, 925, 505, 1825, 1365, 24, dogmaMatteBlack)); // Flatback aero down tube
  bikeHeroGroup.add(tube(505, 1630, 965, 505, 1805, 1320, 10, dogmaGlossBlack)); // Subtle BoB gloss down-tube decal spline
  bikeHeroGroup.add(tube(505, 2080, 790, 505, 1965, 1325, 17, dogmaMatteBlack)); // Asymmetric top tube
  bikeHeroGroup.add(tube(505, 2070, 815, 505, 1975, 1295, 7, dogmaGlossBlack)); // Gloss BoB top-tube stripe
  bikeHeroGroup.add(tube(505, 1610, 925, 505, 2080, 790, 17, dogmaMatteBlack)); // Aero seat tube
  bikeHeroGroup.add(tube(505, 1825, 1365, 505, 1965, 1325, 20, dogmaGlossBlack)); // Sculpted aero head tube

  // Signature ONDA F12 S-Curved Front Fork Blades & Curved Seatstays + Chainstays
  for (const side of [-1, 1] as const) {
    // ONDA front fork 3-segment S-curve
    const f0x = 505 + side * 17;
    const f1x = 505 + side * 25;
    const f2x = 505 + side * 30;
    const f3x = 505 + side * 33;
    bikeHeroGroup.add(tube(f0x, 1825, 1365, f1x, 1785, 1418, 12, dogmaGlossBlack)); // Fork crown
    bikeHeroGroup.add(tube(f1x, 1785, 1418, f2x, 1720, 1468, 10, dogmaMatteBlack)); // Convex wave
    bikeHeroGroup.add(tube(f2x, 1720, 1468, f3x, 1680, 1510, 8.5, dogmaMatteBlack)); // Dropout leg
    // ONDA dropped seatstay 3-segment S-curve
    const s1x = 505 + side * 21;
    const s2x = 505 + side * 29;
    const s3x = 505 + side * 35;
    bikeHeroGroup.add(tube(505, 2030, 804, s1x, 1895, 705, 9, dogmaMatteBlack));
    bikeHeroGroup.add(tube(s1x, 1895, 705, s2x, 1775, 610, 8.5, dogmaMatteBlack));
    bikeHeroGroup.add(tube(s2x, 1775, 610, s3x, 1680, 520, 8, dogmaMatteBlack));
    // Deep asymmetric chainstay
    bikeHeroGroup.add(tube(505, 1610, 925, s3x, 1680, 520, 11, dogmaMatteBlack));
  }

  // Direct-Mount Rim Brake Calipers (Front & Rear)
  // Front rim brake caliper straddling front rim
  bikeHeroGroup.add(box(472, 1795, 538, 1845, 1365, 1405, dogmaGlossBlack));
  bikeHeroGroup.add(box(472, 1785, 494, 1815, 1390, 1412, dogmaMatteBlack)); // Brake pad shoe L
  bikeHeroGroup.add(box(516, 1785, 538, 1815, 1390, 1412, dogmaMatteBlack)); // Brake pad shoe R
  // Rear rim brake caliper on seatstay bridge straddling rear rim
  bikeHeroGroup.add(box(472, 1845, 538, 1895, 660, 700, dogmaGlossBlack));
  bikeHeroGroup.add(box(472, 1835, 494, 1865, 682, 704, dogmaMatteBlack)); // Brake pad shoe L
  bikeHeroGroup.add(box(516, 1835, 538, 1865, 682, 704, dogmaMatteBlack)); // Brake pad shoe R

  // 2 matte-black carbon bottle cages on down tube & seat tube
  bikeHeroGroup.add(box(482, 1745, 528, 1775, 1085, 1175, dogmaGlossBlack)); // Down tube cage
  bikeHeroGroup.add(box(482, 1805, 528, 1835, 865, 955, dogmaGlossBlack)); // Seat tube cage

  // Aero carbon seatpost & stealth black racing saddle
  bikeHeroGroup.add(tube(505, 2080, 790, 505, 2200, 756, 13, dogmaGlossBlack));
  bikeHeroGroup.add(box(455, 2190, 555, 2240, 655, 865, bikeTire));

  // MOST Talon Ultra 1-Piece Integrated Aero Carbon Cockpit (400mm wide)
  bikeHeroGroup.add(tube(505, 1965, 1325, 505, 2025, 1412, 15, dogmaGlossBlack)); // Integrated aero stem
  bikeHeroGroup.add(box(310, 2005, 700, 2042, 1400, 1422, dogmaGlossBlack)); // Flat-wing aero top bar
  for (const hx of [310, 700]) {
    bikeHeroGroup.add(tube(hx, 2025, 1412, hx, 2025, 1492, 11, dogmaGlossBlack)); // Forward ramp
    bikeHeroGroup.add(box(hx - 14, 2025, hx + 14, 2075, 1475, 1525, bikeTire)); // Shimano Dura-Ace STI rim-brake hood
    bikeHeroGroup.add(tube(hx, 2025, 1505, hx, 1955, 1525, 5, darkGreyMetal)); // Curved brake lever blade
    bikeHeroGroup.add(tube(hx, 2025, 1492, hx, 1905, 1478, 11, bikeTire)); // Compact aero drop curve
    bikeHeroGroup.add(tube(hx, 1905, 1478, hx, 1905, 1390, 11, bikeTire)); // Bar-taped drop tail
  }

  // Black Shimano Dura-Ace 4-arm crankset, pedals, rear derailleur & chain
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.008, 28), dogmaGlossBlack);
  ring.rotation.z = Math.PI / 2;
  ring.position.copy(p2w(552, 1610, 925));
  bikeHeroGroup.add(ring);
  bikeHeroGroup.add(tube(554, 1610, 925, 554, 1480, 1030, 8, dogmaGlossBlack)); // Drive crank arm
  bikeHeroGroup.add(tube(454, 1610, 925, 454, 1740, 820, 8, dogmaGlossBlack)); // Non-drive crank arm
  bikeHeroGroup.add(box(556, 1465, 595, 1495, 1015, 1045, dogmaMatteBlack)); // Right pedal
  bikeHeroGroup.add(box(413, 1725, 452, 1755, 805, 835, dogmaMatteBlack)); // Left pedal
  bikeHeroGroup.add(box(536, 1565, 556, 1625, 480, 520, dogmaGlossBlack)); // Rear derailleur cage
  bikeHeroGroup.add(tube(548, 1705, 925, 548, 1732, 520, 2.5, darkGreyMetal)); // Upper chain run
  bikeHeroGroup.add(tube(548, 1520, 925, 548, 1590, 505, 2.5, darkGreyMetal)); // Lower chain run
  bikeHeroGroup.position.y = 0.16; // Elevate bike by exact 16 cm for under-bay slipper storage
  g.add(bikeHeroGroup);

  // 1b. Location A — Full-Height Vertical Shoe Cabinet (IKEA BISSA 905.302.22 style, X: 1620..1900, Y: 2340..2960, Z: 0..2550)
  // Carcass (oak-effect outer shell + horizontal shelf dividers between 6 tilt-out compartments)
  // 1b. Location A — Shoe Cabinet (Plan A: IKEA BISSA 280×620×2550; Plan C: Full-height 610×380×2550 aligned north w/ D=340 TV cab, divided double wooden hinged doors)
  if (planId === 'planC') {
    // Full-height fluted honey-oak shoe cabinet matching TV feature wall on ALL exterior sides (610 W × 380 D × 2,550 H mm, X: 1520..1900, Y: 2350..2960, flush north with TV/study cab Y=2350)
    // East back panel matching TV feature wall (solid backing + slats in the exposed Z: 710..1650 open-shelf zone)
    g.add(box(1884, 2350, 1892, 2960, 0, 2550, oakSlatMat)); // Inner east back panel
    g.add(box(1892, 2665, 1900, 2960, 0, 2550, oakSlatMat)); // East face behind bath wall
    g.add(box(1892, 2350, 1900, 2665, 0, 710, oakSlatMat)); // East face behind lower base cab
    g.add(box(1892, 2350, 1900, 2665, 1650, 2550, oakSlatMat)); // East face behind wall-mounted cab
    for (const sy of [2378, 2473, 2568]) {
      g.add(box(1892, sy, 1900, Math.min(sy + 32, 2665), 710, 1650, platformTrim));
    }
    // North side panel (facing Living Room) with matching vertical fluted slats stopping at R=60 rounded NW corner (X=1580)
    g.add(box(1580, 2359, 1884, 2374, 0, 2550, oakSlatMat));
    for (const sx of [1600, 1695, 1790]) {
      g.add(box(sx, 2350, sx + 32, 2359, 0, 2550, platformTrim));
    }
    // South side panel (facing Foyer/Bath) with matching vertical fluted slats stopping at R=60 rounded SW corner (X=1580)
    g.add(box(1580, 2936, 1884, 2951, 0, 2550, oakSlatMat));
    for (const sx of [1600, 1695, 1790]) {
      g.add(box(sx, 2951, sx + 32, 2960, 0, 2550, platformTrim));
    }
    // NW Curved Fluted Corner Pillar (R=60 mm centered at 1580, 2410)
    g.add(curvedArcStrip(1580, 2410, 36, 51, Math.PI / 2, Math.PI, 0, 2550, oakSlatMat, 24));
    g.add(box(1529, 2406, 1548, 2414, 0, 2550, oakSlatMat)); // Inner return jamb
    g.add(curvedArcStrip(1580, 2410, 51, 60, Math.PI * 0.56, Math.PI * 0.72, 0, 2550, platformTrim, 10));
    g.add(curvedArcStrip(1580, 2410, 51, 60, Math.PI * 0.78, Math.PI * 0.94, 0, 2550, platformTrim, 10));
    // SW Curved Fluted Corner Pillar (R=60 mm centered at 1580, 2900)
    g.add(curvedArcStrip(1580, 2900, 36, 51, Math.PI, Math.PI * 1.5, 0, 2550, oakSlatMat, 24));
    g.add(box(1529, 2896, 1548, 2904, 0, 2550, oakSlatMat)); // Inner return jamb
    g.add(curvedArcStrip(1580, 2900, 51, 60, Math.PI * 1.06, Math.PI * 1.22, 0, 2550, platformTrim, 10));
    g.add(curvedArcStrip(1580, 2900, 51, 60, Math.PI * 1.28, Math.PI * 1.44, 0, 2550, platformTrim, 10));

    g.add(roundedBox(1529, 2359, 1884, 2951, 2532, 2550, oakSlatMat, { nw: 51, sw: 51 })); // Rounded top ceiling cap
    g.add(roundedBox(1529, 2359, 1884, 2951, 2, 36, platformTrim, { nw: 51, sw: 51 })); // Rounded base plinth
    g.add(roundedBox(1544, 2374, 1884, 2936, 2060, 2076, oakSlatMat, { nw: 36, sw: 36 })); // Section divider aligned w/ bath-door OH cab (Z=2070)
    const paxShelves = [240, 470, 700, 930, 1160, 1390, 1620, 1850];
    const paxShoeMats = [shoeLeather, shoeWhite, bikeCarbon];
    paxShelves.forEach((sz, idx) => {
      g.add(roundedBox(1552, 2374, 1884, 2936, sz, sz + 16, platformOak, { nw: 30, sw: 30 }));
      g.add(box(1600, 2425, 1815, 2500, sz + 16, sz + 102, paxShoeMats[idx % 3]));
      g.add(box(1600, 2525, 1815, 2600, sz + 16, sz + 102, paxShoeMats[idx % 3]));
      g.add(box(1600, 2625, 1815, 2700, sz + 16, sz + 102, paxShoeMats[(idx + 1) % 3]));
      g.add(box(1600, 2720, 1815, 2795, sz + 16, sz + 102, paxShoeMats[(idx + 2) % 3]));
      g.add(box(1600, 2815, 1815, 2890, sz + 16, sz + 102, paxShoeMats[(idx + 1) % 3]));
    });
    // Upper ceiling section shelf & storage boxes (Z: 2076..2532)
    g.add(roundedBox(1552, 2374, 1884, 2936, 2305, 2321, platformOak, { nw: 30, sw: 30 }));
    g.add(box(1595, 2435, 1835, 2630, 2076, 2235, accentGold));
    g.add(box(1595, 2670, 1835, 2875, 2076, 2245, accentBlue));
    g.add(box(1595, 2445, 1825, 2705, 2321, 2480, matteWhite));

    const buildShoeDoubleDoor = (
      id: string,
      name: string,
      z1: number,
      z2: number,
      handleZ1: number,
      handleZ2: number
    ) => {
      const hitMeshes: THREE.Object3D[] = [];
      const northDoor = new THREE.Group();
      const northBase = p2w(1538, 2414, z1);
      northDoor.position.copy(northBase);
      hitMeshes.push(addLocalBox(northDoor, 1538, 2414, z1, 1529, 2412, 1548, 2652, z1, z2, oakSlatMat, id));
      for (const ry of [2432, 2512, 2592]) {
        addLocalBox(northDoor, 1538, 2414, z1, 1520, ry, 1529, ry + 32, z1 + 6, z2 - 6, platformTrim, id);
      }
      hitMeshes.push(addLocalBox(northDoor, 1538, 2414, z1, 1512, 2625, 1520, 2639, handleZ1, handleZ2, matteBlack, id));
      g.add(northDoor);

      const southDoor = new THREE.Group();
      const southBase = p2w(1538, 2896, z1);
      southDoor.position.copy(southBase);
      hitMeshes.push(addLocalBox(southDoor, 1538, 2896, z1, 1529, 2658, 1548, 2898, z1, z2, oakSlatMat, id));
      for (const ry of [2694, 2774, 2852]) {
        addLocalBox(southDoor, 1538, 2896, z1, 1520, ry, 1529, ry + 32, z1 + 6, z2 - 6, platformTrim, id);
      }
      hitMeshes.push(addLocalBox(southDoor, 1538, 2896, z1, 1512, 2671, 1520, 2685, handleZ1, handleZ2, matteBlack, id));
      g.add(southDoor);

      interactiveFurniture.push({
        id,
        name,
        hitMeshes,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [
          { group: northDoor, kind: 'hinge', basePos: northBase, closedRotY: 0, openRotY: -Math.PI * 0.48 },
          { group: southDoor, kind: 'hinge', basePos: southBase, closedRotY: 0, openRotY: Math.PI * 0.48 },
        ],
      });
    };

    // Lower main double hinged wooden doors (Z: 38..2064) + Upper ceiling double hinged wooden doors (Z: 2074..2546)
    buildShoeDoubleDoor('foyer-pax-shoe-door-lower', '鞋櫃下層雙開木門', 38, 2064, 960, 1240);
    buildShoeDoubleDoor('foyer-pax-shoe-door-upper', '鞋櫃上層雙開木門', 2074, 2546, 2105, 2225);
  } else {
  g.add(box(1884, 2340, 1900, 2960, 0, 2550, bissaOak)); // East back panel
  g.add(box(1665, 2340, 1884, 2356, 0, 2550, bissaOak)); // North side panel stopping at R=45 arc
  g.add(box(1665, 2944, 1884, 2960, 0, 2550, bissaOak)); // South side panel stopping at R=45 arc
  g.add(curvedArcStrip(1665, 2385, 29, 45, Math.PI / 2, Math.PI, 0, 2550, bissaOak, 20)); // Rounded NW corner
  g.add(curvedArcStrip(1665, 2915, 29, 45, Math.PI, Math.PI * 1.5, 0, 2550, bissaOak, 20)); // Rounded SW corner
  g.add(roundedBox(1620, 2340, 1884, 2960, 2532, 2550, bissaOak, { nw: 45, sw: 45 })); // Rounded top cap
  g.add(roundedBox(1634, 2356, 1884, 2944, 2, 36, platformTrim, { nw: 34, sw: 34 })); // Rounded base plinth
  for (let i = 1; i < 6; i++) {
    const divZ = 38 + i * 414;
    g.add(roundedBox(1636, 2356, 1884, 2944, divZ - 6, divZ + 4, bissaOak, { nw: 34, sw: 34 }));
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
    addB(1620, 2386, 1638, 2914, z1, z2, bissaOak); // Front oak fascia inside rounded corners
    addB(1615, 2560, 1622, 2740, z2 - 34, z2 - 14, darkBronzeFrame); // Recessed finger pull slot
    addB(1638, 2392, 1860, 2402, z1, z1 + 290, matteWhite); // North cheek plate
    addB(1638, 2898, 1860, 2908, z1, z1 + 290, matteWhite); // South cheek plate
    addB(1745, 2402, 1758, 2898, z1 + 10, z1 + 275, matteWhite); // Inner vertical divider
    addB(1638, 2402, 1860, 2898, z1, z1 + 14, matteWhite); // Bottom tray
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
      name: `鞋櫃翻斗門 ${idx + 1}`,
      hitMeshes: hits,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [{ group: binGroup, kind: 'hingeZ', basePos, closedRotZ: 0, openRotZ: 0.58 }],
    });
  }
  } // end Plan C PAX vs Plan A BISSA shoe cabinet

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
      name: '雪櫃頂部吊櫃門',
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

  // 1d. Location C — Plan A: Small 15 cm Deep Walnut Cabinet; Plan C: Fluted Honey-Oak Grab-and-Go Foyer Hook Wall
  if (!isPlanC) {
    g.add(box(1755, 3665, 1900, 3995, 2, 30, platformTrim)); // Plinth
    g.add(box(1755, 3665, 1900, 3995, 30, 815, walnutWood)); // Body
    g.add(box(1748, 3670, 1755, 3990, 36, 810, walnutWood)); // West door fascia
    g.add(box(1742, 3695, 1748, 3712, 590, 740, matteBlack)); // Handle
    g.add(box(1746, 3665, 1900, 3995, 815, 850, stoneWhite)); // White quartz countertop flush with kitchen (850 mm)
  } else {
    // Finished floor baseboard along structural wall face after removing cabinet
    g.add(box(1885, 3665, 1900, 3995, 2, 92, creamPanel));
    // Dark walnut backing board flush on X = 1900 between bathroom and kitchen doors
    g.add(box(1886, 3672, 1900, 3992, 760, 2058, walnutWood));
    // 6 evenly spaced vertical honey-oak fluted slats matching the curved shoe cabinet
    for (let i = 0; i < 6; i++) {
      const sy = 3682 + i * 53.2;
      g.add(box(1874, sy, 1886, sy + 34, 770, 2048, oakSlatMat));
    }
    // Upper key / EDC catch-all ledge (Z: 1860..1882) with front espresso lip
    g.add(box(1775, 3680, 1886, 3984, 1860, 1882, walnutWood));
    g.add(box(1775, 3680, 1783, 3984, 1882, 1896, espressoCap));
    // Small ceramic & brass catch-all dish centered on key ledge
    const foyerDishBase = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.014, 20), ceramicCream);
    foyerDishBase.position.copy(p2w(1830, 3830, 1889));
    g.add(foyerDishBase);
    const foyerDishRim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0035, 8, 22), accentGold);
    foyerDishRim.rotation.x = Math.PI / 2;
    foyerDishRim.position.copy(p2w(1830, 3830, 1896));
    g.add(foyerDishRim);

    // Two horizontal matte-black hook rails with protruding J-hooks/pegs
    g.add(box(1866, 3682, 1876, 3982, 1705, 1742, darkBronzeFrame)); // Upper coat/jacket rail
    g.add(box(1866, 3682, 1876, 3982, 1325, 1362, darkBronzeFrame)); // Mid backpack/tote rail
    for (const [hy, hz] of [
      [3745, 1720],
      [3910, 1720],
      [3755, 1340],
      [3910, 1340],
    ] as const) {
      g.add(box(1828, hy - 6, 1866, hy + 6, hz - 6, hz + 6, darkBronzeFrame)); // Horizontal peg stem
      g.add(box(1824, hy - 6, 1833, hy + 6, hz - 6, hz + 20, darkBronzeFrame)); // Upturned tip
    }

    // Compact commuter jacket hanging on upper-south hook (Y = 3910, strictly within X: 1772..1868)
    g.add(box(1816, 3906, 1832, 3914, 1692, 1724, espressoCap)); // Hang loop
    g.add(box(1772, 3855, 1862, 3985, 1180, 1692, taupeFabric)); // Draped jacket body
    g.add(box(1770, 3882, 1854, 3958, 1678, 1706, creamPanel)); // Collar accent
    g.add(box(1770, 3918, 1775, 3924, 1210, 1675, darkGreyMetal)); // Front zip seam

    // Sleek commuter daypack hanging on mid-north hook (Y = 3755, strictly within X: 1758..1868)
    g.add(box(1818, 3751, 1834, 3759, 1320, 1348, espressoCap)); // Top hang loop onto hook
    g.add(box(1774, 3682, 1864, 3832, 920, 1320, darkGreyMetal)); // Main pack body
    g.add(box(1758, 3696, 1774, 3818, 955, 1145, matteBlack)); // Front zip pocket (flush in recess)
    g.add(box(1756, 3706, 1760, 3808, 1126, 1134, lgSilver)); // Zipper accent
    g.add(box(1856, 3698, 1868, 3720, 990, 1295, matteBlack)); // Shoulder strap L
    g.add(box(1856, 3794, 1868, 3816, 990, 1295, matteBlack)); // Shoulder strap R
  }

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
    const sofaHeroGroup = new THREE.Group();
    sofaHeroGroup.name = 'Hero_Sofa_Tornsborg';
    const addStatic = (x1: number, y1: number, x2: number, y2: number, z1: number, z2: number, mat: THREE.Material) => {
      const m = box(x1, y1, x2, y2, z1, z2, mat);
      m.userData = { furnitureId: id };
      sofaHeroGroup.add(m);
      hits.push(m);
    };

    // Static outer clear-lacquered pine frame (Plan A & Plan C aligned with TV at X_center = 3350)
    const sx = 0;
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
    sofaHeroGroup.add(backGroup);

    // Part 2: Main seat cushion (slides forward +335 mm to Y: 745..1505, Z: 280..380)
    const seatGroup = new THREE.Group();
    const seatBase = p2w(3350 + sx, 790, 330);
    seatGroup.position.copy(seatBase);
    hits.push(addLocalBox(seatGroup, 3350 + sx, 790, 330, 2652 + sx, 410, 3348 + sx, 1170, 280, 380, naggenBeige, id));
    hits.push(addLocalBox(seatGroup, 3350 + sx, 790, 330, 3352 + sx, 410, 4048 + sx, 1170, 280, 380, naggenBeige, id));
    addLocalBox(seatGroup, 3350 + sx, 790, 330, 3348 + sx, 415, 3352 + sx, 1165, 282, 378, taupeFabric, id);
    sofaHeroGroup.add(seatGroup);

    // Part 3: Pull-out slatted pine trundle frame (+1000 mm along +Y -> Y: 1505..2205)
    const trundleGroup = new THREE.Group();
    const trundleBase = p2w(3350 + sx, 855, 137);
    trundleGroup.position.copy(trundleBase);
    hits.push(addLocalBox(trundleGroup, 3350 + sx, 855, 137, 2652 + sx, 1165, 4048 + sx, 1205, 40, 274, pineFrame, id)); // Front fascia
    hits.push(addLocalBox(trundleGroup, 3350 + sx, 855, 137, 2652 + sx, 505, 2700 + sx, 1165, 80, 175, pineFrame, id)); // Left rail
    hits.push(addLocalBox(trundleGroup, 3350 + sx, 855, 137, 4000 + sx, 505, 4048 + sx, 1165, 80, 175, pineFrame, id)); // Right rail
    addLocalBox(trundleGroup, 3350 + sx, 855, 137, 2660 + sx, 1145, 2710 + sx, 1195, 0, 40, pineFrame, id); // Front-left foot
    addLocalBox(trundleGroup, 3350 + sx, 855, 137, 3990 + sx, 1145, 4040 + sx, 1195, 0, 40, pineFrame, id); // Front-right foot
    sofaHeroGroup.add(trundleGroup);

    // Part 4: Tucked extension mattress slab (rises +105 mm and slides +1000 mm -> Y: 1510..2198, Z: 280..380)
    const extMattGroup = new THREE.Group();
    const extMattBase = p2w(3350 + sx, 854, 225);
    extMattGroup.position.copy(extMattBase);
    hits.push(addLocalBox(extMattGroup, 3350 + sx, 854, 225, 2654 + sx, 510, 4046 + sx, 1198, 175, 275, naggenBeige, id));
    sofaHeroGroup.add(extMattGroup);
    g.add(sofaHeroGroup);

    interactiveFurniture.push({
      id,
      name: 'IKEA TÖRNSBORG 梳化床（展開／收合）',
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

  // 2a-left. Samsung HW-Q950T Wireless Subwoofer (Plan A: left of sofa; Plan C: between TV-aligned sofa & 60×50 wardrobe)
  const subX = isPlanC ? 4152 : 2335;
  const subY = 270;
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

  // 2a-mid. Split-Type Indoor Air Conditioner #1 — Living Room (above sofa, centered at X=3350, facing South +Y)
  addSplitAC(2900, 252, 3800, 467, 2145, 2440, 'south');

  if (isPlanC) {
    // 2c (Plan C). Elevated +5cm TV Cabinet (H71 × D34 cm, X: 1900..4020, Y: 2350..2690) + Enclosed Top Piano Drawer + Direct Soundbar + Hinged Doors + Rounded Corners + Open Study Niche w/ 2 Floating Shelves & Rounded Wall-Mounted Board-Game Cabinet (X: 1900..2400, Z: 1650..2550)
    // Unified fluted honey-oak feature wall stopping cleanly at X=3985 to meet Corner Cabinet rounded NE corner (R=35)
    g.add(box(1900, 2665, 3985, 2690, 710, 2550, oakSlatMat));
    for (let sx = 1965; sx < 3955; sx += 95) {
      g.add(box(sx, 2656, sx + 32, 2665, 710, 2550, platformTrim));
    }
    g.add(box(2415, 2642, 3975, 2656, 2525, 2548, warmLed, false, false)); // Top ceiling cove LED right of wall-mounted cab
    g.add(box(1915, 2355, 3975, 2370, 6, 20, warmLed, false, false)); // Under-cabinet concealed warm LED

    // Rounded Base plinth (NE R=35) & continuous white quartz / study desk top slab (Z: 692..710, NE R=45)
    g.add(roundedBox(1900, 2362, 4008, 2682, 2, 30, platformTrim, { ne: 35 }));
    g.add(roundedBox(1900, 2350, 4020, 2682, 692, 710, stoneWhite, { ne: 45 }));
    // Rounded horizontal oak divider under piano drawer (Z: 482..498, NE R=45)
    g.add(roundedBox(2400, 2350, 4020, 2682, 482, 498, platformOak, { ne: 45 }));

    // Hollow Lower TV Cabinet Carcass (X: 2400..3540, Y: 2368..2690, Z: 30..482)
    g.add(box(2400, 2368, 3540, 2690, 30, 46, oakSlatMat)); // Bottom floor slab
    g.add(box(2400, 2682, 3540, 2690, 46, 482, oakSlatMat)); // Thin back panel (8 mm)
    g.add(box(2400, 2368, 2416, 2682, 46, 482, oakSlatMat)); // West cheek
    g.add(box(2962, 2368, 2978, 2682, 46, 482, oakSlatMat)); // Center divider
    g.add(box(3524, 2368, 3540, 2682, 46, 482, oakSlatMat)); // East divider
    g.add(box(2416, 2380, 2962, 2682, 246, 262, platformOak)); // West interior shelf
    g.add(box(2978, 2380, 3524, 2682, 246, 262, platformOak)); // East interior shelf
    // Simple interior AV gear / storage boxes visible when hinged doors swing open
    g.add(box(2455, 2430, 2695, 2645, 262, 326, pianoBlack)); // AV receiver / set-top box
    g.add(box(2740, 2450, 2905, 2630, 262, 345, darkGreyMetal)); // Wi-Fi router / hub
    g.add(box(2475, 2430, 2875, 2635, 46, 178, darkGreyMetal)); // Media console box
    g.add(box(3015, 2425, 3265, 2640, 262, 405, creamPanel)); // Organizer bin 1
    g.add(box(3290, 2435, 3495, 2630, 262, 385, accentBlue)); // Organizer bin 2
    g.add(box(3035, 2425, 3465, 2635, 46, 195, taupeFabric)); // Lower woven basket

    // Helper: align 32 mm vertical honey-oak slats to exact TV feature wall grid (sx = 1965 + k * 95)
    const addAlignedSlats = (
      parent: THREE.Group,
      gx: number,
      gy: number,
      gz: number,
      xMin: number,
      xMax: number,
      z1: number,
      z2: number,
      id: string
    ) => {
      for (let sx = 1965; sx < 3955; sx += 95) {
        const cx1 = Math.max(sx, xMin);
        const cx2 = Math.min(sx + 32, xMax);
        if (cx2 - cx1 >= 6) {
          addLocalBox(parent, gx, gy, gz, cx1, 2350, cx2, 2356, z1, z2, platformTrim, id);
        }
      }
    };

    // Interactive Lower TV Cabinet Hinged Door 1 — West Handleless Fluted Honey-Oak AV Bay (X: 2406..2966, Z: 36..476, hinged West)
    {
      const id = 'tvcab-door-glass';
      const dGroup = new THREE.Group();
      const basePos = p2w(2414, 2359, 36);
      dGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      hits.push(addLocalBox(dGroup, 2414, 2359, 36, 2406, 2356, 2966, 2368, 36, 476, oakSlatMat, id));
      addAlignedSlats(dGroup, 2414, 2359, 36, 2412, 2960, 40, 472, id);
      g.add(dGroup);
      interactiveFurniture.push({
        id,
        name: '電視櫃左方條子掩門',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: dGroup, kind: 'hinge', basePos, closedRotY: 0, openRotY: Math.PI * 0.52 }],
      });
    }

    // Interactive Lower TV Cabinet Hinged Door 2 — Center Handleless Fluted Honey-Oak Bay (X: 2974..3534, Z: 36..476, hinged East)
    {
      const id = 'tvcab-door-oak';
      const dGroup = new THREE.Group();
      const basePos = p2w(3526, 2359, 36);
      dGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      hits.push(addLocalBox(dGroup, 3526, 2359, 36, 2974, 2356, 3534, 2368, 36, 476, oakSlatMat, id));
      addAlignedSlats(dGroup, 3526, 2359, 36, 2980, 3528, 40, 472, id);
      g.add(dGroup);
      interactiveFurniture.push({
        id,
        name: '電視櫃條子橡木掩門',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: dGroup, kind: 'hinge', basePos, closedRotY: 0, openRotY: -Math.PI * 0.52 }],
      });
    }

    // TV Cabinet Lower NE Rounded Corner Pillar (R=45 mm, Z: 30..482) + fluted straight East side panel
    g.add(curvedArcStrip(3975, 2395, 27, 39, 0, Math.PI / 2, 30, 482, oakSlatMat, 24));
    g.add(curvedArcStrip(3975, 2395, 39, 45, Math.PI * 0.08, Math.PI * 0.24, 34, 478, platformTrim, 10));
    g.add(curvedArcStrip(3975, 2395, 39, 45, Math.PI * 0.30, Math.PI * 0.46, 34, 478, platformTrim, 10));
    g.add(box(4002, 2395, 4014, 2682, 30, 482, oakSlatMat));
    for (const sy of [2420, 2515, 2610]) {
      g.add(box(4014, sy, 4020, sy + 32, 34, 478, platformTrim));
    }
    g.add(box(3970, 2356, 3982, 2374, 30, 482, oakSlatMat));

    // Corner Cabinet Carcass (X: 3540..4020, Y: 2665..2945, Z: 0..2550) — Fluted honey-oak matching TV wall, NE R35 rounded, SE flush square against BR1 wall
    g.add(box(3540, 2665, 3556, 2945, 0, 2550, oakSlatMat)); // West interior wall
    g.add(box(3540, 2929, 4020, 2945, 0, 2550, oakSlatMat)); // South wall flush square against Bedroom 1 wall (Y=2945)
    g.add(box(4002, 2682, 4014, 2945, 0, 710, oakSlatMat)); // Lower east wall closing lower side flush to SE corner
    for (const sy of [2715, 2810, 2905]) {
      g.add(box(4014, sy, 4020, Math.min(sy + 32, 2942), 34, 692, platformTrim));
    }
    g.add(curvedArcStrip(3985, 2700, 17, 29, 0, Math.PI / 2, 710, 2550, oakSlatMat, 24)); // Upper NE curved pillar
    g.add(curvedArcStrip(3985, 2700, 29, 35, Math.PI * 0.08, Math.PI * 0.24, 710, 2550, platformTrim, 10)); // Curved flute 1
    g.add(curvedArcStrip(3985, 2700, 29, 35, Math.PI * 0.30, Math.PI * 0.46, 710, 2550, platformTrim, 10)); // Curved flute 2
    g.add(box(3540, 2682, 4002, 2929, 30, 46, platformOak)); // Lower cabinet bottom slab
    g.add(roundedBox(3556, 2682, 4002, 2929, 246, 262, platformOak, { ne: 24 })); // Lower internal mid-shelf
    g.add(roundedBox(3540, 2665, 4020, 2945, 482, 498, oakSlatMat, { ne: 24 })); // Piano-tier divider
    g.add(roundedBox(3540, 2665, 4020, 2945, 692, 710, oakSlatMat, { ne: 24 })); // Countertop cap
    g.add(roundedBox(3540, 2665, 4020, 2945, 2530, 2550, oakSlatMat, { ne: 35 })); // Top ceiling cap (NE rounded, SE square)
    for (const sz of [1220, 1670, 2110]) {
      g.add(roundedBox(3556, 2680, 3995, 2929, sz, sz + 18, platformOak, { ne: 24 }));
    }
    // Lower corner cabinet hollow bay floor & interior storage boxes
    g.add(box(3556, 2368, 4002, 2682, 30, 46, platformOak));
    g.add(box(3556, 2380, 4002, 2682, 246, 262, platformOak));
    g.add(box(3605, 2445, 3895, 2665, 46, 188, accentGold));
    g.add(box(3620, 2450, 3870, 2655, 262, 402, matteWhite));

    // Interactive Corner Cabinet Bottom Front Handleless Hinged Door (X: 3542..3970, Z: 36..476, hinged East)
    {
      const id = 'living-corner-cab-front';
      const dGroup = new THREE.Group();
      const basePos = p2w(3962, 2359, 36);
      dGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      hits.push(addLocalBox(dGroup, 3962, 2359, 36, 3542, 2356, 3970, 2368, 36, 476, oakSlatMat, id));
      addAlignedSlats(dGroup, 3962, 2359, 36, 3548, 3964, 40, 472, id);
      g.add(dGroup);
      interactiveFurniture.push({
        id,
        name: '轉角櫃底部前掩門',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: dGroup, kind: 'hinge', basePos, closedRotY: 0, openRotY: -Math.PI * 0.52 }],
      });
    }
    // Interactive Corner Cabinet Right-Opening Upper Handleless Fluted Doors (Z: 715..2545, Y: 2700..2942 flush to square SE corner, opens East +X)
    {
      const id = 'living-corner-cab-right';
      const doorGroup = new THREE.Group();
      const basePos = p2w(4010, 2940, 715);
      doorGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      hits.push(addLocalBox(doorGroup, 4010, 2940, 715, 3998, 2700, 4014, 2942, 715, 1625, oakSlatMat, id));
      for (const sy of [2715, 2810, 2905]) {
        addLocalBox(doorGroup, 4010, 2940, 715, 4014, sy, 4020, Math.min(sy + 32, 2940), 720, 1620, platformTrim, id);
      }
      hits.push(addLocalBox(doorGroup, 4010, 2940, 715, 3998, 2700, 4014, 2942, 1635, 2545, oakSlatMat, id));
      for (const sy of [2715, 2810, 2905]) {
        addLocalBox(doorGroup, 4010, 2940, 715, 4014, sy, 4020, Math.min(sy + 32, 2940), 1640, 2540, platformTrim, id);
      }
      g.add(doorGroup);
      interactiveFurniture.push({
        id,
        name: '轉角櫃右側門',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: doorGroup, kind: 'hinge', basePos, closedRotY: 0, openRotY: -Math.PI * 0.55 }],
      });
    }

    // Stationary Piano-Bay Cavity Enclosure (Z: 498..692)
    // West enclosed sheet-music / pedal cubby (X: 2400..2596) + enclosing west cheek wall
    g.add(box(2400, 2350, 2418, 2682, 498, 692, oakSlatMat)); // West cubby outer cheek
    g.add(box(2578, 2350, 2596, 2682, 498, 692, oakSlatMat)); // Piano bay west enclosing cheek
    g.add(box(2400, 2682, 3988, 2690, 498, 692, oakSlatMat)); // Thin back panel behind cubby & piano bay (8 mm)
    // Upright sheet-music score books tucked neatly inside cubby
    g.add(box(2436, 2440, 2456, 2660, 498, 662, accentBlue));
    g.add(box(2462, 2445, 2484, 2660, 498, 650, creamPanel));
    g.add(box(2490, 2440, 2510, 2660, 498, 658, accentRust));
    // East enclosing cheek wall of piano bay + fluted NE rounded outer corner pillar (R=45 mm, Z: 498..692)
    g.add(box(3970, 2368, 3988, 2682, 498, 692, oakSlatMat)); // Piano bay east enclosing cheek
    g.add(box(3970, 2356, 3976, 2376, 498, 692, oakSlatMat)); // Flush return jamb
    g.add(curvedArcStrip(3975, 2395, 27, 39, 0, Math.PI / 2, 498, 692, oakSlatMat, 24));
    g.add(curvedArcStrip(3975, 2395, 39, 45, Math.PI * 0.08, Math.PI * 0.24, 502, 688, platformTrim, 10));
    g.add(curvedArcStrip(3975, 2395, 39, 45, Math.PI * 0.30, Math.PI * 0.46, 502, 688, platformTrim, 10));
    g.add(box(4002, 2395, 4014, 2682, 498, 692, oakSlatMat)); // Straight outer east panel
    for (const sy of [2420, 2515, 2610]) {
      g.add(box(4014, sy, 4020, sy + 32, 502, 688, platformTrim));
    }

    // Interactive Top-Section Enclosed Pull-Out Yamaha P-125 Piano Drawer (X: 2600..3966, Y: 2350..2674, Z: 500..684, opens North -Y)
    {
      const id = 'tvcab-piano-drawer';
      const pGroup = new THREE.Group();
      const basePos = p2w(3283, 2350, 500);
      pGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      const addP = (x1: number, y1: number, x2: number, y2: number, z1: number, z2: number, mat: THREE.Material) => {
        hits.push(addLocalBox(pGroup, 3283, 2350, 500, x1, y1, x2, y2, z1, z2, mat, id));
      };
      // 4-sided enclosed drawer box: tray base + half-hidden front fascia + full-height west/east side walls + rear wall
      addP(2600, 2350, 3966, 2674, 500, 516, matteWhite); // Tray base
      addP(2600, 2350, 3966, 2365, 500, 590, platformTrim); // Half-hidden front fascia
      addP(3178, 2344, 3388, 2350, 572, 587, darkBronzeFrame); // Center pull handle
      addP(2600, 2365, 2615, 2674, 500, 684, platformTrim); // Enclosed west drawer side wall
      addP(3951, 2365, 3966, 2674, 500, 684, platformTrim); // Enclosed east drawer side wall
      addP(2615, 2662, 3951, 2674, 500, 684, oakSlatMat); // Enclosed rear drawer wall
      // Yamaha P-125 (1326 × 295 × 166 mm, exact 5 mm side clearance + ~20 mm total depth wiggle/cable space)
      addP(2620, 2512, 3946, 2662, 516, 680, pianoBlack); // Rear main housing
      addP(2620, 2367, 2653, 2512, 516, 634, pianoBlack); // West cheek block
      addP(3913, 2367, 3946, 2512, 516, 634, pianoBlack); // East cheek block
      addP(2653, 2367, 3913, 2512, 516, 567, pianoBlack); // Lower keybed rail
      addP(2653, 2509, 3913, 2515, 617, 628, chrome); // Silver accent stripe
      addP(2673, 2552, 2973, 2642, 680, 684, darkGreyMetal); // Left speaker grille
      addP(3593, 2552, 3893, 2642, 680, 684, darkGreyMetal); // Right speaker grille
      addP(3048, 2542, 3208, 2582, 680, 685, lgSilver); // Control buttons
      addP(2653, 2369, 3913, 2511, 567, 600, pianoKeys); // 88-key white keybed
      const blackOffsets = [1, 2, 4, 5, 6];
      const semiW = 1260 / 52;
      for (let oct = 0; oct < 7; oct++) {
        for (const k of blackOffsets) {
          const kx = 2676 + (oct * 7 + k) * semiW;
          if (kx + 12 <= 3908) {
            addP(kx, 2415, kx + 12, 2509, 600, 616, pianoBlack);
          }
        }
      }
      g.add(pGroup);
      interactiveFurniture.push({
        id,
        name: 'Yamaha P-125 電鋼琴抽屜',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: pGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(0, 0, -0.34) }],
      });
    }

    // Samsung HW-Q950T Soundbar sitting DIRECTLY on the elevated TV cabinet quartz top (X: 2734..3966, aligned to Sofa X=3350, Z: 710..780)
    g.add(box(2734, 2455, 3966, 2593, 710, 780, soundbarCloth));
    g.add(box(2830, 2480, 3080, 2565, 780, 783, darkGreyMetal));
    g.add(box(3620, 2480, 3870, 2565, 780, 783, darkGreyMetal));
    g.add(box(3820, 2453, 3860, 2455, 737, 750, coolLed, false, false));

    // Wall-Mounted 55" LG CX OLED TV elevated +5 cm (X: 2736..3964, X_center=3350, Z: 850..1556)
    g.add(box(3150, 2645, 3550, 2665, 1020, 1280, darkGreyMetal));
    g.add(box(2812, 2616, 3888, 2651, 850, 1138, darkGreyMetal));
    g.add(box(2740, 2612, 3960, 2616, 852, 1554, darkGreyMetal));
    g.add(box(2736, 2606, 3964, 2612, 850, 1556, oledScreen));

    // 50 cm Base Study Cabinet (X: 1900..2400, Y: 2350..2690, Z: 30..692) — open above countertop (no enclosing side planks in Z: 710..1650)
    g.add(box(1900, 2682, 2400, 2690, 30, 710, oakSlatMat)); // Lower thin back panel
    g.add(box(1900, 2350, 1918, 2682, 30, 692, oakSlatMat)); // Lower west cheek
    g.add(box(2382, 2350, 2400, 2682, 30, 692, oakSlatMat)); // Lower east cheek
    g.add(box(1918, 2350, 2382, 2682, 586, 595, platformOak)); // Divider above bottom drawers

    // Bottom Section (Z: 34..584) — 3 Interactive Handleless Fluted Honey-Oak Pull-Out Drawers (+48 mm taller each tier, opening North -Y)
    for (const [idx, [dz1, dz2]] of (
      [
        [34, 212],
        [220, 398],
        [406, 584],
      ] as const
    ).entries()) {
      const id = `tv-study-drawer-${idx + 1}`;
      const dGroup = new THREE.Group();
      const basePos = p2w(2150, 2350, (dz1 + dz2) / 2);
      dGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      hits.push(addLocalBox(dGroup, 2150, 2350, (dz1 + dz2) / 2, 1906, 2356, 2394, 2366, dz1, dz2, oakSlatMat, id));
      addAlignedSlats(dGroup, 2150, 2350, (dz1 + dz2) / 2, 1912, 2388, dz1 + 4, dz2 - 4, id);
      hits.push(addLocalBox(dGroup, 2150, 2350, (dz1 + dz2) / 2, 1922, 2366, 2378, 2676, dz1 + 4, dz2 - 24, matteWhite, id));
      g.add(dGroup);
      interactiveFurniture.push({
        id,
        name: `書桌櫃底部抽屜 ${idx + 1}`,
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: dGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(0, 0, -0.3) }],
      });
    }

    // Interactive Half-Hidden Pull-Out Keyboard & Mouse Drawer (Z: 595..688, opens North -Y like Plan A Cabinet 2)
    {
      const id = 'tv-study-kb-drawer';
      const kGroup = new THREE.Group();
      const basePos = p2w(2150, 2350, 595);
      kGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      const addK = (x1: number, y1: number, x2: number, y2: number, z1: number, z2: number, mat: THREE.Material) => {
        hits.push(addLocalBox(kGroup, 2150, 2350, 595, x1, y1, x2, y2, z1, z2, mat, id));
      };
      addK(1920, 2352, 2380, 2676, 595, 610, matteWhite); // Tray base
      addK(1920, 2350, 2380, 2368, 595, 648, ashWood); // Half-hidden front fascia
      addK(2080, 2343, 2220, 2350, 626, 640, darkBronzeFrame); // Pull handle
      addK(1935, 2385, 2365, 2580, 610, 614, darkGreyMetal); // Desk mat
      addK(1945, 2405, 2255, 2520, 614, 632, lgSilver); // Keyboard chassis
      addK(1955, 2415, 2245, 2510, 632, 638, pianoKeys); // Keycaps
      addK(2288, 2420, 2353, 2520, 614, 642, pianoBlack); // Mouse
      g.add(kGroup);
      interactiveFurniture.push({
        id,
        name: '書桌鍵盤及滑鼠抽屜',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: kGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(0, 0, -0.28) }],
      });
    }

    // Open Study Zone (Z: 710..1650) — unified fluted TV feature wall backing, no enclosing vertical side planks
    // Open Laptop on Z=710 desk top facing North (-Y into living room, cleared in front of Y=2656 vertical slats)
    g.add(box(1995, 2395, 2305, 2595, 710, 724, lgSilver)); // Laptop base
    g.add(box(2020, 2465, 2280, 2565, 724, 727, pianoBlack)); // Keys
    g.add(box(2100, 2408, 2200, 2456, 724, 727, darkGreyMetal)); // Trackpad
    const studyLid = new THREE.Group();
    studyLid.position.copy(p2w(2150, 2595, 724));
    studyLid.rotation.x = 0.20; // Tilted slightly back facing North (-Y), top at Y≈2636 (20 mm clear of slats)
    const sLidBack = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.205, 0.008), lgSilver);
    sLidBack.position.set(0, 0.102, 0.004);
    sLidBack.castShadow = true;
    const sLidScreen = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.185, 0.003), laptopScreenMat);
    sLidScreen.position.set(0, 0.104, -0.001);
    studyLid.add(sLidBack, sLidScreen);
    g.add(studyLid);

    // Floating Open Shelf 1 (Z: 1040..1060, rounded NE R=35) holding Docked Nintendo Switch 2 + Mug
    g.add(roundedBox(1900, 2400, 2390, 2656, 1040, 1060, ashWood, { ne: 35 }));
    g.add(box(1973, 2456, 2174, 2508, 1060, 1175, pianoBlack)); // Switch 2 dock
    g.add(box(2056, 2454, 2092, 2456, 1105, 1135, darkGreyMetal)); // Dock emblem
    g.add(box(1980, 2475, 2168, 2490, 1072, 1176, oledScreen)); // Console screen
    g.add(box(1938, 2473, 1980, 2492, 1066, 1176, bikeCarbon)); // Left Joy-Con 2
    g.add(box(2168, 2473, 2210, 2492, 1066, 1176, bikeCarbon)); // Right Joy-Con 2
    g.add(box(1977, 2473, 1980, 2492, 1072, 1170, switchBlue)); // Left inner rail
    g.add(box(2168, 2473, 2171, 2492, 1072, 1170, switchCoral)); // Right inner rail
    g.add(box(1953, 2468, 1965, 2473, 1132, 1144, darkGreyMetal)); // Left stick
    g.add(box(2183, 2468, 2195, 2473, 1132, 1144, darkGreyMetal)); // Right stick
    const studyCup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.095, 14), ceramicCream);
    studyCup.position.copy(p2w(2305, 2495, 1107));
    g.add(studyCup);

    // Floating Open Shelf 2 (Z: 1350..1370, rounded NE R=35) between Switch 2 shelf and wall-mounted board-game cabinet
    g.add(roundedBox(1900, 2400, 2390, 2656, 1350, 1370, ashWood, { ne: 35 }));
    // 4 standing hardcover books
    g.add(box(1945, 2455, 1973, 2615, 1370, 1565, accentBlue));
    g.add(box(1976, 2455, 2002, 2615, 1370, 1548, accentRust));
    g.add(box(2005, 2455, 2033, 2615, 1370, 1572, creamPanel));
    g.add(box(2036, 2455, 2060, 2615, 1370, 1535, accentGold));
    // Stacked decorative notebooks/boxes
    g.add(box(2105, 2450, 2235, 2605, 1370, 1408, taupeFabric));
    g.add(box(2115, 2460, 2225, 2595, 1408, 1440, accentGreen));
    // Small ceramic pot + plant orb
    const shelfPot = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.085, 16), ceramicCream);
    shelfPot.position.copy(p2w(2315, 2515, 1412));
    shelfPot.castShadow = true;
    g.add(shelfPot);
    const shelfPlant = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), accentGreen);
    shelfPlant.position.copy(p2w(2315, 2515, 1475));
    shelfPlant.castShadow = true;
    g.add(shelfPlant);

    // Wall-Mounted Rounded-Corner Board-Game Cabinet (Z: 1650..2550, H=900 mm, +94 mm higher than 55" LG CX TV top Z=1556, NE R=45 mm)
    g.add(box(1900, 2350, 1918, 2665, 1650, 2550, oakSlatMat)); // West cheek
    g.add(box(2382, 2395, 2400, 2665, 1650, 2550, oakSlatMat)); // Straight east cheek stopping at R=45 curve
    g.add(curvedArcStrip(2355, 2395, 27, 45, 0, Math.PI / 2, 1650, 2550, oakSlatMat, 24)); // Curved NE corner pillar
    g.add(curvedArcStrip(2355, 2395, 45, 48, Math.PI * 0.08, Math.PI * 0.22, 1650, 2550, platformTrim, 10)); // Flute accent 1
    g.add(curvedArcStrip(2355, 2395, 45, 48, Math.PI * 0.28, Math.PI * 0.42, 1650, 2550, platformTrim, 10)); // Flute accent 2
    g.add(box(2350, 2350, 2360, 2372, 1650, 2550, oakSlatMat)); // Inner return jamb
    g.add(roundedBox(1900, 2350, 2400, 2665, 1650, 1668, oakSlatMat, { ne: 45 })); // Rounded bottom panel
    g.add(roundedBox(1918, 2368, 2382, 2665, 2090, 2108, oakSlatMat, { ne: 30 })); // Rounded middle internal shelf
    g.add(roundedBox(1900, 2350, 2400, 2665, 2532, 2550, oakSlatMat, { ne: 45 })); // Rounded top ceiling cap
    g.add(box(1920, 2375, 2345, 2395, 1638, 1650, warmLed, false, false)); // Warm under-cabinet task LED strip

    const movedGameBoxes: Array<[number, number, number, number, number, number, THREE.Material]> = [
      // Tier 1 (Z: 1668..2090) — vertical spines + flat stacks
      [1932, 2380, 2008, 2635, 1668, 1945, accentBlue],
      [2016, 2385, 2092, 2630, 1668, 1930, accentRust],
      [2100, 2380, 2178, 2635, 1668, 1945, accentGold],
      [2190, 2405, 2345, 2630, 1668, 1760, matteWhite],
      [2198, 2415, 2338, 2620, 1760, 1848, accentGreen],
      // Tier 2 (Z: 2108..2532) — flat stacks
      [1934, 2385, 2135, 2630, 2108, 2210, accentGreen],
      [1945, 2395, 2125, 2620, 2210, 2305, accentBlue],
      [2150, 2405, 2345, 2630, 2108, 2215, accentRust],
      [2158, 2415, 2338, 2620, 2215, 2310, accentGold],
    ];
    for (const [bx1, by1, bx2, by2, bz1, bz2, bmat] of movedGameBoxes) {
      g.add(box(bx1, by1, bx2, by2, bz1, bz2, bmat));
    }

    // Interactive Double Solid Fluted Wood Doors stopping cleanly before R=45 NE curve (Z: 1654..2544, opening outward North -Y)
    {
      const id = 'tv-boardgame-doors';
      const hitMeshes: THREE.Object3D[] = [];
      const addBgLeaf = (parent: THREE.Group, gx: number, gy: number, gz: number, x1: number, x2: number, handleX: number) => {
        hitMeshes.push(addLocalBox(parent, gx, gy, gz, x1, 2344, x2, 2364, 1654, 2544, oakSlatMat, id));
        for (let fx = x1 + 22; fx < x2 - 18; fx += 44) {
          addLocalBox(parent, gx, gy, gz, fx, 2341, fx + 12, 2344, 1666, 2532, platformTrim, id);
        }
        hitMeshes.push(addLocalBox(parent, gx, gy, gz, handleX, 2336, handleX + 12, 2344, 1715, 1915, matteBlack, id));
      };
      const leftDoor = new THREE.Group();
      const leftBase = p2w(1912, 2354, 1654);
      leftDoor.position.copy(leftBase);
      addBgLeaf(leftDoor, 1912, 2354, 1654, 1912, 2129, 2102);
      g.add(leftDoor);

      const rightDoor = new THREE.Group();
      const rightBase = p2w(2352, 2354, 1654);
      rightDoor.position.copy(rightBase);
      addBgLeaf(rightDoor, 2352, 2354, 1654, 2135, 2352, 2150);
      g.add(rightDoor);

      interactiveFurniture.push({
        id,
        name: '掛牆桌遊木門櫃',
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
      name: '轉角櫃底部前抽屜',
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
      name: '轉角櫃右側門',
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
  // Plan C shifts table +140 mm right (X: 1265..2065) & adds comfortable 60 mm gap between chairs and table on both sides
  {
    const id = 'living-alhult-table';
    const hits: THREE.Object3D[] = [];
    const dx = isPlanC ? 140 : 0;
    const chairGap = isPlanC ? 110 : 0;
    const lcxOff = isPlanC ? 30 : 0; // Left chairs X: 805..1205 in Plan C (50mm from sideboard, 60mm to table)
    const rcxOff = dx + chairGap; // Right chairs X: 2125..2525 in Plan C (60mm to table, 55mm to sofa)
    const tcx = 1525 + dx;

    // Static north tabletop half, apron & corner legs
    const nTop = box(1125 + dx, 255, 1925 + dx, 854.5, 715, 750, ashWood);
    nTop.userData = { furnitureId: id };
    g.add(nTop);
    hits.push(nTop);
    g.add(box(1175 + dx, 305, 1875 + dx, 854.5, 655, 715, ashWood));
    for (const lx of [1145 + dx, 1850 + dx]) {
      g.add(box(lx, 275, lx + 55, 330, 0, 715, ashWood));
    }

    // Static north pair of chairs (Y: 375..795)
    g.add(box(775 + lcxOff, 375, 1175 + lcxOff, 795, 430, 465, greigeMat));
    g.add(box(775 + lcxOff, 375, 815 + lcxOff, 795, 465, 820, ashWood));
    for (const cx of [790 + lcxOff, 1130 + lcxOff]) {
      for (const lcy of [390, 750]) {
        g.add(box(cx, lcy, cx + 30, lcy + 30, 0, 430, ashWood));
      }
    }
    g.add(box(1875 + rcxOff, 375, 2275 + rcxOff, 795, 430, 465, greigeMat));
    g.add(box(2235 + rcxOff, 375, 2275 + rcxOff, 795, 465, 820, ashWood));
    for (const cx of [1890 + rcxOff, 2230 + rcxOff]) {
      for (const lcy of [390, 750]) {
        g.add(box(cx, lcy, cx + 30, lcy + 30, 0, 430, ashWood));
      }
    }

    // Part 1: South tabletop half + apron + south corner legs (slides +500 mm south)
    const southHalfGroup = new THREE.Group();
    const southHalfBase = p2w(tcx, 1155, 715);
    southHalfGroup.position.copy(southHalfBase);
    hits.push(addLocalBox(southHalfGroup, tcx, 1155, 715, 1125 + dx, 855.5, 1925 + dx, 1455, 715, 750, ashWood, id));
    hits.push(addLocalBox(southHalfGroup, tcx, 1155, 715, 1175 + dx, 855.5, 1875 + dx, 1405, 655, 715, ashWood, id));
    for (const lx of [1145 + dx, 1850 + dx]) {
      hits.push(addLocalBox(southHalfGroup, tcx, 1155, 715, lx, 1380, lx + 55, 1435, 0, 715, ashWood, id));
    }
    g.add(southHalfGroup);

    // Part 2: Concealed butterfly center leaf (rises +55 mm & slides +250 mm south -> Y: 855.5..1354.5, Z: 715..750)
    const leafGroup = new THREE.Group();
    const leafBase = p2w(tcx, 855, 677);
    leafGroup.position.copy(leafBase);
    hits.push(addLocalBox(leafGroup, tcx, 855, 677, 1125 + dx, 605.5, 1925 + dx, 1104.5, 660, 695, ashWood, id));
    g.add(leafGroup);

    // Part 3: South pair of chairs slide +280 mm south (Y: 1195..1615)
    const southChairsGroup = new THREE.Group();
    const southChairsBase = p2w(tcx, 1125, 0);
    southChairsGroup.position.copy(southChairsBase);
    addLocalBox(southChairsGroup, tcx, 1125, 0, 775 + lcxOff, 915, 1175 + lcxOff, 1335, 430, 465, greigeMat, id);
    addLocalBox(southChairsGroup, tcx, 1125, 0, 775 + lcxOff, 915, 815 + lcxOff, 1335, 465, 820, ashWood, id);
    for (const cx of [790 + lcxOff, 1130 + lcxOff]) {
      for (const lcy of [930, 1290]) {
        addLocalBox(southChairsGroup, tcx, 1125, 0, cx, lcy, cx + 30, lcy + 30, 0, 430, ashWood, id);
      }
    }
    addLocalBox(southChairsGroup, tcx, 1125, 0, 1875 + rcxOff, 915, 2275 + rcxOff, 1335, 430, 465, greigeMat, id);
    addLocalBox(southChairsGroup, tcx, 1125, 0, 2235 + rcxOff, 915, 2275 + rcxOff, 1335, 465, 820, ashWood, id);
    for (const cx of [1890 + rcxOff, 2230 + rcxOff]) {
      for (const lcy of [930, 1290]) {
        addLocalBox(southChairsGroup, tcx, 1125, 0, cx, lcy, cx + 30, lcy + 30, 0, 430, ashWood, id);
      }
    }
    g.add(southChairsGroup);

    interactiveFurniture.push({
      id,
      name: 'IKEA ÅLHULT 餐枱（展開／收合）',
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
    // 2e (Plan C). Zone "W" — Full-Height 60 × 50 cm Wardrobe flush next to Bedroom 3 (X: 4395..4995, Y: 255..755, Z: 0..2550, facing South +Y)
    g.add(box(4395, 255, 4995, 272, 0, 2550, matteWhite)); // North back panel
    g.add(box(4395, 272, 4413, 755, 0, 2550, creamPanel)); // West side cheek
    g.add(box(4977, 272, 4995, 755, 0, 2550, creamPanel)); // East side cheek
    g.add(box(4395, 255, 4995, 755, 2532, 2550, creamPanel)); // Top ceiling cap
    g.add(box(4413, 272, 4977, 738, 2, 36, platformTrim)); // Base plinth
    for (const sz of [340, 680, 2120]) {
      g.add(box(4413, 272, 4977, 734, sz, sz + 18, matteWhite));
    }
    g.add(box(4413, 495, 4977, 515, 2040, 2060, chrome)); // Horizontal hanging rail
    for (const [gx, gmat] of [
      [4450, accentBlue],
      [4555, stoneWhite],
      [4660, accentRust],
      [4765, darkGreyMetal],
      [4870, accentGreen],
    ] as const) {
      g.add(box(gx, 345, gx + 54, 665, 1320, 2040, gmat));
    }
    g.add(box(4465, 325, 4915, 650, 358, 495, accentGold)); // Folded stack 1
    g.add(box(4465, 325, 4915, 650, 698, 825, accentGreen)); // Folded stack 2
    // Interactive double hinged cream doors (opening South +Y)
    {
      const id = 'zonew-wardrobe-door';
      const hitMeshes: THREE.Object3D[] = [];
      const westDoor = new THREE.Group();
      const westBase = p2w(4407, 745, 38);
      westDoor.position.copy(westBase);
      hitMeshes.push(addLocalBox(westDoor, 4407, 745, 38, 4399, 736, 4691, 756, 38, 2528, creamPanel, id));
      hitMeshes.push(addLocalBox(westDoor, 4407, 745, 38, 4656, 756, 4672, 764, 1020, 1280, platformTrim, id));
      g.add(westDoor);

      const eastDoor = new THREE.Group();
      const eastBase = p2w(4981, 745, 38);
      eastDoor.position.copy(eastBase);
      hitMeshes.push(addLocalBox(eastDoor, 4981, 745, 38, 4697, 736, 4989, 756, 38, 2528, creamPanel, id));
      hitMeshes.push(addLocalBox(eastDoor, 4981, 745, 38, 4716, 756, 4732, 764, 1020, 1280, platformTrim, id));
      g.add(eastDoor);

      interactiveFurniture.push({
        id,
        name: 'W 區衣櫃門（60×50 cm）',
        hitMeshes,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [
          { group: westDoor, kind: 'hinge', basePos: westBase, closedRotY: 0, openRotY: Math.PI * 0.48 },
          { group: eastDoor, kind: 'hinge', basePos: eastBase, closedRotY: 0, openRotY: -Math.PI * 0.48 },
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
      name: '1號櫃衣櫃門',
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
      name: `1號櫃底部抽屜 ${idx + 1}`,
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
      name: 'Yamaha P-125 電鋼琴抽屜',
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
      name: '2號櫃鍵盤及滑鼠抽屜',
      hitMeshes: hits,
      isOpen: false,
      currentT: 0,
      targetT: 0,
      parts: [{ group: kGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(0.28, 0, 0) }],
    });
  }
  } // end Plan A Cab 1 & Cab 2 vs Plan C Zone W Tower

  // 3. BEDROOM 3 (Full-room +350mm elevated storage cabinet platform + 122×190 mattress directly on top)
  if (!isPlanC) {
    g.add(box(5000, 250, 6415, 2165, 2, 350, platformOak)); // Main elevated storage deck
    // West riser drawer face & warm toe-kick cove LED in visible Section 3 doorway
    g.add(box(4996, 1620, 5000, 2145, 32, 335, platformTrim));
    g.add(box(4995, 1640, 4998, 2125, 315, 330, darkBronzeFrame));
    g.add(box(4995, 1620, 5000, 2145, 10, 22, warmLed, false, false));
  } else {
    // Plan C hollow +350mm platform carcass housing 2 interactive west-facing pull-out drawers (Y: 768..1452 & 1458..2142)
    g.add(box(5000, 250, 6415, 2165, 332, 350, platformOak)); // Continuous top deck slab
    g.add(box(5000, 250, 6415, 765, 2, 332, platformOak)); // Solid north core behind Zone W wardrobe
    g.add(box(5620, 765, 6415, 2165, 2, 332, platformOak)); // Solid east core behind drawer cavity
    g.add(box(5025, 765, 5620, 2165, 2, 32, platformTrim)); // Recessed toe-kick plinth
    g.add(box(5012, 768, 5022, 2142, 10, 22, warmLed, false, false)); // Toe-kick cove LED

    // Hollow drawer cavity carcass walls (Z: 32..332)
    g.add(box(5020, 765, 5620, 783, 32, 332, platformOak)); // North cheek
    g.add(box(5020, 1446, 5620, 1464, 32, 332, platformOak)); // Center divider
    g.add(box(5020, 2145, 5620, 2165, 32, 332, platformOak)); // South cheek (clears south baseboard Y: 2149..2164)
    g.add(box(5604, 783, 5620, 2145, 32, 332, matteWhite)); // Rear back panel
    g.add(box(5020, 783, 5604, 2145, 32, 46, matteWhite)); // Cavity floor
    g.add(box(5004, 1452, 5020, 1458, 34, 328, matteBlack)); // Center vertical shadow reveal strip

    // 2 Independently Interactive Pull-Out Under-Bed Storage Drawers (sliding West -X by 480 mm)
    const br3Drawers = [
      {
        id: 'br3-platform-drawer-north',
        name: '睡房 3 地台抽屜（左）',
        fy1: 768,
        fy2: 1452,
        by1: 788,
        by2: 1440,
        divY: 1114,
        linenA: beddingLight,
        linenB: taupeFabric,
      },
      {
        id: 'br3-platform-drawer-south',
        name: '睡房 3 地台抽屜（右）',
        fy1: 1458,
        fy2: 2142,
        by1: 1470,
        by2: 2138,
        divY: 1804,
        linenA: beddingAccent,
        linenB: stoneWhite,
      },
    ] as const;

    for (const d of br3Drawers) {
      const dGroup = new THREE.Group();
      const midY = (d.fy1 + d.fy2) / 2;
      const basePos = p2w(5000, midY, 181);
      dGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      const addD = (x1: number, y1: number, x2: number, y2: number, z1: number, z2: number, mat: THREE.Material) => {
        hits.push(addLocalBox(dGroup, 5000, midY, 181, x1, y1, x2, y2, z1, z2, mat, d.id));
      };
      addD(5000, d.fy1, 5020, d.fy2, 34, 328, platformTrim); // Front fascia
      addD(4997, d.fy1 + 20, 5000, d.fy2 - 20, 306, 322, darkBronzeFrame); // Top recessed pull bar
      addD(5020, d.by1, 5595, d.by2, 48, 62, matteWhite); // Drawer bottom
      addD(5020, d.by1, 5595, d.by1 + 14, 62, 282, matteWhite); // North side wall
      addD(5020, d.by2 - 14, 5595, d.by2, 62, 282, matteWhite); // South side wall
      addD(5581, d.by1, 5595, d.by2, 62, 282, matteWhite); // Back wall
      addD(5020, d.divY - 6, 5581, d.divY + 6, 62, 240, platformOak); // Center organizer divider
      // Neatly folded linens inside drawer
      addD(5070, d.by1 + 38, 5330, d.divY - 34, 62, 134, d.linenA);
      addD(5082, d.by1 + 48, 5318, d.divY - 44, 134, 198, d.linenB);
      addD(5355, d.by1 + 46, 5545, d.divY - 42, 62, 126, d.linenB);
      addD(5075, d.divY + 34, 5365, d.by2 - 38, 62, 140, d.linenB);
      addD(5090, d.divY + 46, 5350, d.by2 - 50, 140, 206, d.linenA);
      g.add(dGroup);
      interactiveFurniture.push({
        id: d.id,
        name: d.name,
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: dGroup, kind: 'slide', basePos, slideOffsetWorld: new THREE.Vector3(-0.48, 0, 0) }],
      });
    }
  }
  g.add(box(6415, 450, 6465, 2610, 2, 350, platformOak)); // Window recess platform
  if (!isPlanC) {
    g.add(box(6110, 2165, 6415, 2780, 2, 350, platformOak)); // SE alcove platform
  } else {
    // Plan C SE Alcove (X: 6110..6415, Y: 2165..2780):
    // 1. Hollow +350mm floor storage cavity + west-hinged interactive trapdoor
    g.add(box(6110, 2165, 6415, 2780, 2, 20, matteWhite)); // Cavity bottom floor
    // Perimeter rim walls (oak outer / top rim, white interior liner)
    g.add(box(6110, 2165, 6132, 2780, 20, 350, platformOak)); // West structural rim (hinge side)
    g.add(box(6393, 2165, 6415, 2780, 20, 350, platformOak)); // East rim
    g.add(box(6132, 2165, 6393, 2190, 20, 350, platformOak)); // North rim
    g.add(box(6132, 2755, 6393, 2780, 20, 350, platformOak)); // South rim
    // Subtle dark reveal lip just below lid seat
    g.add(box(6130, 2188, 6395, 2192, 330, 348, matteBlack));
    g.add(box(6130, 2753, 6395, 2757, 330, 348, matteBlack));
    g.add(box(6130, 2192, 6134, 2753, 330, 348, matteBlack));
    g.add(box(6391, 2192, 6395, 2753, 330, 348, matteBlack));
    // Packed storage bins inside the cavity (visible when trapdoor opens)
    g.add(box(6152, 2212, 6372, 2452, 20, 245, taupeFabric)); // North organizer box
    g.add(box(6164, 2224, 6360, 2440, 245, 262, creamPanel)); // North lid
    g.add(box(6152, 2480, 6372, 2732, 20, 230, accentGold)); // South travel box
    g.add(box(6164, 2492, 6360, 2720, 230, 248, creamPanel)); // South lid

    // Interactive West-Hinged Floor Storage Trapdoor (pivots upward ~83° clearing Z=720 platform by >110 mm)
    {
      const id = 'br3-alcove-trapdoor';
      const trapdoorGroup = new THREE.Group();
      const basePos = p2w(6132, 2472, 350);
      trapdoorGroup.position.copy(basePos);
      const hits: THREE.Object3D[] = [];
      hits.push(addLocalBox(trapdoorGroup, 6132, 2472, 350, 6134, 2192, 6391, 2753, 332, 350, platformOak, id));
      // Recessed bronze finger-pull handle near east edge
      hits.push(addLocalBox(trapdoorGroup, 6132, 2472, 350, 6352, 2430, 6378, 2515, 348, 353, darkBronzeFrame, id));
      hits.push(addLocalBox(trapdoorGroup, 6132, 2472, 350, 6358, 2440, 6372, 2505, 350, 354, matteBlack, id));
      // Two west-edge hinge knuckles
      hits.push(addLocalBox(trapdoorGroup, 6132, 2472, 350, 6132, 2270, 6142, 2315, 348, 352, darkBronzeFrame, id));
      hits.push(addLocalBox(trapdoorGroup, 6132, 2472, 350, 6132, 2630, 6142, 2675, 348, 352, darkBronzeFrame, id));
      g.add(trapdoorGroup);
      interactiveFurniture.push({
        id,
        name: '睡房 3 凹位地台儲物暗門',
        hitMeshes: hits,
        isOpen: false,
        currentT: 0,
        targetT: 0,
        parts: [{ group: trapdoorGroup, kind: 'hingeZ', basePos, closedRotZ: 0, openRotZ: Math.PI * 0.46 }],
      });
    }

    // 2. Floating Nightstand / Charging Platform Above Storage Floor (Z: 720..744, clears east curtain X=6398)
    g.add(box(6110, 2180, 6128, 2765, 696, 720, walnutWood)); // Concealed west wall cleat
    g.add(box(6128, 2762, 6388, 2780, 696, 720, walnutWood)); // Concealed south wall cleat
    g.add(box(6110, 2165, 6390, 2780, 720, 744, ashWood)); // Main oak platform slab
    g.add(box(6128, 2200, 6144, 2740, 714, 720, warmLed, false, false)); // Under-platform warm LED strip

    // 3. Wireless Phone Charger + Smartphone (North/front for bed reach, centered X=6225, Y=2255)
    const qiPad = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.050, 0.012, 24), pianoBlack);
    qiPad.position.copy(p2w(6225, 2255, 750));
    qiPad.castShadow = true;
    g.add(qiPad);
    const qiRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.0025, 8, 24), lgSilver);
    qiRing.rotation.x = Math.PI / 2;
    qiRing.position.copy(p2w(6225, 2255, 756));
    g.add(qiRing);
    g.add(box(6221, 2208, 6229, 2214, 754, 758, acCoolDot, false, false)); // Qi status LED dot
    // Sleek smartphone resting on pad
    g.add(box(6188, 2212, 6262, 2308, 756, 765, darkGreyMetal)); // Phone body
    g.add(box(6192, 2217, 6258, 2303, 764, 766, oledScreen, false, false)); // Screen face
    g.add(tube(6112, 2255, 749, 6178, 2255, 749, 2.6, matteBlack)); // Short USB-C power cord to west wall

    // 4. Small Bedside Japandi Lamp (Mid-north, centered X=6255, Y=2405, height ~255 mm -> Z: 744..1000)
    const br3LampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.058, 20), espressoCap);
    br3LampBase.position.copy(p2w(6255, 2405, 773));
    br3LampBase.castShadow = true;
    g.add(br3LampBase);
    const br3LampCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.030, 16), accentGold);
    br3LampCollar.position.copy(p2w(6255, 2405, 817));
    g.add(br3LampCollar);
    const br3LampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), warmLed);
    br3LampBulb.position.copy(p2w(6255, 2405, 885));
    g.add(br3LampBulb);
    const br3LampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.145, 24), beddingLight);
    br3LampShade.position.copy(p2w(6255, 2405, 915));
    br3LampShade.castShadow = true;
    g.add(br3LampShade);
    const br3LampFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.014, 16), espressoCap);
    br3LampFinial.position.copy(p2w(6255, 2405, 992));
    g.add(br3LampFinial);

    // 5. West-Wall Backpack Hook Rail & Hanging Backpack (South half of alcove, above platform)
    g.add(box(6110, 2495, 6126, 2765, 1355, 1408, oakSlatMat));
    for (const hy of [2535, 2638]) {
      g.add(box(6126, hy - 6, 6162, hy + 6, 1368, 1380, darkBronzeFrame));
      g.add(box(6154, hy - 6, 6163, hy + 6, 1368, 1396, darkBronzeFrame));
    }
    // Everyday backpack hanging centered on the south hook (Y=2638)
    g.add(box(6152, 2634, 6168, 2642, 1352, 1386, espressoCap)); // Top hang loop
    g.add(box(6132, 2530, 6266, 2745, 930, 1352, darkGreyMetal)); // Main pack body
    g.add(box(6266, 2548, 6286, 2727, 975, 1175, matteBlack)); // Front zip pocket
    g.add(box(6284, 2560, 6289, 2715, 1152, 1160, lgSilver)); // Zip pull accent
    g.add(box(6128, 2560, 6136, 2588, 1010, 1330, matteBlack)); // Shoulder strap L
    g.add(box(6128, 2686, 6136, 2714, 1010, 1330, matteBlack)); // Shoulder strap R

    // 6. Upper Ceiling-Suspended / West-Wall Clothes Rail & 4 Hanging Garments (strictly west of curtain X=6398)
    g.add(box(6110, 2445, 6124, 2505, 2250, 2310, darkBronzeFrame)); // West wall mounting flange
    g.add(box(6350, 2450, 6395, 2500, 2538, 2550, darkBronzeFrame)); // Ceiling flange (west of curtain)
    g.add(tube(6375, 2475, 2545, 6375, 2475, 2280, 9, darkBronzeFrame)); // Vertical drop suspension rod
    g.add(tube(6115, 2475, 2280, 6380, 2475, 2280, 11, darkBronzeFrame)); // Horizontal hanging rail
    const br3Garments = [
      { x: 6155, zBot: 1510, mat: taupeFabric },
      { x: 6212, zBot: 1545, mat: beddingLight },
      { x: 6269, zBot: 1515, mat: darkGreyMetal },
      { x: 6326, zBot: 1575, mat: accentRust },
    ] as const;
    for (const gm of br3Garments) {
      g.add(tube(gm.x, 2475, 2280, gm.x, 2475, 2252, 3, darkBronzeFrame)); // Hanger hook
      g.add(tube(gm.x, 2475, 2252, gm.x, 2272, 2210, 3.5, darkBronzeFrame)); // Shoulder bar N
      g.add(tube(gm.x, 2475, 2252, gm.x, 2678, 2210, 3.5, darkBronzeFrame)); // Shoulder bar S
      g.add(box(gm.x - 19, 2270, gm.x + 19, 2680, gm.zBot, 2210, gm.mat)); // Draped garment
    }
  }
  // Double mattress (1220 × 1900 mm) & vertical-channel taupe headboard placed directly on the +350 mm elevated floor
  // Plan C shifts west edge +50 mm to X=5245 to reserve a 65 mm pocket between BR3 sliding door (X=5180) and bed for privacy curtains
  const br3BedX1 = isPlanC ? 5245 : 5195;
  const br3BedHeroGroup = new THREE.Group();
  br3BedHeroGroup.name = 'Hero_Bedding_BR3';
  br3BedHeroGroup.add(box(br3BedX1, 255, 6415, 2155, 351, 550, beddingLight));
  br3BedHeroGroup.add(box(6415, 450, 6465, 2155, 351, 550, beddingLight)); // Flush extension into east window recess wall (X=6465)
  br3BedHeroGroup.add(box(br3BedX1, 820, 6415, 2150, 551, 585, beddingAccent));
  br3BedHeroGroup.add(box(6415, 820, 6465, 2150, 551, 585, beddingAccent)); // Flush duvet extension to east window wall (X=6465)
  br3BedHeroGroup.add(box(br3BedX1 + 65, 315, br3BedX1 + 545, 565, 551, 635, stoneWhite)); // Left pillow
  br3BedHeroGroup.add(box(isPlanC ? 5890 : 5865, 315, isPlanC ? 6360 : 6345, 565, 551, 635, stoneWhite)); // Right pillow
  g.add(br3BedHeroGroup);
  g.add(box(br3BedX1, 255, 6415, 272, 351, 1220, oakSlatMat)); // Half-height warm honey-oak backing panel
  g.add(box(br3BedX1 + 20, 272, 6395, 305, 540, 1140, headboardTaupe)); // Vertical-channel taupe padded headboard
  g.add(box(br3BedX1 + 15, 260, 6400, 276, 1220, 1236, warmLed, false, false)); // Concealed warm linear LED
  // Split-Type Indoor Air Conditioner #2 — Bedroom 3 (top wall above headboard, facing South +Y)
  addSplitAC(5405, 252, 6205, 457, 2150, 2440, 'south');
  // Outdoor Multi-Split Condenser Unit on Upper A/C Hood (topmost window transom Z: 1880..2460)
  addOutdoorCondenser(6665, 480, 7035, 1110, 1880);

  // Plan C Interactable Pleated Linen Curtains (BR1, BR2, BR3 windows + BR3 sliding-door privacy curtain)
  if (isPlanC) {
    const addInteractableCurtain = (
      id: string,
      groupName: string,
      name: string,
      axis: 'x' | 'z',
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      z1: number,
      z2: number,
      pleatCount: number,
      openScale: number
    ) => {
      const curtainHeroGroup = new THREE.Group();
      curtainHeroGroup.name = groupName;
      // Matte-black ceiling/reveal curtain track rail
      curtainHeroGroup.add(box(x1, y1, x2, y2, z2 - 20, z2, darkBronzeFrame));

      const hitMeshes: THREE.Object3D[] = [];
      const parts: InteractiveFurnitureHandle['parts'] = [];

      const buildLeaf = (lx1: number, ly1: number, lx2: number, ly2: number, anchorX: number, anchorY: number) => {
        const grp = new THREE.Group();
        const basePos = p2w(anchorX, anchorY, z1);
        grp.position.copy(basePos);
        if (axis === 'x') {
          const w = lx2 - lx1;
          const pw = w / pleatCount;
          for (let i = 0; i < pleatCount; i++) {
            const px1 = lx1 + i * pw;
            const px2 = px1 + pw * 1.04;
            const depthOff = i % 2 === 0 ? 0 : 12;
            const mat = i % 2 === 0 ? curtainLinen : curtainPleat;
            hitMeshes.push(
              addLocalBox(grp, anchorX, anchorY, z1, px1, ly1 + depthOff, px2, ly2 - (12 - depthOff), z1, z2 - 20, mat, id)
            );
          }
          grp.scale.x = openScale;
          parts.push({ group: grp, kind: 'curtainX', basePos, closedScale: 1.0, openScale });
        } else {
          const l = ly2 - ly1;
          const pl = l / pleatCount;
          for (let i = 0; i < pleatCount; i++) {
            const py1 = ly1 + i * pl;
            const py2 = py1 + pl * 1.04;
            const depthOff = i % 2 === 0 ? 0 : 12;
            const mat = i % 2 === 0 ? curtainLinen : curtainPleat;
            hitMeshes.push(
              addLocalBox(grp, anchorX, anchorY, z1, lx1 + depthOff, py1, lx2 - (12 - depthOff), py2, z1, z2 - 20, mat, id)
            );
          }
          grp.scale.z = openScale;
          parts.push({ group: grp, kind: 'curtainZ', basePos, closedScale: 1.0, openScale });
        }
        curtainHeroGroup.add(grp);
      };

      if (axis === 'x') {
        const midX = (x1 + x2) / 2;
        buildLeaf(x1 + 3, y1, midX, y2, x1 + 3, (y1 + y2) / 2);
        buildLeaf(midX, y1, x2 - 3, y2, x2 - 3, (y1 + y2) / 2);
      } else {
        const midY = (y1 + y2) / 2;
        buildLeaf(x1, y1 + 3, x2, midY, (x1 + x2) / 2, y1 + 3);
        buildLeaf(x1, midY, x2, y2 - 3, (x1 + x2) / 2, y2 - 3);
      }

      g.add(curtainHeroGroup);
      interactiveFurniture.push({
        id,
        name,
        hitMeshes,
        isOpen: true,
        currentT: 1,
        targetT: 1,
        parts,
      });
    };

    // BR1 South Window Reveal Curtains (clears loft bed Y<=4765, matches Z: 950..2350)
    addInteractableCurtain('br1-window-curtain', 'Hero_Curtain_BR1', '睡房 1 窗簾', 'x', 4385, 4795, 4845, 4855, 962, 2348, 6, 0.24);
    // BR2 East Window Curtains (ceiling-to-bedtop)
    addInteractableCurtain('br2-window-curtain', 'Hero_Curtain_BR2', '睡房 2 窗簾', 'z', 6398, 2872, 6456, 4572, 585, 2548, 12, 0.2);
    // BR3 East Window Curtains (ceiling-to-mattress)
    addInteractableCurtain('br3-window-curtain', 'Hero_Curtain_BR3_Win', '睡房 3 窗簾', 'z', 6398, 455, 6456, 2605, 590, 2548, 14, 0.18);
    // BR3 Privacy Curtains between 3-Section Sliding Door (X=5180) and Bed (X=5245)
    addInteractableCurtain('br3-door-curtain', 'Hero_Curtain_BR3_Door', '睡房 3 趟門私隱簾', 'z', 5188, 258, 5236, 2158, 360, 2548, 14, 0.16);
  }

  // 4. BEDROOM 2 (Bed vertical ADJACENT TO RIGHT WINDOWS -> vertical arm of "L" · Dusty Blush-Pink Accent)
  // Raised storage platform single bed (910 × 1900 mm along right window)
  g.add(box(5545, 2865, 6455, 4765, 0, 380, platformOak));
  g.add(box(5542, 2865, 5548, 4765, 12, 24, warmLed, false, false)); // Under-bed warm linear LED
  const br2BedHeroGroup = new THREE.Group();
  br2BedHeroGroup.name = 'Hero_Bedding_BR2';
  br2BedHeroGroup.add(box(5575, 2905, 6415, 4725, 380, 540, blushBedding));
  br2BedHeroGroup.add(box(5575, 3530, 6415, 4725, 541, 575, beddingLight));
  g.add(br2BedHeroGroup);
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
      name: '睡房 2 衣櫃門',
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
  // Warm honey-oak upper wall cladding along left wall & south wall (split cleanly around BR1 lightwell window X: 4380..4850)
  g.add(box(3542, 3705, 3552, 4770, 1580, 2550, lilacWall, false, true));
  g.add(box(3553, 4760, 4380, 4770, 1580, 2550, lilacWall, false, true));
  g.add(box(4850, 4760, 5495, 4770, 1580, 2550, lilacWall, false, true));
  g.add(box(4380, 4760, 4850, 4770, 2350, 2550, lilacWall, false, true));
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
  const chairHeroGroup = new THREE.Group();
  chairHeroGroup.name = 'Hero_GamingChair_BR1';
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    const ax = 4400 + Math.cos(a) * 260;
    const ay = 4235 + Math.sin(a) * 260;
    chairHeroGroup.add(tube(4400, 4235, 58, ax, ay, 42, 16, darkGreyMetal));
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.032, 14), bikeTire);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.copy(p2w(ax, ay, 22));
    chairHeroGroup.add(wheel);
  }
  chairHeroGroup.add(tube(4400, 4235, 55, 4400, 4235, 420, 22, chrome)); // Gas lift cylinder
  chairHeroGroup.add(box(4195, 4050, 4555, 4420, 420, 485, pianoBlack)); // Bucket seat cushion
  chairHeroGroup.add(box(4195, 4015, 4555, 4060, 445, 520, bikeAccent)); // Seat bolster N
  chairHeroGroup.add(box(4195, 4410, 4555, 4455, 445, 520, bikeAccent)); // Seat bolster S
  for (const [ay1, ay2] of [
    [3985, 4035],
    [4435, 4485],
  ] as const) {
    chairHeroGroup.add(box(4370, ay1 + 10, 4410, ay2 - 10, 485, 645, darkGreyMetal)); // Armrest stem
    chairHeroGroup.add(box(4260, ay1, 4515, ay2, 645, 670, darkGreyMetal)); // Padded arm top
  }
  chairHeroGroup.add(box(4525, 4055, 4600, 4415, 485, 1210, pianoBlack)); // High ergonomic backrest
  chairHeroGroup.add(box(4520, 4015, 4595, 4060, 760, 1080, bikeAccent)); // Shoulder wing N
  chairHeroGroup.add(box(4520, 4410, 4595, 4455, 760, 1080, bikeAccent)); // Shoulder wing S
  chairHeroGroup.add(box(4475, 4095, 4525, 4375, 555, 665, bikeAccent)); // Lumbar pillow
  chairHeroGroup.add(box(4480, 4125, 4525, 4345, 1055, 1145, bikeAccent)); // Headrest pillow
  g.add(chairHeroGroup);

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
      name: '睡房 1 衣櫃趟門（北）',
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
      name: '睡房 1 衣櫃趟門（南）',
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

  // 6. KITCHEN L-SHAPED COUNTER (Plan A/C: Walnut lower cabinets + pure white quartz + matte black cooktop & hood)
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

  // Continuous L-Shaped Stone Countertop (Z: 815..850) with recessed cutout for Sink at Location B
  g.add(box(230, 4090, 830, 4840, 815, 850, stoneWhite)); // Left arm north of sink
  g.add(box(230, 4840, 330, 5440, 815, 850, stoneWhite)); // Left arm west of sink
  g.add(box(730, 4840, 830, 5440, 815, 850, stoneWhite)); // Left arm east of sink
  g.add(box(230, 5440, 830, 5550, 815, 850, stoneWhite)); // Left arm south of sink
  g.add(box(230, 5550, 1895, 6145, 815, 850, stoneWhite)); // South arm full width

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

  if (!isPlanC) {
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
  } else {
    // Plan C: Electric Rice Cooker & Electric Water Kettle on SW countertop (replaces lower L-shelf)
    // Electric Rice Cooker (X: 555..815, Y: 5765..6065, Z: 850..1075, facing North -Y)
    for (const [fx, fy] of [
      [598, 5810],
      [772, 5810],
      [598, 6020],
      [772, 6020],
    ] as const) {
      g.add(box(fx - 12, fy - 12, fx + 12, fy + 12, 850, 858, matteBlack));
    }
    g.add(roundedBox(562, 5772, 808, 6058, 858, 882, darkGreyMetal, { nw: 36, ne: 36, se: 36, sw: 36 })); // Base skirt
    g.add(roundedBox(557, 5767, 813, 6063, 882, 1014, whiteAppliance, { nw: 38, ne: 38, se: 38, sw: 38 })); // Main IH body
    g.add(roundedBox(555, 5765, 815, 6065, 1012, 1022, chrome, { nw: 39, ne: 39, se: 39, sw: 39 })); // Waist trim ring
    g.add(roundedBox(561, 5771, 809, 6059, 1022, 1060, whiteAppliance, { nw: 36, ne: 36, se: 36, sw: 36 })); // Hinged lid
    g.add(roundedBox(585, 5860, 785, 6035, 1058, 1063, pianoBlack, { nw: 20, ne: 20, se: 20, sw: 20 })); // Top glossy inlay
    // Front digital control panel & LED readout
    g.add(box(600, 5774, 770, 5852, 1056, 1064, blackGlass));
    g.add(box(648, 5792, 722, 5816, 1063, 1066, acCoolDot, false, false));
    for (const bx of [618, 646, 724, 752]) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 12), chrome);
      btn.position.copy(p2w(bx, 5832, 1065));
      g.add(btn);
    }
    // Front lid-release push button
    g.add(box(662, 5761, 708, 5776, 1016, 1034, chrome));
    // Rear top circular steam vent cap
    const ventCap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.014, 20), darkGreyMetal);
    ventCap.position.copy(p2w(685, 5985, 1067));
    g.add(ventCap);
    const ventRecess = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.016, 16), matteBlack);
    ventRecess.position.copy(p2w(685, 5985, 1067));
    g.add(ventRecess);
    // Rear hinge block
    g.add(box(635, 6058, 735, 6074, 995, 1052, darkGreyMetal));

    // Electric Water Kettle (centered at 400, 5635, Z: 850..1105, spout facing East +X, handle on West -X)
    const kettleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.092, 0.024, 24), matteBlack);
    kettleBase.position.copy(p2w(400, 5635, 862));
    kettleBase.castShadow = true;
    kettleBase.receiveShadow = true;
    g.add(kettleBase);
    g.add(box(484, 5628, 490, 5642, 858, 866, warmLed, false, false)); // Power indicator LED
    const kettleRing = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.085, 0.012, 24), chrome);
    kettleRing.position.copy(p2w(400, 5635, 880));
    g.add(kettleRing);
    const kettleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.083, 0.196, 28), lgSilver);
    kettleBody.position.copy(p2w(400, 5635, 978));
    kettleBody.castShadow = true;
    kettleBody.receiveShadow = true;
    g.add(kettleBody);
    g.add(box(392, 5556, 408, 5564, 910, 1045, smokedGlass)); // North water-level gauge window
    const kettleLid = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.069, 0.018, 24), matteBlack);
    kettleLid.position.copy(p2w(400, 5635, 1085));
    kettleLid.castShadow = true;
    g.add(kettleLid);
    const kettleBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 16), chrome);
    kettleBtn.position.copy(p2w(400, 5635, 1098));
    g.add(kettleBtn);
    // Angled pouring spout pointing East (+X)
    g.add(tube(458, 5635, 1018, 496, 5635, 1068, 12, lgSilver));
    g.add(box(486, 5623, 502, 5647, 1060, 1076, chrome));
    // Ergonomic D-handle on West (-X) + boil switch tab
    g.add(tube(334, 5635, 1058, 294, 5635, 1058, 8, matteBlack));
    g.add(tube(294, 5635, 1058, 298, 5635, 912, 9, matteBlack));
    g.add(tube(298, 5635, 912, 326, 5635, 912, 8, matteBlack));
    g.add(box(286, 5626, 304, 5644, 892, 908, chrome));
  }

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

  if (isPlanC) {
    // Style 1 — Japandi Travertine & Warm Oak Spa vanity, fluted oak cabinet & basin-aligned mirror
    const bathTravertineTex = createTravertineSlabTexture();
    const bathTravertineCounter = new THREE.MeshStandardMaterial({
      name: 'mat_bath_travertine_counter',
      map: bathTravertineTex,
      color: '#ffffff',
      roughness: 0.36,
      metalness: 0.03,
      envMapIntensity: 0.85,
    });
    applyPbrMaps(bathTravertineCounter, 'marble_tile', {
      albedo: false,
      normal: true,
      roughness: true,
      normalScale: 0.18,
      roughnessValue: 0.68,
      envMapIntensity: 0.85,
      isDisposed,
    });
    const bathLightOak = new THREE.MeshStandardMaterial({
      name: 'mat_bath_warm_oak',
      color: '#caa074',
      roughness: 0.5,
      metalness: 0.02,
      envMapIntensity: 0.7,
    });
    applyHoneyOak(bathLightOak);
    const bathLightOakFlute = new THREE.MeshStandardMaterial({
      name: 'mat_bath_oak_flute',
      color: '#b58a5e',
      roughness: 0.54,
      metalness: 0.02,
      envMapIntensity: 0.7,
    });
    applyHoneyOak(bathLightOakFlute);
    const champagneGold = new THREE.MeshStandardMaterial({
      name: 'mat_champagne_gold',
      color: '#dfc28a',
      roughness: 0.26,
      metalness: 0.82,
      envMapIntensity: 1.2,
    });
    const bathMirrorMat = new THREE.MeshStandardMaterial({
      name: 'mat_mirror_glass',
      color: '#f0f4f8',
      roughness: 0.04,
      metalness: 0.96,
      envMapIntensity: 1.4,
    });
    const amberBottleMat = new THREE.MeshStandardMaterial({
      name: 'mat_amber_bottle',
      color: '#6b3e1f',
      roughness: 0.22,
      metalness: 0.08,
    });
    disposables.push(
      bathTravertineTex,
      bathTravertineCounter,
      bathLightOak,
      bathLightOakFlute,
      champagneGold,
      bathMirrorMat,
      amberBottleMat
    );

    // Continuous honed cream-beige travertine sintered-stone countertop & rear upstand (Z: 855..895)
    g.add(box(2650, 2782, 3448, 3315, 855, 895, bathTravertineCounter)); // Deep right span over washer & deep cab
    g.add(box(1993, 2782, 2650, 3002, 855, 895, bathTravertineCounter)); // Slim left span behind open 65 cm door
    g.add(box(1993, 2782, 3448, 2800, 895, 955, bathTravertineCounter)); // North backsplash curb

    // Crisp White Rectangular Countertop Vessel Sink Basin (X: 2895..3395, center X=3145) + Brushed Champagne-Gold Faucet
    g.add(box(2895, 2875, 3395, 3245, 895, 920, ceramicCream)); // Basin floor
    g.add(box(2895, 2875, 3395, 2905, 920, 1020, ceramicCream)); // North rim
    g.add(box(2895, 3215, 3395, 3245, 920, 1020, ceramicCream)); // South rim
    g.add(box(2895, 2905, 2925, 3215, 920, 1020, ceramicCream)); // West rim
    g.add(box(3365, 2905, 3395, 3215, 920, 1020, ceramicCream)); // East rim
    const drainCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.006, 20), champagneGold);
    drainCap.position.copy(p2w(3145, 3060, 922));
    g.add(drainCap);
    const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.22, 20), champagneGold);
    faucetStem.position.copy(p2w(3145, 2830, 1005));
    g.add(faucetStem);
    g.add(box(3135, 2830, 3155, 2955, 1085, 1103, champagneGold)); // Spout
    g.add(box(3158, 2826, 3192, 2836, 1066, 1078, champagneGold)); // Side lever

    // Basin-Aligned Japandi LED Mirror Cabinet (X: 2650..3445, Z: 1220..1980)
    // Right: Main 600mm Mirror Leaf (X: 2845..3445, center X=3145 — dead-center aligned with basin, faucet & washer)
    g.add(box(2845, 2782, 3445, 2895, 1220, 1980, bathLightOak)); // Mirror cabinet carcass
    g.add(box(2850, 2895, 3440, 2902, 1225, 1975, bathMirrorMat)); // Mirror pane
    const planCMirror = createPlanarMirror({
      widthM: 0.55,
      heightM: 0.744,
      position: p2w(3145, 2903.5, 1600),
      rotationY: 0,
    });
    g.add(planCMirror);
    planarMirrors.push(planCMirror);
    g.add(box(2852, 2902, 2868, 2908, 1235, 1965, warmLed, false, false)); // Left 3000K LED strip (-285mm from center)
    g.add(box(3422, 2902, 3438, 2908, 1235, 1965, warmLed, false, false)); // Right 3000K LED strip (+285mm from center)

    // Left: Integrated Warm-Oak Open Shelf Niche (X: 2650..2845, aligned above fluted side cabinet, clears open 65cm door)
    g.add(box(2650, 2782, 2845, 2796, 1220, 1980, bathLightOak)); // Back panel
    g.add(box(2650, 2796, 2666, 2895, 1220, 1980, bathLightOak)); // Left side wall
    g.add(box(2666, 2796, 2845, 2895, 1964, 1980, bathLightOak)); // Top panel
    g.add(box(2666, 2796, 2845, 2895, 1220, 1236, bathLightOak)); // Bottom panel
    g.add(box(2666, 2796, 2845, 2892, 1590, 1606, bathLightOak)); // Mid shelf
    // Subtle spa styling inside niche: folded ivory linen towels & amber/ceramic soap bottles
    g.add(box(2690, 2816, 2820, 2882, 1606, 1636, beddingLight));
    g.add(box(2696, 2820, 2814, 2880, 1636, 1666, beddingAccent));
    const amberPump = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.125, 16), amberBottleMat);
    amberPump.position.copy(p2w(2722, 2848, 1299));
    g.add(amberPump);
    const amberCap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.026, 12), champagneGold);
    amberCap.position.copy(p2w(2722, 2848, 1374));
    g.add(amberCap);
    const ceramicBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.092, 16), ceramicCream);
    ceramicBottle.position.copy(p2w(2790, 2852, 1282));
    g.add(ceramicBottle);

    // Under-Platform Fluted Warm-Oak Storage Cabinet (using all empty space under platform)
    g.add(box(1993, 2782, 2840, 2990, 2, 30, bathLightOakFlute)); // Base plinth (rear slim)
    g.add(box(2650, 2990, 2840, 3295, 2, 30, bathLightOakFlute)); // Base plinth (deep side)
    g.add(box(2650, 2782, 2840, 3300, 30, 855, bathLightOak)); // Deep cabinet beside washer
    g.add(box(2654, 3300, 2836, 3306, 36, 850, bathLightOak)); // Deep cab south door
    for (let i = 0; i < 9; i++) {
      const fx = 2660 + i * 20;
      const fy2 = i % 2 === 0 ? 3312 : 3310;
      g.add(box(fx, 3306, fx + 10, fy2, 42, 844, bathLightOakFlute, false, true)); // Vertical oak flutes
    }
    g.add(box(2662, 3312, 2672, 3322, 620, 770, champagneGold)); // Brushed champagne-gold vertical pull

    g.add(box(1993, 2782, 2650, 2992, 30, 855, bathLightOak)); // Slim cabinet behind 65 cm door
    g.add(box(1998, 2992, 2318, 2998, 36, 850, bathLightOak)); // Slim door L
    g.add(box(2324, 2992, 2646, 2998, 36, 850, bathLightOak)); // Slim door R
    for (let x = 2006; x <= 2304; x += 22) {
      g.add(box(x, 2998, x + 10, 3003, 42, 844, bathLightOakFlute, false, true)); // Slim door L flutes
    }
    for (let x = 2334; x <= 2632; x += 22) {
      g.add(box(x, 2998, x + 10, 3003, 42, 844, bathLightOakFlute, false, true)); // Slim door R flutes
    }
    g.add(box(2290, 3003, 2304, 3011, 620, 760, champagneGold)); // Pull L
    g.add(box(2338, 3003, 2352, 3011, 620, 760, champagneGold)); // Pull R
  } else {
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
    const planAMirror = createPlanarMirror({
      widthM: 0.597,
      heightM: 0.744,
      position: p2w(2954.5, 2903.5, 1600),
      rotationY: 0,
    });
    g.add(planAMirror);
    planarMirrors.push(planAMirror);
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
  }

  return g;
}
