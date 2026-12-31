import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  configureSafeSky,
  createAdrenoLrzDisableQuad,
  detectAdrenoD3D11,
  installSafeThreeShaderPatches,
} from '../scene/patchThreeShaders';
import {
  buildFlatScene,
  planToWorld,
  updateTimeOfDayLighting,
  worldToPlan,
  type BuiltFlatScene,
  type EffectiveShadowScope,
  type FinishMode,
  type GraphicsQuality,
  type ShadowScope,
  type SunSeason,
} from '../scene/buildFlatScene';
import { exportBuiltFlatToGlb } from '../scene/exportGlb';
import {
  CAMERA_PRESETS,
  deriveWalkFromPosLook,
  getCameraPresets,
  getWalkEyeHeightMm,
  moveWithCollision,
  type CameraPresetId,
  type SavedCameraAngle,
} from '../scene/controls';
import type { PlanId } from '../data/plans';
import { TouchWalkControls } from './TouchWalkControls';

export type ViewMode = 'orbit' | 'walk';
export type { GraphicsQuality };

export interface MeasurementReadout {
  id: string;
  distanceMm: number;
  p1Mm: { x: number; y: number; z: number };
  p2Mm: { x: number; y: number; z: number };
}

export interface CameraPoseInfo {
  xMm: number;
  yMm: number;
  yawDeg: number;
}

export interface Viewport3DHandle {
  applyPreset: (id: CameraPresetId) => void;
  applyCameraAngle: (angle: SavedCameraAngle) => void;
  flyToSiteOverview: () => void;
  getCurrentCameraSnapshot: () => Omit<SavedCameraAngle, 'id' | 'label'> | null;
  teleportToMm: (xMm: number, yMm: number) => void;
  setAllDoorsOpen: (open: boolean) => void;
  clearMeasurements: () => void;
  exportGlb: () => Promise<ArrayBuffer>;
}

export interface CameraOverrideSpec {
  posMm: [number, number, number];
  lookMm: [number, number, number];
  fov?: number;
}

interface FlatViewport3DProps {
  planId: PlanId;
  viewMode: ViewMode;
  finishMode: FinishMode;
  showCeiling: boolean;
  showExterior: boolean;
  showStructuralColors: boolean;
  showDimensions: boolean;
  showFurniture: boolean;
  measureMode: boolean;
  graphicsQuality: GraphicsQuality;
  timeOfDay: number;
  sunSeason: SunSeason;
  buildingShadows: boolean;
  shadowScope: ShadowScope;
  onEffectiveShadowScopeChange?: (scope: EffectiveShadowScope) => void;
  initialCameraOverride?: CameraOverrideSpec;
  initialDoorsOpen?: boolean;
  onMeasurementsChange: (items: MeasurementReadout[]) => void;
  onCameraMove?: (pose: CameraPoseInfo) => void;
  onDoorToggled?: (doorName: string, isOpen: boolean) => void;
  onFpsChange?: (fps: number) => void;
}

interface ActiveMeasureVisual {
  id: string;
  line: THREE.Line;
  m1: THREE.Mesh;
  m2: THREE.Mesh;
  label: THREE.Sprite;
  data: MeasurementReadout;
}

function makeMeasureLabel(distMm: number): THREE.Sprite {
  const cm = (distMm / 10).toFixed(1);
  const totalIn = distMm / 25.4;
  const ft = Math.floor(totalIn / 12);
  const inch = Math.round(totalIn % 12);
  const text = `${Math.round(distMm)} mm  (${cm} cm · ${ft}'${inch}")`;

  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 76;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(6, 6, 408, 64, 14);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 21px "Microsoft JhengHei", "PingFang TC", "Noto Sans TC", Inter, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 210, 39);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.15, 0.21, 1);
  sprite.renderOrder = 20;
  return sprite;
}

export const FlatViewport3D = React.memo(
  React.forwardRef<Viewport3DHandle, FlatViewport3DProps>(
  function FlatViewport3D(props, ref) {
    const {
      planId,
      viewMode,
      finishMode,
      showCeiling,
      showExterior,
      showStructuralColors,
      showDimensions,
      showFurniture,
      measureMode,
      graphicsQuality,
      timeOfDay,
      sunSeason,
      buildingShadows,
      shadowScope,
      onEffectiveShadowScopeChange,
      initialCameraOverride,
      initialDoorsOpen,
      onMeasurementsChange,
      onCameraMove,
      onDoorToggled,
      onFpsChange,
    } = props;

    const containerRef = useRef<HTMLDivElement>(null);
    const [pendingStart, setPendingStart] = useState(false);
    const touchMoveRef = useRef({ x: 0, y: 0 });

    // Refs synced with React state for animation loop
    const planIdRef = useRef(planId);
    planIdRef.current = planId;
    const viewModeRef = useRef(viewMode);
    viewModeRef.current = viewMode;
    const measureModeRef = useRef(measureMode);
    measureModeRef.current = measureMode;
    const graphicsQualityRef = useRef<GraphicsQuality>(graphicsQuality);
    graphicsQualityRef.current = graphicsQuality;
    const finishModeRef = useRef(finishMode);
    finishModeRef.current = finishMode;
    const showStructuralColorsRef = useRef(showStructuralColors);
    showStructuralColorsRef.current = showStructuralColors;
    const timeOfDayRef = useRef(timeOfDay);
    timeOfDayRef.current = timeOfDay;
    const sunSeasonRef = useRef(sunSeason);
    sunSeasonRef.current = sunSeason;
    const buildingShadowsRef = useRef(buildingShadows);
    buildingShadowsRef.current = buildingShadows;
    const shadowScopeRef = useRef(shadowScope);
    shadowScopeRef.current = shadowScope;
    const effectiveScopeRef = useRef<EffectiveShadowScope>(
      shadowScope === 'site' ? 'site' : 'flat'
    );
    const onEffectiveShadowScopeChangeRef = useRef(onEffectiveShadowScopeChange);
    onEffectiveShadowScopeChangeRef.current = onEffectiveShadowScopeChange;
    const onFpsChangeRef = useRef(onFpsChange);
    onFpsChangeRef.current = onFpsChange;
    const flatCenterWorldRef = useRef(new THREE.Vector3(0, 1.2, 0));

    const markShadowDirty = (renderer: THREE.WebGLRenderer) => {
      if (renderer.shadowMap.enabled) {
        renderer.shadowMap.needsUpdate = true;
      }
    };

    const applyShadowsAndLighting = (s: {
      scene: THREE.Scene;
      renderer?: THREE.WebGLRenderer;
      built: BuiltFlatScene;
      sky: Sky;
    }) => {
      const castExt = buildingShadowsRef.current;
      for (const m of s.built.exteriorShadowCasters) {
        m.castShadow = castExt;
      }
      let nextScope: EffectiveShadowScope;
      if (!castExt) {
        nextScope = 'flat';
      } else if (shadowScopeRef.current === 'flat' || shadowScopeRef.current === 'site') {
        nextScope = shadowScopeRef.current;
      } else {
        nextScope = effectiveScopeRef.current;
      }
      if (effectiveScopeRef.current !== nextScope) {
        effectiveScopeRef.current = nextScope;
        onEffectiveShadowScopeChangeRef.current?.(nextScope);
      }
      const bg = s.scene.background as THREE.Color;
      const fog = s.scene.fog instanceof THREE.Fog ? s.scene.fog : null;
      updateTimeOfDayLighting(
        s.built.lighting,
        timeOfDayRef.current,
        bg,
        fog,
        sunSeasonRef.current,
        nextScope,
        s.sky,
        s.scene,
        graphicsQualityRef.current
      );
      if (s.renderer) {
        markShadowDirty(s.renderer);
      }
    };

    interface PostProcessStack {
      composer: EffectComposer;
      gtaoPass: GTAOPass;
      bloomPass: UnrealBloomPass;
      outputPass: OutputPass;
    }

    const sceneRef = useRef<{
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      isAdrenoD3D11: boolean;
      postProcess: PostProcessStack | null;
      orbit: OrbitControls;
      built: BuiltFlatScene;
      sky: Sky;
      measureGroup: THREE.Group;
      pendingPoint: THREE.Vector3 | null;
      pendingDot: THREE.Mesh | null;
      measurements: ActiveMeasureVisual[];
      walkYaw: number;
      walkPitch: number;
      animPreset: {
        active: boolean;
        t: number;
        startPos: THREE.Vector3;
        endPos: THREE.Vector3;
        startTarget: THREE.Vector3;
        endTarget: THREE.Vector3;
      } | null;
    } | null>(null);

    const ensurePostProcess = (s: {
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      isAdrenoD3D11: boolean;
      postProcess: PostProcessStack | null;
    }): PostProcessStack => {
      if (s.postProcess) return s.postProcess;

      const container = containerRef.current;
      const w = Math.max(1, container?.clientWidth ?? 1);
      const h = Math.max(1, container?.clientHeight ?? 1);
      const msaaSamples = s.isAdrenoD3D11
        ? 0
        : s.renderer.capabilities.isWebGL2
          ? Math.min(4, s.renderer.capabilities.maxSamples)
          : 0;
      const composerRT = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
        samples: msaaSamples,
      });
      const composer = new EffectComposer(s.renderer, composerRT);
      composer.setPixelRatio(s.renderer.getPixelRatio());
      composer.setSize(w, h);

      const renderPass = new RenderPass(s.scene, s.camera);
      composer.addPass(renderPass);

      const gtaoPass = new GTAOPass(s.scene, s.camera, w, h);
      gtaoPass.output = GTAOPass.OUTPUT.Default;
      // Hide lines, points, sprites, sky dome, and transparent glass during GTAO normal/depth pass
      const gtaoAny = gtaoPass as unknown as {
        _visibilityCache: Map<THREE.Object3D, boolean>;
      };
      gtaoPass.overrideVisibility = () => {
        const cache = gtaoAny._visibilityCache;
        s.scene.traverse((object) => {
          cache.set(object, object.visible);
          if (
            object instanceof THREE.Points ||
            object instanceof THREE.Line ||
            object instanceof THREE.Sprite ||
            object.userData?.skipGtao === true
          ) {
            object.visible = false;
            return;
          }
          if (
            object instanceof THREE.Mesh &&
            !Array.isArray(object.material) &&
            object.material.transparent &&
            object.material.opacity < 0.85
          ) {
            object.visible = false;
          }
        });
      };
      gtaoPass.updateGtaoMaterial({
        radius: 0.42,
        distanceExponent: 1.5,
        thickness: 0.85,
        distanceFallOff: 1.0,
        scale: 1.0,
        samples: 12,
        screenSpaceRadius: false,
      });
      gtaoPass.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 6,
        radiusExponent: 2,
        rings: 2,
        samples: 12,
      });
      gtaoPass.blendIntensity = 0.62;
      composer.addPass(gtaoPass);

      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(w, h),
        0.06,
        0.2,
        1.38
      );
      composer.addPass(bloomPass);

      const outputPass = new OutputPass();
      composer.addPass(outputPass);

      const stack: PostProcessStack = { composer, gtaoPass, bloomPass, outputPass };
      s.postProcess = stack;
      return stack;
    };

    const disposePostProcess = (s: {
      renderer: THREE.WebGLRenderer;
      postProcess: PostProcessStack | null;
    }) => {
      if (!s.postProcess) return;
      s.postProcess.gtaoPass.dispose();
      s.postProcess.bloomPass.dispose();
      s.postProcess.outputPass.dispose();
      s.postProcess.composer.dispose();
      s.postProcess = null;
      s.renderer.setRenderTarget(null);
    };

    const applyGraphicsQuality = (
      s: {
        scene: THREE.Scene;
        camera: THREE.PerspectiveCamera;
        renderer: THREE.WebGLRenderer;
        isAdrenoD3D11: boolean;
        postProcess: PostProcessStack | null;
        built: BuiltFlatScene;
        sky: Sky;
      },
      quality: GraphicsQuality
    ) => {
      const container = containerRef.current;
      const w = Math.max(1, container?.clientWidth ?? 1);
      const h = Math.max(1, container?.clientHeight ?? 1);

      const dprCap =
        quality === 'ultra'
          ? 2.0
          : quality === 'high'
            ? 1.5
            : quality === 'standard'
              ? 1.0
              : 0.85;
      const nextDpr = Math.min(window.devicePixelRatio || 1, dprCap);
      s.renderer.setPixelRatio(nextDpr);
      s.renderer.setSize(w, h);

      // Toggle shadow map cleanly (recompiling mesh materials only when the flag flips)
      const enableShadows = quality !== 'lite';
      if (s.renderer.shadowMap.enabled !== enableShadows) {
        s.renderer.shadowMap.enabled = enableShadows;
        s.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m) m.needsUpdate = true;
            }
          }
        });
      }

      if (enableShadows) {
        const targetMapSize = quality === 'standard' ? 1024 : 2048;
        const sunShadow = s.built.lighting.sunLight.shadow;
        if (sunShadow.mapSize.x !== targetMapSize || sunShadow.mapSize.y !== targetMapSize) {
          sunShadow.mapSize.set(targetMapSize, targetMapSize);
          sunShadow.map?.dispose();
          sunShadow.map = null;
        }
      }

      if (quality === 'lite' || quality === 'standard') {
        disposePostProcess(s);
        for (const mirror of s.built.planarMirrors) {
          mirror.visible = false;
        }
        applyShadowsAndLighting(s);
        return;
      }

      const pp = ensurePostProcess(s);
      pp.composer.setPixelRatio(nextDpr);
      pp.composer.setSize(w, h);

      const isUltra = quality === 'ultra';
      const gtaoScale = isUltra ? 1.0 : 0.5;
      pp.gtaoPass.setSize(
        Math.max(1, Math.round(w * nextDpr * gtaoScale)),
        Math.max(1, Math.round(h * nextDpr * gtaoScale))
      );
      pp.gtaoPass.enabled = true;
      pp.gtaoPass.blendIntensity = isUltra ? 0.72 : 0.62;
      pp.gtaoPass.updateGtaoMaterial({
        samples: isUltra ? 16 : 12,
      });
      pp.gtaoPass.updatePdMaterial({
        samples: isUltra ? 16 : 12,
        radius: isUltra ? 8 : 6,
      });

      pp.bloomPass.enabled = true;
      pp.bloomPass.strength = isUltra ? 0.08 : 0.06;
      pp.bloomPass.radius = isUltra ? 0.24 : 0.2;
      pp.bloomPass.threshold = isUltra ? 1.32 : 1.38;

      const mirrorSize = isUltra ? 1024 : 512;
      for (const mirror of s.built.planarMirrors) {
        mirror.visible = true;
        const rt = mirror.getRenderTarget();
        if (rt.width !== mirrorSize || rt.height !== mirrorSize) {
          rt.setSize(mirrorSize, mirrorSize);
        }
      }

      applyShadowsAndLighting(s);
    };

    const onMeasurementsChangeRef = useRef(onMeasurementsChange);
    onMeasurementsChangeRef.current = onMeasurementsChange;
    const onCameraMoveRef = useRef(onCameraMove);
    onCameraMoveRef.current = onCameraMove;
    const onDoorToggledRef = useRef(onDoorToggled);
    onDoorToggledRef.current = onDoorToggled;

    useImperativeHandle(ref, () => ({
      applyPreset: (id: CameraPresetId) => {
        const s = sceneRef.current;
        if (!s) return;
        const preset = getCameraPresets(planIdRef.current)[id];
        if (viewModeRef.current === 'walk') {
          const p = planToWorld(
            preset.walkPosMm.x,
            preset.walkPosMm.y,
            getWalkEyeHeightMm(planIdRef.current, preset.walkPosMm.x, preset.walkPosMm.y)
          );
          s.camera.position.copy(p);
          s.walkYaw = preset.walkYawRad;
          s.walkPitch = -0.05;
        } else {
          s.animPreset = {
            active: true,
            t: 0,
            startPos: s.camera.position.clone(),
            endPos: preset.position.clone(),
            startTarget: s.orbit.target.clone(),
            endTarget: preset.target.clone(),
          };
        }
      },
      applyCameraAngle: (angle: SavedCameraAngle) => {
        const s = sceneRef.current;
        if (!s) return;
        const targetFov = angle.fov ?? 52;
        if (Math.abs(s.camera.fov - targetFov) > 0.1) {
          s.camera.fov = targetFov;
          s.camera.updateProjectionMatrix();
        }
        if (viewModeRef.current === 'walk' && !angle.isOverview) {
          const p = planToWorld(angle.posMm[0], angle.posMm[1], angle.posMm[2]);
          const derived = deriveWalkFromPosLook(angle.posMm, angle.lookMm);
          s.camera.position.copy(p);
          s.walkYaw = derived.walkYawRad;
          s.walkPitch = derived.walkPitchRad ?? 0;
        } else {
          s.animPreset = {
            active: true,
            t: 0,
            startPos: s.camera.position.clone(),
            endPos: planToWorld(angle.posMm[0], angle.posMm[1], angle.posMm[2]),
            startTarget: s.orbit.target.clone(),
            endTarget: planToWorld(angle.lookMm[0], angle.lookMm[1], angle.lookMm[2]),
          };
        }
      },
      flyToSiteOverview: () => {
        const s = sceneRef.current;
        if (!s) return;
        s.orbit.enabled = true;
        s.camera.fov = 52;
        s.camera.updateProjectionMatrix();
        if (buildingShadowsRef.current && shadowScopeRef.current === 'auto') {
          effectiveScopeRef.current = 'site';
          onEffectiveShadowScopeChangeRef.current?.('site');
          applyShadowsAndLighting(s);
        }
        s.animPreset = {
          active: true,
          t: 0,
          startPos: s.camera.position.clone(),
          endPos: planToWorld(44000, 145000, 58000),
          startTarget: s.orbit.target.clone(),
          endTarget: planToWorld(50000, 8000, 10000),
        };
      },
      getCurrentCameraSnapshot: () => {
        const s = sceneRef.current;
        if (!s) return null;
        const posPlan = worldToPlan(s.camera.position);
        const posMm: [number, number, number] = [
          Math.round(posPlan.xMm),
          Math.round(posPlan.yMm),
          Math.round(posPlan.zMm),
        ];
        if (viewModeRef.current === 'walk') {
          const dir = new THREE.Vector3();
          s.camera.getWorldDirection(dir);
          const lookWorld = s.camera.position.clone().addScaledVector(dir, 2.0);
          const lookPlan = worldToPlan(lookWorld);
          const lookMm: [number, number, number] = [
            Math.round(lookPlan.xMm),
            Math.round(lookPlan.yMm),
            Math.round(lookPlan.zMm),
          ];
          return {
            posMm,
            lookMm,
            fov: Math.round(s.camera.fov),
            walkPosMm: { x: posMm[0], y: posMm[1] },
            walkYawRad: s.walkYaw,
            walkPitchRad: s.walkPitch,
            isOverview: false,
          };
        }
        const lookPlan = worldToPlan(s.orbit.target);
        const lookMm: [number, number, number] = [
          Math.round(lookPlan.xMm),
          Math.round(lookPlan.yMm),
          Math.round(lookPlan.zMm),
        ];
        const walkInfo = deriveWalkFromPosLook(posMm, lookMm);
        return {
          posMm,
          lookMm,
          fov: Math.round(s.camera.fov),
          ...walkInfo,
        };
      },
      teleportToMm: (xMm: number, yMm: number) => {
        const s = sceneRef.current;
        if (!s) return;
        const p = planToWorld(xMm, yMm, getWalkEyeHeightMm(planIdRef.current, xMm, yMm));
        if (viewModeRef.current === 'walk') {
          s.camera.position.copy(p);
        } else {
          s.orbit.target.copy(planToWorld(xMm, yMm, 900));
          s.camera.position.copy(p.clone().add(new THREE.Vector3(-1.4, 2.2, 1.8)));
        }
      },
      setAllDoorsOpen: (open: boolean) => {
        const s = sceneRef.current;
        if (!s) return;
        for (const d of s.built.interactiveDoors) {
          d.isOpen = open;
          const isSliding = d.spec.slideAxis !== undefined && d.spec.slideDeltaMm !== undefined;
          if (isSliding) {
            d.targetSlideM = open ? (d.spec.slideDeltaMm ?? 0) / 1000 : 0;
          } else {
            d.targetAngle = open ? d.spec.closedAngle + d.spec.openDelta : d.spec.closedAngle;
          }
        }
      },
      clearMeasurements: () => {
        const s = sceneRef.current;
        if (!s) return;
        for (const m of s.measurements) {
          s.measureGroup.remove(m.line, m.m1, m.m2, m.label);
          m.line.geometry.dispose();
          m.m1.geometry.dispose();
          m.m2.geometry.dispose();
          m.label.material.map?.dispose();
          m.label.material.dispose();
        }
        s.measurements = [];
        if (s.pendingDot) {
          s.measureGroup.remove(s.pendingDot);
          s.pendingDot.geometry.dispose();
          s.pendingDot = null;
        }
        s.pendingPoint = null;
        setPendingStart(false);
        onMeasurementsChangeRef.current([]);
      },
      exportGlb: async () => {
        const s = sceneRef.current;
        if (!s) throw new Error('3D viewport is not ready');
        const fs = s.built.finishSwappables;
        const savedWallMats = s.built.wallMeshes.map((wm) => ({
          mesh: wm.mesh,
          mat: wm.mesh.material,
        }));
        const isBare = finishModeRef.current === 'bare';
        if (showStructuralColorsRef.current) {
          for (const wm of s.built.wallMeshes) {
            wm.mesh.material = isBare ? fs.wallBareMat : wm.normalMat;
          }
        }
        try {
          return await exportBuiltFlatToGlb(s.built);
        } finally {
          if (showStructuralColorsRef.current) {
            for (const item of savedWallMats) {
              item.mesh.material = item.mat;
            }
          }
        }
      },
    }));

    // Main Three.js setup (mount once)
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      // Guard Three.js r170 shader chunks against NaN/Inf singularities on ANGLE D3D11
      installSafeThreeShaderPatches();

      const scene = new THREE.Scene();
      const bg = new THREE.Color('#8ec5eb');
      scene.background = bg;
      scene.fog = new THREE.Fog('#8ec5eb', 140, 440);

      const camera = new THREE.PerspectiveCamera(
        52,
        container.clientWidth / container.clientHeight,
        0.1,
        650
      );
      camera.position.copy(CAMERA_PRESETS.dollhouse.position);

      const isAdrenoD3D11 = detectAdrenoD3D11();
      const renderer = new THREE.WebGLRenderer({
        antialias: !isAdrenoD3D11,
        powerPreference: isAdrenoD3D11 ? 'default' : 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.shadowMap.enabled = graphicsQualityRef.current !== 'lite';
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.AgXToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.touchAction = 'none';
      container.appendChild(renderer.domElement);

      let lrzDisableQuad: THREE.Mesh | null = null;
      if (isAdrenoD3D11) {
        console.info(
          '[FlatViewport3D] Qualcomm Adreno D3D11 detected: applying LRZ & MSAA depth workaround'
        );
        lrzDisableQuad = createAdrenoLrzDisableQuad(renderer);
        scene.add(lrzDisableQuad);
      }

      // Image-Based Lighting (IBL) via RoomEnvironment for realistic metals, glass & indirect bounce
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const roomEnv = new RoomEnvironment();
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      roomEnv.dispose();
      pmrem.dispose();
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.72;

      // Physical Preetham/Rayleigh-Mie sky dome (kept outside built.root so GLTFExporter skips it)
      const sky = new Sky();
      configureSafeSky(sky);
      scene.add(sky);

      const orbit = new OrbitControls(camera, renderer.domElement);
      orbit.enableDamping = true;
      orbit.dampingFactor = 0.08;
      if (initialCameraOverride) {
        orbit.maxPolarAngle = Math.PI * 0.95;
        orbit.minDistance = 0.1;
        orbit.maxDistance = 180;
        if (initialCameraOverride.fov) {
          camera.fov = initialCameraOverride.fov;
          camera.updateProjectionMatrix();
        }
        camera.position.copy(planToWorld(...initialCameraOverride.posMm));
        orbit.target.copy(planToWorld(...initialCameraOverride.lookMm));
        orbit.update();
      } else {
        orbit.maxPolarAngle = Math.PI * 0.92;
        orbit.minDistance = 0.15;
        orbit.maxDistance = 180;
        orbit.target.copy(CAMERA_PRESETS.dollhouse.target);
        orbit.update();
      }

      const built = buildFlatScene(planIdRef.current);
      if (initialDoorsOpen) {
        for (const d of built.interactiveDoors) {
          d.isOpen = true;
          const isSliding = d.spec.slideAxis !== undefined && d.spec.slideDeltaMm !== undefined;
          if (isSliding) {
            const deltaM = (d.spec.slideDeltaMm ?? 0) / 1000;
            d.targetSlideM = deltaM;
            d.currentSlideM = deltaM;
            if (d.spec.slideAxis === 'x') {
              d.pivotGroup.position.x = d.baseWorldPos.x + deltaM;
              d.extraSlides?.forEach((es) => {
                es.group.position.x = es.baseWorldPos.x + deltaM * es.ratio;
              });
            } else {
              d.pivotGroup.position.z = d.baseWorldPos.z + deltaM;
              d.extraSlides?.forEach((es) => {
                es.group.position.z = es.baseWorldPos.z + deltaM * es.ratio;
              });
            }
          } else {
            const openAngle = d.spec.closedAngle + d.spec.openDelta;
            d.targetAngle = openAngle;
            d.currentAngle = openAngle;
            d.pivotGroup.rotation.y = -openAngle;
          }
        }
      }
      scene.add(built.root);
      applyShadowsAndLighting({ scene, renderer, built, sky });

      const measureGroup = new THREE.Group();
      scene.add(measureGroup);

      const state = {
        scene,
        camera,
        renderer,
        isAdrenoD3D11,
        postProcess: null as PostProcessStack | null,
        orbit,
        built,
        sky,
        measureGroup,
        pendingPoint: null as THREE.Vector3 | null,
        pendingDot: null as THREE.Mesh | null,
        measurements: [] as ActiveMeasureVisual[],
        walkYaw: -Math.PI * 0.35,
        walkPitch: -0.05,
        animPreset: null as {
          active: boolean;
          t: number;
          startPos: THREE.Vector3;
          endPos: THREE.Vector3;
          startTarget: THREE.Vector3;
          endTarget: THREE.Vector3;
        } | null,
      };
      sceneRef.current = state;
      applyGraphicsQuality(state, graphicsQualityRef.current);

      // Keyboard state for walkthrough mode
      const keys = new Set<string>();
      const onKeyDown = (e: KeyboardEvent) => {
        if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName ?? '')) return;
        keys.add(e.code);
      };
      const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      // Pointer / Multi-touch drag look-around in walkthrough + tap detection for doors & tape measure
      let lookPointerId: number | null = null;
      let lookPointerType = 'mouse';
      let tapPointerId: number | null = null;
      let downX = 0;
      let downY = 0;
      let lastX = 0;
      let lastY = 0;

      const raycaster = new THREE.Raycaster();
      const pointerNdc = new THREE.Vector2();

      const onPointerDown = (e: PointerEvent) => {
        if (e.pointerType !== 'touch' && e.button !== 0) return;
        if (tapPointerId === null) {
          tapPointerId = e.pointerId;
          downX = e.clientX;
          downY = e.clientY;
        }
        if (viewModeRef.current === 'walk' && lookPointerId === null) {
          lookPointerId = e.pointerId;
          lookPointerType = e.pointerType;
          lastX = e.clientX;
          lastY = e.clientY;
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        if (viewModeRef.current === 'walk' && lookPointerId === e.pointerId) {
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          const sensYaw = lookPointerType === 'touch' ? 0.0052 : 0.0042;
          const sensPitch = lookPointerType === 'touch' ? 0.0046 : 0.0038;
          state.walkYaw -= dx * sensYaw;
          state.walkPitch = Math.max(-1.1, Math.min(1.1, state.walkPitch - dy * sensPitch));
        }
      };

      const onPointerCancel = (e: PointerEvent) => {
        if (e.pointerId === lookPointerId) {
          lookPointerId = null;
        }
        if (e.pointerId === tapPointerId) {
          tapPointerId = null;
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        if (e.pointerId === lookPointerId) {
          lookPointerId = null;
        }
        if (e.pointerId !== tapPointerId) return;
        tapPointerId = null;

        const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
        const maxTapDist = e.pointerType === 'touch' ? 12 : 6;
        if (moveDist > maxTapDist) return;
        if (e.pointerType !== 'touch' && e.button !== 0) return;

        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);

        // 1. Tape Measure Mode
        if (measureModeRef.current) {
          const hits = raycaster.intersectObjects(state.built.root.children, true);
          const validHit = hits.find((h) => h.object instanceof THREE.Mesh && h.object.visible);
          if (!validHit) return;

          const hitPt = validHit.point.clone();
          if (!state.pendingPoint) {
            state.pendingPoint = hitPt;
            const dot = new THREE.Mesh(
              new THREE.SphereGeometry(0.045, 16, 16),
              new THREE.MeshBasicMaterial({ color: '#38bdf8' })
            );
            dot.position.copy(hitPt);
            measureGroup.add(dot);
            state.pendingDot = dot;
            setPendingStart(true);
          } else {
            const p1 = state.pendingPoint;
            const p2 = hitPt;
            const distMm = p1.distanceTo(p2) * 1000;

            const m1 = state.pendingDot!;
            const m2 = new THREE.Mesh(
              new THREE.SphereGeometry(0.045, 16, 16),
              new THREE.MeshBasicMaterial({ color: '#38bdf8' })
            );
            m2.position.copy(p2);
            const line = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([p1, p2]),
              new THREE.LineBasicMaterial({ color: '#38bdf8', depthTest: false })
            );
            line.renderOrder = 15;
            const label = makeMeasureLabel(distMm);
            label.position.copy(p1).lerp(p2, 0.5).add(new THREE.Vector3(0, 0.14, 0));

            measureGroup.add(m2, line, label);
            const id = `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            const p1Plan = worldToPlan(p1);
            const p2Plan = worldToPlan(p2);
            const visual: ActiveMeasureVisual = {
              id,
              line,
              m1,
              m2,
              label,
              data: {
                id,
                distanceMm: distMm,
                p1Mm: { x: Math.round(p1Plan.xMm), y: Math.round(p1Plan.yMm), z: Math.round(p1Plan.zMm) },
                p2Mm: { x: Math.round(p2Plan.xMm), y: Math.round(p2Plan.yMm), z: Math.round(p2Plan.zMm) },
              },
            };
            state.measurements.push(visual);
            state.pendingPoint = null;
            state.pendingDot = null;
            setPendingStart(false);
            onMeasurementsChangeRef.current(state.measurements.map((m) => m.data));
          }
          return;
        }

        // 2. Interactive Door & Custom Cabinet Click
        const doorTargets = state.built.interactiveDoors.flatMap((d) => d.hitMeshes);
        const furnitureTargets = state.built.interactiveFurniture.flatMap((f) => f.hitMeshes);
        const clickHits = raycaster.intersectObjects([...doorTargets, ...furnitureTargets], false);
        if (clickHits.length > 0) {
          const hitObj = clickHits[0].object;
          const hitDoorId = hitObj.userData?.doorId;
          const hitFurnId = hitObj.userData?.furnitureId;
          if (hitDoorId) {
            const handle = state.built.interactiveDoors.find((d) => d.spec.id === hitDoorId);
            if (handle) {
              handle.isOpen = !handle.isOpen;
              const isSliding =
                handle.spec.slideAxis !== undefined && handle.spec.slideDeltaMm !== undefined;
              if (isSliding) {
                handle.targetSlideM = handle.isOpen ? (handle.spec.slideDeltaMm ?? 0) / 1000 : 0;
              } else {
                handle.targetAngle = handle.isOpen
                  ? handle.spec.closedAngle + handle.spec.openDelta
                  : handle.spec.closedAngle;
              }
              onDoorToggledRef.current?.(handle.spec.name, handle.isOpen);
            }
          } else if (hitFurnId) {
            const furn = state.built.interactiveFurniture.find((f) => f.id === hitFurnId);
            if (furn) {
              furn.isOpen = !furn.isOpen;
              furn.targetT = furn.isOpen ? 1 : 0;
              onDoorToggledRef.current?.(furn.name, furn.isOpen);
            }
          }
        }
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerCancel);

      // ResizeObserver
      const ro = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w === 0 || h === 0) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        if (state.postProcess) {
          state.postProcess.composer.setSize(w, h);
          if (graphicsQualityRef.current === 'high') {
            const dpr = renderer.getPixelRatio();
            state.postProcess.gtaoPass.setSize(
              Math.max(1, Math.round(w * dpr * 0.5)),
              Math.max(1, Math.round(h * dpr * 0.5))
            );
          }
        }
      });
      ro.observe(container);

      // Animation loop
      let rafId = 0;
      let prevTime = performance.now();
      let poseReportTimer = 0;
      let fpsFrameCount = 0;
      let fpsAccumMs = 0;
      const lastReportedPose = { xMm: NaN, yMm: NaN, yawDeg: NaN };

      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        const rawDtMs = now - prevTime;
        const dt = Math.min(0.05, rawDtMs / 1000);
        prevTime = now;

        if (onFpsChangeRef.current) {
          fpsFrameCount += 1;
          fpsAccumMs += rawDtMs;
          if (fpsAccumMs >= 500) {
            const fps = Math.round((fpsFrameCount * 1000) / Math.max(1, fpsAccumMs));
            fpsFrameCount = 0;
            fpsAccumMs = 0;
            onFpsChangeRef.current(fps);
          }
        } else {
          fpsFrameCount = 0;
          fpsAccumMs = 0;
        }

        let anySceneMoved = false;

        // Animate interactive doors (hinged + sliding) smoothly
        for (const d of state.built.interactiveDoors) {
          const isSliding = d.spec.slideAxis !== undefined && d.spec.slideDeltaMm !== undefined;
          if (isSliding) {
            const sDiff = d.targetSlideM - d.currentSlideM;
            if (Math.abs(sDiff) > 0.001) {
              anySceneMoved = true;
              d.currentSlideM += sDiff * Math.min(1, dt * 10);
              if (d.spec.slideAxis === 'x') {
                d.pivotGroup.position.x = d.baseWorldPos.x + d.currentSlideM;
                d.extraSlides?.forEach((es) => {
                  es.group.position.x = es.baseWorldPos.x + d.currentSlideM * es.ratio;
                });
              } else {
                d.pivotGroup.position.z = d.baseWorldPos.z + d.currentSlideM;
                d.extraSlides?.forEach((es) => {
                  es.group.position.z = es.baseWorldPos.z + d.currentSlideM * es.ratio;
                });
              }
            }
          } else {
            const diff = d.targetAngle - d.currentAngle;
            if (Math.abs(diff) > 0.002) {
              anySceneMoved = true;
              d.currentAngle += diff * Math.min(1, dt * 10);
              d.pivotGroup.rotation.y = -d.currentAngle;
            }
          }
        }

        // Animate interactive cabinets (wardrobe doors & drawers)
        for (const f of state.built.interactiveFurniture) {
          const diff = f.targetT - f.currentT;
          if (Math.abs(diff) > 0.002) {
            anySceneMoved = true;
            f.currentT += diff * Math.min(1, dt * 10);
            for (const p of f.parts) {
              if (p.kind === 'slide' && p.slideOffsetWorld) {
                p.group.position.copy(p.basePos).addScaledVector(p.slideOffsetWorld, f.currentT);
              } else if (p.kind === 'hinge' && p.closedRotY !== undefined && p.openRotY !== undefined) {
                p.group.rotation.y = THREE.MathUtils.lerp(p.closedRotY, p.openRotY, f.currentT);
              } else if (p.kind === 'hingeX' && p.closedRotX !== undefined && p.openRotX !== undefined) {
                p.group.rotation.x = THREE.MathUtils.lerp(p.closedRotX, p.openRotX, f.currentT);
              } else if (p.kind === 'hingeZ' && p.closedRotZ !== undefined && p.openRotZ !== undefined) {
                p.group.rotation.z = THREE.MathUtils.lerp(p.closedRotZ, p.openRotZ, f.currentT);
              } else if (p.kind === 'curtainX' && p.closedScale !== undefined && p.openScale !== undefined) {
                p.group.scale.x = THREE.MathUtils.lerp(p.closedScale, p.openScale, f.currentT);
              } else if (p.kind === 'curtainZ' && p.closedScale !== undefined && p.openScale !== undefined) {
                p.group.scale.z = THREE.MathUtils.lerp(p.closedScale, p.openScale, f.currentT);
              }
            }
          }
        }

        if (viewModeRef.current === 'orbit') {
          if (state.animPreset && state.animPreset.active) {
            state.animPreset.t = Math.min(1, state.animPreset.t + dt * 2.4);
            const ease = 1 - Math.pow(1 - state.animPreset.t, 3);
            camera.position.lerpVectors(state.animPreset.startPos, state.animPreset.endPos, ease);
            orbit.target.lerpVectors(state.animPreset.startTarget, state.animPreset.endTarget, ease);
            if (state.animPreset.t >= 1) state.animPreset.active = false;
          }
          orbit.update();
        } else {
          // First-Person Walkthrough movement
          const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 3.2 : 1.9;
          const forward = new THREE.Vector3(-Math.sin(state.walkYaw), 0, -Math.cos(state.walkYaw));
          const right = new THREE.Vector3(Math.cos(state.walkYaw), 0, -Math.sin(state.walkYaw));

          let moveX = 0;
          let moveZ = 0;
          let kbForward = 0;
          let kbRight = 0;
          if (keys.has('KeyW') || keys.has('ArrowUp')) kbForward += 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) kbForward -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) kbRight += 1;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) kbRight -= 1;

          const inputForward = kbForward + touchMoveRef.current.y;
          const inputRight = kbRight + touchMoveRef.current.x;

          if (inputForward !== 0 || inputRight !== 0) {
            moveX = forward.x * inputForward + right.x * inputRight;
            moveZ = forward.z * inputForward + right.z * inputRight;
            const inputMag = Math.hypot(inputForward, inputRight);
            const len = Math.hypot(moveX, moveZ);
            if (len > 0) {
              const step = speed * Math.min(1, inputMag) * dt;
              const nextPos = moveWithCollision(
                camera.position,
                (moveX / len) * step,
                (moveZ / len) * step,
                state.built.interactiveDoors,
                planIdRef.current
              );
              camera.position.copy(nextPos);
            }
          }

          const lookDir = new THREE.Vector3(
            -Math.sin(state.walkYaw) * Math.cos(state.walkPitch),
            Math.sin(state.walkPitch),
            -Math.cos(state.walkYaw) * Math.cos(state.walkPitch)
          );
          camera.lookAt(camera.position.clone().add(lookDir));
        }

        // Auto-switch shadow frustum between crisp Flat 15 precision and full estate ground shadows
        if (buildingShadowsRef.current && shadowScopeRef.current === 'auto') {
          const dist = camera.position.distanceTo(flatCenterWorldRef.current);
          if (effectiveScopeRef.current === 'flat' && dist > 22) {
            effectiveScopeRef.current = 'site';
            applyShadowsAndLighting(state);
            onEffectiveShadowScopeChangeRef.current?.('site');
          } else if (effectiveScopeRef.current === 'site' && dist < 17) {
            effectiveScopeRef.current = 'flat';
            applyShadowsAndLighting(state);
            onEffectiveShadowScopeChangeRef.current?.('flat');
          }
        }

        if (anySceneMoved) {
          markShadowDirty(renderer);
        }

        // Report live camera pose to mini-map ~10 Hz (only when actually moved)
        poseReportTimer += dt;
        if (poseReportTimer > 0.1) {
          poseReportTimer = 0;
          const planPos = worldToPlan(camera.position);
          const dir = new THREE.Vector3();
          camera.getWorldDirection(dir);
          const yawDeg = (Math.atan2(dir.x, -dir.z) * 180) / Math.PI;
          if (
            !Number.isFinite(lastReportedPose.xMm) ||
            Math.abs(planPos.xMm - lastReportedPose.xMm) > 2 ||
            Math.abs(planPos.yMm - lastReportedPose.yMm) > 2 ||
            Math.abs(yawDeg - lastReportedPose.yawDeg) > 0.3
          ) {
            lastReportedPose.xMm = planPos.xMm;
            lastReportedPose.yMm = planPos.yMm;
            lastReportedPose.yawDeg = yawDeg;
            onCameraMoveRef.current?.({
              xMm: planPos.xMm,
              yMm: planPos.yMm,
              yawDeg,
            });
          }
        }

        sky.position.copy(camera.position);
        if (
          graphicsQualityRef.current === 'lite' ||
          graphicsQualityRef.current === 'standard' ||
          !state.postProcess
        ) {
          renderer.setRenderTarget(null);
          renderer.render(scene, camera);
        } else {
          state.postProcess.composer.render();
        }
      };

      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        ro.disconnect();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        dom.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerCancel);
        orbit.dispose();
        state.built.dispose();
        disposePostProcess(state);
        scene.environment = null;
        envRT.dispose();
        sky.geometry.dispose();
        (sky.material as THREE.Material).dispose();
        if (lrzDisableQuad) {
          scene.remove(lrzDisableQuad);
          lrzDisableQuad.geometry.dispose();
          (lrzDisableQuad.material as THREE.Material).dispose();
        }
        renderer.dispose();
        if (dom.parentNode === container) {
          container.removeChild(dom);
        }
        sceneRef.current = null;
      };
    }, []);

    // Rebuild 3D flat geometry seamlessly when switching between Plan A and Plan B
    const mountedPlanRef = useRef<PlanId | null>(null);
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;
      if (mountedPlanRef.current === null) {
        mountedPlanRef.current = planId;
        return;
      }
      if (mountedPlanRef.current === planId) return;
      mountedPlanRef.current = planId;

      s.scene.remove(s.built.root);
      s.built.dispose();

      const nextBuilt = buildFlatScene(planId);
      s.built = nextBuilt;
      s.scene.add(nextBuilt.root);

      // Re-apply active visual settings to newly built scene
      nextBuilt.ceilingGroup.visible = showCeiling;
      nextBuilt.exteriorGroup.visible = showExterior;
      nextBuilt.exteriorUpperSwGroup.visible = showExterior && showCeiling;
      nextBuilt.fallbackGround.visible = !showExterior;
      nextBuilt.dimensionsGroup.visible = showDimensions;
      nextBuilt.furnitureGroup.visible = showFurniture;
      const fs = nextBuilt.finishSwappables;
      const isBare = finishMode === 'bare';
      fs.livingFloorMeshes.forEach((m) => (m.material = isBare ? fs.livingBareMat : fs.livingOakMat));
      fs.baseboardMeshes.forEach((m) => (m.visible = !isBare));
      for (const wm of nextBuilt.wallMeshes) {
        wm.mesh.material = showStructuralColors ? wm.structuralMat : isBare ? fs.wallBareMat : wm.normalMat;
      }
      applyShadowsAndLighting(s);
      applyGraphicsQuality(s, graphicsQualityRef.current);
    }, [planId, showCeiling, showExterior, showDimensions, showFurniture, finishMode, showStructuralColors, timeOfDay, sunSeason, buildingShadows, shadowScope]);

    // Sync graphics quality preset (standard / high / ultra)
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;
      applyGraphicsQuality(s, graphicsQuality);
    }, [graphicsQuality]);

    // Sync viewMode transitions (skip overriding initial camera preset on first mount / StrictMode remount)
    const prevViewModeRef = useRef<ViewMode>(viewMode);
    useEffect(() => {
      if (viewMode !== 'walk') {
        touchMoveRef.current = { x: 0, y: 0 };
      }
      if (prevViewModeRef.current === viewMode) {
        return;
      }
      prevViewModeRef.current = viewMode;
      const s = sceneRef.current;
      if (!s) return;
      if (viewMode === 'walk') {
        s.orbit.enabled = false;
        s.animPreset = null;
        // Move camera inside flat at eye height if currently outside
        const p = worldToPlan(s.camera.position);
        const inside = p.xMm > 350 && p.xMm < 6300 && p.yMm > 350 && p.yMm < 6000;
        if (!inside) {
          const preset = CAMERA_PRESETS.entrance;
          s.camera.position.copy(planToWorld(preset.walkPosMm.x, preset.walkPosMm.y, 1650));
          s.walkYaw = preset.walkYawRad;
          s.walkPitch = -0.04;
        } else {
          s.camera.position.y = 1.65;
        }
      } else {
        s.orbit.enabled = true;
        // Pull back cleanly to Dollhouse overview if returning from close walkthrough
        const preset = CAMERA_PRESETS.dollhouse;
        s.animPreset = {
          active: true,
          t: 0,
          startPos: s.camera.position.clone(),
          endPos: preset.position.clone(),
          startTarget: s.orbit.target.clone(),
          endTarget: preset.target.clone(),
        };
      }
    }, [viewMode]);

    // Sync ceiling & exterior Block A/B visibility
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;
      s.built.ceilingGroup.visible = showCeiling;
      s.built.exteriorGroup.visible = showExterior;
      s.built.exteriorUpperSwGroup.visible = showExterior && showCeiling;
      s.built.fallbackGround.visible = !showExterior;
      markShadowDirty(s.renderer);
    }, [showCeiling, showExterior]);

    // Sync 3D dimensions
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;
      s.built.dimensionsGroup.visible = showDimensions;
    }, [showDimensions]);

    // Sync video furniture visibility
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;
      s.built.furnitureGroup.visible = showFurniture;
      markShadowDirty(s.renderer);
    }, [showFurniture]);

    // Sync finish mode (Modern Oak vs HOS Bare Handover) & structural wall highlighting
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;
      const fs = s.built.finishSwappables;

      const isBare = finishMode === 'bare';
      fs.livingFloorMeshes.forEach((m) => (m.material = isBare ? fs.livingBareMat : fs.livingOakMat));
      fs.baseboardMeshes.forEach((m) => (m.visible = !isBare));

      for (const wm of s.built.wallMeshes) {
        if (showStructuralColors) {
          wm.mesh.material = wm.structuralMat;
        } else {
          wm.mesh.material = isBare ? fs.wallBareMat : wm.normalMat;
        }
      }
      markShadowDirty(s.renderer);
    }, [finishMode, showStructuralColors]);

    // Sync Hong Kong sunlight, season, building obstruction casters & shadow scope
    useEffect(() => {
      const s = sceneRef.current;
      if (!s) return;
      applyShadowsAndLighting(s);
    }, [timeOfDay, sunSeason, buildingShadows, shadowScope]);

    return (
      <div className="relative isolate w-full h-full touch-none select-none">
        <div
          ref={containerRef}
          className={`w-full h-full touch-none select-none ${
            measureMode ? 'cursor-crosshair' : viewMode === 'walk' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
          }`}
        />
        {viewMode === 'walk' && (
          <div className="pointer-events-none absolute bottom-[calc(env(safe-area-inset-bottom,0px)+5.25rem)] sm:bottom-52 left-4 sm:left-4 z-20">
            <TouchWalkControls
              onMove={(vec) => {
                touchMoveRef.current = vec;
              }}
            />
          </div>
        )}
        {measureMode && (
          <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-20 rounded-full bg-sky-500/90 px-4 py-1.5 text-xs font-semibold text-slate-950 shadow-lg backdrop-blur">
            {pendingStart
              ? '量度工具：點擊第二點以完成量度'
              : '量度工具已啟用：點擊地板、牆身或傢俬任意位置'}
          </div>
        )}
      </div>
    );
  }
)
);
