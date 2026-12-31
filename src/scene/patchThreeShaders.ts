import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { Sky } from 'three/examples/jsm/objects/Sky.js';

let shadersPatched = false;
let ltcInitialized = false;

function replaceExact(source: string, target: string, replacement: string, label: string): string {
  if (!source.includes(target)) {
    console.warn(`[patchThreeShaders] Target not found for ${label}`);
    return source;
  }
  return source.replace(target, replacement);
}

/**
 * Guards Three.js r170 GLSL shader chunks against NaN/Inf singularities that manifest
 * as split-second white/cyan blocky flickers on desktop Windows Chrome (ANGLE D3D11):
 * - LTC_Evaluate (RectAreaLight) zero-length normalize guards
 * - getTangentFrame / normal_fragment_maps subnormal inversesqrt guards
 * - AgXToneMapping finite/non-NaN clamping before log2
 */
export function installSafeThreeShaderPatches(): void {
  if (shadersPatched) return;
  shadersPatched = true;

  // 1. Patch LTC_Evaluate inside lights_physical_pars_fragment
  let lightsPhys = THREE.ShaderChunk.lights_physical_pars_fragment;
  lightsPhys = replaceExact(
    lightsPhys,
    `\tvec3 T1, T2;\n\tT1 = normalize( V - N * dot( V, N ) );\n\tT2 = - cross( N, T1 );`,
    `\tvec3 T1, T2;\n\tvec3 t1Raw = V - N * dot( V, N );\n\tfloat t1LenSq = dot( t1Raw, t1Raw );\n\tif ( t1LenSq > 1e-8 ) {\n\t\tT1 = t1Raw * inversesqrt( t1LenSq );\n\t} else {\n\t\tvec3 fallbackAxis = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );\n\t\tT1 = normalize( cross( N, fallbackAxis ) );\n\t}\n\tT2 = - cross( N, T1 );`,
    'LTC_Evaluate T1 tangent guard'
  );
  lightsPhys = replaceExact(
    lightsPhys,
    `\tcoords[ 0 ] = normalize( coords[ 0 ] );\n\tcoords[ 1 ] = normalize( coords[ 1 ] );\n\tcoords[ 2 ] = normalize( coords[ 2 ] );\n\tcoords[ 3 ] = normalize( coords[ 3 ] );`,
    `\tcoords[ 0 ] *= inversesqrt( max( dot( coords[ 0 ], coords[ 0 ] ), 1e-8 ) );\n\tcoords[ 1 ] *= inversesqrt( max( dot( coords[ 1 ], coords[ 1 ] ), 1e-8 ) );\n\tcoords[ 2 ] *= inversesqrt( max( dot( coords[ 2 ], coords[ 2 ] ), 1e-8 ) );\n\tcoords[ 3 ] *= inversesqrt( max( dot( coords[ 3 ], coords[ 3 ] ), 1e-8 ) );`,
    'LTC_Evaluate coords normalize guard'
  );
  lightsPhys = replaceExact(
    lightsPhys,
    `\tfloat result = LTC_ClippedSphereFormFactor( vectorFormFactor );\n\treturn vec3( result );`,
    `\tfloat result = LTC_ClippedSphereFormFactor( vectorFormFactor );\n\treturn vec3( clamp( result, 0.0, 1.0 ) );`,
    'LTC_Evaluate result clamp'
  );
  THREE.ShaderChunk.lights_physical_pars_fragment = lightsPhys;

  // 2. Patch getTangentFrame inside normalmap_pars_fragment
  THREE.ShaderChunk.normalmap_pars_fragment = replaceExact(
    THREE.ShaderChunk.normalmap_pars_fragment,
    `float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );`,
    `float scale = ( det <= 1e-12 ) ? 0.0 : inversesqrt( det );`,
    'normalmap_pars_fragment getTangentFrame guard'
  );

  // 3. Patch tangent-space normal perturbation inside normal_fragment_maps
  THREE.ShaderChunk.normal_fragment_maps = replaceExact(
    THREE.ShaderChunk.normal_fragment_maps,
    `\tnormal = normalize( tbn * mapN );`,
    `\tvec3 perturbedN = tbn * mapN;\n\tfloat perturbedLenSq = dot( perturbedN, perturbedN );\n\tnormal = ( perturbedLenSq > 1e-8 ) ? perturbedN * inversesqrt( perturbedLenSq ) : nonPerturbedNormal;`,
    'normal_fragment_maps normalize guard'
  );

  // 4. Patch AgXToneMapping inside tonemapping_pars_fragment
  THREE.ShaderChunk.tonemapping_pars_fragment = replaceExact(
    THREE.ShaderChunk.tonemapping_pars_fragment,
    `\tconst float AgxMinEv = - 12.47393;\tconst float AgxMaxEv = 4.026069;\n\tcolor *= toneMappingExposure;`,
    `\tconst float AgxMinEv = - 12.47393;\tconst float AgxMaxEv = 4.026069;\n\tcolor = vec3(\n\t\t( color.r == color.r ) ? color.r : 0.0,\n\t\t( color.g == color.g ) ? color.g : 0.0,\n\t\t( color.b == color.b ) ? color.b : 0.0\n\t);\n\tcolor = clamp( color, vec3( 0.0 ), vec3( 65504.0 ) );\n\tcolor *= toneMappingExposure;`,
    'tonemapping_pars_fragment AgX NaN/Inf guard'
  );
}

/**
 * Initializes RectAreaLight LTC lookup tables with shader safety patches applied.
 * Aliases LTC_FLOAT_1/2 to LTC_HALF_1/2 so desktop Chrome uses the same HalfFloatType
 * LTC textures that mobile browsers use, avoiding Windows ANGLE D3D11 RGBA32F
 * linear-filtering driver quirks.
 */
export function initSafeRectAreaLights(): void {
  installSafeThreeShaderPatches();
  if (ltcInitialized) return;
  ltcInitialized = true;

  RectAreaLightUniformsLib.init();
  const uniformsLib = THREE.UniformsLib as Record<string, unknown>;
  if (uniformsLib.LTC_HALF_1 && uniformsLib.LTC_HALF_2) {
    uniformsLib.LTC_FLOAT_1 = uniformsLib.LTC_HALF_1;
    uniformsLib.LTC_FLOAT_2 = uniformsLib.LTC_HALF_2;
  }
}

/**
 * Configures Three.js Sky so it renders cleanly behind scene geometry without
 * interfering with Early-Z / Hi-Z depth tiles on Windows ANGLE D3D11.
 */
export function configureSafeSky(sky: Sky): void {
  sky.scale.setScalar(400);
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  sky.userData.skipGtao = true;

  const mat = sky.material as THREE.ShaderMaterial;
  mat.depthTest = false;
  mat.depthWrite = false;
  mat.vertexShader = replaceExact(
    mat.vertexShader,
    `gl_Position.z = gl_Position.w; // set z to camera.far`,
    `// depthTest/depthWrite disabled; renderOrder=-1000 draws sky behind scene cleanly`,
    'Sky vertexShader far-plane z override'
  );
  mat.fragmentShader = replaceExact(
    mat.fragmentShader,
    `acos( max( 0.0, dot( up, direction ) ) )`,
    `acos( clamp( dot( up, direction ), 0.0, 1.0 ) )`,
    'Sky fragmentShader zenith acos clamp'
  );
  mat.fragmentShader = replaceExact(
    mat.fragmentShader,
    `acos( direction.y )`,
    `acos( clamp( direction.y, -1.0, 1.0 ) )`,
    'Sky fragmentShader theta acos clamp'
  );
  mat.needsUpdate = true;
}

let cachedAdrenoD3D11: boolean | null = null;

/**
 * Detects Qualcomm Adreno GPUs running under Windows ANGLE D3D11 (e.g. Snapdragon X
 * Elite/Plus Adreno X1-85). Memoized so the probe WebGL context is only created once.
 */
export function detectAdrenoD3D11(): boolean {
  if (cachedAdrenoD3D11 !== null) return cachedAdrenoD3D11;
  if (typeof document === 'undefined') {
    cachedAdrenoD3D11 = false;
    return false;
  }

  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
  try {
    const canvas = document.createElement('canvas');
    gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) {
      cachedAdrenoD3D11 = false;
      return false;
    }
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      debugInfo
        ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER)
    );
    cachedAdrenoD3D11 =
      /adreno/i.test(rendererStr) && /d3d11|direct3d11/i.test(rendererStr);
  } catch {
    cachedAdrenoD3D11 = false;
  } finally {
    try {
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore cleanup failures
    }
  }
  return cachedAdrenoD3D11;
}

/**
 * Creates a full-screen clip-space triangle rendered right after the sky dome
 * (`renderOrder = -999`, before opaque scene meshes at `0`).
 *
 * Writing `gl_FragDepth = 1.0` with `AlwaysDepth` and `colorWrite = false` forces:
 *  1. A rasterized depth-buffer clear to 1.0 across every screen bin (bypassing
 *     broken fast depth clears on Adreno X1-85 Windows D3D11 drivers).
 *  2. Invalidation/disabling of Adreno's hardware 8×8 LRZ (Low-Resolution Z)
 *     pre-pass for the rest of the render pass while leaving sky color intact.
 */
export function createAdrenoLrzDisableQuad(renderer: THREE.WebGLRenderer): THREE.Mesh {
  const isWebGL2 = renderer.capabilities.isWebGL2;
  const geom = new THREE.BufferGeometry();
  geom.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]),
      3
    )
  );

  const mat = new THREE.RawShaderMaterial({
    name: 'AdrenoLrzDisableMaterial',
    glslVersion: isWebGL2 ? THREE.GLSL3 : THREE.GLSL1,
    vertexShader: isWebGL2
      ? `
precision highp float;
in vec3 position;
void main() {
  gl_Position = vec4(position.xy, 0.5, 1.0);
}
`
      : `
precision highp float;
attribute vec3 position;
void main() {
  gl_Position = vec4(position.xy, 0.5, 1.0);
}
`,
    fragmentShader: isWebGL2
      ? `
precision highp float;
out vec4 outColor;
void main() {
  gl_FragDepth = 1.0;
  outColor = vec4(0.0);
}
`
      : `
precision highp float;
void main() {
  gl_FragColor = vec4(0.0);
}
`,
    depthTest: true,
    depthWrite: true,
    depthFunc: THREE.AlwaysDepth,
    colorWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    fog: false,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.name = 'AdrenoLrzDisableQuad';
  mesh.renderOrder = -999;
  mesh.frustumCulled = false;
  mesh.userData.skipGtao = true;
  return mesh;
}
