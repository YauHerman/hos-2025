"""
Wui Hei Court Block A 4/F Flat 15 — Photographic Blender Cycles Path-Tracing Pipeline
-------------------------------------------------------------------------------------
Imports a 1:1 scale .glb exported from the web app and applies 4 studio archviz upgrades:
  1. Multi-map procedural PBR shaders (Albedo + Roughness Map + Bump/Normal) across
     oak flooring, fluted honey-oak/walnut cabinetry, cross-woven upholstery, crinkled
     linen bedding, backlit translucent curtains, matte trowel plaster, glazed tiles,
     architectural thin glass, fluted amber glass, and glossy OLED screens.
  2. Physical Hong Kong ESE sky + procedural neighboring urban estate skyline (eliminating
     the dark horizon void) + Window Portals + calibrated 3000K recessed cove/area lights.
  3. Sculpted hero geometry upgrades at exact bounding-box transforms (plush beveled sofa
     & dining cushions + throw pillows, crinkled plump bedding & pillows, vertically
     channeled upholstered headboards, soft draped rounded curtain pleats, 64-sided
     ribbed-glass amber pendant shades with glowing filament bulbs, 2.5mm micro-bevels).
  4. Calibrated AgX tone mapping, physical architectural camera DoF (f/8), and subtle
     Fog Glow lens halation via the Blender 5.x/4.x Compositor.

Example usage:
  blender -b --python-exit-code 1 --python blender/render_cycles.py -- --plan planC --preset showcase --samples 128
  blender -b --python-exit-code 1 --python blender/render_cycles.py -- --plan planC --save-blend blender/exports/flat15-planC.blend --no-render
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path
from typing import Any, Iterable, Optional

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))
import hero_models

# ---------------------------------------------------------------------------
# Constants matching src/data/flat15.ts
# ---------------------------------------------------------------------------
DEFAULT_CX_MM = 3350.0
DEFAULT_CY_MM = 2950.0

SHOWCASE_ANGLES: dict[str, list[dict[str, Any]]] = {
    "planC": [
        {
            "id": "living",
            "label": "Living / Dining",
            "posMm": [1120, 1260, 1480],
            "lookMm": [3650, 1750, 1120],
            "fov": 80,
        },
        {
            "id": "entrance",
            "label": "Foyer / Entrance",
            "posMm": [1100, 3480, 1480],
            "lookMm": [1050, 1550, 1280],
            "fov": 82,
        },
        {
            "id": "bedroom3",
            "label": "Bedroom 3",
            "posMm": [5450, 2080, 1520],
            "lookMm": [5950, 650, 1020],
            "fov": 84,
        },
        {
            "id": "bedroom1",
            "label": "Bedroom 1 (Loft)",
            "posMm": [4420, 3280, 1300],
            "lookMm": [4280, 4320, 1010],
            "fov": 72,
        },
        {
            "id": "kitchen",
            "label": "Kitchen",
            "posMm": [1060, 4180, 1540],
            "lookMm": [1160, 5880, 1020],
            "fov": 80,
        },
        {
            "id": "bathroom",
            "label": "Bathroom",
            "posMm": [2140, 3680, 1480],
            "lookMm": [2980, 4040, 1060],
            "fov": 80,
        },
        {
            "id": "bedroom2",
            "label": "Bedroom 2",
            "posMm": [5980, 4600, 1520],
            "lookMm": [5820, 2650, 980],
            "fov": 86,
        },
        {
            "id": "living-to-display",
            "label": "Living to Display",
            "posMm": [4760, 1520, 1460],
            "lookMm": [620, 1120, 1260],
            "fov": 72,
        },
    ],
    "planA": [
        {
            "id": "living",
            "label": "Living / Dining",
            "posMm": [1120, 1260, 1480],
            "lookMm": [3650, 1750, 1120],
            "fov": 80,
        },
        {
            "id": "entrance",
            "label": "Foyer / Entrance",
            "posMm": [1100, 3480, 1480],
            "lookMm": [1050, 1550, 1280],
            "fov": 82,
        },
        {
            "id": "bedroom3",
            "label": "Bedroom 3",
            "posMm": [5450, 2080, 1520],
            "lookMm": [5950, 650, 1020],
            "fov": 84,
        },
        {
            "id": "bedroom1",
            "label": "Bedroom 1 (Loft)",
            "posMm": [4420, 3280, 1300],
            "lookMm": [4280, 4320, 1010],
            "fov": 72,
        },
        {
            "id": "kitchen",
            "label": "Kitchen",
            "posMm": [1060, 4180, 1540],
            "lookMm": [1160, 5880, 1020],
            "fov": 80,
        },
        {
            "id": "bathroom",
            "label": "Bathroom",
            "posMm": [2140, 3680, 1480],
            "lookMm": [2980, 4040, 1060],
            "fov": 80,
        },
    ],
    "planB": [
        {
            "id": "living",
            "label": "Living / Dining",
            "posMm": [1120, 1260, 1480],
            "lookMm": [3650, 1750, 1120],
            "fov": 80,
        },
        {
            "id": "entrance",
            "label": "Foyer / Entrance",
            "posMm": [1100, 3480, 1480],
            "lookMm": [1050, 1550, 1280],
            "fov": 82,
        },
        {
            "id": "bedroom3",
            "label": "Bedroom 3",
            "posMm": [5120, 1920, 1520],
            "lookMm": [5950, 650, 1020],
            "fov": 82,
        },
        {
            "id": "kitchen",
            "label": "Kitchen",
            "posMm": [1060, 4180, 1540],
            "lookMm": [1160, 5880, 1020],
            "fov": 80,
        },
        {
            "id": "bathroom",
            "label": "Bathroom",
            "posMm": [2140, 3680, 1480],
            "lookMm": [2980, 4040, 1060],
            "fov": 80,
        },
    ],
}

OUTPUT_FILENAMES = {
    "living": "render-01-living-dining.png",
    "entrance": "render-02-foyer-entrance.png",
    "bedroom3": "render-03-bedroom3-master.png",
    "bedroom1": "render-04-bedroom1-loft.png",
    "kitchen": "render-05-kitchen.png",
    "bathroom": "render-06-bathroom.png",
    "bedroom2": "render-07-bedroom2.png",
    "living-to-display": "render-08-living-to-display.png",
}


# ---------------------------------------------------------------------------
# Coordinate & Blender helpers
# ---------------------------------------------------------------------------
def plan_mm_to_blender(
    x_mm: float,
    y_mm: float,
    z_mm: float,
    cx_mm: float = DEFAULT_CX_MM,
    cy_mm: float = DEFAULT_CY_MM,
) -> Vector:
    """Match Three.js planToWorld (Y-up) after glTF import into Blender (Z-up)."""
    return Vector(((x_mm - cx_mm) / 1000.0, -(y_mm - cy_mm) / 1000.0, z_mm / 1000.0))


def ensure_node_tree(owner: bpy.types.Material | bpy.types.World) -> bpy.types.NodeTree:
    """Return node_tree without triggering Blender 5.3 deprecation warnings."""
    if getattr(owner, "node_tree", None) is None:
        owner.use_nodes = True
    return owner.node_tree


def set_input(node: bpy.types.ShaderNode, names: str | Iterable[str], value: Any) -> bool:
    candidates = [names] if isinstance(names, str) else list(names)
    for name in candidates:
        sock = node.inputs.get(name)
        if sock is not None:
            sock.default_value = value
            return True
    return False


def get_input(node: bpy.types.ShaderNode, names: str | Iterable[str]) -> Optional[bpy.types.NodeSocket]:
    candidates = [names] if isinstance(names, str) else list(names)
    for name in candidates:
        sock = node.inputs.get(name)
        if sock is not None:
            return sock
    return None


def base_mat_key(mat_name: str) -> str:
    """Strip Blender numeric suffix like `.001` from imported material names."""
    return re.sub(r"\.\d{3}$", "", mat_name).strip().lower()


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "view"


def world_bbox(obj: bpy.types.Object) -> tuple[Vector, Vector, Vector, Vector]:
    """Return (min_v, max_v, center_v, size_v) in world space."""
    pts = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    min_v = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    max_v = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return min_v, max_v, (min_v + max_v) * 0.5, max_v - min_v


def set_smooth(mesh: bpy.types.Mesh) -> None:
    if len(mesh.polygons) > 0:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        mesh.update()


def weld_mesh_vertices(mesh: bpy.types.Mesh, dist: float = 0.001, smooth: bool = True) -> None:
    """glTF BoxGeometry exports split per-face vertices (24 per box). Weld them before Bevel/Subsurf."""
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=dist)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        set_smooth(mesh)


def get_or_create_collection(name: str) -> bpy.types.Collection:
    coll = bpy.data.collections.get(name)
    if coll is None:
        coll = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(coll)
    return coll


def make_displace_texture(name: str, noise_scale: float = 0.22, noise_depth: int = 3) -> bpy.types.Texture:
    tex = bpy.data.textures.get(name)
    if tex is None:
        tex = bpy.data.textures.new(name=name, type="CLOUDS")
        tex.noise_scale = noise_scale
        tex.noise_depth = noise_depth
        tex.noise_type = "SOFT_NOISE"
    return tex


def parse_args() -> argparse.Namespace:
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []

    parser = argparse.ArgumentParser(description="Render Flat 15 .glb in Blender Cycles")
    parser.add_argument("--plan", default="planC", choices=["planA", "planB", "planC"])
    parser.add_argument("--glb", default=None, help="Path to exported .glb file")
    parser.add_argument("--cameras", default=None, help="Path to cameras JSON")
    parser.add_argument("--out", default=None, help="Output directory for PNG renders")
    parser.add_argument("--samples", type=int, default=256)
    parser.add_argument("--res", default="1920x1200", help="Resolution WxH (e.g. 1920x1200)")
    parser.add_argument("--time", type=float, default=None, help="Override hour of day (6..22)")
    parser.add_argument("--angles", default=None, help="Comma-separated angle ids/slugs to render")
    parser.add_argument(
        "--preset",
        choices=["cameras", "showcase"],
        default="cameras",
        help="'cameras' uses cameras JSON; 'showcase' uses curated unobstructed interior angles",
    )
    parser.add_argument("--device", choices=["AUTO", "GPU", "CPU"], default="AUTO")
    parser.add_argument("--bevel-mm", type=float, default=2.5, help="Micro-bevel width in mm (0 disables)")
    parser.add_argument("--save-blend", default=None, help="Optional path to save .blend file")
    parser.add_argument("--no-render", action="store_true", help="Build scene & save .blend without rendering")
    parser.add_argument("--no-hero-upgrades", action="store_true", help="Disable sculpted hero furniture upgrades")
    parser.add_argument("--no-skyline", action="store_true", help="Disable procedural Hong Kong urban skyline")
    parser.add_argument("--no-dof", action="store_true", help="Disable physical camera depth of field")
    parser.add_argument("--no-glare", action="store_true", help="Disable compositor lens glare/bloom")
    parser.add_argument("--no-pbr-textures", action="store_true", help="Disable 4K PBR image textures (use procedural)")
    parser.add_argument("--no-hero-swap", action="store_true", help="Disable high-poly hero model swapping")
    return parser.parse_args(argv)


# ---------------------------------------------------------------------------
# Scene setup & GLB import
# ---------------------------------------------------------------------------
def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_glb(glb_path: Path) -> None:
    if not glb_path.exists():
        raise FileNotFoundError(
            f"GLB not found: {glb_path}\n"
            f"Open the web app locally, select your plan, and click 'Export .glb for Blender'."
        )
    print(f"[Cycles] Importing GLB: {glb_path}")
    bpy.ops.import_scene.gltf(filepath=str(glb_path))


# ---------------------------------------------------------------------------
# UPGRADE 1: Multi-Map Procedural PBR Materials (Albedo + Roughness + Bump)
# ---------------------------------------------------------------------------
def ensure_principled(mat: bpy.types.Material) -> tuple[bpy.types.NodeTree, bpy.types.ShaderNode, bpy.types.ShaderNode]:
    nt = ensure_node_tree(mat)
    out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
    if out is None:
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        out.location = (560, 0)
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.location = (220, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return nt, bsdf, out


def disconnect_and_set_base_color(
    nt: bpy.types.NodeTree, bsdf: bpy.types.ShaderNode, rgba: tuple[float, float, float, float]
) -> None:
    base_sock = get_input(bsdf, "Base Color")
    if base_sock is None:
        return
    for link in list(base_sock.links):
        nt.links.remove(link)
    base_sock.default_value = rgba


def multiply_into_base_color(
    nt: bpy.types.NodeTree,
    bsdf: bpy.types.ShaderNode,
    factor_socket: bpy.types.NodeSocket,
    low: float,
    high: float,
    strength: float = 0.85,
) -> None:
    base_sock = get_input(bsdf, "Base Color")
    if base_sock is None:
        return

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.location = (-240, 220)
    ramp.color_ramp.elements[0].position = 0.2
    ramp.color_ramp.elements[0].color = (low, low, low, 1.0)
    ramp.color_ramp.elements[1].position = 0.82
    ramp.color_ramp.elements[1].color = (high, high, high, 1.0)
    nt.links.new(factor_socket, ramp.inputs["Fac"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.location = (-20, 220)
    mix.inputs["Factor"].default_value = strength

    if base_sock.is_linked:
        src = base_sock.links[0].from_socket
        nt.links.new(src, mix.inputs[6])
    else:
        mix.inputs[6].default_value = tuple(base_sock.default_value)
    nt.links.new(ramp.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], base_sock)


def map_roughness(
    nt: bpy.types.NodeTree,
    bsdf: bpy.types.ShaderNode,
    factor_socket: bpy.types.NodeSocket,
    to_min: float,
    to_max: float,
) -> None:
    rough_sock = get_input(bsdf, "Roughness")
    if rough_sock is None:
        return
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.location = (-20, -20)
    mr.inputs["From Min"].default_value = 0.15
    mr.inputs["From Max"].default_value = 0.85
    mr.inputs["To Min"].default_value = to_min
    mr.inputs["To Max"].default_value = to_max
    nt.links.new(factor_socket, mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], rough_sock)


def attach_bump(
    nt: bpy.types.NodeTree,
    bsdf: bpy.types.ShaderNode,
    height_socket: bpy.types.NodeSocket,
    strength: float,
    distance: float = 0.003,
) -> None:
    normal_sock = get_input(bsdf, "Normal")
    if normal_sock is None:
        return
    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-20, -260)
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = distance
    nt.links.new(height_socket, bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], normal_sock)


def build_wood_shader(
    mat: bpy.types.Material,
    rough_range: tuple[float, float],
    coat: float,
    coat_rough: float,
    bump_strength: float,
    color_var: float,
    stretch: tuple[float, float, float],
    wave_scale: float,
    preserve_albedo_tex: bool = True,
    bands_dir: str = "X",
    distortion: float = 2.6,
) -> None:
    nt, bsdf, _ = ensure_principled(mat)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-1040, 0)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-840, 0)
    mapping.inputs["Scale"].default_value = stretch
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    # Subtle natural wood grain bands
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.location = (-600, 120)
    wave.wave_type = "BANDS"
    wave.bands_direction = bands_dir
    wave.inputs["Scale"].default_value = wave_scale
    wave.inputs["Distortion"].default_value = distortion
    wave.inputs["Detail"].default_value = 4.0
    wave.inputs["Detail Scale"].default_value = 1.6
    nt.links.new(mapping.outputs["Vector"], wave.inputs["Vector"])

    # Fine wood pores
    pores = nt.nodes.new("ShaderNodeTexNoise")
    pores.location = (-600, -140)
    pores.inputs["Scale"].default_value = wave_scale * 7.5
    pores.inputs["Detail"].default_value = 8.0
    pores.inputs["Roughness"].default_value = 0.65
    nt.links.new(mapping.outputs["Vector"], pores.inputs["Vector"])

    # Combine grain + fine pores into one scalar map
    grain_mix = nt.nodes.new("ShaderNodeMix")
    grain_mix.data_type = "FLOAT"
    grain_mix.location = (-400, -20)
    grain_mix.inputs["Factor"].default_value = 0.35
    nt.links.new(wave.outputs["Fac"], grain_mix.inputs[2])
    nt.links.new(pores.outputs["Fac"], grain_mix.inputs[3])

    base_sock = get_input(bsdf, "Base Color")
    has_img = base_sock is not None and base_sock.is_linked
    if preserve_albedo_tex and has_img:
        multiply_into_base_color(nt, bsdf, grain_mix.outputs[0], 1.0 - color_var * 0.6, 1.0 + color_var * 0.25, 0.72)
    else:
        multiply_into_base_color(nt, bsdf, grain_mix.outputs[0], 1.0 - color_var, 1.0 + color_var * 0.3, 0.90)

    map_roughness(nt, bsdf, grain_mix.outputs[0], rough_range[0], rough_range[1])
    attach_bump(nt, bsdf, grain_mix.outputs[0], strength=bump_strength, distance=0.003)
    set_input(bsdf, ["Coat Weight", "Clearcoat"], coat)
    set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], coat_rough)
    set_input(bsdf, ["Specular IOR Level", "Specular"], 0.45)


def build_woven_fabric_shader(
    mat: bpy.types.Material,
    rough_range: tuple[float, float] = (0.82, 0.95),
    sheen: float = 0.72,
    weave_scale: float = 160.0,
    bump_strength: float = 0.085,
) -> None:
    nt, bsdf, _ = ensure_principled(mat)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-1040, 0)

    wave_x = nt.nodes.new("ShaderNodeTexWave")
    wave_x.location = (-720, 100)
    wave_x.wave_type = "BANDS"
    wave_x.bands_direction = "X"
    wave_x.inputs["Scale"].default_value = weave_scale
    wave_x.inputs["Distortion"].default_value = 0.8
    wave_x.inputs["Detail"].default_value = 2.0
    nt.links.new(tc.outputs["Object"], wave_x.inputs["Vector"])

    wave_y = nt.nodes.new("ShaderNodeTexWave")
    wave_y.location = (-720, -140)
    wave_y.wave_type = "BANDS"
    wave_y.bands_direction = "Y"
    wave_y.inputs["Scale"].default_value = weave_scale * 1.06
    wave_y.inputs["Distortion"].default_value = 0.8
    wave_y.inputs["Detail"].default_value = 2.0
    nt.links.new(tc.outputs["Object"], wave_y.inputs["Vector"])

    weave_mix = nt.nodes.new("ShaderNodeMix")
    weave_mix.data_type = "FLOAT"
    weave_mix.location = (-460, -20)
    weave_mix.inputs["Factor"].default_value = 0.5
    nt.links.new(wave_x.outputs["Fac"], weave_mix.inputs[2])
    nt.links.new(wave_y.outputs["Fac"], weave_mix.inputs[3])

    multiply_into_base_color(nt, bsdf, weave_mix.outputs[0], 0.89, 1.04, 0.75)
    map_roughness(nt, bsdf, weave_mix.outputs[0], rough_range[0], rough_range[1])
    attach_bump(nt, bsdf, weave_mix.outputs[0], strength=bump_strength, distance=0.002)
    set_input(bsdf, ["Sheen Weight", "Sheen"], sheen)
    set_input(bsdf, "Sheen Roughness", 0.48)
    set_input(bsdf, ["Specular IOR Level", "Specular"], 0.25)


def build_linen_shader(
    mat: bpy.types.Material,
    base_color: Optional[tuple[float, float, float, float]] = None,
    translucent_fac: float = 0.0,
) -> None:
    nt, bsdf, out = ensure_principled(mat)
    if base_color is not None:
        disconnect_and_set_base_color(nt, bsdf, base_color)

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-1040, 0)

    broad = nt.nodes.new("ShaderNodeTexNoise")
    broad.location = (-720, 120)
    broad.inputs["Scale"].default_value = 7.5
    broad.inputs["Detail"].default_value = 4.0
    broad.inputs["Roughness"].default_value = 0.55
    nt.links.new(tc.outputs["Object"], broad.inputs["Vector"])

    fine = nt.nodes.new("ShaderNodeTexNoise")
    fine.location = (-720, -140)
    fine.inputs["Scale"].default_value = 240.0
    fine.inputs["Detail"].default_value = 3.0
    nt.links.new(tc.outputs["Object"], fine.inputs["Vector"])

    cloth_mix = nt.nodes.new("ShaderNodeMix")
    cloth_mix.data_type = "FLOAT"
    cloth_mix.location = (-460, -20)
    cloth_mix.inputs["Factor"].default_value = 0.35
    nt.links.new(broad.outputs["Fac"], cloth_mix.inputs[2])
    nt.links.new(fine.outputs["Fac"], cloth_mix.inputs[3])

    multiply_into_base_color(nt, bsdf, cloth_mix.outputs[0], 0.92, 1.03, 0.70)
    map_roughness(nt, bsdf, cloth_mix.outputs[0], 0.84, 0.96)
    attach_bump(nt, bsdf, cloth_mix.outputs[0], strength=0.11 if translucent_fac == 0 else 0.08, distance=0.004)
    set_input(bsdf, ["Sheen Weight", "Sheen"], 0.78)
    set_input(bsdf, "Sheen Roughness", 0.52)

    if translucent_fac > 0.0:
        cur_col = tuple(get_input(bsdf, "Base Color").default_value) if get_input(bsdf, "Base Color") else (0.86, 0.82, 0.75, 1.0)
        translucent = nt.nodes.new("ShaderNodeBsdfTranslucent")
        translucent.location = (220, -260)
        translucent.inputs["Color"].default_value = (
            min(1.0, cur_col[0] * 1.03),
            min(1.0, cur_col[1] * 1.01),
            min(1.0, cur_col[2] * 0.96),
            1.0,
        )
        mix = nt.nodes.new("ShaderNodeMixShader")
        mix.location = (400, 0)
        mix.inputs["Fac"].default_value = translucent_fac
        nt.links.new(bsdf.outputs["BSDF"], mix.inputs[1])
        nt.links.new(translucent.outputs["BSDF"], mix.inputs[2])
        nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])


def build_plaster_shader(
    mat: bpy.types.Material,
    base_rgba: tuple[float, float, float, float],
    rough_range: tuple[float, float],
    bump_strength: float = 0.025,
) -> None:
    nt, bsdf, _ = ensure_principled(mat)
    disconnect_and_set_base_color(nt, bsdf, base_rgba)

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-960, 0)
    broad = nt.nodes.new("ShaderNodeTexNoise")
    broad.location = (-680, 100)
    broad.inputs["Scale"].default_value = 18.0
    broad.inputs["Detail"].default_value = 5.0
    broad.inputs["Roughness"].default_value = 0.6
    nt.links.new(tc.outputs["Object"], broad.inputs["Vector"])

    micro = nt.nodes.new("ShaderNodeTexNoise")
    micro.location = (-680, -140)
    micro.inputs["Scale"].default_value = 140.0
    micro.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], micro.inputs["Vector"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "FLOAT"
    mix.location = (-420, -20)
    mix.inputs["Factor"].default_value = 0.45
    nt.links.new(broad.outputs["Fac"], mix.inputs[2])
    nt.links.new(micro.outputs["Fac"], mix.inputs[3])

    multiply_into_base_color(nt, bsdf, broad.outputs["Fac"], 0.96, 1.02, 0.55)
    map_roughness(nt, bsdf, mix.outputs[0], rough_range[0], rough_range[1])
    attach_bump(nt, bsdf, mix.outputs[0], strength=bump_strength, distance=0.002)
    set_input(bsdf, ["Specular IOR Level", "Specular"], 0.22)


def build_tile_shader(mat: bpy.types.Material, glazed_rough: tuple[float, float], brick_scale: float, coat: float) -> None:
    nt, bsdf, _ = ensure_principled(mat)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-960, -100)
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.location = (-660, -100)
    brick.offset = 0.0
    brick.inputs["Scale"].default_value = brick_scale
    brick.inputs["Mortar Size"].default_value = 0.015
    brick.inputs["Mortar Smooth"].default_value = 0.1
    brick.inputs["Color1"].default_value = (1.0, 1.0, 1.0, 1.0)
    brick.inputs["Color2"].default_value = (0.94, 0.94, 0.94, 1.0)
    brick.inputs["Mortar"].default_value = (0.2, 0.2, 0.2, 1.0)
    nt.links.new(tc.outputs["Object"], brick.inputs["Vector"])

    map_roughness(nt, bsdf, brick.outputs["Fac"], glazed_rough[0], glazed_rough[1])
    attach_bump(nt, bsdf, brick.outputs["Fac"], strength=0.045, distance=0.003)
    set_input(bsdf, ["Coat Weight", "Clearcoat"], coat)
    set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.14)


def build_arch_glass(
    mat: bpy.types.Material,
    tint: tuple[float, float, float, float],
    roughness: float,
    fluted: bool = False,
    flute_scale: float = 38.0,
    opacity_reflect: float = 0.22,
) -> None:
    """
    Architectural thin glass: passes shadow rays straight through so sun streams
    cleanly into tight HK interiors with zero fireflies or dark glass shadows.
    """
    nt = ensure_node_tree(mat)
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (560, 0)

    lp = nt.nodes.new("ShaderNodeLightPath")
    lp.location = (120, 260)

    transp_shadow = nt.nodes.new("ShaderNodeBsdfTransparent")
    transp_shadow.location = (120, -240)
    transp_shadow.inputs["Color"].default_value = (1.0, 1.0, 1.0, 1.0)

    transp_cam = nt.nodes.new("ShaderNodeBsdfTransparent")
    transp_cam.location = (-220, 60)
    transp_cam.inputs["Color"].default_value = tint

    glossy = nt.nodes.new("ShaderNodeBsdfGlossy")
    glossy.location = (-220, -140)
    glossy.inputs["Color"].default_value = (0.98, 0.99, 1.0, 1.0)
    glossy.inputs["Roughness"].default_value = roughness

    if fluted:
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        tex_coord.location = (-860, -200)
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.location = (-660, -200)
        wave.wave_type = "BANDS"
        wave.bands_direction = "X"
        wave.inputs["Scale"].default_value = flute_scale
        wave.inputs["Detail"].default_value = 1.0
        bump = nt.nodes.new("ShaderNodeBump")
        bump.location = (-440, -200)
        bump.inputs["Strength"].default_value = 0.35
        bump.inputs["Distance"].default_value = 0.008
        nt.links.new(tex_coord.outputs["Object"], wave.inputs["Vector"])
        nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], glossy.inputs["Normal"])

    fresnel = nt.nodes.new("ShaderNodeLayerWeight")
    fresnel.location = (-220, 220)
    fresnel.inputs["Blend"].default_value = opacity_reflect

    mix_glass = nt.nodes.new("ShaderNodeMixShader")
    mix_glass.location = (120, -20)
    nt.links.new(fresnel.outputs["Facing"], mix_glass.inputs["Fac"])
    nt.links.new(transp_cam.outputs["BSDF"], mix_glass.inputs[1])
    nt.links.new(glossy.outputs["BSDF"], mix_glass.inputs[2])

    mix_shadow = nt.nodes.new("ShaderNodeMixShader")
    mix_shadow.location = (360, 40)
    nt.links.new(lp.outputs["Is Shadow Ray"], mix_shadow.inputs["Fac"])
    nt.links.new(mix_glass.outputs["Shader"], mix_shadow.inputs[1])
    nt.links.new(transp_shadow.outputs["BSDF"], mix_shadow.inputs[2])
    nt.links.new(mix_shadow.outputs["Shader"], out.inputs["Surface"])


def find_texture_file(slot_dir: Path, stem: str) -> Optional[Path]:
    for ext in (".jpg", ".jpeg", ".png", ".exr", ".webp"):
        p = slot_dir / f"{stem}{ext}"
        if p.exists():
            return p
    return None


def load_pbr_texture_set(
    mat: bpy.types.Material,
    slot_dir: Path,
    tile_size_m: float,
    tint_rgba: Optional[tuple[float, float, float, float]] = None,
    tint_strength: float = 0.45,
    rough_range: tuple[float, float] = (0.3, 0.7),
    normal_strength: float = 0.35,
    coat: float = 0.0,
    coat_rough: float = 0.3,
    sheen: float = 0.0,
    translucent_fac: float = 0.0,
    stretch: tuple[float, float, float] = (1.0, 1.0, 1.0),
) -> bool:
    """
    Bind real 4K CC0 PBR image maps (albedo + roughness + OpenGL normal) using
    triplanar Box projection (zero UV stretching on boxes or sculpted hero meshes).
    Returns False if the texture folder does not yet have maps.
    """
    albedo_path = find_texture_file(slot_dir, "albedo")
    normal_path = find_texture_file(slot_dir, "normal")
    rough_path = find_texture_file(slot_dir, "roughness")
    if albedo_path is None or normal_path is None:
        return False

    nt, bsdf, out = ensure_principled(mat)
    # Clear existing Base Color / Roughness / Normal links cleanly
    for sname in ("Base Color", "Roughness", "Normal"):
        sock = get_input(bsdf, sname)
        if sock is not None:
            for link in list(sock.links):
                nt.links.remove(link)

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-1180, 0)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-960, 0)
    inv = 1.0 / max(tile_size_m, 0.05)
    mapping.inputs["Scale"].default_value = (inv * stretch[0], inv * stretch[1], inv * stretch[2])
    nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])

    def make_img_node(img_path: Path, colorspace: str, y_pos: float) -> bpy.types.ShaderNode:
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.location = (-680, y_pos)
        img = bpy.data.images.load(str(img_path.resolve()), check_existing=True)
        try:
            img.colorspace_settings.name = colorspace
        except Exception:
            pass
        tex_node.image = img
        tex_node.projection = "BOX"
        tex_node.projection_blend = 0.25
        nt.links.new(mapping.outputs["Vector"], tex_node.inputs["Vector"])
        return tex_node

    alb_node = make_img_node(albedo_path, "sRGB", 240)
    base_sock = get_input(bsdf, "Base Color")
    if tint_rgba is not None and tint_strength > 0.0:
        mix_t = nt.nodes.new("ShaderNodeMix")
        mix_t.data_type = "RGBA"
        mix_t.blend_type = "MIX"
        mix_t.location = (-260, 240)
        mix_t.inputs["Factor"].default_value = tint_strength
        nt.links.new(alb_node.outputs["Color"], mix_t.inputs[6])
        mix_t.inputs[7].default_value = tint_rgba
        nt.links.new(mix_t.outputs[2], base_sock)
    else:
        nt.links.new(alb_node.outputs["Color"], base_sock)

    if rough_path is not None:
        r_node = make_img_node(rough_path, "Non-Color", -20)
        mr = nt.nodes.new("ShaderNodeMapRange")
        mr.location = (-260, -20)
        mr.inputs["From Min"].default_value = 0.0
        mr.inputs["From Max"].default_value = 1.0
        mr.inputs["To Min"].default_value = rough_range[0]
        mr.inputs["To Max"].default_value = rough_range[1]
        nt.links.new(r_node.outputs["Color"], mr.inputs["Value"])
        nt.links.new(mr.outputs["Result"], get_input(bsdf, "Roughness"))
    else:
        set_input(bsdf, "Roughness", (rough_range[0] + rough_range[1]) * 0.5)

    n_node = make_img_node(normal_path, "Non-Color", -280)
    nmap = nt.nodes.new("ShaderNodeNormalMap")
    nmap.location = (-260, -280)
    nmap.inputs["Strength"].default_value = normal_strength
    nt.links.new(n_node.outputs["Color"], nmap.inputs["Color"])
    nt.links.new(nmap.outputs["Normal"], get_input(bsdf, "Normal"))

    set_input(bsdf, ["Coat Weight", "Clearcoat"], coat)
    set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], coat_rough)
    set_input(bsdf, ["Sheen Weight", "Sheen"], sheen)
    set_input(bsdf, "Sheen Roughness", 0.50)

    if translucent_fac > 0.0:
        tr_col = tint_rgba if tint_rgba is not None else (0.87, 0.83, 0.76, 1.0)
        translucent = nt.nodes.new("ShaderNodeBsdfTranslucent")
        translucent.location = (220, -260)
        translucent.inputs["Color"].default_value = tr_col
        mix_s = nt.nodes.new("ShaderNodeMixShader")
        mix_s.location = (400, 0)
        mix_s.inputs["Fac"].default_value = translucent_fac
        nt.links.new(bsdf.outputs["BSDF"], mix_s.inputs[1])
        nt.links.new(translucent.outputs["BSDF"], mix_s.inputs[2])
        nt.links.new(mix_s.outputs["Shader"], out.inputs["Surface"])

    return True


def upgrade_materials(use_pbr_textures: bool = True, manifest_path: Optional[Path] = None) -> None:
    tex_root = REPO_ROOT / "blender" / "assets" / "textures"
    tile_sizes: dict[str, float] = {
        "oak_floor": 1.6,
        "honey_oak": 0.9,
        "walnut_wood": 0.9,
        "plaster_wall": 1.8,
        "sofa_fabric": 0.35,
        "linen_cloth": 0.4,
        "marble_tile": 1.2,
        "ceramic_tile": 0.9,
    }
    if manifest_path is not None and manifest_path.exists():
        try:
            mf = json.loads(manifest_path.read_text(encoding="utf-8"))
            for slot, spec in mf.get("textures", {}).items():
                if isinstance(spec, dict) and isinstance(spec.get("tile_size_m"), (int, float)):
                    tile_sizes[slot] = float(spec["tile_size_m"])
        except Exception:
            pass

    upgraded = 0
    pbr_loaded = 0
    for mat in bpy.data.materials:
        key = base_mat_key(mat.name)

        # 1. Architectural Thin Glass & Ribbed Amber Pendant Glass
        if key == "mat_clear_glass":
            build_arch_glass(mat, (0.97, 0.99, 1.0, 1.0), roughness=0.02, opacity_reflect=0.18)
        elif key == "mat_frosted_glass":
            build_arch_glass(mat, (0.90, 0.91, 0.90, 1.0), roughness=0.36, opacity_reflect=0.25)
        elif key == "mat_smoked_glass":
            build_arch_glass(mat, (0.45, 0.42, 0.40, 1.0), roughness=0.05, opacity_reflect=0.35)
        elif key == "mat_fluted_dark_glass":
            build_arch_glass(mat, (0.42, 0.39, 0.37, 1.0), roughness=0.08, fluted=True, opacity_reflect=0.38)
        elif key == "mat_fluted_bronze_glass":
            build_arch_glass(mat, (0.72, 0.58, 0.46, 1.0), roughness=0.07, fluted=True, opacity_reflect=0.32)
        elif key == "mat_pendant_amber":
            build_arch_glass(
                mat,
                (0.95, 0.63, 0.24, 1.0),
                roughness=0.08,
                fluted=True,
                flute_scale=46.0,
                opacity_reflect=0.28,
            )

        # 2. Translucent backlit linen curtains & crinkled bedding (4K PBR first, procedural fallback)
        elif key in {"mat_curtain_linen", "mat_curtain_pleat"}:
            tint = (0.88, 0.84, 0.77, 1.0) if key == "mat_curtain_linen" else (0.80, 0.75, 0.67, 1.0)
            tfac = 0.26 if key == "mat_curtain_linen" else 0.22
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "linen_cloth", tile_sizes["linen_cloth"], tint_rgba=tint, tint_strength=0.65,
                rough_range=(0.82, 0.96), normal_strength=0.45, sheen=0.78, translucent_fac=tfac
            ):
                pbr_loaded += 1
            else:
                build_linen_shader(mat, base_color=tint, translucent_fac=tfac)
        elif key in {"mat_linen_bedding", "mat_linen_accent", "mat_blush_bedding"}:
            tint = (
                (0.93, 0.90, 0.85, 1.0) if key == "mat_linen_bedding"
                else (0.86, 0.81, 0.75, 1.0) if key == "mat_linen_accent"
                else (0.88, 0.73, 0.72, 1.0)
            )
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "linen_cloth", tile_sizes["linen_cloth"], tint_rgba=tint, tint_strength=0.72,
                rough_range=(0.82, 0.96), normal_strength=0.55, sheen=0.78
            ):
                pbr_loaded += 1
            else:
                build_linen_shader(mat, translucent_fac=0.0)

        # 3. Cross-woven upholstery & fabrics (4K PBR first)
        elif key in {"mat_taupe_fabric", "mat_blush_fabric", "mat_headboard_taupe", "mat_soundbar_cloth"}:
            tint = (
                (0.76, 0.70, 0.62, 1.0) if key == "mat_taupe_fabric"
                else (0.82, 0.68, 0.69, 1.0) if key == "mat_blush_fabric"
                else (0.56, 0.51, 0.47, 1.0) if key == "mat_headboard_taupe"
                else (0.11, 0.12, 0.14, 1.0)
            )
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "sofa_fabric", tile_sizes["sofa_fabric"], tint_rgba=tint, tint_strength=0.72,
                rough_range=(0.80, 0.95), normal_strength=0.60, sheen=0.72
            ):
                pbr_loaded += 1
            else:
                build_woven_fabric_shader(mat)

        # 4. Multi-map woods (4K PBR first)
        elif key == "mat_oak_floor":
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "oak_floor", tile_sizes["oak_floor"], tint_rgba=(0.80, 0.70, 0.57, 1.0), tint_strength=0.32,
                rough_range=(0.28, 0.48), normal_strength=0.32, coat=0.14, coat_rough=0.32
            ):
                pbr_loaded += 1
            else:
                build_wood_shader(
                    mat, rough_range=(0.28, 0.44), coat=0.14, coat_rough=0.32, bump_strength=0.028,
                    color_var=0.05, stretch=(0.6, 8.0, 1.0), wave_scale=4.0, preserve_albedo_tex=True, bands_dir="Y", distortion=1.8
                )
        elif key == "mat_honey_oak_table":
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "honey_oak", tile_sizes["honey_oak"], tint_rgba=(0.74, 0.56, 0.36, 1.0), tint_strength=0.40,
                rough_range=(0.28, 0.46), normal_strength=0.32, coat=0.16, coat_rough=0.30
            ):
                pbr_loaded += 1
            else:
                build_wood_shader(
                    mat, rough_range=(0.30, 0.46), coat=0.14, coat_rough=0.32, bump_strength=0.032,
                    color_var=0.07, stretch=(0.45, 7.5, 1.0), wave_scale=4.5, preserve_albedo_tex=False, bands_dir="Y", distortion=1.8
                )
        elif key.startswith("mat_honey_oak") or key in {"mat_baseboard"}:
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "honey_oak", tile_sizes["honey_oak"], tint_rgba=(0.72, 0.53, 0.35, 1.0), tint_strength=0.38,
                rough_range=(0.30, 0.48), normal_strength=0.36, coat=0.12, coat_rough=0.36
            ):
                pbr_loaded += 1
            else:
                build_wood_shader(
                    mat, rough_range=(0.30, 0.48), coat=0.11, coat_rough=0.36, bump_strength=0.045,
                    color_var=0.09, stretch=(1.2, 1.2, 9.0), wave_scale=6.0, preserve_albedo_tex=False, bands_dir="X", distortion=2.2
                )
        elif key in {"mat_walnut_wood", "mat_espresso_wood"}:
            tint = (0.34, 0.22, 0.14, 1.0) if key == "mat_walnut_wood" else (0.24, 0.16, 0.11, 1.0)
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "walnut_wood", tile_sizes["walnut_wood"], tint_rgba=tint, tint_strength=0.42,
                rough_range=(0.24, 0.42), normal_strength=0.38, coat=0.16, coat_rough=0.30
            ):
                pbr_loaded += 1
            else:
                build_wood_shader(
                    mat, rough_range=(0.26, 0.42), coat=0.14, coat_rough=0.32, bump_strength=0.048,
                    color_var=0.11, stretch=(1.2, 1.2, 8.5), wave_scale=6.5, preserve_albedo_tex=False, bands_dir="X", distortion=2.4
                )

        # 5. Dot-free matte trowel plaster walls & ceiling (4K PBR first)
        elif key == "mat_wall_plaster":
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "plaster_wall", tile_sizes["plaster_wall"], tint_rgba=(0.89, 0.86, 0.80, 1.0), tint_strength=0.68,
                rough_range=(0.84, 0.94), normal_strength=0.16
            ):
                pbr_loaded += 1
            else:
                build_plaster_shader(mat, (0.88, 0.85, 0.79, 1.0), (0.84, 0.93), bump_strength=0.025)
        elif key == "mat_ceiling_plaster":
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "plaster_wall", tile_sizes["plaster_wall"], tint_rgba=(0.95, 0.94, 0.91, 1.0), tint_strength=0.80,
                rough_range=(0.88, 0.96), normal_strength=0.10
            ):
                pbr_loaded += 1
            else:
                build_plaster_shader(mat, (0.95, 0.94, 0.91, 1.0), (0.88, 0.95), bump_strength=0.018)
        elif key == "mat_wall_bare":
            build_plaster_shader(mat, (0.64, 0.66, 0.69, 1.0), (0.86, 0.96), bump_strength=0.05)

        # 6. Matte Cabinetry Panels & Doors
        elif key in {"mat_matte_white", "mat_cream_panel", "mat_greige_panel", "mat_door_white"}:
            nt, bsdf, _ = ensure_principled(mat)
            tc = nt.nodes.new("ShaderNodeTexCoord")
            tc.location = (-860, -100)
            noise = nt.nodes.new("ShaderNodeTexNoise")
            noise.location = (-600, -100)
            noise.inputs["Scale"].default_value = 90.0
            noise.inputs["Detail"].default_value = 3.0
            nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
            map_roughness(nt, bsdf, noise.outputs["Fac"], 0.40, 0.50)
            attach_bump(nt, bsdf, noise.outputs["Fac"], strength=0.012, distance=0.002)
            set_input(bsdf, ["Coat Weight", "Clearcoat"], 0.08)
            set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.36)

        # 7. Glazed tiles, travertine spa stone, quartz countertops & porcelain (4K PBR first)
        elif key == "mat_bath_travertine_wall":
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "ceramic_tile", tile_sizes["ceramic_tile"], tint_rgba=(0.84, 0.78, 0.69, 1.0), tint_strength=0.58,
                rough_range=(0.38, 0.58), normal_strength=0.26, coat=0.06, coat_rough=0.35, stretch=(1.0, 1.0, 0.5)
            ):
                pbr_loaded += 1
            else:
                build_tile_shader(mat, glazed_rough=(0.40, 0.62), brick_scale=1.2, coat=0.06)
        elif key == "mat_bath_travertine_floor":
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "ceramic_tile", 0.6, tint_rgba=(0.80, 0.74, 0.64, 1.0), tint_strength=0.58,
                rough_range=(0.48, 0.68), normal_strength=0.32, coat=0.04, coat_rough=0.40
            ):
                pbr_loaded += 1
            else:
                build_tile_shader(mat, glazed_rough=(0.50, 0.70), brick_scale=1.67, coat=0.04)
        elif key == "mat_bath_travertine_counter":
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "marble_tile", tile_sizes["marble_tile"], tint_rgba=(0.87, 0.82, 0.73, 1.0), tint_strength=0.62,
                rough_range=(0.26, 0.40), normal_strength=0.12, coat=0.14, coat_rough=0.28
            ):
                pbr_loaded += 1
            else:
                nt, bsdf, _ = ensure_principled(mat)
                set_input(bsdf, "Roughness", 0.34)
                set_input(bsdf, ["Coat Weight", "Clearcoat"], 0.14)
        elif key in {"mat_bath_warm_oak", "mat_bath_oak_flute"}:
            tint = (0.79, 0.63, 0.45, 1.0) if key == "mat_bath_warm_oak" else (0.72, 0.56, 0.39, 1.0)
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "honey_oak", tile_sizes["honey_oak"], tint_rgba=tint, tint_strength=0.45,
                rough_range=(0.34, 0.50), normal_strength=0.34, coat=0.10, coat_rough=0.36
            ):
                pbr_loaded += 1
            else:
                build_wood_shader(
                    mat, rough_range=(0.34, 0.50), coat=0.10, coat_rough=0.36, bump_strength=0.040,
                    color_var=0.08, stretch=(1.2, 1.2, 9.0), wave_scale=6.0, preserve_albedo_tex=False, bands_dir="X", distortion=2.0
                )
        elif key in {"mat_bath_tile", "mat_kit_tile"}:
            tint = (0.82, 0.78, 0.71, 1.0) if key == "mat_bath_tile" else (0.74, 0.69, 0.61, 1.0)
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "ceramic_tile", tile_sizes["ceramic_tile"], tint_rgba=tint, tint_strength=0.45,
                rough_range=(0.24, 0.55), normal_strength=0.32, coat=0.22, coat_rough=0.18
            ):
                pbr_loaded += 1
            else:
                build_tile_shader(mat, glazed_rough=(0.24, 0.85), brick_scale=2.2, coat=0.22)
        elif key == "mat_kit_wall_marble":
            if use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "marble_tile", tile_sizes["marble_tile"], tint_rgba=(0.92, 0.91, 0.89, 1.0), tint_strength=0.40,
                rough_range=(0.14, 0.30), normal_strength=0.20, coat=0.40, coat_rough=0.10
            ):
                pbr_loaded += 1
            else:
                build_tile_shader(mat, glazed_rough=(0.14, 0.80), brick_scale=1.35, coat=0.38)
        elif key in {"mat_countertop_quartz", "mat_stone_white", "mat_porcelain"}:
            if key != "mat_porcelain" and use_pbr_textures and load_pbr_texture_set(
                mat, tex_root / "marble_tile", tile_sizes["marble_tile"], tint_rgba=(0.94, 0.93, 0.90, 1.0), tint_strength=0.65,
                rough_range=(0.16, 0.28), normal_strength=0.10, coat=0.40, coat_rough=0.10
            ):
                pbr_loaded += 1
            else:
                nt, bsdf, _ = ensure_principled(mat)
                tc = nt.nodes.new("ShaderNodeTexCoord")
                tc.location = (-860, -100)
                noise = nt.nodes.new("ShaderNodeTexNoise")
                noise.location = (-600, -100)
                noise.inputs["Scale"].default_value = 26.0
                noise.inputs["Detail"].default_value = 4.0
                nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
                base_r = (0.10, 0.18) if key == "mat_porcelain" else (0.16, 0.28)
                map_roughness(nt, bsdf, noise.outputs["Fac"], base_r[0], base_r[1])
                set_input(bsdf, ["Coat Weight", "Clearcoat"], 0.40)
                set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.10)

        # 8. Metals, Hardware, Pinarello Dogma F12 & LG CX OLED
        elif key == "mat_chrome":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Metallic", 1.0)
            set_input(bsdf, "Roughness", 0.12)
        elif key == "mat_mirror_glass":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Base Color", (0.94, 0.95, 0.95, 1.0))
            set_input(bsdf, "Metallic", 1.0)
            set_input(bsdf, "Roughness", 0.012)
        elif key == "mat_champagne_gold":
            nt, bsdf, _ = ensure_principled(mat)
            tc = nt.nodes.new("ShaderNodeTexCoord")
            tc.location = (-860, -100)
            noise = nt.nodes.new("ShaderNodeTexNoise")
            noise.location = (-600, -100)
            noise.inputs["Scale"].default_value = 140.0
            noise.inputs["Detail"].default_value = 4.0
            nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
            set_input(bsdf, "Base Color", (0.77, 0.65, 0.46, 1.0))
            set_input(bsdf, "Metallic", 0.94)
            map_roughness(nt, bsdf, noise.outputs["Fac"], 0.22, 0.34)
            attach_bump(nt, bsdf, noise.outputs["Fac"], strength=0.018, distance=0.002)
        elif key == "mat_bath_window_champagne":
            nt, bsdf, _ = ensure_principled(mat)
            tc = nt.nodes.new("ShaderNodeTexCoord")
            tc.location = (-860, -100)
            noise = nt.nodes.new("ShaderNodeTexNoise")
            noise.location = (-600, -100)
            noise.inputs["Scale"].default_value = 95.0
            noise.inputs["Detail"].default_value = 3.0
            nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
            set_input(bsdf, "Base Color", (0.72, 0.67, 0.59, 1.0))
            set_input(bsdf, "Metallic", 0.65)
            map_roughness(nt, bsdf, noise.outputs["Fac"], 0.28, 0.40)
        elif key in {"mat_brushed_metal", "mat_aluminum_frame"}:
            nt, bsdf, _ = ensure_principled(mat)
            tc = nt.nodes.new("ShaderNodeTexCoord")
            tc.location = (-860, -100)
            mapping = nt.nodes.new("ShaderNodeMapping")
            mapping.location = (-660, -100)
            mapping.inputs["Scale"].default_value = (1.0, 22.0, 1.0)
            nt.links.new(tc.outputs["Object"], mapping.inputs["Vector"])
            noise = nt.nodes.new("ShaderNodeTexNoise")
            noise.location = (-440, -100)
            noise.inputs["Scale"].default_value = 110.0
            noise.inputs["Detail"].default_value = 4.0
            nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])
            set_input(bsdf, "Metallic", 0.90)
            map_roughness(nt, bsdf, noise.outputs["Fac"], 0.22, 0.34)
            attach_bump(nt, bsdf, noise.outputs["Fac"], strength=0.025, distance=0.002)
        elif key in {"mat_matte_black", "mat_dark_metal", "mat_entrance_door"}:
            nt, bsdf, _ = ensure_principled(mat)
            tc = nt.nodes.new("ShaderNodeTexCoord")
            tc.location = (-860, -100)
            noise = nt.nodes.new("ShaderNodeTexNoise")
            noise.location = (-600, -100)
            noise.inputs["Scale"].default_value = 70.0
            noise.inputs["Detail"].default_value = 3.0
            nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
            is_door = "door" in key
            set_input(bsdf, "Metallic", 0.08 if is_door else 0.50)
            map_roughness(nt, bsdf, noise.outputs["Fac"], 0.46 if is_door else 0.26, 0.58 if is_door else 0.38)
        elif key == "mat_oled_screen":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Base Color", (0.010, 0.012, 0.018, 1.0))
            set_input(bsdf, "Metallic", 0.14)
            set_input(bsdf, "Roughness", 0.025)
            set_input(bsdf, ["Coat Weight", "Clearcoat"], 1.0)
            set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.015)
        elif key in {"mat_dogma_gloss", "mat_piano_black"}:
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Roughness", 0.08)
            set_input(bsdf, ["Coat Weight", "Clearcoat"], 0.95)
            set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.04)
        elif key == "mat_dogma_matte":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Roughness", 0.48)
            set_input(bsdf, "Metallic", 0.24)

        # 9. Practical Emissive LEDs
        elif key == "mat_warm_led":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (1.0, 0.72, 0.38, 1.0))
            set_input(bsdf, "Emission Strength", 11.0)
        elif key in {"mat_cool_led", "mat_track_led"}:
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (1.0, 0.86, 0.66, 1.0))
            set_input(bsdf, "Emission Strength", 8.5)
        elif key == "mat_downlight_warm":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (1.0, 0.84, 0.64, 1.0))
            set_input(bsdf, "Emission Strength", 6.5)
        elif key == "mat_downlight_neutral":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (1.0, 0.95, 0.88, 1.0))
            set_input(bsdf, "Emission Strength", 7.5)
        elif key == "mat_rgb_cyan":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (0.22, 0.74, 0.97, 1.0))
            set_input(bsdf, "Emission Strength", 4.5)
        elif key == "mat_rgb_magenta":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (0.76, 0.52, 0.98, 1.0))
            set_input(bsdf, "Emission Strength", 4.0)
        elif key == "mat_laptop_screen":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (0.35, 0.72, 0.96, 1.0))
            set_input(bsdf, "Emission Strength", 2.4)
        else:
            continue

        upgraded += 1

    print(f"[Cycles] Upgraded {upgraded} semantic materials ({pbr_loaded} using 4K PBR image maps)")


# ---------------------------------------------------------------------------
# UPGRADE 2: Hide Dark Ground Void & Build Procedural Hong Kong Skyline
# ---------------------------------------------------------------------------
def hide_exterior_ground_void() -> int:
    hidden = 0
    for obj in bpy.data.objects:
        if obj.type != "MESH" or obj.data is None:
            continue
        # Never hide real Wui Hei Court exterior tower, podium, deck, or roof meshes!
        anc = obj
        is_wuihei = False
        while anc is not None:
            if anc.name.startswith("WuiHei_"):
                is_wuihei = True
                break
            anc = anc.parent
        mat_keys = {base_mat_key(m.name) for m in obj.data.materials if m is not None}
        if is_wuihei or any(k.startswith("mat_ext_") for k in mat_keys):
            continue
        if "mat_ground_exterior" in mat_keys:
            obj.hide_render = True
            obj.hide_viewport = True
            hidden += 1
    if hidden:
        print(f"[Cycles] Hidden {hidden} placeholder dark exterior ground slab(s)")
    return hidden


def make_hk_tower_material(name: str, facade_rgb: tuple[float, float, float]) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    nt, bsdf, _ = ensure_principled(mat)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-860, 0)
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.location = (-560, 0)
    brick.offset = 0.0
    brick.inputs["Scale"].default_value = 0.34
    brick.inputs["Brick Width"].default_value = 0.85
    brick.inputs["Row Height"].default_value = 0.72
    brick.inputs["Mortar Size"].default_value = 0.22
    brick.inputs["Mortar Smooth"].default_value = 0.04
    brick.inputs["Color1"].default_value = (0.30, 0.34, 0.38, 1.0)  # muted hazy window glass
    brick.inputs["Color2"].default_value = (0.36, 0.40, 0.44, 1.0)
    brick.inputs["Mortar"].default_value = (*facade_rgb, 1.0)  # concrete structural facade grid
    # Rotate vertical facade mapping onto XY+Z nicely using XZ projection
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    sep.location = (-740, 0)
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    comb.location = (-660, 0)
    nt.links.new(tc.outputs["Object"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Y"], comb.inputs["X"])
    nt.links.new(sep.outputs["Z"], comb.inputs["Y"])
    nt.links.new(comb.outputs["Vector"], brick.inputs["Vector"])

    nt.links.new(brick.outputs["Color"], get_input(bsdf, "Base Color"))
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.location = (-200, -140)
    mr.inputs["To Min"].default_value = 0.18
    mr.inputs["To Max"].default_value = 0.85
    nt.links.new(brick.outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], get_input(bsdf, "Roughness"))
    return mat


def build_hk_exterior_context() -> None:
    if any(o.name.startswith("WuiHei_") for o in bpy.data.objects):
        print("[Cycles] Real Wui Hei Court Block A & B detected in GLB — skipping placeholder skyline")
        return

    coll = get_or_create_collection("HK_Exterior")

    # Warm sun-bleached street/podium ground apron far below 4/F (-12 m)
    ground_mat = bpy.data.materials.new("mat_hk_podium_ground")
    _, g_bsdf, _ = ensure_principled(ground_mat)
    set_input(g_bsdf, "Base Color", (0.76, 0.74, 0.70, 1.0))
    set_input(g_bsdf, "Roughness", 0.92)
    bpy.ops.mesh.primitive_plane_add(size=180.0, location=(35.0, -5.0, -12.0))
    apron = bpy.context.active_object
    apron.name = "HK_Podium_Ground"
    apron.data.materials.append(ground_mat)
    for c in list(apron.users_collection):
        c.objects.unlink(apron)
    coll.objects.link(apron)

    # Neighboring Hong Kong HOS/residential high-rise blocks (far outside East +X & South -Y)
    palettes = [
        (0.84, 0.81, 0.76),
        (0.79, 0.80, 0.78),
        (0.86, 0.82, 0.77),
        (0.76, 0.77, 0.76),
    ]
    tower_mats = [make_hk_tower_material(f"mat_hk_tower_{i}", p) for i, p in enumerate(palettes)]

    towers = [
        # (cx, cy, width_x, depth_y, height, mat_idx)
        (28.0, 14.0, 12.0, 16.0, 48.0, 0),
        (34.0, -4.0, 13.0, 15.0, 56.0, 1),
        (46.0, 26.0, 14.0, 18.0, 64.0, 2),
        (54.0, 4.0, 16.0, 20.0, 72.0, 0),
        (42.0, -24.0, 14.0, 16.0, 52.0, 3),
        (68.0, -16.0, 16.0, 22.0, 80.0, 2),
        (6.0, -34.0, 18.0, 12.0, 46.0, 1),
        (-16.0, -38.0, 16.0, 14.0, 58.0, 3),
    ]
    for idx, (cx, cy, wx, dy, h, mi) in enumerate(towers):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(cx, cy, -12.0 + h * 0.5))
        t_obj = bpy.context.active_object
        t_obj.name = f"HK_Tower_{idx+1}"
        t_obj.scale = (wx, dy, h)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        t_obj.data.materials.append(tower_mats[mi])
        for c in list(t_obj.users_collection):
            c.objects.unlink(t_obj)
        coll.objects.link(t_obj)

    print(f"[Cycles] Built procedural Hong Kong skyline ({len(towers)} towers)")


# ---------------------------------------------------------------------------
# UPGRADE 3: Sculpted Hero Geometry & Soft Furnishings
# ---------------------------------------------------------------------------
def build_ribbed_pendant_shade(
    name: str,
    location: Vector,
    mat: bpy.types.Material,
    bulb_mat: bpy.types.Material,
    coll: bpy.types.Collection,
) -> None:
    """Create a 64-sided vertically fluted bell-shaped glass shade + inner glowing Edison bulb."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()

    segs = 64
    rings = [
        # (z_offset, base_radius)
        (0.072, 0.028),
        (0.060, 0.044),
        (0.040, 0.064),
        (0.008, 0.078),
        (-0.032, 0.088),
        (-0.070, 0.095),
    ]
    flutes = 24
    flute_amp = 0.0028

    ring_verts: list[list[bmesh.types.BMVert]] = []
    for r_idx, (z, r) in enumerate(rings):
        row: list[bmesh.types.BMVert] = []
        amp = flute_amp * (0.35 if r_idx == 0 else 1.0)
        for s in range(segs):
            ang = (2.0 * math.pi * s) / segs
            rad = r + math.sin(ang * flutes) * amp
            row.append(bm.verts.new((math.cos(ang) * rad, math.sin(ang) * rad, z)))
        ring_verts.append(row)

    for r_idx in range(len(ring_verts) - 1):
        r0 = ring_verts[r_idx]
        r1 = ring_verts[r_idx + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    set_smooth(mesh)

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.data.materials.append(mat)
    solid = obj.modifiers.new("GlassThickness", type="SOLIDIFY")
    solid.thickness = 0.003
    solid.offset = 0.0
    coll.objects.link(obj)

    # Warm glowing inner Edison filament bulb
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.022, location=location + Vector((0, 0, -0.012)))
    bulb = bpy.context.active_object
    bulb.name = f"{name}_Bulb"
    set_smooth(bulb.data)
    bulb.data.materials.append(bulb_mat)
    for c in list(bulb.users_collection):
        c.objects.unlink(bulb)
    coll.objects.link(bulb)


def build_channeled_headboard(orig_obj: bpy.types.Object, mat: bpy.types.Material, coll: bpy.types.Collection) -> None:
    """Replace flat headboard box with plush rounded vertical upholstered channels in exact bbox."""
    min_v, max_v, center_v, size = world_bbox(orig_obj)
    is_x_wide = size.x >= size.y
    span = size.x if is_x_wide else size.y
    depth = size.y if is_x_wide else size.x
    channels = max(5, min(9, round(span / 0.165)))
    gap = 0.004
    chan_w = (span - gap * (channels - 1)) / channels

    for i in range(channels):
        offset = -span * 0.5 + chan_w * 0.5 + i * (chan_w + gap)
        mesh = bpy.data.meshes.new(f"{orig_obj.name}_Chan_{i}")
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        sx = chan_w if is_x_wide else depth
        sy = depth if is_x_wide else chan_w
        sz = size.z
        bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
        bm.to_mesh(mesh)
        bm.free()

        ch_obj = bpy.data.objects.new(f"{orig_obj.name}_Chan_{i}", mesh)
        ch_obj.location = Vector(
            (
                center_v.x + (offset if is_x_wide else 0.0),
                center_v.y + (0.0 if is_x_wide else offset),
                center_v.z,
            )
        )
        ch_obj.data.materials.append(mat)
        set_smooth(mesh)
        bev = ch_obj.modifiers.new("ChannelBevel", type="BEVEL")
        bev.width = min(0.022, chan_w * 0.28, depth * 0.42)
        bev.segments = 4
        if hasattr(bev, "use_clamp_overlap"):
            bev.use_clamp_overlap = True
        sub = ch_obj.modifiers.new("ChannelSubsurf", type="SUBSURF")
        sub.levels = 1
        sub.render_levels = 1
        coll.objects.link(ch_obj)

    orig_obj.hide_render = True
    orig_obj.hide_viewport = True


def add_sofa_throw_pillows(sofa_seat_obj: bpy.types.Object, coll: bpy.types.Collection) -> None:
    """Add two cozy sculpted accent throw pillows resting naturally on the sofa seat ends."""
    min_v, max_v, center_v, size = world_bbox(sofa_seat_obj)
    if size.x < 1.0 or size.y < 0.45:
        return

    specs = [
        ("ThrowPillow_Oatmeal", -size.x * 0.36, 0.0, (0.84, 0.79, 0.71, 1.0), (0.34, 0.095, 0.34), (-0.28, 0.08, -0.20)),
        ("ThrowPillow_Terracotta", size.x * 0.36, 0.0, (0.72, 0.45, 0.33, 1.0), (0.32, 0.09, 0.32), (-0.26, -0.09, 0.22)),
    ]
    disp_tex = make_displace_texture("PillowWrinkleTex", noise_scale=0.16, noise_depth=3)

    for pname, dx, dy, rgba, dims, rot in specs:
        mat = bpy.data.materials.new(f"mat_{pname.lower()}")
        nt, bsdf, _ = ensure_principled(mat)
        disconnect_and_set_base_color(nt, bsdf, rgba)
        build_woven_fabric_shader(mat, rough_range=(0.84, 0.96), sheen=0.78, weave_scale=180.0, bump_strength=0.09)

        mesh = bpy.data.meshes.new(pname)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=dims, verts=bm.verts)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=4, use_grid_fill=True)
        for v in bm.verts:
            nx = v.co.x / (dims[0] * 0.5 + 1e-5)
            nz = v.co.z / (dims[2] * 0.5 + 1e-5)
            puff = max(0.0, 1.0 - 0.52 * (nx * nx + nz * nz))
            v.co.y *= 0.42 + 1.15 * puff
        bm.to_mesh(mesh)
        bm.free()
        set_smooth(mesh)

        p_obj = bpy.data.objects.new(pname, mesh)
        p_obj.location = Vector((center_v.x + dx, max_v.y - 0.14 + dy, max_v.z + 0.10 + dims[2] * 0.40))
        p_obj.rotation_euler = Euler(rot, "XYZ")
        p_obj.data.materials.append(mat)
        sub = p_obj.modifiers.new("Subsurf", type="SUBSURF")
        sub.levels = 2
        sub.render_levels = 2
        disp = p_obj.modifiers.new("Wrinkle", type="DISPLACE")
        disp.texture = disp_tex
        disp.strength = 0.006
        disp.mid_level = 0.5
        coll.objects.link(p_obj)


def upgrade_hero_geometry(bevel_mm: float, skip_ptrs: Optional[set[int]] = None) -> set[int]:
    """Sculpt remaining headboards & ribbed pendants (plus soft furnishings if hero swap disabled)."""
    coll = get_or_create_collection("Hero_Upgrades")
    handled_ptrs: set[int] = set(skip_ptrs or set())

    bulb_mat = bpy.data.materials.new("mat_edison_bulb")
    _, b_bsdf, _ = ensure_principled(bulb_mat)
    set_input(b_bsdf, ["Emission Color", "Emission"], (1.0, 0.72, 0.34, 1.0))
    set_input(b_bsdf, "Emission Strength", 22.0)

    cloth_disp_tex = make_displace_texture("ClothWrinkleTex", noise_scale=0.22, noise_depth=3)
    sofa_seat_candidate: Optional[bpy.types.Object] = None

    # Snapshot objects list since we append new hero meshes
    for obj in list(bpy.data.objects):
        if obj.type != "MESH" or obj.data is None or obj.hide_render:
            continue
        if obj.as_pointer() in handled_ptrs:
            continue
        mesh = obj.data
        mat_list = [m for m in mesh.materials if m is not None]
        if not mat_list:
            continue
        mat_keys = {base_mat_key(m.name) for m in mat_list}
        _, _, center_v, size = world_bbox(obj)

        # A. Sculpted ribbed amber pendant shades + glowing bulbs
        if "mat_pendant_amber" in mat_keys and max(size.x, size.y) < 0.30:
            handled_ptrs.add(obj.as_pointer())
            build_ribbed_pendant_shade(f"PendantGlass_{obj.name}", center_v, mat_list[0], bulb_mat, coll)
            obj.hide_render = True
            obj.hide_viewport = True
            continue

        # B. Channeled upholstered headboards
        if ("mat_blush_fabric" in mat_keys or "mat_headboard_taupe" in mat_keys) and max(size.x, size.y) >= 0.70 and size.z >= 0.35:
            handled_ptrs.add(obj.as_pointer())
            build_channeled_headboard(obj, mat_list[0], coll)
            continue

        # C. Soft draped pleated linen curtains
        if "mat_curtain_linen" in mat_keys or "mat_curtain_pleat" in mat_keys:
            handled_ptrs.add(obj.as_pointer())
            weld_mesh_vertices(mesh)
            bev = obj.modifiers.new("CurtainBevel", type="BEVEL")
            bev.width = min(0.010, min(size.x, size.y) * 0.38)
            bev.segments = 2
            if hasattr(bev, "use_clamp_overlap"):
                bev.use_clamp_overlap = True
            continue

        # D. Plump crinkled bedding, duvets & pillows
        if mat_keys & {"mat_linen_bedding", "mat_linen_accent", "mat_blush_bedding"} and len(mesh.vertices) <= 128:
            handled_ptrs.add(obj.as_pointer())
            weld_mesh_vertices(mesh)
            min_dim = min(size.x, size.y, size.z)
            is_thin_sheet = min_dim < 0.06
            bev = obj.modifiers.new("BedBevel", type="BEVEL")
            bev.width = min(0.024 if not is_thin_sheet else 0.008, min_dim * 0.38)
            bev.segments = 4
            if hasattr(bev, "use_clamp_overlap"):
                bev.use_clamp_overlap = True
            sub = obj.modifiers.new("BedSubsurf", type="SUBSURF")
            sub.levels = 1
            sub.render_levels = 1
            disp = obj.modifiers.new("LinenWrinkle", type="DISPLACE")
            disp.texture = cloth_disp_tex
            disp.strength = 0.0035 if is_thin_sheet else 0.0055
            disp.mid_level = 0.5
            continue

        # E. Plush beveled sofa & dining chair cushions
        if "mat_taupe_fabric" in mat_keys and 0.25 <= max(size.x, size.y) <= 1.65 and min(size.x, size.y, size.z) >= 0.04 and len(mesh.vertices) <= 128:
            handled_ptrs.add(obj.as_pointer())
            weld_mesh_vertices(mesh)
            bev = obj.modifiers.new("CushionBevel", type="BEVEL")
            bev.width = min(0.018, min(size.x, size.y, size.z) * 0.36)
            bev.segments = 4
            if hasattr(bev, "use_clamp_overlap"):
                bev.use_clamp_overlap = True
            sub = obj.modifiers.new("CushionSubsurf", type="SUBSURF")
            sub.levels = 1
            sub.render_levels = 1
            disp = obj.modifiers.new("FabricSoft", type="DISPLACE")
            disp.texture = cloth_disp_tex
            disp.strength = 0.003
            disp.mid_level = 0.5
            if size.x > 1.1 and size.y > 0.55 and size.z < 0.25:
                sofa_seat_candidate = obj

    if sofa_seat_candidate is not None:
        add_sofa_throw_pillows(sofa_seat_candidate, coll)
        print("[Cycles] Added 2 sculpted accent throw pillows on TÖRNSBORG sofa")

    print(f"[Cycles] Upgraded {len(handled_ptrs)} hero soft/sculpted meshes")
    return handled_ptrs


SKIP_BEVEL_MATS = {
    "mat_clear_glass",
    "mat_frosted_glass",
    "mat_smoked_glass",
    "mat_fluted_dark_glass",
    "mat_fluted_bronze_glass",
    "mat_ceiling_plaster",
    "mat_exterior_concrete",
    "mat_ground_exterior",
    "mat_warm_led",
    "mat_cool_led",
    "mat_track_led",
    "mat_downlight_warm",
    "mat_downlight_neutral",
    "mat_curtain_linen",
    "mat_curtain_pleat",
    "mat_pendant_amber",
}


def apply_micro_bevels(bevel_mm: float, skip_ptrs: set[int]) -> int:
    if bevel_mm <= 0:
        return 0
    width_m = bevel_mm / 1000.0
    count = 0
    for obj in bpy.data.objects:
        if obj.type != "MESH" or obj.data is None or obj.hide_render:
            continue
        if obj.as_pointer() in skip_ptrs:
            continue
        if obj.name.startswith("HK_") or obj.name.startswith("WuiHei_"):
            continue
        anc = obj.parent
        is_wuihei_child = False
        while anc is not None:
            if anc.name.startswith("WuiHei_"):
                is_wuihei_child = True
                break
            anc = anc.parent
        if is_wuihei_child:
            continue
        mesh = obj.data
        if len(mesh.vertices) == 0 or len(mesh.vertices) > 2000:
            continue
        if "ceiling" in obj.name.lower():
            continue
        mat_keys = {base_mat_key(m.name) for m in mesh.materials if m is not None}
        if any(k.startswith("mat_ext_") for k in mat_keys):
            continue
        if mat_keys and mat_keys.issubset(SKIP_BEVEL_MATS):
            continue
        if max(obj.dimensions.x, obj.dimensions.y, obj.dimensions.z) > 12.0:
            continue

        weld_mesh_vertices(mesh, smooth=False)
        mod = obj.modifiers.new(name="MicroBevel", type="BEVEL")
        mod.width = width_m
        mod.segments = 3
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(30.0)
        if hasattr(mod, "use_clamp_overlap"):
            mod.use_clamp_overlap = True
        elif hasattr(mod, "clamp_overlap"):
            mod.clamp_overlap = True
        mod.harden_normals = False
        count += 1
    print(f"[Cycles] Applied {bevel_mm:.1f} mm micro-bevels to {count} solid meshes")
    return count


# ---------------------------------------------------------------------------
# Physical Hong Kong ESE Sky, Window Portals & Calibrated Cove/Area Lights
# ---------------------------------------------------------------------------
def add_world_nishita_sky(time_of_day: float) -> None:
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Flat15World")
    scene.world = world
    nt = ensure_node_tree(world)
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    out.location = (420, 0)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.location = (180, 0)

    if 6.0 <= time_of_day <= 18.5:
        t = (time_of_day - 6.0) / 12.5
        elev_deg = 8.0 + 48.0 * math.sin(t * math.pi)
        azim_deg = 108.0 + 115.0 * t

        sky = nt.nodes.new("ShaderNodeTexSky")
        sky.location = (-160, 0)
        sky_types = {e.identifier for e in sky.bl_rna.properties["sky_type"].enum_items}
        if "MULTIPLE_SCATTERING" in sky_types:
            sky.sky_type = "MULTIPLE_SCATTERING"
        elif "NISHITA" in sky_types:
            sky.sky_type = "NISHITA"
        sky.sun_disc = True
        sky.sun_size = math.radians(1.2)
        sky.sun_intensity = 1.05
        sky.sun_elevation = math.radians(elev_deg)
        sky.sun_rotation = math.radians(azim_deg)
        if hasattr(sky, "altitude"):
            sky.altitude = 18.0
        if hasattr(sky, "air_density"):
            sky.air_density = 1.12
        if hasattr(sky, "aerosol_density"):
            sky.aerosol_density = 1.32
        elif hasattr(sky, "dust_density"):
            sky.dust_density = 1.32
        if hasattr(sky, "ozone_density"):
            sky.ozone_density = 1.25

        bg.inputs["Strength"].default_value = 0.36
        nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    else:
        bg.inputs["Color"].default_value = (0.015, 0.025, 0.055, 1.0)
        bg.inputs["Strength"].default_value = 0.25

    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def add_portal_light(
    name: str, center_mm: tuple[float, float, float], direction: Vector, size_x_m: float, size_y_m: float
) -> bpy.types.Object:
    data = bpy.data.lights.new(name=name, type="AREA")
    data.shape = "RECTANGLE"
    data.size = size_x_m
    data.size_y = size_y_m
    data.cycles.is_portal = True
    obj = bpy.data.objects.new(name=name, object_data=data)
    obj.location = plan_mm_to_blender(*center_mm)
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(obj)
    return obj


def add_practical_area(
    name: str,
    center_mm: tuple[float, float, float],
    energy: float,
    color: tuple[float, float, float],
    size_x_m: float,
    size_y_m: float,
    direction: Vector = Vector((0, 0, -1)),
) -> bpy.types.Object:
    data = bpy.data.lights.new(name=name, type="AREA")
    data.shape = "RECTANGLE"
    data.size = size_x_m
    data.size_y = size_y_m
    data.energy = energy
    data.color = color
    obj = bpy.data.objects.new(name=name, object_data=data)
    obj.location = plan_mm_to_blender(*center_mm)
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(obj)
    return obj


def add_practical_point(
    name: str,
    center_mm: tuple[float, float, float],
    energy: float,
    color: tuple[float, float, float],
    radius_m: float = 0.045,
) -> bpy.types.Object:
    data = bpy.data.lights.new(name=name, type="POINT")
    data.energy = energy
    data.color = color
    data.shadow_soft_size = radius_m
    obj = bpy.data.objects.new(name=name, object_data=data)
    obj.location = plan_mm_to_blender(*center_mm)
    bpy.context.collection.objects.link(obj)
    return obj


def setup_lighting(plan_id: str, time_of_day: float) -> None:
    add_world_nishita_sky(time_of_day)

    is_day = 6.0 <= time_of_day <= 18.5
    boost = 1.0 if is_day else 2.2
    warm_3000k = (1.0, 0.80, 0.56)
    warm_2600k = (1.0, 0.72, 0.36)
    neutral_4000k = (1.0, 0.94, 0.85)

    # Window Portals (accelerate sky sampling inside tight HK rooms)
    add_portal_light("Portal_East_BR3", (6640, 1520, 1560), Vector((-1, 0, 0)), 2.2, 2.0)
    add_portal_light("Portal_East_BR2", (6640, 3720, 1560), Vector((-1, 0, 0)), 1.9, 2.0)
    add_portal_light("Portal_South_BR1", (4615, 5140, 1650), Vector((0, 1, 0)), 0.5, 1.1)
    add_portal_light("Portal_South_Bath", (2780, 5140, 1650), Vector((0, 1, 0)), 0.7, 1.0)
    add_portal_light("Portal_South_Kit", (1050, 6280, 1650), Vector((0, 1, 0)), 0.9, 1.1)

    # Practical warm 3000K architectural cove & ceiling area lights
    add_practical_area("Light_Living_Track", (3350, 1742, 2500), 22.0 * boost, warm_3000k, 1.6, 0.14)
    add_practical_area("Light_Foyer_Spot", (1400, 2800, 2470), 12.0 * boost, warm_3000k, 0.25, 0.25)
    add_practical_area("Light_Bike_Cove", (520, 1890, 2120), 10.0 * boost, warm_3000k, 0.42, 1.05)

    if plan_id == "planC":
        add_practical_area("Light_TV_Cove", (3350, 2580, 2480), 8.0 * boost, warm_3000k, 1.65, 0.08)
        add_practical_area("Light_Study_Niche", (2150, 2480, 1400), 5.5 * boost, warm_3000k, 0.44, 0.18)

    # Warm 2600K Edison bulbs inside the 3 sculpted amber ribbed-glass pendants
    if plan_id == "planB":
        for i, px in enumerate([1090, 1310, 1530]):
            add_practical_point(f"Light_Pendant_{i+1}", (px, 1725, 1838), 8.5 * boost, warm_2600k, radius_m=0.032)
    else:
        pend_x = 1665 if plan_id == "planC" else 1525
        for i, py in enumerate([555, 855, 1155]):
            add_practical_point(f"Light_Pendant_{i+1}", (pend_x, py, 1838), 8.5 * boost, warm_2600k, radius_m=0.032)

    add_practical_area("Light_BR3", (5520, 1200, 2495), 14.0 * boost, warm_3000k, 0.4, 0.4)
    add_practical_area("Light_BR2", (5800, 3200, 2495), 12.0 * boost, warm_3000k, 0.35, 0.35)
    add_practical_area("Light_BR1", (4420, 3950, 2495), 12.0 * boost, warm_3000k, 0.35, 0.35)
    add_practical_area("Light_Kitchen", (1060, 5000, 2500), 22.0 * boost, neutral_4000k, 0.5, 0.5)
    bath_color = warm_3000k if plan_id == "planC" else neutral_4000k
    add_practical_area("Light_Bathroom", (2720, 3450, 2500), 20.0 * boost, bath_color, 0.5, 0.5)


# ---------------------------------------------------------------------------
# UPGRADE 4: Calibrated AgX, Compositor Fog Glow & Cycles Engine
# ---------------------------------------------------------------------------
def setup_compositor_glare() -> None:
    scene = bpy.context.scene
    # Blender 5.x compositing_node_group API vs Blender 4.x scene.node_tree
    if hasattr(scene, "compositing_node_group"):
        ng = bpy.data.node_groups.new("CyclesGlareComp", "CompositorNodeTree")
        scene.compositing_node_group = ng
        ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = ng.nodes.new("CompositorNodeRLayers")
        rl.location = (-320, 0)
        glare = ng.nodes.new("CompositorNodeGlare")
        glare.location = (0, 0)
        for val in ("Fog Glow", "Bloom"):
            try:
                set_input(glare, "Type", val)
                break
            except Exception:
                continue
        for val in ("High", "Medium"):
            try:
                set_input(glare, "Quality", val)
                break
            except Exception:
                continue
        set_input(glare, "Threshold", 2.0)
        set_input(glare, "Strength", 0.14)
        set_input(glare, "Size", 0.65)
        out = ng.nodes.new("NodeGroupOutput")
        out.location = (320, 0)
        ng.links.new(rl.outputs["Image"], glare.inputs["Image"])
        ng.links.new(glare.outputs["Image"], out.inputs["Image"])
        print("[Cycles] Enabled Blender 5.x compositor Fog Glow")
        return

    try:
        scene.use_nodes = True
        nt = scene.node_tree
        nt.nodes.clear()
        rl = nt.nodes.new("CompositorNodeRLayers")
        glare = nt.nodes.new("CompositorNodeGlare")
        glare.glare_type = "FOG_GLOW"
        glare.quality = "HIGH"
        glare.threshold = 2.0
        glare.mix = -0.78
        comp = nt.nodes.new("CompositorNodeComposite")
        nt.links.new(rl.outputs["Image"], glare.inputs["Image"])
        nt.links.new(glare.outputs["Image"], comp.inputs["Image"])
        print("[Cycles] Enabled Blender 4.x compositor Fog Glow")
    except Exception as err:
        print(f"[Cycles] Compositor glare skipped: {err}")


def configure_cycles(samples: int, width: int, height: int, device_mode: str, time_of_day: float, enable_glare: bool) -> None:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"

    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.015
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
        scene.cycles.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    except Exception:
        pass

    scene.cycles.max_bounces = 12
    scene.cycles.diffuse_bounces = 6
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 8
    scene.cycles.transparent_max_bounces = 12
    scene.cycles.sample_clamp_indirect = 10.0

    # Color management: calibrated AgX
    is_day = 6.0 <= time_of_day <= 18.5
    try:
        scene.view_settings.view_transform = "AgX"
        try:
            scene.view_settings.look = "AgX - Medium High Contrast"
        except Exception:
            scene.view_settings.look = "None"
    except Exception:
        scene.view_settings.view_transform = "Filmic"
        try:
            scene.view_settings.look = "Medium High Contrast"
        except Exception:
            pass
    scene.view_settings.exposure = -0.15 if is_day else 0.30

    if enable_glare:
        setup_compositor_glare()

    selected_device = "CPU"
    if device_mode in {"AUTO", "GPU"}:
        try:
            prefs = bpy.context.preferences.addons["cycles"].preferences
            for backend in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
                try:
                    prefs.compute_device_type = backend
                    prefs.get_devices()
                    gpu_devices = [d for d in prefs.devices if d.type != "CPU"]
                    if gpu_devices:
                        for d in prefs.devices:
                            d.use = d.type != "CPU"
                        selected_device = f"GPU ({backend}: {gpu_devices[0].name})"
                        scene.cycles.device = "GPU"
                        break
                except Exception:
                    continue
        except Exception:
            pass

    if selected_device == "CPU":
        scene.cycles.device = "CPU"
        try:
            scene.cycles.use_guiding = True
        except Exception:
            pass
    print(f"[Cycles] Device: {selected_device} | {samples} samples | {width}x{height} | AgX={scene.view_settings.view_transform} | EV={scene.view_settings.exposure:+.2f}")


# ---------------------------------------------------------------------------
# Camera loading & rendering
# ---------------------------------------------------------------------------
def load_cameras(plan_id: str, preset: str, cameras_path: Optional[Path]) -> tuple[list[dict[str, Any]], float]:
    default_time = 9.5
    if preset == "showcase":
        return list(SHOWCASE_ANGLES.get(plan_id, SHOWCASE_ANGLES["planC"])), default_time

    candidates: list[Path] = []
    if cameras_path is not None:
        candidates.append(cameras_path)
    candidates.append(Path("blender/exports") / f"cameras-{plan_id}.json")
    candidates.append(Path("renders/camera-angles.json"))

    for path in candidates:
        if not path.exists():
            continue
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
        except Exception as err:
            print(f"[Cycles] Warning: failed to read {path}: {err}")
            continue

        time_val = default_time
        angles_raw: list[dict[str, Any]] = []
        if isinstance(raw, dict) and "angles" in raw and isinstance(raw["angles"], list):
            angles_raw = raw["angles"]
            if isinstance(raw.get("timeOfDay"), (int, float)):
                time_val = float(raw["timeOfDay"])
        elif isinstance(raw, dict) and plan_id in raw and isinstance(raw[plan_id], dict):
            angles_raw = raw[plan_id].get("angles", [])

        filtered = [
            a
            for a in angles_raw
            if a.get("includeInRender") is not False
            and (not a.get("isOverview") or a.get("includeInRender") is True)
        ]
        if filtered:
            print(f"[Cycles] Loaded {len(filtered)} camera angles from {path}")
            return filtered, time_val

    print("[Cycles] No custom cameras JSON found; falling back to showcase preset.")
    return list(SHOWCASE_ANGLES.get(plan_id, SHOWCASE_ANGLES["planC"])), default_time


def create_or_update_camera(angle: dict[str, Any], enable_dof: bool) -> bpy.types.Object:
    cam_name = f"Cam_{slugify(angle.get('id') or angle.get('label') or 'view')}"
    cam_data = bpy.data.cameras.new(cam_name)
    cam_data.lens_unit = "FOV"
    cam_data.sensor_fit = "VERTICAL"
    cam_data.angle = math.radians(float(angle.get("fov", 72)))
    cam_data.clip_start = 0.05
    cam_data.clip_end = 500.0

    pos_b = plan_mm_to_blender(*angle["posMm"])
    look_b = plan_mm_to_blender(*angle["lookMm"])
    if enable_dof:
        cam_data.dof.use_dof = True
        cam_data.dof.focus_distance = max(0.3, (look_b - pos_b).length)
        cam_data.dof.aperture_fstop = 8.0

    cam_obj = bpy.data.objects.new(cam_name, cam_data)
    cam_obj.location = pos_b
    cam_obj.rotation_euler = (look_b - pos_b).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cam_obj)
    return cam_obj


def main() -> None:
    args = parse_args()
    res_match = re.match(r"^(\d+)x(\d+)$", args.res.strip().lower())
    if not res_match:
        raise ValueError(f"Invalid --res '{args.res}', expected WxH like 1920x1200")
    width, height = int(res_match.group(1)), int(res_match.group(2))

    glb_path = Path(args.glb) if args.glb else Path("blender/exports") / f"wuihei-flat15-{args.plan}.glb"
    cameras_path = Path(args.cameras) if args.cameras else None
    out_dir = Path(args.out) if args.out else Path("renders/cycles") / args.plan

    manifest_path = REPO_ROOT / "blender" / "assets" / "manifest.json"

    clear_scene()
    import_glb(glb_path)
    hide_exterior_ground_void()

    upgrade_materials(use_pbr_textures=not args.no_pbr_textures, manifest_path=manifest_path)

    swapped_ptrs: set[int] = set()
    if not args.no_hero_swap:
        swapped_ptrs = hero_models.swap_hero_assemblies(manifest_path, REPO_ROOT)

    skip_bevel_ptrs: set[int] = set(swapped_ptrs)
    if not args.no_hero_upgrades:
        skip_bevel_ptrs = upgrade_hero_geometry(args.bevel_mm, skip_ptrs=swapped_ptrs)
    apply_micro_bevels(args.bevel_mm, skip_bevel_ptrs)

    if not args.no_skyline:
        build_hk_exterior_context()

    angles, json_time = load_cameras(args.plan, args.preset, cameras_path)
    time_of_day = args.time if args.time is not None else json_time
    setup_lighting(args.plan, time_of_day)
    configure_cycles(args.samples, width, height, args.device, time_of_day, enable_glare=not args.no_glare)

    if args.angles:
        wanted = {slugify(s) for s in args.angles.split(",") if s.strip()}
        angles = [
            a
            for a in angles
            if slugify(str(a.get("id", ""))) in wanted or slugify(str(a.get("label", ""))) in wanted
        ]
        if not angles:
            raise ValueError(f"No camera angles matched --angles '{args.angles}'")

    cam_entries: list[tuple[dict[str, Any], bpy.types.Object]] = []
    for angle in angles:
        cam_entries.append((angle, create_or_update_camera(angle, enable_dof=not args.no_dof)))
    if cam_entries:
        bpy.context.scene.camera = cam_entries[0][1]

    if args.save_blend:
        blend_path = Path(args.save_blend)
        blend_path.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(blend_path.resolve()))
        print(f"[Cycles] Saved .blend file: {blend_path}")

    if args.no_render:
        print("[Cycles] --no-render set; exiting after scene build.")
        return

    out_dir.mkdir(parents=True, exist_ok=True)
    for angle, cam_obj in cam_entries:
        angle_id = slugify(str(angle.get("id") or angle.get("label") or "view"))
        filename = OUTPUT_FILENAMES.get(angle_id, f"render-custom-{angle_id}.png")
        out_path = (out_dir / filename).resolve()
        bpy.context.scene.camera = cam_obj
        bpy.context.scene.render.filepath = str(out_path)
        print(f"[Cycles] Rendering '{angle.get('label', angle_id)}' -> {out_path}")
        bpy.ops.render.render(write_still=True)

    print(f"[Cycles] Done! Rendered {len(cam_entries)} image(s) into {out_dir}")


if __name__ == "__main__":
    main()
