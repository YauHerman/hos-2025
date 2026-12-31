import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export interface PlanarMirrorOptions {
  widthM: number;
  heightM: number;
  position: THREE.Vector3;
  rotationY: number;
  color?: number;
  textureSize?: number;
  maxDistanceM?: number;
}

/**
 * Linear HDR-safe Reflector shader: avoids Three.js's default blendOverlay,
 * which distorts linear radiance values > 1.0 inside EffectComposer.
 * When rendering to an offscreen HDR render target, tone mapping and sRGB
 * conversion are automatically deferred to OutputPass.
 */
const LINEAR_MIRROR_SHADER = {
  name: 'LinearMirrorShader',
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;

    #include <common>
    #include <logdepthbuf_pars_vertex>

    void main() {
      vUv = textureMatrix * vec4( position, 1.0 );
      gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
      #include <logdepthbuf_vertex>
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    varying vec4 vUv;

    #include <logdepthbuf_pars_fragment>

    void main() {
      #include <logdepthbuf_fragment>
      vec4 base = texture2DProj( tDiffuse, vUv );
      gl_FragColor = vec4( base.rgb * color, 1.0 );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

const _mirrorWorldPos = new THREE.Vector3();

/**
 * Creates a real-time planar bathroom mirror that stays cheap and safe inside
 * EffectComposer + GTAOPass:
 *   - Skips reflection rendering during GTAOPass's overrideMaterial G-buffer pass
 *   - Culls reflection rendering when the camera is farther than `maxDistanceM`
 */
export function createPlanarMirror(opts: PlanarMirrorOptions): Reflector {
  const textureSize = opts.textureSize ?? 512;
  const maxDistSq = (opts.maxDistanceM ?? 12) ** 2;

  const geom = new THREE.PlaneGeometry(opts.widthM, opts.heightM);
  const mirror = new Reflector(geom, {
    clipBias: 0.003,
    textureWidth: textureSize,
    textureHeight: textureSize,
    color: opts.color ?? 0xdbe3e8,
    multisample: 0,
    shader: LINEAR_MIRROR_SHADER,
  });

  mirror.name = 'PlanarBathroomMirror';
  mirror.position.copy(opts.position);
  mirror.rotation.y = opts.rotationY;
  mirror.userData = {
    isReflector: true,
    skipGtao: true,
  };

  const originalBeforeRender = mirror.onBeforeRender.bind(mirror);
  mirror.onBeforeRender = (
    renderer,
    scene,
    camera,
    geometry,
    material,
    group
  ) => {
    if (scene.overrideMaterial !== null) return;
    mirror.getWorldPosition(_mirrorWorldPos);
    if (camera.position.distanceToSquared(_mirrorWorldPos) > maxDistSq) return;
    originalBeforeRender(renderer, scene, camera, geometry, material, group);
  };

  return mirror;
}
