import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const DEFAULT_PROTECTED_BLENDER_MATERIALS = new Set<string>([
  'mat_pendant_amber',
  'mat_blush_fabric',
  'mat_headboard_taupe',
  'mat_linen_bedding',
  'mat_linen_accent',
  'mat_blush_bedding',
  'mat_taupe_fabric',
  'mat_curtain_linen',
  'mat_curtain_pleat',
]);

export interface MergeStaticOptions {
  skipObjects?: Set<THREE.Object3D>;
  protectedMaterialNames?: Set<string>;
  shadowCasterSet?: Set<THREE.Mesh>;
  onMergedShadowCaster?: (mesh: THREE.Mesh) => void;
}

interface MergeBucket {
  material: THREE.Material;
  castShadow: boolean;
  receiveShadow: boolean;
  isShadowCaster: boolean;
  meshes: THREE.Mesh[];
}

function shouldSkipSubtree(
  obj: THREE.Object3D,
  skipObjects: Set<THREE.Object3D> | undefined
): boolean {
  if (skipObjects?.has(obj)) return true;
  if (obj.name.startsWith('Hero_')) return true;
  if (obj.userData?.isReflector === true) return true;
  if (obj.userData?.doorId) return true;
  if (obj.userData?.furnitureId) return true;
  return false;
}

/**
 * Merges static meshes inside `group` by material + shadow state to dramatically
 * cut WebGL draw calls while preserving:
 *   - `Hero_*` subtrees (used by Blender Cycles hero auto-swapping)
 *   - Blender material-keyed hero geometries (pendants, bedding, cushions, curtains)
 *   - Interactive doors, interactive furniture, planar mirrors, walls, and finish-swappable floors
 *
 * Returns the number of original meshes that were merged into batched meshes.
 */
export function mergeStaticGroupByMaterial(
  group: THREE.Object3D,
  options: MergeStaticOptions = {}
): number {
  const {
    skipObjects,
    protectedMaterialNames = DEFAULT_PROTECTED_BLENDER_MATERIALS,
    shadowCasterSet,
    onMergedShadowCaster,
  } = options;

  group.updateMatrixWorld(true);
  const invGroupMatrix = group.matrixWorld.clone().invert();
  const buckets = new Map<string, MergeBucket>();

  const collect = (node: THREE.Object3D) => {
    for (const child of node.children) {
      if (shouldSkipSubtree(child, skipObjects)) continue;

      if (
        child instanceof THREE.Mesh &&
        !(child instanceof THREE.InstancedMesh) &&
        !(child instanceof THREE.SkinnedMesh) &&
        !Array.isArray(child.material) &&
        child.children.length === 0
      ) {
        const mat = child.material as THREE.Material;
        const matName = mat.name ?? '';
        if (
          !protectedMaterialNames.has(matName) &&
          child.geometry.getAttribute('position')
        ) {
          const isCaster = shadowCasterSet?.has(child) ?? false;
          const key = `${mat.uuid}|${child.castShadow ? 1 : 0}|${child.receiveShadow ? 1 : 0}|${isCaster ? 1 : 0}`;
          let bucket = buckets.get(key);
          if (!bucket) {
            bucket = {
              material: mat,
              castShadow: child.castShadow,
              receiveShadow: child.receiveShadow,
              isShadowCaster: isCaster,
              meshes: [],
            };
            buckets.set(key, bucket);
          }
          bucket.meshes.push(child);
        }
      }

      if (child.children.length > 0) {
        collect(child);
      }
    }
  };

  collect(group);

  const relMatrix = new THREE.Matrix4();
  let mergedCount = 0;

  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) continue;

    // Determine the common set of attributes present on every geometry in this bucket
    const clonedGeoms: THREE.BufferGeometry[] = [];
    let commonAttrs: Set<string> | null = null;
    let someMissingNormal = false;

    for (const mesh of bucket.meshes) {
      const src = mesh.geometry;
      const g = src.index ? src.toNonIndexed() : src.clone();
      if (!g.getAttribute('normal')) {
        someMissingNormal = true;
      }
      relMatrix.multiplyMatrices(invGroupMatrix, mesh.matrixWorld);
      g.applyMatrix4(relMatrix);
      clonedGeoms.push(g);
    }

    if (someMissingNormal) {
      for (const g of clonedGeoms) {
        if (!g.getAttribute('normal')) {
          g.computeVertexNormals();
        }
      }
    }

    for (const g of clonedGeoms) {
      const keys = Object.keys(g.attributes);
      if (commonAttrs === null) {
        commonAttrs = new Set(keys);
      } else {
        for (const k of Array.from(commonAttrs)) {
          if (!g.attributes[k]) {
            commonAttrs.delete(k);
          }
        }
      }
    }

    // Keep only position, normal (if common), and uv (if common) for clean merging
    const keepAttrs = new Set<string>(['position']);
    if (commonAttrs?.has('normal')) keepAttrs.add('normal');
    if (commonAttrs?.has('uv')) keepAttrs.add('uv');

    for (const g of clonedGeoms) {
      for (const attrName of Object.keys(g.attributes)) {
        if (!keepAttrs.has(attrName)) {
          g.deleteAttribute(attrName);
        }
      }
      g.clearGroups();
    }

    let mergedGeom: THREE.BufferGeometry | null = null;
    try {
      mergedGeom = mergeGeometries(clonedGeoms, false);
    } catch {
      mergedGeom = null;
    }

    for (const g of clonedGeoms) {
      g.dispose();
    }

    if (!mergedGeom) continue;

    const mergedMesh = new THREE.Mesh(mergedGeom, bucket.material);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.name = `Merged_${bucket.material.name || 'static'}`;
    mergedMesh.matrixAutoUpdate = false;
    mergedMesh.updateMatrix();
    group.add(mergedMesh);

    if (bucket.isShadowCaster) {
      onMergedShadowCaster?.(mergedMesh);
    }

    for (const orig of bucket.meshes) {
      orig.removeFromParent();
      orig.geometry.dispose();
    }

    mergedCount += bucket.meshes.length;
  }

  return mergedCount;
}
