import * as THREE from 'three';
import { initSafeRectAreaLights } from './patchThreeShaders';
import type { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { Sky } from 'three/examples/jsm/objects/Sky.js';
import {
  EXTERIOR_FEATURES,
  FIXTURES,
  FLAT_METADATA,
  WINDOWS,
  type DoorSpec,
} from '../data/flat15';
import { getPlanConfig, type PlanId } from '../data/plans';
import { buildNobleFurniture } from './buildFurniture';
import { buildWuiHeiSiteContext } from './buildSiteContext';
import { mergeStaticGroupByMaterial } from './mergeStaticMeshes';
import { createPlanarMirror } from './planarMirror';
import {
  applyMeterBoxUVs,
  applyPbrMaps,
  createConcreteScreedTexture,
  createMarbleTileTexture,
  createOakFloorTexture,
  createTileTexture,
  createTravertineFloorTexture,
  createTravertineWallTexture,
  createWallPlasterTexture,
} from './textures';

export type FinishMode = 'oak' | 'bare';
export type GraphicsQuality = 'lite' | 'standard' | 'high' | 'ultra';
export type SunSeason = 'summer' | 'equinox' | 'winter';
export type ShadowScope = 'auto' | 'flat' | 'site';
export type EffectiveShadowScope = 'flat' | 'site';

export interface SolarPositionInfo {
  altitudeDeg: number;
  azimuthDeg: number;
  isDaylight: boolean;
  compassLabel: string;
  dirToSun: THREE.Vector3;
}

const COMPASS_16 = [
  '北', '北東北', '東北', '東東北', '東', '東東南', '東南', '南東南',
  '南', '南西南', '西南', '西西南', '西', '西西北', '西北', '北西北',
] as const;

const SEASON_PARAMS: Record<SunSeason, { declDeg: number; eqTimeMin: number }> = {
  summer: { declDeg: 23.44, eqTimeMin: -1.5 },   // Jun 21 solstice
  equinox: { declDeg: 0.0, eqTimeMin: 0.0 },     // Mar 21 / Sep 23
  winter: { declDeg: -23.44, eqTimeMin: 1.8 },   // Dec 21 solstice
};

/**
 * Computes astronomical solar altitude, compass azimuth, and Three.js world unit direction
 * vector for Wui Hei Court, Kam Tin, Hong Kong (22.43° N, 114.07° E, HKT UTC+8).
 * Flat 15 main east facade faces ESE (120°), mapped to world +X (+Z = SSW 210°).
 */
export function computeHongKongSun(
  hour: number,
  season: SunSeason = 'equinox'
): SolarPositionInfo {
  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;
  const latRad = 22.43 * DEG2RAD;
  const lonOffsetMin = (114.07 - 120.0) * 4.0; // -23.72 min relative to UTC+8 meridian
  const { declDeg, eqTimeMin } = SEASON_PARAMS[season];
  const declRad = declDeg * DEG2RAD;

  const solarTime = hour + (lonOffsetMin + eqTimeMin) / 60.0;
  const hourAngleRad = (solarTime - 12.0) * 15.0 * DEG2RAD;

  const sinAlt =
    Math.sin(latRad) * Math.sin(declRad) +
    Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const altitudeDeg = altRad * RAD2DEG;

  const eastComp = -Math.cos(declRad) * Math.sin(hourAngleRad);
  const northComp =
    Math.sin(declRad) * Math.cos(latRad) -
    Math.cos(declRad) * Math.sin(latRad) * Math.cos(hourAngleRad);
  const azimuthDeg = ((Math.atan2(eastComp, northComp) * RAD2DEG) + 360) % 360;

  const relAzRad = (azimuthDeg - 120.0) * DEG2RAD;
  const cosAlt = Math.cos(altRad);
  const dirToSun = new THREE.Vector3(
    cosAlt * Math.cos(relAzRad),
    Math.sin(altRad),
    cosAlt * Math.sin(relAzRad)
  ).normalize();

  const compassIdx = Math.round(azimuthDeg / 22.5) % 16;
  return {
    altitudeDeg,
    azimuthDeg,
    isDaylight: altitudeDeg > 0.5,
    compassLabel: COMPASS_16[compassIdx],
    dirToSun,
  };
}

export interface InteractiveDoorHandle {
  spec: DoorSpec;
  pivotGroup: THREE.Group;
  hitMeshes: THREE.Object3D[];
  isOpen: boolean;
  currentAngle: number;
  targetAngle: number;
  baseWorldPos: THREE.Vector3;
  currentSlideM: number;
  targetSlideM: number;
  extraSlides?: Array<{
    group: THREE.Group;
    baseWorldPos: THREE.Vector3;
    ratio: number;
  }>;
}

export interface InteractiveFurniturePart {
  group: THREE.Group;
  kind: 'slide' | 'hinge' | 'hingeX' | 'hingeZ' | 'curtainX' | 'curtainZ';
  basePos: THREE.Vector3;
  slideOffsetWorld?: THREE.Vector3;
  closedRotY?: number;
  openRotY?: number;
  closedRotX?: number;
  openRotX?: number;
  closedRotZ?: number;
  openRotZ?: number;
  closedScale?: number;
  openScale?: number;
}

export interface InteractiveFurnitureHandle {
  id: string;
  name: string;
  hitMeshes: THREE.Object3D[];
  isOpen: boolean;
  currentT: number;
  targetT: number;
  parts: InteractiveFurniturePart[];
}

export interface BuiltFlatScene {
  root: THREE.Group;
  ceilingGroup: THREE.Group;
  dimensionsGroup: THREE.Group;
  furnitureGroup: THREE.Group;
  exteriorGroup: THREE.Group;
  exteriorUpperSwGroup: THREE.Group;
  exteriorShadowCasters: THREE.Mesh[];
  sunVisualGroup: THREE.Group;
  fallbackGround: THREE.Mesh;
  interactiveDoors: InteractiveDoorHandle[];
  interactiveFurniture: InteractiveFurnitureHandle[];
  planarMirrors: Reflector[];
  wallMeshes: Array<{
    mesh: THREE.Mesh;
    kind: 'structural' | 'non_alterable' | 'partition' | 'party';
    normalMat: THREE.MeshStandardMaterial;
    structuralMat: THREE.MeshStandardMaterial;
  }>;
  /** Floor meshes whose material swaps between Modern Oak and HOS Bare Handover */
  finishSwappables: {
    livingFloorMeshes: THREE.Mesh[];
    livingOakMat: THREE.MeshStandardMaterial;
    livingBareMat: THREE.MeshStandardMaterial;
    bathFloorMeshes: THREE.Mesh[];
    bathTileMat: THREE.MeshStandardMaterial;
    kitFloorMeshes: THREE.Mesh[];
    kitTileMat: THREE.MeshStandardMaterial;
    bareMat: THREE.MeshStandardMaterial;
    baseboardMeshes: THREE.Mesh[];
    wallNormalMat: THREE.MeshStandardMaterial;
    wallBareMat: THREE.MeshStandardMaterial;
  };
  lighting: {
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    fillLight: THREE.PointLight;
    downlightEmissiveMats: THREE.MeshStandardMaterial[];
    interiorPointLights: THREE.PointLight[];
    windowAreaLights: THREE.RectAreaLight[];
    interiorAreaLights: Array<{ light: THREE.RectAreaLight; baseIntensity: number }>;
    skyBgColor: THREE.Color;
    sunVisual: {
      group: THREE.Group;
      orbMesh: THREE.Mesh;
      orbMat: THREE.MeshBasicMaterial;
      haloSprite: THREE.Sprite;
      haloMat: THREE.SpriteMaterial;
      arcLine: THREE.Line;
      arcMat: THREE.LineBasicMaterial;
      arcSeason: SunSeason | null;
    };
  };
  /** Convert plan (X mm, Y mm, height mm) to Three.js world Vector3 (meters) */
  planToWorld: (xMm: number, yMm: number, zMm?: number) => THREE.Vector3;
  /** Convert Three.js world Vector3 back to plan (X mm, Y mm, zMm) */
  worldToPlan: (v: THREE.Vector3) => { xMm: number; yMm: number; zMm: number };
  dispose: () => void;
}

const CX = FLAT_METADATA.boundsMm.centerX; // 3350 mm
const CY = FLAT_METADATA.boundsMm.centerY; // 2950 mm

export function planToWorld(xMm: number, yMm: number, zMm = 0): THREE.Vector3 {
  return new THREE.Vector3((xMm - CX) / 1000, zMm / 1000, (yMm - CY) / 1000);
}

export function worldToPlan(v: THREE.Vector3): { xMm: number; yMm: number; zMm: number } {
  return {
    xMm: v.x * 1000 + CX,
    yMm: v.z * 1000 + CY,
    zMm: v.y * 1000,
  };
}

function makeBoxFromMm(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  zBottom: number,
  zTop: number,
  material: THREE.Material,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const w = Math.abs(x2 - x1) / 1000;
  const d = Math.abs(y2 - y1) / 1000;
  const h = Math.abs(zTop - zBottom) / 1000;
  const geom = applyMeterBoxUVs(new THREE.BoxGeometry(w, h, d), w, h, d);
  const mesh = new THREE.Mesh(geom, material);
  const pos = planToWorld((x1 + x2) / 2, (y1 + y2) / 2, (zBottom + zTop) / 2);
  mesh.position.copy(pos);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function createTextSprite(text: string, color = '#f8fafc', bg = 'rgba(15, 23, 42, 0.85)'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 48, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.8)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = '700 22px "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", Inter, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.75, 0.19, 1);
  sprite.renderOrder = 10;
  return sprite;
}

const SUN_VISUAL_RADIUS_M = 240;

function createSunHaloTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 253, 240, 1.0)');
  grad.addColorStop(0.18, 'rgba(254, 243, 199, 0.92)');
  grad.addColorStop(0.42, 'rgba(251, 191, 36, 0.42)');
  grad.addColorStop(0.7, 'rgba(245, 158, 11, 0.12)');
  grad.addColorStop(1.0, 'rgba(245, 158, 11, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSeasonSunArcPositions(season: SunSeason, radiusM = SUN_VISUAL_RADIUS_M): Float32Array {
  const pts: number[] = [];
  for (let h = 5.0; h <= 20.001; h += 0.15) {
    const solar = computeHongKongSun(h, season);
    if (solar.altitudeDeg >= -0.5) {
      pts.push(
        solar.dirToSun.x * radiusM,
        1.2 + solar.dirToSun.y * radiusM,
        solar.dirToSun.z * radiusM
      );
    }
  }
  return new Float32Array(pts);
}

export function buildFlatScene(planId: PlanId = 'planC'): BuiltFlatScene {
  initSafeRectAreaLights();
  const plan = getPlanConfig(planId);
  const isPlanC = planId === 'planC';
  const root = new THREE.Group();
  root.name = 'Flat15Root';
  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'CeilingGroup';
  const dimensionsGroup = new THREE.Group();
  dimensionsGroup.name = 'DimensionsGroup';
  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'FurnitureGroup';
  const disposables: Array<{ dispose: () => void }> = [];
  const planarMirrors: Reflector[] = [];
  let sceneDisposed = false;
  const isDisposed = () => sceneDisposed;

  // Textures & Materials (HouseKing HK Modern Wood Style / 現代木系風格)
  const oakTex = createOakFloorTexture();
  const bathTileTex = isPlanC
    ? createTravertineFloorTexture(1 / 1.2, 1 / 1.2)
    : createTileTexture('#d7cebc', '#beb4a1', 4, 1 / 1.2);
  const bathWallTravTex = isPlanC ? createTravertineWallTexture(1 / 1.2, 1 / 1.2) : null;
  const kitTileTex = createTileTexture('#c2b59f', '#a89b86', 4, 1 / 1.2);
  const kitWallMarbleTex = createMarbleTileTexture(1 / 1.2, 1 / 1.2);
  const concreteTex = createConcreteScreedTexture();
  const plasterTex = createWallPlasterTexture();
  disposables.push(oakTex, bathTileTex, kitTileTex, kitWallMarbleTex, concreteTex, plasterTex);
  if (bathWallTravTex) disposables.push(bathWallTravTex);

  const livingOakMat = new THREE.MeshStandardMaterial({
    name: 'mat_oak_floor',
    map: oakTex,
    roughness: 0.62,
    metalness: 0.02,
    envMapIntensity: 0.75,
  });
  applyPbrMaps(livingOakMat, 'oak_floor', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.42,
    roughnessValue: 0.95,
    envMapIntensity: 0.75,
    isDisposed,
  });
  const livingBareMat = new THREE.MeshStandardMaterial({
    name: 'mat_bare_screed',
    map: concreteTex,
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.45,
  });
  const bathTileMat = new THREE.MeshStandardMaterial({
    name: isPlanC ? 'mat_bath_travertine_floor' : 'mat_bath_tile',
    map: bathTileTex,
    roughness: isPlanC ? 0.62 : 0.56,
    metalness: isPlanC ? 0.02 : 0.03,
    envMapIntensity: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  if (isPlanC) {
    applyPbrMaps(bathTileMat, 'marble_tile', {
      albedo: false,
      normal: true,
      roughness: true,
      normalScale: 0.22,
      roughnessValue: 0.92,
      envMapIntensity: 0.7,
      isDisposed,
    });
  } else {
    applyPbrMaps(bathTileMat, 'ceramic_tile', {
      albedo: true,
      normal: true,
      roughness: true,
      normalScale: 0.3,
      roughnessValue: 0.95,
      envMapIntensity: 0.7,
      isDisposed,
    });
  }
  const bathWallTileMat = bathWallTravTex
    ? new THREE.MeshStandardMaterial({
        name: 'mat_bath_travertine_wall',
        map: bathWallTravTex,
        roughness: 0.58,
        metalness: 0.02,
        envMapIntensity: 0.7,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    : bathTileMat;
  if (bathWallTileMat !== bathTileMat) {
    applyPbrMaps(bathWallTileMat, 'marble_tile', {
      albedo: false,
      normal: true,
      roughness: true,
      normalScale: 0.22,
      roughnessValue: 0.85,
      envMapIntensity: 0.7,
      isDisposed,
    });
    disposables.push(bathWallTileMat);
  }
  const kitTileMat = new THREE.MeshStandardMaterial({
    name: 'mat_kit_tile',
    map: kitTileTex,
    roughness: 0.58,
    metalness: 0.03,
    envMapIntensity: 0.7,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  applyPbrMaps(kitTileMat, 'ceramic_tile', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.3,
    roughnessValue: 0.95,
    envMapIntensity: 0.7,
    isDisposed,
  });
  const kitWallMarbleMat = new THREE.MeshStandardMaterial({
    name: 'mat_kit_wall_marble',
    map: kitWallMarbleTex,
    roughness: 0.32,
    metalness: 0.04,
    envMapIntensity: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  applyPbrMaps(kitWallMarbleMat, 'marble_tile', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.24,
    roughnessValue: 0.72,
    envMapIntensity: 0.85,
    isDisposed,
  });
  const wallNormalMat = new THREE.MeshStandardMaterial({
    name: 'mat_wall_plaster',
    map: plasterTex,
    color: '#f3efe6',
    roughness: 0.9,
    metalness: 0.01,
    envMapIntensity: 0.5,
  });
  applyPbrMaps(wallNormalMat, 'plaster_wall', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.22,
    roughnessValue: 1.0,
    envMapIntensity: 0.5,
    isDisposed,
  });
  const wallBareMat = new THREE.MeshStandardMaterial({
    name: 'mat_wall_bare',
    map: concreteTex,
    color: '#cbd5e1',
    roughness: 0.95,
    metalness: 0.02,
    envMapIntensity: 0.45,
  });
  const woodPartitionMat = new THREE.MeshStandardMaterial({
    name: 'mat_honey_oak',
    color: '#c49268',
    roughness: 0.58,
    metalness: 0.03,
    envMapIntensity: 0.7,
  });
  applyPbrMaps(woodPartitionMat, 'honey_oak', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.35,
    roughnessValue: 0.92,
    envMapIntensity: 0.7,
    isDisposed,
  });
  const wallStructHighlightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    roughness: 0.7,
    metalness: 0.05,
  });
  const wallNonAlterableHighlightMat = new THREE.MeshStandardMaterial({
    color: '#e11d48',
    roughness: 0.7,
    metalness: 0.05,
  });
  const wallPartitionHighlightMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: 0.7,
    metalness: 0.05,
  });
  const wallPartyHighlightMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    roughness: 0.7,
    metalness: 0.05,
  });

  const exteriorConcreteMat = new THREE.MeshStandardMaterial({
    name: 'mat_exterior_concrete',
    color: '#cbd5e1',
    roughness: 0.85,
    metalness: 0.04,
  });
  const baseboardMat = new THREE.MeshStandardMaterial({
    name: 'mat_baseboard',
    color: '#dfd2be',
    roughness: 0.55,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const aluminumFrameMat = new THREE.MeshStandardMaterial({
    name: 'mat_aluminum_frame',
    color: '#d8dce0',
    roughness: 0.28,
    metalness: 0.72,
    envMapIntensity: 1.05,
  });
  const windowGrilleMat = new THREE.MeshStandardMaterial({
    name: 'mat_window_grille',
    color: '#cfd5dc',
    roughness: 0.3,
    metalness: 0.76,
    envMapIntensity: 1.05,
  });
  const windowHardwareMat = new THREE.MeshStandardMaterial({
    name: 'mat_window_hardware',
    color: '#8c939b',
    roughness: 0.28,
    metalness: 0.82,
    envMapIntensity: 1.05,
  });
  disposables.push(windowGrilleMat, windowHardwareMat);
  const clearGlassMat = new THREE.MeshPhysicalMaterial({
    name: 'mat_clear_glass',
    color: '#eef6fc',
    transparent: true,
    opacity: 0.28,
    roughness: 0.06,
    metalness: 0.08,
    ior: 1.5,
    reflectivity: 0.92,
    clearcoat: 0.6,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35,
    side: THREE.DoubleSide,
  });
  const frostedGlassMat = new THREE.MeshPhysicalMaterial({
    name: 'mat_frosted_glass',
    color: '#e8e4dc',
    transparent: true,
    opacity: 0.72,
    roughness: 0.62,
    metalness: 0.04,
    ior: 1.48,
    envMapIntensity: 0.9,
    side: THREE.DoubleSide,
  });
  const doorWoodMat = new THREE.MeshStandardMaterial({
    name: 'mat_door_white',
    color: '#f1efea',
    roughness: 0.52,
    metalness: 0.02,
    envMapIntensity: 0.6,
  });
  const entranceDoorMat = new THREE.MeshStandardMaterial({
    name: 'mat_entrance_door',
    color: '#74787c',
    roughness: 0.55,
    metalness: 0.08,
    envMapIntensity: 0.65,
  });
  const darkMetalFrameMat = new THREE.MeshStandardMaterial({
    name: 'mat_dark_metal',
    color: '#1c1c1c',
    roughness: 0.32,
    metalness: 0.68,
    envMapIntensity: 1.0,
  });
  const beigeDoorFrameMat = new THREE.MeshStandardMaterial({
    name: 'mat_honey_oak_frame',
    color: '#ba885e',
    roughness: 0.48,
    metalness: 0.08,
    envMapIntensity: 0.7,
  });
  applyPbrMaps(beigeDoorFrameMat, 'honey_oak', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.35,
    roughnessValue: 0.92,
    envMapIntensity: 0.7,
    isDisposed,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    name: 'mat_chrome',
    color: '#d4d8dc',
    roughness: 0.16,
    metalness: 0.92,
    envMapIntensity: 1.25,
  });
  const porcelainMat = new THREE.MeshStandardMaterial({
    name: 'mat_porcelain',
    color: '#f8f8f6',
    roughness: 0.22,
    metalness: 0.04,
    envMapIntensity: 0.85,
  });
  const cabinetMat = new THREE.MeshStandardMaterial({
    name: 'mat_walnut_wood',
    color: '#694931',
    roughness: 0.56,
    metalness: 0.04,
    envMapIntensity: 0.75,
  });
  applyPbrMaps(cabinetMat, 'walnut_wood', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.35,
    roughnessValue: 0.88,
    colorOnLoad: '#926d52',
    envMapIntensity: 0.75,
    isDisposed,
  });
  const countertopMat = new THREE.MeshStandardMaterial({
    name: 'mat_countertop_quartz',
    color: '#f7f6f2',
    roughness: 0.28,
    metalness: 0.05,
    envMapIntensity: 0.85,
  });
  const espressoCapMat = new THREE.MeshStandardMaterial({
    name: 'mat_espresso_wood',
    color: '#5a3e2a',
    roughness: 0.42,
    metalness: 0.05,
    envMapIntensity: 0.75,
  });
  applyPbrMaps(espressoCapMat, 'walnut_wood', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.35,
    roughnessValue: 0.88,
    colorOnLoad: '#7d5a40',
    envMapIntensity: 0.75,
    isDisposed,
  });
  const warmOakTrimMat = new THREE.MeshStandardMaterial({
    name: 'mat_honey_oak_trim',
    color: '#ad7d54',
    roughness: 0.52,
    metalness: 0.03,
    envMapIntensity: 0.7,
  });
  applyPbrMaps(warmOakTrimMat, 'honey_oak', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.35,
    roughnessValue: 0.92,
    envMapIntensity: 0.7,
    isDisposed,
  });
  const tripleDoorWoodMat = new THREE.MeshStandardMaterial({
    name: 'mat_honey_oak_door',
    color: '#ba8556',
    roughness: 0.48,
    metalness: 0.03,
    envMapIntensity: 0.7,
  });
  applyPbrMaps(tripleDoorWoodMat, 'honey_oak', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.35,
    roughnessValue: 0.92,
    envMapIntensity: 0.7,
    isDisposed,
  });
  const tripleTrackMat = new THREE.MeshStandardMaterial({
    name: 'mat_matte_black',
    color: '#1a1a1a',
    roughness: 0.32,
    metalness: 0.68,
    envMapIntensity: 1.0,
  });
  const tripleKickOakMat = new THREE.MeshStandardMaterial({
    name: 'mat_honey_oak_kick',
    color: '#b57e4f',
    roughness: 0.5,
    metalness: 0.03,
    envMapIntensity: 0.7,
  });
  applyPbrMaps(tripleKickOakMat, 'honey_oak', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.35,
    roughnessValue: 0.92,
    envMapIntensity: 0.7,
    isDisposed,
  });
  // Plan C Style 1 — Japandi Travertine & Warm Oak Spa materials
  // Now backed by PMREMGenerator RoomEnvironment IBL for realistic brushed champagne-gold sheen
  const champagneGoldMat = new THREE.MeshStandardMaterial({
    name: 'mat_champagne_gold',
    color: '#dfc28a',
    roughness: 0.26,
    metalness: 0.82,
    envMapIntensity: 1.2,
  });
  const bathOakDoorMat = new THREE.MeshStandardMaterial({
    name: 'mat_bath_warm_oak',
    color: '#caa074',
    roughness: 0.5,
    metalness: 0.02,
    envMapIntensity: 0.7,
  });
  applyPbrMaps(bathOakDoorMat, 'honey_oak', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.35,
    roughnessValue: 0.92,
    envMapIntensity: 0.7,
    isDisposed,
  });
  const bathWindowFrameMat = new THREE.MeshStandardMaterial({
    name: 'mat_bath_window_champagne',
    color: '#c7baa5',
    roughness: 0.3,
    metalness: 0.62,
    envMapIntensity: 1.05,
  });

  disposables.push(
    livingOakMat,
    livingBareMat,
    bathTileMat,
    kitTileMat,
    kitWallMarbleMat,
    wallNormalMat,
    wallBareMat,
    woodPartitionMat,
    wallStructHighlightMat,
    wallNonAlterableHighlightMat,
    wallPartitionHighlightMat,
    wallPartyHighlightMat,
    exteriorConcreteMat,
    baseboardMat,
    aluminumFrameMat,
    clearGlassMat,
    frostedGlassMat,
    doorWoodMat,
    entranceDoorMat,
    darkMetalFrameMat,
    beigeDoorFrameMat,
    chromeMat,
    porcelainMat,
    cabinetMat,
    countertopMat,
    espressoCapMat,
    warmOakTrimMat,
    tripleDoorWoodMat,
    tripleTrackMat,
    tripleKickOakMat,
    champagneGoldMat,
    bathOakDoorMat,
    bathWindowFrameMat
  );

  // 1. STRUCTURAL BASE SLAB & EXTERIOR GROUND CONTEXT
  const slabUnder = makeBoxFromMm(-40, -40, 6660, 5060, -200, -10, exteriorConcreteMat, false, true);
  const slabKitUnder = makeBoxFromMm(-40, 5060, 2080, 6260, -200, -10, exteriorConcreteMat, false, true);
  root.add(slabUnder, slabKitUnder);

  // Distant fallback ground plane 12m below (shown only when exterior buildings are toggled off)
  const groundMat = new THREE.MeshStandardMaterial({ name: 'mat_ground_exterior', color: '#1e293b', roughness: 0.95 });
  const groundPlane = new THREE.Mesh(new THREE.CircleGeometry(35, 48), groundMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = -11.0;
  groundPlane.receiveShadow = true;
  groundPlane.visible = false;
  root.add(groundPlane);
  disposables.push(groundMat);

  // Dimension-accurate Wui Hei Court Block A & Block B exterior window-view context
  const {
    group: exteriorGroup,
    upperSwGroup: exteriorUpperSwGroup,
    shadowCasterMeshes: exteriorShadowCasters,
  } = buildWuiHeiSiteContext(disposables);
  root.add(exteriorGroup, exteriorUpperSwGroup);

  // 2. ROOM FLOORS
  const livingFloorMeshes: THREE.Mesh[] = [];
  const bathFloorMeshes: THREE.Mesh[] = [];
  const kitFloorMeshes: THREE.Mesh[] = [];

  for (const room of plan.rooms) {
    const mat =
      room.floorType === 'oak'
        ? livingOakMat
        : room.floorType === 'tile_bath'
          ? bathTileMat
          : kitTileMat;
    for (const r of room.rects) {
      const m = makeBoxFromMm(r.x1, r.y1, r.x2, r.y2, -8, 2, mat, false, true);
      root.add(m);
      if (room.floorType === 'oak') livingFloorMeshes.push(m);
      else if (room.floorType === 'tile_bath') bathFloorMeshes.push(m);
      else kitFloorMeshes.push(m);
    }
  }

  // 3. WALLS (with Structural vs Partition highlighting support)
  const wallMeshes: BuiltFlatScene['wallMeshes'] = [];
  for (const wb of plan.wallBoxes) {
    const baseWallMat = wb.finish === 'wood' ? woodPartitionMat : wallNormalMat;
    const mesh = makeBoxFromMm(wb.x1, wb.y1, wb.x2, wb.y2, wb.zBottom, wb.zTop, baseWallMat, true, true);
    mesh.userData = { wallKind: wb.kind, label: wb.label };
    root.add(mesh);
    const highlightMat =
      wb.kind === 'structural'
        ? wallStructHighlightMat
        : wb.kind === 'non_alterable'
          ? wallNonAlterableHighlightMat
          : wb.kind === 'party'
            ? wallPartyHighlightMat
            : wallPartitionHighlightMat;
    wallMeshes.push({
      mesh,
      kind: wb.kind,
      normalMat: baseWallMat,
      structuralMat: highlightMat,
    });
  }

  // Interior ceramic/travertine wall cladding overlays in Bathroom (inset 2..7mm proud of wall faces, non-overlapping corners)
  const bathDoorY1 = planId === 'planB' ? 2860 : 3010;
  const bathTileTopZ = isPlanC ? FLAT_METADATA.clearCeilingMm : 2400;
  const bathTilePanels = [
    makeBoxFromMm(1987, 2783, 1992, bathDoorY1, 2, bathTileTopZ, bathWallTileMat, false, true), // West wall nib
    makeBoxFromMm(1987, bathDoorY1, 1992, 3660, 2050, bathTileTopZ, bathWallTileMat, false, true), // West wall door lintel
    makeBoxFromMm(1987, 3660, 1992, 4767, 2, bathTileTopZ, bathWallTileMat, false, true), // West wall lower
    makeBoxFromMm(3448, 2783, 3453, 4767, 2, bathTileTopZ, bathWallTileMat, false, true), // East wall
    makeBoxFromMm(1987, 2777, 3453, 2782, 2, bathTileTopZ, bathWallTileMat, false, true), // North wall full width
    makeBoxFromMm(1987, 4768, 2955, 4773, 2, bathTileTopZ, bathWallTileMat, false, true), // South wall left of window
  ];
  if (isPlanC) {
    // Full-height south-wall travertine cladding around the frosted bathroom window (X: 2955..3440, Z: 1050..2350)
    bathTilePanels.push(
      makeBoxFromMm(2955, 4768, 3448, 4773, 2, 1050, bathWallTileMat, false, true), // Below window
      makeBoxFromMm(2955, 4768, 3448, 4773, 2350, bathTileTopZ, bathWallTileMat, false, true), // Above window
      makeBoxFromMm(3440, 4768, 3448, 4773, 1050, 2350, bathWallTileMat, false, true) // East jamb nib
    );
  }
  bathTilePanels.forEach((p) => root.add(p));

  // Subtle baseboards in Living/Dining & Foyer (1mm proud of walls, zBottom: 2 above floor, non-overlapping corners)
  const baseboardMeshes: THREE.Mesh[] =
    planId === 'planB'
      ? [
          makeBoxFromMm(266, 251, 4550, 266, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(251, 251, 266, 2440, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(251, 3340, 266, 3984, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(251, 3984, 1030, 3999, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(1884, 2690, 1899, 2860, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(1884, 3660, 1899, 4000, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(1901, 2674, 4389, 2689, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(4390, 2690, 4405, 3070, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(4534, 266, 4549, 1080, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(4550, 1956, 4949, 1971, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(4949, 1956, 4964, 2345, 2, 92, baseboardMat, false, true),
        ]
      : [
          makeBoxFromMm(266, 251, 4999, 266, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(251, 251, 266, 2440, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(885, 3984, 1030, 3999, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(4750, 2149, 4999, 2164, 2, 92, baseboardMat, false, true),
          makeBoxFromMm(4734, 2165, 4749, 2270, 2, 92, baseboardMat, false, true),
        ];
  baseboardMeshes.forEach((b) => root.add(b));

  // 4. EXTERIOR ARCHITECTURAL FEATURES & A/C HOODS
  for (const ext of EXTERIOR_FEATURES) {
    const mesh = makeBoxFromMm(ext.x1, ext.y1, ext.x2, ext.y2, ext.zBottom, ext.zTop, exteriorConcreteMat, true, true);
    root.add(mesh);
  }
  // Middle 375mm architectural feature louver/cornice frame (keeps windows clear)
  root.add(makeBoxFromMm(6615, 1150, 6990, 3830, 0, 60, exteriorConcreteMat, true, true));
  root.add(makeBoxFromMm(6615, 1150, 6990, 3830, 2490, 2550, exteriorConcreteMat, true, true));
  root.add(makeBoxFromMm(6955, 2610, 6990, 2870, 60, 2490, exteriorConcreteMat, true, true));

  // 5. WINDOWS (Authentic HK HOS casement + fixed A/C bays + aluminum security grilles)
  const addWindowGrilleAndSash = (
    orientation: 'east' | 'south',
    innerCoord1: number,
    innerCoord2: number,
    wallInner: number,
    wallOuter: number,
    zBot: number,
    zTop: number,
    barCount: number,
    addHandles: 'none' | 'casement_left' | 'casement_right' | 'transom_latch',
    frameMat: THREE.Material = aluminumFrameMat,
    hwMat: THREE.Material = windowHardwareMat
  ) => {
    const sashW = 22;
    const barThick = 9;
    const gIn = wallInner + 22;
    const gOut = wallInner + 31;
    const sIn = wallInner + 18;
    const sOut = wallOuter - 18;
    const span = innerCoord2 - innerCoord1;

    // Inner sash perimeter frame (within opening column between transoms/rails)
    if (orientation === 'east') {
      root.add(makeBoxFromMm(sIn, innerCoord1, sOut, innerCoord2, zBot, zBot + sashW, frameMat));
      root.add(makeBoxFromMm(sIn, innerCoord1, sOut, innerCoord2, zTop - sashW, zTop, frameMat));
      root.add(makeBoxFromMm(sIn, innerCoord1, sOut, innerCoord1 + sashW, zBot + sashW, zTop - sashW, frameMat));
      root.add(makeBoxFromMm(sIn, innerCoord2 - sashW, sOut, innerCoord2, zBot + sashW, zTop - sashW, frameMat));
    } else {
      root.add(makeBoxFromMm(innerCoord1, sIn, innerCoord2, sOut, zBot, zBot + sashW, frameMat));
      root.add(makeBoxFromMm(innerCoord1, sIn, innerCoord2, sOut, zTop - sashW, zTop, frameMat));
      root.add(makeBoxFromMm(innerCoord1, sIn, innerCoord1 + sashW, sOut, zBot + sashW, zTop - sashW, frameMat));
      root.add(makeBoxFromMm(innerCoord2 - sashW, sIn, innerCoord2, sOut, zBot + sashW, zTop - sashW, frameMat));
    }

    // Security grille frame (2 vertical stile rods + N evenly spaced horizontal bars on interior side)
    const stOffset = Math.min(45, span * 0.14);
    const v1 = innerCoord1 + stOffset;
    const v2 = innerCoord2 - stOffset;
    const pzBot = zBot + sashW;
    const pzTop = zTop - sashW;
    if (barCount > 0 && v2 - v1 > 40 && pzTop - pzBot > 40) {
      if (orientation === 'east') {
        root.add(makeBoxFromMm(gIn, v1, gOut, v1 + barThick, pzBot, pzTop, windowGrilleMat, false, false));
        root.add(makeBoxFromMm(gIn, v2 - barThick, gOut, v2, pzBot, pzTop, windowGrilleMat, false, false));
        for (let b = 1; b <= barCount; b++) {
          const bz = pzBot + ((pzTop - pzBot) * b) / (barCount + 1);
          root.add(makeBoxFromMm(gIn, v1 + barThick, gOut, v2 - barThick, bz - barThick / 2, bz + barThick / 2, windowGrilleMat, false, false));
        }
      } else {
        root.add(makeBoxFromMm(v1, gIn, v1 + barThick, gOut, pzBot, pzTop, windowGrilleMat, false, false));
        root.add(makeBoxFromMm(v2 - barThick, gIn, v2, gOut, pzBot, pzTop, windowGrilleMat, false, false));
        for (let b = 1; b <= barCount; b++) {
          const bz = pzBot + ((pzTop - pzBot) * b) / (barCount + 1);
          root.add(makeBoxFromMm(v1 + barThick, gIn, v2 - barThick, gOut, bz - barThick / 2, bz + barThick / 2, windowGrilleMat, false, false));
        }
      }
    }

    // Minimal metallic casement handles & top hopper latch
    if (addHandles === 'transom_latch') {
      const mid = (innerCoord1 + innerCoord2) / 2;
      if (orientation === 'east') {
        root.add(makeBoxFromMm(wallInner + 2, mid - 21, sIn, mid + 21, zBot + 6, zBot + 16, hwMat, false, false));
      } else {
        root.add(makeBoxFromMm(mid - 21, wallInner + 2, mid + 21, sIn, zBot + 6, zBot + 16, hwMat, false, false));
      }
    } else if (addHandles === 'casement_left' || addHandles === 'casement_right') {
      const hz = zBot + (zTop - zBot) * 0.24;
      const hz2 = zBot + (zTop - zBot) * 0.72;
      const hc = addHandles === 'casement_left' ? innerCoord1 + 11 : innerCoord2 - 11;
      if (orientation === 'east') {
        root.add(makeBoxFromMm(wallInner + 2, hc - 5, sIn, hc + 5, hz - 29, hz + 29, hwMat, false, false));
        root.add(makeBoxFromMm(wallInner + 2, hc - 5, sIn, hc + 5, hz2 - 21, hz2 + 21, hwMat, false, false));
      } else {
        root.add(makeBoxFromMm(hc - 5, wallInner + 2, hc + 5, sIn, hz - 29, hz + 29, hwMat, false, false));
        root.add(makeBoxFromMm(hc - 5, wallInner + 2, hc + 5, sIn, hz2 - 21, hz2 + 21, hwMat, false, false));
      }
    }
  };

  for (const win of WINDOWS) {
    const x1 = win.x1, x2 = win.x2, y1 = win.y1, y2 = win.y2;
    const z1 = win.sillHeight, z2 = win.headHeight;
    const layout = win.layout ?? 'standard';
    const glassMat = win.frosted ? frostedGlassMat : clearGlassMat;

    if (layout === 'hos_casement') {
      const frameThick = 42;
      const zLow = win.lowerTransomZ ?? z1 + 280;
      const zHigh = win.upperTransomZ ?? 1950;
      const lowHalf = 20;
      const highHalf = 21;

      if (win.orientation === 'east') {
        // Outer perimeter frame inset 3mm from wall faces and 1mm from opening jambs
        root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y2 - 1, z1, z1 + frameThick, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y2 - 1, z2 - frameThick, z2, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y1 + frameThick, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 3, y2 - frameThick, x2 - 3, y2 - 1, z1 + frameThick, z2 - frameThick, aluminumFrameMat));

        // Build vertical mullions & 3-tier columns
        const innerStart = y1 + frameThick;
        const innerSpan = y2 - y1 - 2 * frameThick;
        const mullionW = 42;
        const colW = (innerSpan - (win.panels - 1) * mullionW) / win.panels;

        for (let i = 1; i < win.panels; i++) {
          const my = innerStart + i * colW + (i - 1) * mullionW;
          root.add(makeBoxFromMm(x1 + 10, my, x2 - 10, my + mullionW, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
        }

        for (let i = 0; i < win.panels; i++) {
          const cy1 = innerStart + i * (colW + mullionW);
          const cy2 = cy1 + colW;
          // Lower & upper horizontal transoms spanning strictly inside column
          root.add(makeBoxFromMm(x1 + 14, cy1, x2 - 14, cy2, zLow - lowHalf, zLow + lowHalf, aluminumFrameMat));
          root.add(makeBoxFromMm(x1 + 14, cy1, x2 - 14, cy2, zHigh - highHalf, zHigh + highHalf, aluminumFrameMat));

          // Bottom fixed pane: slim 14mm glass bead ONLY (no grille bars)
          const bBead = 14;
          root.add(makeBoxFromMm(x1 + 26, cy1, x2 - 26, cy2, z1 + frameThick, z1 + frameThick + bBead, aluminumFrameMat));
          root.add(makeBoxFromMm(x1 + 26, cy1, x2 - 26, cy2, zLow - lowHalf - bBead, zLow - lowHalf, aluminumFrameMat));
          root.add(makeBoxFromMm(x1 + 26, cy1, x2 - 26, cy1 + bBead, z1 + frameThick + bBead, zLow - lowHalf - bBead, aluminumFrameMat));
          root.add(makeBoxFromMm(x1 + 26, cy2 - bBead, x2 - 26, cy2, z1 + frameThick + bBead, zLow - lowHalf - bBead, aluminumFrameMat));

          // Middle casement sash + 6 horizontal security grille bars + meeting-stile handle
          const handleSide =
            win.handleSide ?? (win.panels === 2 ? (i === 0 ? 'casement_right' : 'casement_left') : 'casement_left');
          addWindowGrilleAndSash('east', cy1, cy2, x1, x2, zLow + lowHalf, zHigh - highHalf, 6, handleSide);

          // Top hopper/transom sash + 3 horizontal security grille bars + bottom latch
          addWindowGrilleAndSash('east', cy1, cy2, x1, x2, zHigh + highHalf, z2 - frameThick, 3, 'transom_latch');
        }

        // Continuous clear glass pane
        const gx = (x1 + x2) / 2;
        root.add(makeBoxFromMm(gx - 6, y1 + frameThick, gx + 6, y2 - frameThick, z1 + frameThick, z2 - frameThick, glassMat, false, false));
      } else {
        // South HOS casement (Bedroom 1 & Bathroom narrow tall single-column window)
        const sFrameMat = isPlanC && win.id === 'win-bath' ? bathWindowFrameMat : aluminumFrameMat;
        const sHwMat = isPlanC && win.id === 'win-bath' ? champagneGoldMat : windowHardwareMat;
        root.add(makeBoxFromMm(x1 + 1, y1 + 3, x2 - 1, y2 - 3, z1, z1 + frameThick, sFrameMat));
        root.add(makeBoxFromMm(x1 + 1, y1 + 3, x2 - 1, y2 - 3, z2 - frameThick, z2, sFrameMat));
        root.add(makeBoxFromMm(x1 + 1, y1 + 3, x1 + frameThick, y2 - 3, z1 + frameThick, z2 - frameThick, sFrameMat));
        root.add(makeBoxFromMm(x2 - frameThick, y1 + 3, x2 - 1, y2 - 3, z1 + frameThick, z2 - frameThick, sFrameMat));

        const innerStart = x1 + frameThick;
        const innerSpan = x2 - x1 - 2 * frameThick;
        const mullionW = 42;
        const colW = (innerSpan - (win.panels - 1) * mullionW) / win.panels;

        for (let i = 1; i < win.panels; i++) {
          const mx = innerStart + i * colW + (i - 1) * mullionW;
          root.add(makeBoxFromMm(mx, y1 + 10, mx + mullionW, y2 - 10, z1 + frameThick, z2 - frameThick, sFrameMat));
        }

        for (let i = 0; i < win.panels; i++) {
          const cx1 = innerStart + i * (colW + mullionW);
          const cx2 = cx1 + colW;
          root.add(makeBoxFromMm(cx1, y1 + 14, cx2, y2 - 14, zLow - lowHalf, zLow + lowHalf, sFrameMat));
          root.add(makeBoxFromMm(cx1, y1 + 14, cx2, y2 - 14, zHigh - highHalf, zHigh + highHalf, sFrameMat));

          // Bottom fixed pane: slim 14mm glass bead ONLY (no grille bars)
          const bBead = 14;
          root.add(makeBoxFromMm(cx1, y1 + 26, cx2, y2 - 26, z1 + frameThick, z1 + frameThick + bBead, sFrameMat));
          root.add(makeBoxFromMm(cx1, y1 + 26, cx2, y2 - 26, zLow - lowHalf - bBead, zLow - lowHalf, sFrameMat));
          root.add(makeBoxFromMm(cx1, y1 + 26, cx1 + bBead, y2 - 26, z1 + frameThick + bBead, zLow - lowHalf - bBead, sFrameMat));
          root.add(makeBoxFromMm(cx2 - bBead, y1 + 26, cx2, y2 - 26, z1 + frameThick + bBead, zLow - lowHalf - bBead, sFrameMat));

          // Middle casement sash + 6 horizontal security grille bars + dual handles
          const handleSide =
            win.handleSide ?? (win.panels === 2 ? (i === 0 ? 'casement_right' : 'casement_left') : 'casement_left');
          addWindowGrilleAndSash('south', cx1, cx2, y1, y2, zLow + lowHalf, zHigh - highHalf, 6, handleSide, sFrameMat, sHwMat);

          // Top hopper/transom sash + 3 horizontal security grille bars + bottom latch
          addWindowGrilleAndSash('south', cx1, cx2, y1, y2, zHigh + highHalf, z2 - frameThick, 3, 'transom_latch', sFrameMat, sHwMat);
        }

        const gy = (y1 + y2) / 2;
        root.add(makeBoxFromMm(x1 + frameThick, gy - 6, x2 - frameThick, gy + 6, z1 + frameThick, z2 - frameThick, glassMat, false, false));
      }
      continue;
    }

    if (layout === 'hos_kitchen') {
      const frameThick = 42;
      const mullionW = 42;
      const lowHalf = 20;
      const highHalf = 21;
      const bBead = 14;
      const zLow = win.lowerTransomZ ?? 1280;
      const zHigh = win.upperTransomZ ?? 2060;

      // Outer perimeter frame
      root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y2 - 1, z1, z1 + frameThick, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y2 - 1, z2 - frameThick, z2, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y1 + frameThick, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 3, y2 - frameThick, x2 - 3, y2 - 1, z1 + frameThick, z2 - frameThick, aluminumFrameMat));

      const innerStart = y1 + frameThick;
      const innerEnd = y2 - frameThick;
      const innerSpan = innerEnd - innerStart;
      // Asymmetric 2-column split: wider left operable column (North -Y) + narrower right fixed side light (South +Y)
      const mainW = Math.round((innerSpan - mullionW) * 0.68);
      const mainY1 = innerStart;
      const mainY2 = mainY1 + mainW;
      const sideY1 = mainY2 + mullionW;
      const sideY2 = innerEnd;

      // Full-height vertical mullion between operable column and fixed side light
      root.add(makeBoxFromMm(x1 + 10, mainY2, x2 - 10, sideY1, z1 + frameThick, z2 - frameThick, aluminumFrameMat));

      // Wider operable column (left/North): 3-tier with bottom fixed pane, 6-bar casement, and 3-bar top awning
      root.add(makeBoxFromMm(x1 + 14, mainY1, x2 - 14, mainY2, zLow - lowHalf, zLow + lowHalf, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 14, mainY1, x2 - 14, mainY2, zHigh - highHalf, zHigh + highHalf, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 26, mainY1, x2 - 26, mainY2, z1 + frameThick, z1 + frameThick + bBead, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 26, mainY1, x2 - 26, mainY2, zLow - lowHalf - bBead, zLow - lowHalf, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 26, mainY1, x2 - 26, mainY1 + bBead, z1 + frameThick + bBead, zLow - lowHalf - bBead, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 26, mainY2 - bBead, x2 - 26, mainY2, z1 + frameThick + bBead, zLow - lowHalf - bBead, aluminumFrameMat));
      addWindowGrilleAndSash('east', mainY1, mainY2, x1, x2, zLow + lowHalf, zHigh - highHalf, 6, 'casement_right');
      addWindowGrilleAndSash('east', mainY1, mainY2, x1, x2, zHigh + highHalf, z2 - frameThick, 3, 'transom_latch');

      // Narrower fixed side-light column (right/South): 2-tier fixed clear glass, NO lower transom, NO grille
      root.add(makeBoxFromMm(x1 + 14, sideY1, x2 - 14, sideY2, zHigh - highHalf, zHigh + highHalf, aluminumFrameMat));
      // Tall lower fixed pane bead
      root.add(makeBoxFromMm(x1 + 26, sideY1, x2 - 26, sideY2, z1 + frameThick, z1 + frameThick + bBead, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 26, sideY1, x2 - 26, sideY2, zHigh - highHalf - bBead, zHigh - highHalf, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 26, sideY1, x2 - 26, sideY1 + bBead, z1 + frameThick + bBead, zHigh - highHalf - bBead, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 26, sideY2 - bBead, x2 - 26, sideY2, z1 + frameThick + bBead, zHigh - highHalf - bBead, aluminumFrameMat));
      // Top fixed transom pane bead
      root.add(makeBoxFromMm(x1 + 26, sideY1, x2 - 26, sideY2, zHigh + highHalf, zHigh + highHalf + bBead, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 26, sideY1, x2 - 26, sideY2, z2 - frameThick - bBead, z2 - frameThick, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 26, sideY1, x2 - 26, sideY1 + bBead, zHigh + highHalf + bBead, z2 - frameThick - bBead, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 26, sideY2 - bBead, x2 - 26, sideY2, zHigh + highHalf + bBead, z2 - frameThick - bBead, aluminumFrameMat));

      const gx = (x1 + x2) / 2;
      root.add(makeBoxFromMm(gx - 6, y1 + frameThick, gx + 6, y2 - frameThick, z1 + frameThick, z2 - frameThick, glassMat, false, false));
      continue;
    }

    if (layout === 'hos_ac_fixed') {
      const frameThick = 40;
      const bBead = 14;
      if (win.orientation === 'east') {
        root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y2 - 1, z1, z1 + frameThick, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y2 - 1, z2 - frameThick, z2, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y1 + frameThick, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 3, y2 - frameThick, x2 - 3, y2 - 1, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
        // Slim inner glass bead (no grille bars)
        root.add(makeBoxFromMm(x1 + 26, y1 + frameThick, x2 - 26, y2 - frameThick, z1 + frameThick, z1 + frameThick + bBead, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 26, y1 + frameThick, x2 - 26, y2 - frameThick, z2 - frameThick - bBead, z2 - frameThick, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 26, y1 + frameThick, x2 - 26, y1 + frameThick + bBead, z1 + frameThick + bBead, z2 - frameThick - bBead, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 26, y2 - frameThick - bBead, x2 - 26, y2 - frameThick, z1 + frameThick + bBead, z2 - frameThick - bBead, aluminumFrameMat));
        const gx = (x1 + x2) / 2;
        root.add(makeBoxFromMm(gx - 6, y1 + frameThick, gx + 6, y2 - frameThick, z1 + frameThick, z2 - frameThick, glassMat, false, false));
      } else {
        root.add(makeBoxFromMm(x1 + 1, y1 + 3, x2 - 1, y2 - 3, z1, z1 + frameThick, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 1, y1 + 3, x2 - 1, y2 - 3, z2 - frameThick, z2, aluminumFrameMat));
        root.add(makeBoxFromMm(x1 + 1, y1 + 3, x1 + frameThick, y2 - 3, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
        root.add(makeBoxFromMm(x2 - frameThick, y1 + 3, x2 - 1, y2 - 3, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
        const gy = (y1 + y2) / 2;
        root.add(makeBoxFromMm(x1 + frameThick, gy - 6, x2 - frameThick, gy + 6, z1 + frameThick, z2 - frameThick, glassMat, false, false));
      }
      continue;
    }

    // Standard windows (Bathroom & Kitchen)
    const frameThick = 45;
    if (win.orientation === 'east') {
      root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y2 - 1, z1, z1 + frameThick, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y2 - 1, z2 - frameThick, z2, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 3, y1 + 1, x2 - 3, y1 + frameThick, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 3, y2 - frameThick, x2 - 3, y2 - 1, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
      if (win.hasTransom) {
        root.add(makeBoxFromMm(x1 + 28, y1 + frameThick, x2 - 28, y2 - frameThick, 1850, 1895, aluminumFrameMat));
      }
      for (let i = 1; i < win.panels; i++) {
        const ym = y1 + ((y2 - y1) * i) / win.panels;
        root.add(makeBoxFromMm(x1 + 20, ym - 22, x2 - 20, ym + 22, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
      }
      const gx = (x1 + x2) / 2;
      root.add(makeBoxFromMm(gx - 8, y1 + frameThick, gx + 8, y2 - frameThick, z1 + frameThick, z2 - frameThick, glassMat, false, false));
    } else {
      root.add(makeBoxFromMm(x1 + 1, y1 + 3, x2 - 1, y2 - 3, z1, z1 + frameThick, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 1, y1 + 3, x2 - 1, y2 - 3, z2 - frameThick, z2, aluminumFrameMat));
      root.add(makeBoxFromMm(x1 + 1, y1 + 3, x1 + frameThick, y2 - 3, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
      root.add(makeBoxFromMm(x2 - frameThick, y1 + 3, x2 - 1, y2 - 3, z1 + frameThick, z2 - frameThick, aluminumFrameMat));
      const gy = (y1 + y2) / 2;
      root.add(makeBoxFromMm(x1 + frameThick, gy - 8, x2 - frameThick, gy + 8, z1 + frameThick, z2 - frameThick, glassMat, false, false));
    }
  }

  // 6. INTERACTIVE DOORS (Hinged + Sliding + Warm Natural Wood 3-Section French Grid Door)
  const buildWoodGridPanel = (panelWidthMm: number, panelHeightMm: number, thickMm: number): THREE.Group => {
    const grp = new THREE.Group();
    const wM = panelWidthMm / 1000;
    const hM = panelHeightMm / 1000;
    const tM = thickMm / 1000;
    const stile = 0.064;
    const topR = 0.075;
    const botRail = 0.09;

    const addPart = (x: number, y: number, w: number, h: number, zD: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, zD), mat);
      m.position.set(x, y, 0);
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
    };

    // Warm natural wood perimeter stiles, top rail & sleek bottom rail (crisp 90° corners)
    addPart(stile / 2, hM / 2, stile, hM, tM, tripleDoorWoodMat);
    addPart(wM - stile / 2, hM / 2, stile, hM, tM, tripleDoorWoodMat);
    addPart(wM / 2, hM - topR / 2, wM - 2 * stile, topR, tM, tripleDoorWoodMat);
    addPart(wM / 2, botRail / 2, wM - 2 * stile, botRail, tM, tripleKickOakMat);

    // Clear double-glazed glass pane + warm natural wood 2×4 rectangular muntin grid
    const glassW = wM - 2 * stile;
    const glassH = hM - topR - botRail;
    addPart(wM / 2, botRail + glassH / 2, glassW, glassH, 0.02, clearGlassMat);
    addPart(wM / 2, botRail + glassH / 2, 0.024, glassH, 0.032, tripleDoorWoodMat); // Center vertical muntin
    for (const frac of [0.25, 0.5, 0.75]) {
      addPart(wM / 2, botRail + glassH * frac, glassW, 0.024, 0.032, tripleDoorWoodMat); // 3 horizontal muntins
    }

    return grp;
  };

  const interactiveDoors: InteractiveDoorHandle[] = [];
  for (const d of plan.doors) {
    const isSliding = d.slideAxis !== undefined && d.slideDeltaMm !== undefined;
    const style = d.style ?? 'wood';

    if (style === 'triple_sliding') {
      const zBase = d.zBottom ?? 350;
      const zCeil = zBase + d.height;

      // Warm wood acoustic 3-track header pelmet flush to 2550mm ceiling + 3 slim recessed black track grooves
      root.add(makeBoxFromMm(d.x1, d.y1, d.x2, d.y1 + 18, zBase, zCeil, tripleDoorWoodMat));
      root.add(makeBoxFromMm(d.x1, d.y2 - 18, d.x2, d.y2, zBase, zCeil, tripleDoorWoodMat));
      root.add(makeBoxFromMm(d.x1, d.y1, d.x2, d.y2, zCeil - 32, zCeil, tripleDoorWoodMat));
      for (const tx of [d.x1 + 30, d.x1 + 88, d.x1 + 146]) {
        root.add(makeBoxFromMm(tx - 6, d.y1 + 18, tx + 6, d.y2 - 18, zCeil - 36, zCeil - 30, tripleTrackMat));
      }
      root.add(makeBoxFromMm(d.x1, d.y1 + 18, d.x2, d.y2 - 18, zBase, zBase + 8, tripleKickOakMat));

      const panelW = 654;
      const panelH = (zCeil - 32) - (zBase + 8);
      const tM = d.thicknessMm / 1000;
      const hitMeshes: THREE.Object3D[] = [];

      // Panel 1: North Fixed (Y: 268..922, X=d.x1 + 30)
      const fixedPanel = buildWoodGridPanel(panelW, panelH, d.thicknessMm);
      fixedPanel.position.copy(planToWorld(d.x1 + 30, 268, zBase + 8));
      fixedPanel.rotation.y = -Math.PI / 2;
      fixedPanel.traverse((c) => {
        if (c instanceof THREE.Mesh) hitMeshes.push(c);
      });
      root.add(fixedPanel);

      // Panel 2: Middle Sliding (ratio 0.5, Y: 880..1534 closed, X=d.x1 + 88)
      const midGroup = buildWoodGridPanel(panelW, panelH, d.thicknessMm);
      const baseMidPos = planToWorld(d.x1 + 88, 880, zBase + 8);
      midGroup.position.copy(baseMidPos);
      midGroup.rotation.y = -Math.PI / 2;
      const midPull = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.17, tM + 0.008), tripleTrackMat);
      midPull.position.set(0.032, 0.96, 0);
      midGroup.add(midPull);
      midGroup.traverse((c) => {
        if (c instanceof THREE.Mesh) hitMeshes.push(c);
      });
      root.add(midGroup);

      // Panel 3: South Sliding (ratio 1.0, Y: 1493..2147 closed, X=d.hingeX)
      const pivotGroup = buildWoodGridPanel(panelW, panelH, d.thicknessMm);
      const baseWorldPos = planToWorld(d.hingeX, d.hingeY, zBase + 8);
      pivotGroup.position.copy(baseWorldPos);
      pivotGroup.rotation.y = -Math.PI / 2;
      const southPull = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.17, tM + 0.008), tripleTrackMat);
      southPull.position.set(0.032, 0.96, 0);
      pivotGroup.add(southPull);
      pivotGroup.traverse((c) => {
        if (c instanceof THREE.Mesh) hitMeshes.push(c);
      });
      root.add(pivotGroup);

      const isOpen = !!d.defaultOpen;
      const initSlideM = isOpen ? (d.slideDeltaMm ?? 0) / 1000 : 0;
      const extraSlides = [{ group: midGroup, baseWorldPos: baseMidPos, ratio: 0.5 }];
      pivotGroup.position.z = baseWorldPos.z + initSlideM;
      midGroup.position.z = baseMidPos.z + initSlideM * 0.5;

      hitMeshes.forEach((hm) => {
        hm.userData = { doorId: d.id };
      });
      interactiveDoors.push({
        spec: d,
        pivotGroup,
        hitMeshes,
        isOpen,
        currentAngle: d.closedAngle,
        targetAngle: d.closedAngle,
        baseWorldPos,
        currentSlideM: initSlideM,
        targetSlideM: initSlideM,
        extraSlides,
      });
      continue;
    }

    const frameMat =
      isPlanC && d.id === 'door-bath'
        ? bathOakDoorMat
        : style === 'frosted_hinged' || style === 'clear_sliding' || style === 'frosted_sliding'
          ? darkMetalFrameMat
          : style === 'kitchen_sliding'
            ? beigeDoorFrameMat
            : style === 'entrance'
              ? entranceDoorMat
              : doorWoodMat;

    // Door frame jambs & head (proud 4mm of wall face and inset 1mm from wall opening edges)
    const frameThick = 35;
    if (d.wallAxis === 'y') {
      root.add(makeBoxFromMm(d.x1 - 4, d.y1 + 1, d.x2 + 4, d.y1 + frameThick, 0, d.height - frameThick, frameMat));
      root.add(makeBoxFromMm(d.x1 - 4, d.y2 - frameThick, d.x2 + 4, d.y2 - 1, 0, d.height - frameThick, frameMat));
      root.add(makeBoxFromMm(d.x1 - 4, d.y1 + 1, d.x2 + 4, d.y2 - 1, d.height - frameThick, d.height, frameMat));
    } else {
      root.add(makeBoxFromMm(d.x1 + 1, d.y1 - 4, d.x1 + frameThick, d.y2 + 4, 0, d.height - frameThick, frameMat));
      root.add(makeBoxFromMm(d.x2 - frameThick, d.y1 - 4, d.x2 - 1, d.y2 + 4, 0, d.height - frameThick, frameMat));
      root.add(makeBoxFromMm(d.x1 + 1, d.y1 - 4, d.x2 - 1, d.y2 + 4, d.height - frameThick, d.height, frameMat));
    }

    const pivotGroup = new THREE.Group();
    const baseWorldPos = planToWorld(d.hingeX, d.hingeY, 0);
    pivotGroup.position.copy(baseWorldPos);

    const wM = d.widthMm / 1000;
    const hM = d.height / 1000;
    const tM = d.thicknessMm / 1000;
    const hitMeshes: THREE.Object3D[] = [];

    if (style === 'kitchen_sliding') {
      // Beige upper panel + clear glass lower panel
      const topPanel = new THREE.Mesh(new THREE.BoxGeometry(wM, 0.9, tM), beigeDoorFrameMat);
      topPanel.position.set(wM / 2, hM - 0.45, 0);
      const stileL = new THREE.Mesh(new THREE.BoxGeometry(0.06, hM, tM), beigeDoorFrameMat);
      stileL.position.set(0.03, hM / 2, 0);
      const stileR = new THREE.Mesh(new THREE.BoxGeometry(0.06, hM, tM), beigeDoorFrameMat);
      stileR.position.set(wM - 0.03, hM / 2, 0);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(wM, 0.08, tM), beigeDoorFrameMat);
      botRail.position.set(wM / 2, 0.04, 0);
      const glassPane = new THREE.Mesh(new THREE.BoxGeometry(wM - 0.12, hM - 0.98, 0.012), clearGlassMat);
      glassPane.position.set(wM / 2, 0.08 + (hM - 0.98) / 2, 0);
      pivotGroup.add(topPanel, stileL, stileR, botRail, glassPane);
      hitMeshes.push(topPanel, stileL, stileR, botRail, glassPane);
    } else if (style === 'frosted_hinged' || style === 'frosted_sliding' || style === 'clear_sliding') {
      const glassMat = style === 'clear_sliding' ? clearGlassMat : frostedGlassMat;
      const stileL = new THREE.Mesh(new THREE.BoxGeometry(0.05, hM, tM), darkMetalFrameMat);
      stileL.position.set(0.025, hM / 2, 0);
      const stileR = new THREE.Mesh(new THREE.BoxGeometry(0.05, hM, tM), darkMetalFrameMat);
      stileR.position.set(wM - 0.025, hM / 2, 0);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(wM, 0.05, tM), darkMetalFrameMat);
      topRail.position.set(wM / 2, hM - 0.025, 0);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(wM, 0.06, tM), darkMetalFrameMat);
      botRail.position.set(wM / 2, 0.03, 0);
      const glassPane = new THREE.Mesh(new THREE.BoxGeometry(wM - 0.1, hM - 0.11, 0.012), glassMat);
      glassPane.position.set(wM / 2, hM / 2, 0);
      pivotGroup.add(stileL, stileR, topRail, botRail, glassPane);
      hitMeshes.push(stileL, stileR, topRail, botRail, glassPane);
    } else {
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(wM, hM, tM), frameMat);
      leaf.position.set(wM / 2, hM / 2, 0);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      pivotGroup.add(leaf);
      hitMeshes.push(leaf);
    }

    // Lever handle / pull (brushed champagne-gold on Plan C bathroom oak door)
    const handleMat = isPlanC && d.id === 'door-bath' ? champagneGoldMat : darkMetalFrameMat;
    const handleGeom = new THREE.BoxGeometry(isSliding ? 0.03 : 0.12, isSliding ? 0.16 : 0.025, tM + 0.06);
    const handle = new THREE.Mesh(handleGeom, handleMat);
    handle.position.set(isSliding ? 0.09 : wM - 0.09, 1.02, 0);
    pivotGroup.add(handle);
    hitMeshes.push(handle);

    const isOpen = !!d.defaultOpen;
    const initAngle = isSliding ? d.closedAngle : isOpen ? d.closedAngle + d.openDelta : d.closedAngle;
    const initSlideM = isSliding && isOpen ? (d.slideDeltaMm ?? 0) / 1000 : 0;
    pivotGroup.rotation.y = -initAngle;
    if (isSliding) {
      if (d.slideAxis === 'x') pivotGroup.position.x = baseWorldPos.x + initSlideM;
      else pivotGroup.position.z = baseWorldPos.z + initSlideM;
    }

    hitMeshes.forEach((hm) => {
      hm.userData = { doorId: d.id };
    });

    root.add(pivotGroup);
    interactiveDoors.push({
      spec: d,
      pivotGroup,
      hitMeshes,
      isOpen,
      currentAngle: initAngle,
      targetAngle: initAngle,
      baseWorldPos,
      currentSlideM: initSlideM,
      targetSlideM: initSlideM,
    });
  }

  // 7. FIXED BATHROOM & KITCHEN FIXTURES
  // 7a. Bathroom Neo-Angle Corner Shower
  const sh = FIXTURES.shower;
  const ch = sh.chamferMm;
  const curbShape = new THREE.Shape();
  // Shape in plan (X, Y) -> extruded vertically
  curbShape.moveTo(0, 0);
  curbShape.lineTo((sh.x2 - sh.x1 - ch) / 1000, 0);
  curbShape.lineTo((sh.x2 - sh.x1) / 1000, ch / 1000);
  curbShape.lineTo((sh.x2 - sh.x1) / 1000, (sh.y2 - sh.y1) / 1000);
  curbShape.lineTo(0, (sh.y2 - sh.y1) / 1000);
  curbShape.closePath();
  const showerBaseGeom = new THREE.ExtrudeGeometry(curbShape, { depth: 0.06, bevelEnabled: false });
  showerBaseGeom.rotateX(Math.PI / 2);
  const showerBase = new THREE.Mesh(showerBaseGeom, porcelainMat);
  const shOrigin = planToWorld(sh.x1, sh.y1, 62);
  showerBase.position.copy(shOrigin);
  showerBase.receiveShadow = true;
  root.add(showerBase);

  // Shower glass screen panels (north face + chamfered diagonal + east face)
  // Plan C Style 1 uses ultra-slim brushed champagne-gold aluminum framing & hardware
  const showerFrameMat = isPlanC ? champagneGoldMat : darkMetalFrameMat;
  const showerHardwareMat = isPlanC ? champagneGoldMat : chromeMat;
  const glassH = 1950;
  root.add(makeBoxFromMm(sh.x1, sh.y1, sh.x2 - ch, sh.y1 + 14, 60, glassH, clearGlassMat, false, false));
  root.add(makeBoxFromMm(sh.x2 - 14, sh.y1 + ch, sh.x2, sh.y2, 60, glassH, clearGlassMat, false, false));
  // Top, bottom & corner frame rails
  root.add(makeBoxFromMm(sh.x1, sh.y1 - 4, sh.x2 - ch, sh.y1 + 18, glassH - 22, glassH + 6, showerFrameMat));
  root.add(makeBoxFromMm(sh.x1, sh.y1 - 4, sh.x2 - ch, sh.y1 + 18, 58, 78, showerFrameMat));
  root.add(makeBoxFromMm(sh.x2 - 18, sh.y1 + ch, sh.x2 + 4, sh.y2, glassH - 22, glassH + 6, showerFrameMat));
  root.add(makeBoxFromMm(sh.x2 - 18, sh.y1 + ch, sh.x2 + 4, sh.y2, 58, 78, showerFrameMat));
  root.add(makeBoxFromMm(sh.x1, sh.y1 - 4, sh.x1 + 22, sh.y1 + 18, 60, glassH, showerFrameMat));
  root.add(makeBoxFromMm(sh.x2 - ch - 12, sh.y1 - 4, sh.x2 - ch + 10, sh.y1 + 18, 60, glassH, showerFrameMat));
  root.add(makeBoxFromMm(sh.x2 - 18, sh.y1 + ch - 10, sh.x2 + 4, sh.y1 + ch + 12, 60, glassH, showerFrameMat));
  // Chamfered glass door + slim top/bottom rails
  const diagLen = Math.hypot(ch, ch) / 1000;
  const diagMesh = new THREE.Mesh(new THREE.BoxGeometry(diagLen, (glassH - 60) / 1000, 0.012), clearGlassMat);
  const diagMid = planToWorld(sh.x2 - ch / 2, sh.y1 + ch / 2, (60 + glassH) / 2);
  diagMesh.position.copy(diagMid);
  diagMesh.rotation.y = -Math.PI / 4;
  root.add(diagMesh);
  const diagTop = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 0.028, 0.024), showerFrameMat);
  diagTop.position.copy(planToWorld(sh.x2 - ch / 2, sh.y1 + ch / 2, glassH - 8));
  diagTop.rotation.y = -Math.PI / 4;
  root.add(diagTop);
  if (isPlanC) {
    const diagBot = new THREE.Mesh(new THREE.BoxGeometry(diagLen, 0.02, 0.024), showerFrameMat);
    diagBot.position.copy(planToWorld(sh.x2 - ch / 2, sh.y1 + ch / 2, 68));
    diagBot.rotation.y = -Math.PI / 4;
    root.add(diagBot);
    // Slim brushed champagne-gold door knob/pull centered on the diagonal glass plane (t=0.22 from NW stile)
    const knobGrp = new THREE.Group();
    knobGrp.position.copy(planToWorld(sh.x2 - ch * 0.78, sh.y1 + ch * 0.22, 1020));
    knobGrp.rotation.y = -Math.PI / 4;
    const showerKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.046, 16), showerHardwareMat);
    showerKnob.rotation.x = Math.PI / 2;
    knobGrp.add(showerKnob);
    root.add(knobGrp);
    // Shower mixer bar & towel/grab rail on west wall
    root.add(makeBoxFromMm(sh.x1 + 14, sh.y1 + 290, sh.x1 + 48, sh.y1 + 495, 1020, 1052, showerHardwareMat));
    root.add(makeBoxFromMm(sh.x1 + 18, sh.y1 + 120, sh.x1 + 52, sh.y1 + 138, 980, 1340, showerHardwareMat));
  }
  // Shower riser & showerhead on west wall
  root.add(makeBoxFromMm(sh.x1 + 20, sh.y1 + 380, sh.x1 + 45, sh.y1 + 405, 950, 2050, showerHardwareMat));
  root.add(makeBoxFromMm(sh.x1 + 45, sh.y1 + 320, sh.x1 + 240, sh.y1 + 465, 2020, 2050, showerHardwareMat));

  // 7b. Bathroom Toilet (WC)
  const wc = FIXTURES.toilet;
  root.add(makeBoxFromMm(wc.centerX - 185, wc.backY - 190, wc.centerX + 185, wc.backY - 10, 410, 770, porcelainMat));
  root.add(makeBoxFromMm(wc.centerX - 140, wc.backY - 220, wc.centerX + 140, wc.backY - 20, 0, 410, porcelainMat));
  if (isPlanC) {
    const flushBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 20), champagneGoldMat);
    flushBtn.position.copy(planToWorld(wc.centerX, wc.backY - 100, 774));
    root.add(flushBtn);
  }
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.4, 24), porcelainMat);
  bowl.position.copy(planToWorld(wc.centerX, wc.backY - 380, 200));
  bowl.scale.set(1, 1, 1.25);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  root.add(bowl);

  // 7c. Bathroom Wall-hung Vanity + Mirror Cabinet (East wall — Plan B only; Plan A uses sink over washer)
  if (planId === 'planB') {
    const van = FIXTURES.vanity;
    root.add(makeBoxFromMm(van.rightX - van.depthMm, van.centerY - van.widthMm / 2, van.rightX, van.centerY + van.widthMm / 2, 520, van.heightMm, cabinetMat));
    root.add(makeBoxFromMm(van.rightX - van.depthMm - 10, van.centerY - van.widthMm / 2 - 10, van.rightX, van.centerY + van.widthMm / 2 + 10, van.heightMm, van.heightMm + 35, espressoCapMat));
    // Crisp white rectangular vessel basin + matte black mixer tap
    root.add(makeBoxFromMm(van.rightX - van.depthMm + 50, van.centerY - 210, van.rightX - 95, van.centerY + 210, van.heightMm + 35, van.heightMm + 145, porcelainMat));
    root.add(makeBoxFromMm(van.rightX - 85, van.centerY - 18, van.rightX - 45, van.centerY + 18, van.heightMm + 35, van.heightMm + 185, darkMetalFrameMat));
    root.add(makeBoxFromMm(van.rightX - 180, van.centerY - 14, van.rightX - 60, van.centerY + 14, van.heightMm + 165, van.heightMm + 185, darkMetalFrameMat));
    // Mirror cabinet with warm oak open shelf trim
    root.add(makeBoxFromMm(van.rightX - 130, van.centerY - van.widthMm / 2, van.rightX, van.centerY + van.widthMm / 2, 1150, 1950, warmOakTrimMat));
    root.add(makeBoxFromMm(van.rightX - 138, van.centerY - van.widthMm / 2 + 16, van.rightX - 130, van.centerY + van.widthMm / 2 - 16, 1170, 1930, chromeMat));
    const planBMirror = createPlanarMirror({
      widthM: (van.widthMm - 36) / 1000,
      heightM: 0.754,
      position: planToWorld(van.rightX - 140, van.centerY, 1550),
      rotationY: -Math.PI / 2,
    });
    root.add(planBMirror);
    planarMirrors.push(planBMirror);
  }

  // 7d. Kitchen Built-in Counter + Sink + Faucet (Plan B only; Plan A uses U-shaped kitchen remodel)
  if (planId === 'planB') {
    const kc = FIXTURES.kitchenCounter;
    root.add(makeBoxFromMm(kc.x1, kc.y1, kc.x2, kc.y2, 0, kc.heightMm - 35, cabinetMat));
    root.add(makeBoxFromMm(kc.x1 - 15, kc.y1 - 15, kc.x2, kc.y2, kc.heightMm - 35, kc.heightMm, countertopMat));
    // Recessed stainless sink bowl + brushed stainless tap
    root.add(makeBoxFromMm(kc.sinkCenterX - 230, kc.sinkCenterY - 190, kc.sinkCenterX + 230, kc.sinkCenterY + 190, kc.heightMm - 15, kc.heightMm + 6, chromeMat));
    root.add(makeBoxFromMm(kc.sinkCenterX - 20, kc.y2 - 90, kc.sinkCenterX + 20, kc.y2 - 50, kc.heightMm, kc.heightMm + 250, chromeMat));
    root.add(makeBoxFromMm(kc.sinkCenterX - 15, kc.y2 - 170, kc.sinkCenterX + 15, kc.y2 - 60, kc.heightMm + 225, kc.heightMm + 250, chromeMat));
  }
  // Kitchen large-format white & warm-grey marble wall tiling on south & west walls (2..7mm proud of wall faces)
  root.add(makeBoxFromMm(233, 6143, 1900, 6148, 2, 2400, kitWallMarbleMat, false, true));
  root.add(makeBoxFromMm(227, 4085, 232, 6148, 2, 2400, kitWallMarbleMat, false, true));

  // 8. CEILING SLAB & HOUSEKING HK LIGHTING SUITE (soft off-white ceiling, track light, 3 amber pendants, round BR lamps)
  const ceilMat = new THREE.MeshStandardMaterial({
    name: 'mat_ceiling_plaster',
    color: '#f6f4ee',
    roughness: 0.92,
    envMapIntensity: 0.5,
    side: THREE.DoubleSide,
  });
  applyPbrMaps(ceilMat, 'plaster_wall', {
    albedo: true,
    normal: true,
    roughness: true,
    normalScale: 0.18,
    roughnessValue: 1.0,
    envMapIntensity: 0.5,
    isDisposed,
  });
  const matteBlackTrackMat = new THREE.MeshStandardMaterial({
    name: 'mat_matte_black',
    color: '#1e1e1e',
    roughness: 0.32,
    metalness: 0.68,
    envMapIntensity: 1.0,
  });
  const espressoBarMat = new THREE.MeshStandardMaterial({ name: 'mat_espresso_wood', color: '#3a2b22', roughness: 0.48, metalness: 0.35 });
  const amberPendantGlassMat = new THREE.MeshStandardMaterial({
    name: 'mat_pendant_amber',
    color: '#e6a856',
    emissive: '#d98a2b',
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.88,
    roughness: 0.18,
    metalness: 0.08,
  });
  const warmTrackLedMat = new THREE.MeshStandardMaterial({
    name: 'mat_track_led',
    color: '#fff7e8',
    emissive: '#ffcf87',
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const whiteFixtureMat = new THREE.MeshStandardMaterial({ name: 'mat_white_fixture', color: '#f5f5f3', roughness: 0.4, metalness: 0.06 });
  disposables.push(ceilMat, matteBlackTrackMat, espressoBarMat, amberPendantGlassMat, warmTrackLedMat, whiteFixtureMat);

  const ceilMain = makeBoxFromMm(0, 0, 6615, 5025, FLAT_METADATA.clearCeilingMm + 2, FLAT_METADATA.floorToFloorMm, ceilMat, true, false);
  const ceilKit = makeBoxFromMm(0, 5025, 2050, 6250, FLAT_METADATA.clearCeilingMm + 2, FLAT_METADATA.floorToFloorMm, ceilMat, true, false);
  ceilingGroup.add(ceilMain, ceilKit);

  const downlightEmissiveMats: THREE.MeshStandardMaterial[] = [amberPendantGlassMat, warmTrackLedMat];
  const interiorPointLights: THREE.PointLight[] = [];

  // Living Room Matte-Black Linear Magnetic Track Light + 2 Linear Warm LED Modules
  ceilingGroup.add(makeBoxFromMm(2450, 1720, 4250, 1765, 2525, 2548, matteBlackTrackMat, false, false));
  ceilingGroup.add(makeBoxFromMm(2620, 1726, 3140, 1759, 2516, 2525, warmTrackLedMat, false, false));
  ceilingGroup.add(makeBoxFromMm(3560, 1726, 4080, 1759, 2516, 2525, warmTrackLedMat, false, false));

  // 3 Vintage Amber Ribbed-Glass Dining Pendants on dark espresso-bronze linear bar
  if (planId === 'planB') {
    ceilingGroup.add(makeBoxFromMm(1020, 1695, 1600, 1755, 2525, 2548, espressoBarMat, false, false));
    for (const px of [1090, 1310, 1530]) {
      ceilingGroup.add(makeBoxFromMm(px - 4, 1721, px + 4, 1729, 1920, 2525, matteBlackTrackMat, false, false));
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 0.14, 18), amberPendantGlassMat);
      shade.position.copy(planToWorld(px, 1725, 1850));
      ceilingGroup.add(shade);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.036, 0.03, 14), espressoBarMat);
      cap.position.copy(planToWorld(px, 1725, 1930));
      ceilingGroup.add(cap);
    }
  } else {
    const pendX = planId === 'planC' ? 1665 : 1525;
    ceilingGroup.add(makeBoxFromMm(pendX - 30, 480, pendX + 30, 1230, 2525, 2548, espressoBarMat, false, false));
    for (const py of [555, 855, 1155]) {
      ceilingGroup.add(makeBoxFromMm(pendX - 4, py - 4, pendX + 4, py + 4, 1920, 2525, matteBlackTrackMat, false, false));
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.092, 0.14, 18), amberPendantGlassMat);
      shade.position.copy(planToWorld(pendX, py, 1850));
      ceilingGroup.add(shade);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.036, 0.03, 14), espressoBarMat);
      cap.position.copy(planToWorld(pendX, py, 1930));
      ceilingGroup.add(cap);
    }
  }

  // Foyer Dual-Head Square White Surface-Mounted Spotlight
  ceilingGroup.add(makeBoxFromMm(1360, 2760, 1440, 2840, 2495, 2548, whiteFixtureMat, false, false));
  ceilingGroup.add(makeBoxFromMm(1372, 2772, 1396, 2828, 2490, 2495, warmTrackLedMat, false, false));
  ceilingGroup.add(makeBoxFromMm(1404, 2772, 1428, 2828, 2490, 2495, warmTrackLedMat, false, false));

  // Bedrooms 1, 2, 3 Slim Round White Ceiling Lamps (~3500K halo)
  const brLampPositions =
    planId === 'planB'
      ? [
          { x: 5500, y: 1200 },
          { x: 5720, y: 3400 },
          { x: 4560, y: 3950 },
        ]
      : [
          { x: 5520, y: 1200 },
          { x: 5800, y: 3200 },
          { x: 4420, y: 3950 },
        ];
  for (const bp of brLampPositions) {
    const emMat = new THREE.MeshStandardMaterial({
      name: 'mat_downlight_warm',
      color: '#fffdf8',
      emissive: '#ffe9c7',
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    downlightEmissiveMats.push(emMat);
    disposables.push(emMat);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.036, 24), whiteFixtureMat);
    rim.position.copy(planToWorld(bp.x, bp.y, FLAT_METADATA.clearCeilingMm - 16));
    ceilingGroup.add(rim);
    const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.012, 24), emMat);
    diffuser.position.copy(planToWorld(bp.x, bp.y, FLAT_METADATA.clearCeilingMm - 36));
    ceilingGroup.add(diffuser);
  }

  // Kitchen & Bathroom Recessed Round White Downlights (Plan C Bathroom uses warm 3000K spa lighting)
  const utilDownlights = [
    { x: 2720, y: 3450, isWarm: isPlanC },
    { x: 1060, y: 5000, isWarm: false },
  ];
  for (const dp of utilDownlights) {
    const emMat = new THREE.MeshStandardMaterial({
      name: dp.isWarm ? 'mat_downlight_warm' : 'mat_downlight_neutral',
      color: dp.isWarm ? '#fffdf8' : '#ffffff',
      emissive: dp.isWarm ? '#ffe9c7' : '#f5f1e6',
      emissiveIntensity: dp.isWarm ? 0.45 : 0.4,
      roughness: 0.3,
    });
    downlightEmissiveMats.push(emMat);
    disposables.push(emMat);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.02, 16), emMat);
    disc.position.copy(planToWorld(dp.x, dp.y, FLAT_METADATA.clearCeilingMm - 5));
    ceilingGroup.add(disc);
  }

  // Interior point lights (3000K warm '#ffe8cc' in Living/Foyer/BRs & Plan C Bathroom, neutral '#fff6ea' in Kitchen)
  const ptCenters =
    planId === 'planB'
      ? [
          { x: 2600, y: 1550, intensity: 0.6, color: '#ffe8cc' },
          { x: 5500, y: 1200, intensity: 0.48, color: '#ffe8cc' },
          { x: 5720, y: 3400, intensity: 0.48, color: '#ffe8cc' },
          { x: 4560, y: 3950, intensity: 0.48, color: '#ffe8cc' },
          { x: 1100, y: 3350, intensity: 0.36, color: '#ffe8cc' },
          { x: 2720, y: 3500, intensity: 0.38, color: '#fff6ea' },
          { x: 1060, y: 5100, intensity: 0.38, color: '#fff6ea' },
        ]
      : [
          { x: 2650, y: 1550, intensity: 0.6, color: '#ffe8cc' },
          { x: 5520, y: 1200, intensity: 0.48, color: '#ffe8cc' },
          { x: 5800, y: 3200, intensity: 0.48, color: '#ffe8cc' },
          { x: 4420, y: 3950, intensity: 0.48, color: '#ffe8cc' },
          { x: 1100, y: 3350, intensity: 0.36, color: '#ffe8cc' },
          { x: 2720, y: 3500, intensity: isPlanC ? 0.44 : 0.38, color: isPlanC ? '#ffe8cc' : '#fff6ea' },
          { x: 1060, y: 5100, intensity: 0.38, color: '#fff6ea' },
        ];
  for (const pt of ptCenters) {
    const pLight = new THREE.PointLight(pt.color, pt.intensity, 6.5, 1.8);
    pLight.position.copy(planToWorld(pt.x, pt.y, FLAT_METADATA.clearCeilingMm - 180));
    root.add(pLight);
    interiorPointLights.push(pLight);
  }
  root.add(ceilingGroup);

  // 9. TOGGLEABLE 3D DIMENSION CALLOUTS
  const dimLineMat = new THREE.LineBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.9 });
  disposables.push(dimLineMat);
  const dimPairs: Array<{ x1: number; y1: number; x2: number; y2: number; label: string; z?: number }> =
    planId === 'planB'
      ? [
          { x1: 250, y1: 1200, x2: 4550, y2: 1200, label: '客廳 4,300 mm' },
          { x1: 4625, y1: 1700, x2: 6415, y2: 1700, label: '睡房3 1,790 mm' },
          { x1: 5505, y1: 2785, x2: 5505, y2: 4765, label: '睡房2 1,980 mm' },
          { x1: 3540, y1: 3650, x2: 4965, y2: 3650, label: '睡房1 1,425 mm' },
          { x1: 250, y1: 3500, x2: 1900, y2: 3500, label: '玄關 1,650 mm' },
          { x1: 1985, y1: 3000, x2: 3455, y2: 3000, label: '浴室 1,470 mm' },
          { x1: 225, y1: 5450, x2: 1900, y2: 5450, label: '廚房 1,675 mm' },
        ]
      : [
          { x1: 250, y1: 2040, x2: 5000, y2: 2040, label: '客廳 4,750 mm' },
          { x1: 5180, y1: 1850, x2: 6465, y2: 1850, z: 395, label: '睡房3 1,285 mm' },
          { x1: 5545, y1: 2865, x2: 5545, y2: 4765, label: '睡房2 1,900 mm' },
          { x1: 3540, y1: 3500, x2: 5500, y2: 3500, label: '睡房1 1,960 mm' },
          { x1: 250, y1: 3500, x2: 1900, y2: 3500, label: '玄關 1,650 mm' },
          { x1: 1985, y1: 3000, x2: 3455, y2: 3000, label: '浴室 1,470 mm' },
          { x1: 225, y1: 5450, x2: 1900, y2: 5450, label: '廚房 1,675 mm' },
        ];
  for (const dp of dimPairs) {
    const dimZ = dp.z ?? 45;
    const p1 = planToWorld(dp.x1, dp.y1, dimZ);
    const p2 = planToWorld(dp.x2, dp.y2, dimZ);
    const lineGeom = new THREE.BufferGeometry().setFromPoints([p1, p2]);
    const line = new THREE.Line(lineGeom, dimLineMat);
    const sprite = createTextSprite(dp.label);
    sprite.position.copy(p1).lerp(p2, 0.5).add(new THREE.Vector3(0, 0.18, 0));
    dimensionsGroup.add(line, sprite);
  }
  root.add(dimensionsGroup);

  // 10. NOBLE DESIGN VIDEO FURNITURE LAYER
  const interactiveFurniture: InteractiveFurnitureHandle[] = [];
  furnitureGroup.add(buildNobleFurniture(disposables, planId, interactiveFurniture, isDisposed, planarMirrors));
  root.add(furnitureGroup);

  // 11. DIRECTIONAL SUNLIGHT (True ESE Hong Kong Sun), RECT AREA LIGHTS & AMBIENT LIGHTING
  const hemiLight = new THREE.HemisphereLight('#dbeafe', '#475569', 0.58);
  root.add(hemiLight);

  const addAreaLight = (
    color: THREE.ColorRepresentation,
    intensity: number,
    widthM: number,
    heightM: number,
    posMm: [number, number, number],
    lookAtMm: [number, number, number]
  ): THREE.RectAreaLight => {
    const light = new THREE.RectAreaLight(color, intensity, widthM, heightM);
    light.position.copy(planToWorld(posMm[0], posMm[1], posMm[2]));
    light.lookAt(planToWorld(lookAtMm[0], lookAtMm[1], lookAtMm[2]));
    root.add(light);
    return light;
  };

  // Daylight Window Sky-Bounce Portals (facing inward from window glass)
  const windowAreaLights: THREE.RectAreaLight[] = [
    addAreaLight('#e8f1ff', 1.15, 1.42, 1.4, [6430, 1880, 1625], [4500, 1880, 1450]), // BR3 East Main
    addAreaLight('#e8f1ff', 1.05, 0.94, 1.4, [6430, 3350, 1625], [4800, 3350, 1450]), // BR2 East Main
    addAreaLight('#e8f1ff', 0.95, 0.45, 1.35, [4615, 4745, 1650], [4615, 3400, 1450]), // BR1 South Lightwell
    addAreaLight('#e8f1ff', 1.0, 0.78, 1.3, [1875, 5715, 1675], [800, 5715, 1450]), // Kitchen East
  ];

  // Warm 3000K Linear Interior Area Lights (track, coves, display, bathroom mirror, kitchen task)
  const isPlanB = planId === 'planB';
  const interiorAreaLights: Array<{ light: THREE.RectAreaLight; baseIntensity: number }> = [
    {
      light: addAreaLight('#ffebd2', 2.2, 1.7, 0.08, [3350, 1742, 2495], [3350, 1742, 0]),
      baseIntensity: 2.2,
    },
    isPlanB
      ? {
          light: addAreaLight('#ffe3be', 1.6, 1.6, 0.08, [3105, 2600, 1990], [3105, 1900, 800]),
          baseIntensity: 1.6,
        }
      : {
          light: addAreaLight('#ffe3be', 1.6, 1.5, 0.08, [3195, 2600, 2505], [3195, 2100, 600]),
          baseIntensity: 1.6,
        },
    isPlanB
      ? {
          light: addAreaLight('#ffe3be', 1.4, 0.1, 1.7, [390, 1350, 1450], [900, 1350, 800]),
          baseIntensity: 1.4,
        }
      : {
          light: addAreaLight('#ffe3be', 1.4, 0.1, 0.95, [420, 780, 1595], [700, 780, 900]),
          baseIntensity: 1.4,
        },
    isPlanB
      ? {
          light: addAreaLight('#ffe7c8', 1.8, 0.55, 0.74, [3300, 3460, 1550], [2400, 3460, 1450]),
          baseIntensity: 1.8,
        }
      : {
          light: addAreaLight('#ffe7c8', 1.8, 0.6, 0.74, [3145, 2930, 1600], [3145, 4200, 1500]),
          baseIntensity: 1.8,
        },
    isPlanB
      ? {
          light: addAreaLight('#fff4e4', 1.6, 0.12, 1.15, [420, 4950, 1620], [600, 4950, 850]),
          baseIntensity: 1.6,
        }
      : {
          light: addAreaLight('#fff4e4', 1.6, 0.12, 1.35, [450, 5050, 1600], [550, 5050, 850]),
          baseIntensity: 1.6,
        },
  ];

  const sunLight = new THREE.DirectionalLight('#fff7ed', 2.2);
  sunLight.position.set(180, 120, 40);
  sunLight.target.position.set(0, 1.2, 0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 340;
  sunLight.shadow.camera.left = -9;
  sunLight.shadow.camera.right = 9;
  sunLight.shadow.camera.top = 9;
  sunLight.shadow.camera.bottom = -9;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.05;
  root.add(sunLight);
  root.add(sunLight.target);

  const fillLight = new THREE.PointLight('#e0f2fe', 0.3, 20);
  fillLight.position.set(-4, 5, 3);
  root.add(fillLight);

  // Visible 3D sun orb, soft corona halo & seasonal sky-path arc (centered on Flat 15 at 240 m)
  const sunVisualGroup = new THREE.Group();
  sunVisualGroup.name = 'SunVisualGroup';

  const sunHaloTex = createSunHaloTexture();
  const orbMat = new THREE.MeshBasicMaterial({
    color: '#fffbeb',
    fog: false,
    toneMapped: false,
  });
  const orbMesh = new THREE.Mesh(new THREE.SphereGeometry(6.5, 24, 18), orbMat);
  orbMesh.castShadow = false;
  orbMesh.receiveShadow = false;

  const haloMat = new THREE.SpriteMaterial({
    map: sunHaloTex,
    color: '#fde68a',
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const haloSprite = new THREE.Sprite(haloMat);
  haloSprite.scale.set(54, 54, 1);

  const arcGeom = new THREE.BufferGeometry();
  arcGeom.setAttribute('position', new THREE.BufferAttribute(buildSeasonSunArcPositions('equinox'), 3));
  const arcMat = new THREE.LineBasicMaterial({
    color: '#fbbf24',
    transparent: true,
    opacity: 0.42,
    fog: false,
  });
  const arcLine = new THREE.Line(arcGeom, arcMat);

  sunVisualGroup.add(arcLine, haloSprite, orbMesh);
  root.add(sunVisualGroup);
  disposables.push(sunHaloTex, orbMat, haloMat, arcMat);

  // Batch static meshes by material + shadow state to dramatically cut draw calls
  // while keeping Hero_* groups, interactive doors/cabinets, walls, floors, and mirrors intact.
  const skipObjects = new Set<THREE.Object3D>([
    ceilingGroup,
    dimensionsGroup,
    furnitureGroup,
    exteriorGroup,
    exteriorUpperSwGroup,
    sunVisualGroup,
    groundPlane,
  ]);
  for (const wm of wallMeshes) skipObjects.add(wm.mesh);
  for (const m of livingFloorMeshes) skipObjects.add(m);
  for (const m of bathFloorMeshes) skipObjects.add(m);
  for (const m of kitFloorMeshes) skipObjects.add(m);
  for (const m of baseboardMeshes) skipObjects.add(m);
  for (const d of interactiveDoors) {
    skipObjects.add(d.pivotGroup);
    for (const hm of d.hitMeshes) skipObjects.add(hm);
    d.extraSlides?.forEach((es) => skipObjects.add(es.group));
  }
  for (const f of interactiveFurniture) {
    for (const hm of f.hitMeshes) skipObjects.add(hm);
    for (const p of f.parts) skipObjects.add(p.group);
  }
  for (const mirror of planarMirrors) skipObjects.add(mirror);

  const shadowCasterSet = new Set<THREE.Mesh>(exteriorShadowCasters);
  const mergedExteriorCasters: THREE.Mesh[] = [];
  const onMergedShadowCaster = (mesh: THREE.Mesh) => {
    mergedExteriorCasters.push(mesh);
  };

  mergeStaticGroupByMaterial(furnitureGroup, { skipObjects });
  mergeStaticGroupByMaterial(exteriorGroup, {
    shadowCasterSet,
    onMergedShadowCaster,
  });
  mergeStaticGroupByMaterial(exteriorUpperSwGroup, {
    shadowCasterSet,
    onMergedShadowCaster,
  });
  mergeStaticGroupByMaterial(ceilingGroup);
  mergeStaticGroupByMaterial(root, { skipObjects });

  // Rebuild exteriorShadowCasters so toggling buildingShadows still updates all remaining/merged casters
  const activeExteriorShadowCasters: THREE.Mesh[] = [];
  for (const orig of exteriorShadowCasters) {
    if (orig.parent !== null) {
      activeExteriorShadowCasters.push(orig);
    }
  }
  for (const m of mergedExteriorCasters) {
    activeExteriorShadowCasters.push(m);
  }

  return {
    root,
    ceilingGroup,
    dimensionsGroup,
    furnitureGroup,
    exteriorGroup,
    exteriorUpperSwGroup,
    exteriorShadowCasters: activeExteriorShadowCasters,
    sunVisualGroup,
    fallbackGround: groundPlane,
    interactiveDoors,
    interactiveFurniture,
    planarMirrors,
    wallMeshes,
    finishSwappables: {
      livingFloorMeshes,
      livingOakMat,
      livingBareMat,
      bathFloorMeshes,
      bathTileMat,
      kitFloorMeshes,
      kitTileMat,
      bareMat: livingBareMat,
      baseboardMeshes,
      wallNormalMat,
      wallBareMat,
    },
    lighting: {
      sunLight,
      hemiLight,
      fillLight,
      downlightEmissiveMats,
      interiorPointLights,
      windowAreaLights,
      interiorAreaLights,
      skyBgColor: new THREE.Color('#0f172a'),
      sunVisual: {
        group: sunVisualGroup,
        orbMesh,
        orbMat,
        haloSprite,
        haloMat,
        arcLine,
        arcMat,
        arcSeason: 'equinox',
      },
    },
    planToWorld,
    worldToPlan,
    dispose: () => {
      sceneDisposed = true;
      for (const mirror of planarMirrors) {
        mirror.dispose();
      }
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry.dispose();
        }
      });
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Updates Hong Kong astronomical sun position, physical sky dome, IBL intensity,
 * dual-scope shadow frustum (Flat 15 precision vs full estate ground shadows),
 * color temperature, window sky portals, and interior artificial lights.
 */
export function updateTimeOfDayLighting(
  lighting: BuiltFlatScene['lighting'],
  hour: number,
  sceneBg: THREE.Color,
  sceneFog?: THREE.Fog | null,
  season: SunSeason = 'equinox',
  effectiveScope: EffectiveShadowScope = 'flat',
  sky?: Sky | null,
  scene?: THREE.Scene | null,
  quality: GraphicsQuality = 'high'
): SolarPositionInfo {
  const h = Math.max(5.5, Math.min(22, hour));
  const solar = computeHongKongSun(h, season);

  const isSite = effectiveScope === 'site';
  const targetX = isSite ? 48 : 0;
  const targetY = isSite ? 4 : 1.2;
  const targetZ = isSite ? 8 : 0;
  const sunDist = isSite ? 230 : 180;
  const halfSpan = isSite ? 105 : 9;
  const nearPlane = isSite ? 20 : 10;
  const farPlane = isSite ? 480 : 340;
  const shadowBias = isSite ? -0.0008 : -0.0006;
  const normalBias = isSite ? 0.14 : 0.05;

  const cam = lighting.sunLight.shadow.camera;
  if (
    cam.left !== -halfSpan ||
    cam.right !== halfSpan ||
    cam.top !== halfSpan ||
    cam.bottom !== -halfSpan ||
    cam.near !== nearPlane ||
    cam.far !== farPlane
  ) {
    cam.left = -halfSpan;
    cam.right = halfSpan;
    cam.top = halfSpan;
    cam.bottom = -halfSpan;
    cam.near = nearPlane;
    cam.far = farPlane;
    cam.updateProjectionMatrix();
  }
  lighting.sunLight.shadow.bias = shadowBias;
  lighting.sunLight.shadow.normalBias = normalBias;

  lighting.sunLight.target.position.set(targetX, targetY, targetZ);
  lighting.sunLight.target.updateMatrixWorld();

  // Keep the visible 3D sun orb, halo & seasonal sky-path arc synced to Hong Kong astronomical sun
  const sv = lighting.sunVisual;
  if (sv.arcSeason !== season) {
    sv.arcLine.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(buildSeasonSunArcPositions(season), 3)
    );
    sv.arcSeason = season;
  }
  const sunOrbX = solar.dirToSun.x * SUN_VISUAL_RADIUS_M;
  const sunOrbY = 1.2 + solar.dirToSun.y * SUN_VISUAL_RADIUS_M;
  const sunOrbZ = solar.dirToSun.z * SUN_VISUAL_RADIUS_M;

  const isLiteOrStd = quality === 'lite' || quality === 'standard';
  const isHigh = quality === 'high';
  const isUltra = quality === 'ultra';

  if (solar.isDaylight) {
    const elev = Math.sin((solar.altitudeDeg * Math.PI) / 180);
    lighting.sunLight.castShadow = quality !== 'lite';
    lighting.sunLight.position
      .copy(lighting.sunLight.target.position)
      .addScaledVector(solar.dirToSun, sunDist);
    lighting.sunLight.intensity = 0.55 + 2.25 * Math.pow(elev, 0.7);

    // Warm golden light near sunrise/sunset, crisp daylight at higher solar altitude
    const warmth = Math.max(0, 1 - solar.altitudeDeg / 35);
    const skyWarmth = Math.max(0, 1 - solar.altitudeDeg / 30);
    lighting.sunLight.color.setRGB(1.0, 0.96 - warmth * 0.18, 0.92 - warmth * 0.34);
    lighting.hemiLight.intensity =
      0.38 + 0.4 * Math.pow(elev, 0.75) + (isLiteOrStd ? 0.18 : 0);

    if (sky) {
      sky.visible = true;
      const u = sky.material.uniforms;
      u.sunPosition.value.copy(solar.dirToSun);
      u.turbidity.value = 3.2 + skyWarmth * 5.2;
      u.rayleigh.value = 1.35 + skyWarmth * 1.35;
      u.mieCoefficient.value = 0.004 + skyWarmth * 0.005;
      u.mieDirectionalG.value = 0.8 + skyWarmth * 0.08;
    }

    if (scene) {
      scene.environmentIntensity =
        0.5 + 0.32 * Math.pow(elev, 0.65) + (isLiteOrStd ? 0.1 : 0);
    }

    sv.orbMesh.visible = true;
    sv.haloSprite.visible = true;
    sv.orbMesh.position.set(sunOrbX, sunOrbY, sunOrbZ);
    sv.haloSprite.position.set(sunOrbX, sunOrbY, sunOrbZ);
    sv.orbMat.color.setRGB(1.0, 0.98 - warmth * 0.14, 0.92 - warmth * 0.38);
    sv.haloMat.color.setRGB(1.0, 0.88 - warmth * 0.24, 0.56 - warmth * 0.34);
    sv.arcMat.opacity = 0.42;

    // Blend physical horizon haze between crisp pale blue midday and warm golden-peach low sun
    const middayHorizon = new THREE.Color('#c7ddf0');
    const goldenHorizon = new THREE.Color('#e8b896');
    sceneBg.copy(middayHorizon).lerp(goldenHorizon, skyWarmth * 0.82);

    const winIntensity = 0.35 + 1.15 * Math.pow(elev, 0.7);
    const winR = 0.92 + skyWarmth * 0.08;
    const winG = 0.95 - skyWarmth * 0.08;
    const winB = 1.0 - skyWarmth * 0.28;
    lighting.windowAreaLights.forEach((wl, idx) => {
      wl.visible = isUltra || (isHigh && idx < 2);
      wl.intensity = wl.visible ? winIntensity : 0;
      wl.color.setRGB(winR, winG, winB);
    });

    const artBoost = Math.max(0.18, 1 - elev * 0.8);
    lighting.interiorAreaLights.forEach((al, idx) => {
      al.light.visible = isUltra || (isHigh && (idx === 0 || idx === 3));
      al.light.intensity = al.light.visible ? al.baseIntensity * (0.25 + 0.75 * artBoost) : 0;
    });
    lighting.fillLight.visible = isUltra;
    lighting.interiorPointLights.forEach((pl, idx) => {
      pl.visible = isUltra || (isHigh && idx < 3);
      const base = idx === 0 ? 0.42 : 0.25;
      pl.intensity = pl.visible ? base * artBoost : 0;
    });
    lighting.downlightEmissiveMats.forEach((m) => {
      m.emissiveIntensity = 0.25 + 0.5 * artBoost;
    });
  } else {
    // Night / below horizon: disable directional shadow casting to prevent upward light leaks
    lighting.sunLight.castShadow = false;
    lighting.sunLight.intensity = 0.12;
    lighting.sunLight.color.set('#64748b');
    lighting.hemiLight.intensity = 0.2 + (isLiteOrStd ? 0.14 : 0);
    if (sky) {
      sky.visible = false;
    }
    if (scene) {
      scene.environmentIntensity = 0.3 + (isLiteOrStd ? 0.1 : 0);
    }
    sv.orbMesh.visible = false;
    sv.haloSprite.visible = false;
    sv.arcMat.opacity = 0.14;
    sceneBg.set('#0b1324');

    for (const wl of lighting.windowAreaLights) {
      wl.visible = false;
      wl.intensity = 0;
    }
    lighting.interiorAreaLights.forEach((al, idx) => {
      al.light.visible = isUltra || (isHigh && (idx === 0 || idx === 3));
      al.light.intensity = al.light.visible ? al.baseIntensity * 1.35 : 0;
    });
    if (quality === 'lite') {
      lighting.fillLight.visible = true;
      lighting.fillLight.intensity = 0.45;
      lighting.interiorPointLights.forEach((pl, idx) => {
        pl.visible = idx === 0;
        pl.intensity = idx === 0 ? 1.1 : 0;
      });
    } else if (quality === 'standard') {
      lighting.fillLight.visible = false;
      lighting.interiorPointLights.forEach((pl, idx) => {
        const keep = idx === 0 || idx === 1 || idx === 2 || idx === 4;
        pl.visible = keep;
        pl.intensity = keep ? (idx === 0 ? 0.95 : 0.62) : 0;
      });
    } else {
      lighting.fillLight.visible = true;
      lighting.fillLight.intensity = 0.3;
      lighting.interiorPointLights.forEach((pl, idx) => {
        pl.visible = true;
        pl.intensity = idx === 0 ? 0.8 : 0.52;
      });
    }
    lighting.downlightEmissiveMats.forEach((m) => {
      m.emissiveIntensity = 1.4;
    });
  }
  if (sceneFog) {
    sceneFog.color.copy(sceneBg);
  }
  return solar;
}
