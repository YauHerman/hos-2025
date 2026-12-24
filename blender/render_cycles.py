"""
Wui Hei Court Block A 4/F Flat 15 — Headless & Interactive Blender Cycles Renderer
---------------------------------------------------------------------------------
Imports a 1:1 scale .glb exported from the web app, auto-upgrades every semantic
`mat_*` material into physically accurate Cycles PBR shaders, adds micro-bevels,
builds a physical Hong Kong ESE Nishita Sky + Window Portals + warm 3000K practical
lights, and renders noise-free path-traced stills with OpenImageDenoise (OIDN) + AgX.

Example usage:
  blender -b --python blender/render_cycles.py -- --plan planC --preset showcase --samples 128
  blender -b --python blender/render_cycles.py -- --plan planC --save-blend blender/exports/flat15-planC.blend --no-render
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import sys
from pathlib import Path
from typing import Any, Iterable, Optional

import bpy
from mathutils import Vector

# ---------------------------------------------------------------------------
# Constants matching src/data/flat15.ts
# ---------------------------------------------------------------------------
DEFAULT_CX_MM = 3350.0
DEFAULT_CY_MM = 2950.0
CLEAR_CEILING_MM = 2550.0

# Verified unobstructed interior showcase angles for Plan C (1:1 match to renders/)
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
    parser.add_argument("--bevel-mm", type=float, default=2.0, help="Micro-bevel width in mm (0 disables)")
    parser.add_argument("--save-blend", default=None, help="Optional path to save .blend file")
    parser.add_argument("--no-render", action="store_true", help="Build scene & save .blend without rendering")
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
# Micro-bevels for crisp realistic highlights on box geometry
# ---------------------------------------------------------------------------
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
}


def apply_micro_bevels(bevel_mm: float) -> int:
    if bevel_mm <= 0:
        return 0
    width_m = bevel_mm / 1000.0
    count = 0
    for obj in bpy.data.objects:
        if obj.type != "MESH" or obj.data is None:
            continue
        mesh = obj.data
        if len(mesh.vertices) == 0 or len(mesh.vertices) > 2000:
            continue
        if "ceiling" in obj.name.lower():
            continue
        mat_keys = {base_mat_key(m.name) for m in mesh.materials if m is not None}
        if mat_keys and mat_keys.issubset(SKIP_BEVEL_MATS):
            continue
        # Only add bevels to thin/sharp interior solid objects (skip giant ground slabs > 12m)
        if max(obj.dimensions.x, obj.dimensions.y, obj.dimensions.z) > 12.0:
            continue

        mod = obj.modifiers.new(name="MicroBevel", type="BEVEL")
        mod.width = width_m
        mod.segments = 2
        mod.limit_method = "ANGLE"
        mod.angle_limit = math.radians(30.0)
        if hasattr(mod, "use_clamp_overlap"):
            mod.use_clamp_overlap = True
        elif hasattr(mod, "clamp_overlap"):
            mod.clamp_overlap = True
        mod.harden_normals = False
        count += 1
    print(f"[Cycles] Applied {bevel_mm:.1f} mm micro-bevels to {count} meshes")
    return count


# ---------------------------------------------------------------------------
# Procedural Cycles PBR Material Upgrades
# ---------------------------------------------------------------------------
def ensure_principled(mat: bpy.types.Material) -> tuple[bpy.types.NodeTree, bpy.types.ShaderNode, bpy.types.ShaderNode]:
    if mat.node_tree is None:
        mat.use_nodes = True
    nt = mat.node_tree
    out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
    if out is None:
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        out.location = (400, 0)
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        bsdf.location = (80, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return nt, bsdf, out


def add_procedural_bump(
    nt: bpy.types.NodeTree,
    bsdf: bpy.types.ShaderNode,
    scale: float,
    detail: float,
    strength: float,
    stretch: tuple[float, float, float] = (1.0, 1.0, 1.0),
    wave_bands: bool = False,
) -> None:
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-860, -260)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-660, -260)
    mapping.inputs["Scale"].default_value = stretch
    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])

    if wave_bands:
        tex = nt.nodes.new("ShaderNodeTexWave")
        tex.location = (-440, -260)
        tex.wave_type = "BANDS"
        tex.bands_direction = "X"
        tex.inputs["Scale"].default_value = scale
        tex.inputs["Distortion"].default_value = 3.2
        tex.inputs["Detail"].default_value = detail
        height_out = tex.outputs["Fac"]
    else:
        tex = nt.nodes.new("ShaderNodeTexNoise")
        tex.location = (-440, -260)
        tex.inputs["Scale"].default_value = scale
        tex.inputs["Detail"].default_value = detail
        tex.inputs["Roughness"].default_value = 0.62
        height_out = tex.outputs["Fac"]

    nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-180, -260)
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.004
    nt.links.new(height_out, bump.inputs["Height"])
    normal_sock = get_input(bsdf, "Normal")
    if normal_sock is not None:
        nt.links.new(bump.outputs["Normal"], normal_sock)


def add_subtle_color_variation(
    nt: bpy.types.NodeTree,
    bsdf: bpy.types.ShaderNode,
    scale: float = 12.0,
    variation: float = 0.06,
    stretch: tuple[float, float, float] = (1.0, 1.0, 1.0),
) -> None:
    """Multiply gentle procedural variation onto an existing Base Color or Image Texture."""
    base_sock = get_input(bsdf, "Base Color")
    if base_sock is None:
        return

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-860, 180)
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-660, 180)
    mapping.inputs["Scale"].default_value = stretch
    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.location = (-440, 180)
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 6.0
    nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.location = (-240, 180)
    low = max(0.0, 1.0 - variation)
    high = min(1.0, 1.0 + variation * 0.5)
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (low, low, low, 1.0)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (high, high, high, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.location = (-60, 160)
    mix.inputs["Factor"].default_value = 0.85

    if base_sock.is_linked:
        src_sock = base_sock.links[0].from_socket
        nt.links.new(src_sock, mix.inputs[6])
    else:
        mix.inputs[6].default_value = tuple(base_sock.default_value)
    nt.links.new(ramp.outputs["Color"], mix.inputs[7])
    nt.links.new(mix.outputs[2], base_sock)


def build_arch_glass(
    mat: bpy.types.Material,
    tint: tuple[float, float, float, float],
    roughness: float,
    fluted: bool = False,
    opacity_reflect: float = 0.22,
) -> None:
    """
    Architectural thin glass: passes shadow rays straight through so Nishita sun
    streams cleanly into HK interiors with zero fireflies or dark glass shadows.
    """
    if mat.node_tree is None:
        mat.use_nodes = True
    nt = mat.node_tree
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
    glossy.inputs["Color"].default_value = (0.96, 0.98, 1.0, 1.0)
    glossy.inputs["Roughness"].default_value = roughness

    if fluted:
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        tex_coord.location = (-860, -200)
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.location = (-660, -200)
        wave.wave_type = "BANDS"
        wave.bands_direction = "X"
        wave.inputs["Scale"].default_value = 38.0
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


def build_curtain_shader(mat: bpy.types.Material, base_color: tuple[float, float, float, float]) -> None:
    nt, bsdf, out = ensure_principled(mat)
    set_input(bsdf, "Base Color", base_color)
    set_input(bsdf, "Roughness", 0.90)
    set_input(bsdf, ["Sheen Weight", "Sheen"], 0.65)
    set_input(bsdf, "Sheen Roughness", 0.55)
    add_procedural_bump(nt, bsdf, scale=180.0, detail=4.0, strength=0.08, stretch=(1.0, 2.2, 1.0))

    translucent = nt.nodes.new("ShaderNodeBsdfTranslucent")
    translucent.location = (80, -240)
    translucent.inputs["Color"].default_value = (
        min(1.0, base_color[0] * 1.02),
        min(1.0, base_color[1] * 1.01),
        min(1.0, base_color[2] * 0.98),
        1.0,
    )
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.location = (260, 0)
    mix.inputs["Fac"].default_value = 0.24
    nt.links.new(bsdf.outputs["BSDF"], mix.inputs[1])
    nt.links.new(translucent.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])


def upgrade_materials() -> None:
    upgraded = 0
    for mat in bpy.data.materials:
        key = base_mat_key(mat.name)

        # 1. Architectural Thin Glass
        if key == "mat_clear_glass":
            build_arch_glass(mat, (0.97, 0.99, 1.0, 1.0), roughness=0.02, opacity_reflect=0.18)
        elif key == "mat_frosted_glass":
            build_arch_glass(mat, (0.90, 0.91, 0.90, 1.0), roughness=0.38, opacity_reflect=0.25)
        elif key == "mat_smoked_glass":
            build_arch_glass(mat, (0.45, 0.42, 0.40, 1.0), roughness=0.05, opacity_reflect=0.35)
        elif key == "mat_fluted_dark_glass":
            build_arch_glass(mat, (0.42, 0.39, 0.37, 1.0), roughness=0.08, fluted=True, opacity_reflect=0.38)
        elif key == "mat_fluted_bronze_glass":
            build_arch_glass(mat, (0.72, 0.58, 0.46, 1.0), roughness=0.07, fluted=True, opacity_reflect=0.32)

        # 2. Translucent linen curtains
        elif key == "mat_curtain_linen":
            build_curtain_shader(mat, (0.86, 0.82, 0.75, 1.0))
        elif key == "mat_curtain_pleat":
            build_curtain_shader(mat, (0.78, 0.73, 0.65, 1.0))

        # 3. Woods (oak flooring, fluted slats, walnut, espresso)
        elif key == "mat_oak_floor":
            nt, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Roughness", 0.40)
            set_input(bsdf, ["Coat Weight", "Clearcoat"], 0.14)
            set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.36)
            add_procedural_bump(nt, bsdf, scale=28.0, detail=6.0, strength=0.045, stretch=(1.0, 9.0, 1.0))
        elif key.startswith("mat_honey_oak") or key in {"mat_baseboard"}:
            nt, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Roughness", 0.46)
            set_input(bsdf, ["Coat Weight", "Clearcoat"], 0.10)
            set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.40)
            add_subtle_color_variation(nt, bsdf, scale=14.0, variation=0.14, stretch=(1.5, 1.5, 12.0))
            add_procedural_bump(nt, bsdf, scale=32.0, detail=6.0, strength=0.055, stretch=(1.5, 1.5, 12.0))
        elif key in {"mat_walnut_wood", "mat_espresso_wood"}:
            nt, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Roughness", 0.42 if key == "mat_walnut_wood" else 0.36)
            set_input(bsdf, ["Coat Weight", "Clearcoat"], 0.15)
            set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.34)
            add_subtle_color_variation(nt, bsdf, scale=12.0, variation=0.16, stretch=(1.5, 1.5, 10.0))
            add_procedural_bump(nt, bsdf, scale=36.0, detail=6.0, strength=0.06, stretch=(1.5, 1.5, 10.0))

        # 4. Matte Plaster Walls & Ceiling
        elif key in {"mat_wall_plaster", "mat_ceiling_plaster", "mat_wall_bare"}:
            nt, bsdf, _ = ensure_principled(mat)
            if key == "mat_wall_plaster":
                # Disconnect embedded repeating canvas plaster texture (avoids faint diagonal dot pattern)
                base_sock = get_input(bsdf, "Base Color")
                if base_sock is not None:
                    for link in list(base_sock.links):
                        nt.links.remove(link)
                    base_sock.default_value = (0.89, 0.86, 0.80, 1.0)
            set_input(bsdf, "Roughness", 0.88 if key != "mat_ceiling_plaster" else 0.92)
            set_input(bsdf, ["Specular IOR Level", "Specular"], 0.22)
            add_procedural_bump(nt, bsdf, scale=65.0, detail=5.0, strength=0.025)

        # 5. Matte Cabinetry Panels & Doors
        elif key in {"mat_matte_white", "mat_cream_panel", "mat_greige_panel", "mat_door_white"}:
            nt, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Roughness", 0.46)
            set_input(bsdf, ["Coat Weight", "Clearcoat"], 0.08)
            set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.38)
            add_procedural_bump(nt, bsdf, scale=80.0, detail=3.0, strength=0.01)

        # 6. Woven Fabrics & Bedding
        elif key in {
            "mat_taupe_fabric",
            "mat_blush_fabric",
            "mat_headboard_taupe",
            "mat_soundbar_cloth",
            "mat_linen_bedding",
            "mat_linen_accent",
            "mat_blush_bedding",
        }:
            nt, bsdf, _ = ensure_principled(mat)
            is_bedding = "bedding" in key
            set_input(bsdf, "Roughness", 0.88)
            set_input(bsdf, ["Sheen Weight", "Sheen"], 0.72 if is_bedding else 0.55)
            set_input(bsdf, "Sheen Roughness", 0.50)
            if is_bedding:
                add_procedural_bump(nt, bsdf, scale=9.0, detail=4.0, strength=0.14)
            else:
                add_procedural_bump(nt, bsdf, scale=220.0, detail=5.0, strength=0.07)

        # 7. Tiles, Quartz & Porcelain
        elif key in {"mat_kit_wall_marble", "mat_countertop_quartz", "mat_stone_white", "mat_porcelain"}:
            nt, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Roughness", 0.16 if key == "mat_porcelain" else 0.22)
            set_input(bsdf, ["Coat Weight", "Clearcoat"], 0.35)
            set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.12)
        elif key in {"mat_bath_tile", "mat_kit_tile"}:
            nt, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Roughness", 0.44)
            add_procedural_bump(nt, bsdf, scale=42.0, detail=4.0, strength=0.025)

        # 8. Metals, Appliances, Bike & OLED
        elif key == "mat_chrome":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Metallic", 1.0)
            set_input(bsdf, "Roughness", 0.14)
        elif key in {"mat_brushed_metal", "mat_aluminum_frame"}:
            nt, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Metallic", 0.88)
            set_input(bsdf, "Roughness", 0.28)
            add_procedural_bump(nt, bsdf, scale=120.0, detail=4.0, strength=0.02, stretch=(1.0, 20.0, 1.0))
        elif key in {"mat_matte_black", "mat_dark_metal", "mat_entrance_door"}:
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Metallic", 0.45 if "door" not in key else 0.08)
            set_input(bsdf, "Roughness", 0.36 if "door" not in key else 0.52)
        elif key == "mat_oled_screen":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Base Color", (0.012, 0.015, 0.02, 1.0))
            set_input(bsdf, "Metallic", 0.12)
            set_input(bsdf, "Roughness", 0.03)
            set_input(bsdf, ["Coat Weight", "Clearcoat"], 1.0)
            set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.02)
        elif key in {"mat_dogma_gloss", "mat_piano_black"}:
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Roughness", 0.10)
            set_input(bsdf, ["Coat Weight", "Clearcoat"], 0.9)
            set_input(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.05)
        elif key == "mat_dogma_matte":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Roughness", 0.52)
            set_input(bsdf, "Metallic", 0.22)

        # 9. Emissive Practical LEDs & Glowing Pendants
        elif key == "mat_warm_led":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (1.0, 0.72, 0.38, 1.0))
            set_input(bsdf, "Emission Strength", 12.0)
        elif key in {"mat_cool_led", "mat_track_led"}:
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (1.0, 0.86, 0.66, 1.0))
            set_input(bsdf, "Emission Strength", 9.0)
        elif key == "mat_pendant_amber":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, "Base Color", (0.90, 0.56, 0.20, 1.0))
            set_input(bsdf, "Roughness", 0.20)
            set_input(bsdf, ["Emission Color", "Emission"], (1.0, 0.58, 0.16, 1.0))
            set_input(bsdf, "Emission Strength", 2.2)
        elif key == "mat_downlight_warm":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (1.0, 0.84, 0.64, 1.0))
            set_input(bsdf, "Emission Strength", 7.0)
        elif key == "mat_downlight_neutral":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (1.0, 0.95, 0.88, 1.0))
            set_input(bsdf, "Emission Strength", 8.0)
        elif key == "mat_rgb_cyan":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (0.22, 0.74, 0.97, 1.0))
            set_input(bsdf, "Emission Strength", 5.0)
        elif key == "mat_rgb_magenta":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (0.76, 0.52, 0.98, 1.0))
            set_input(bsdf, "Emission Strength", 4.5)
        elif key == "mat_laptop_screen":
            _, bsdf, _ = ensure_principled(mat)
            set_input(bsdf, ["Emission Color", "Emission"], (0.35, 0.72, 0.96, 1.0))
            set_input(bsdf, "Emission Strength", 2.8)
        else:
            continue

        upgraded += 1

    print(f"[Cycles] Upgraded {upgraded} semantic materials to Cycles PBR")


# ---------------------------------------------------------------------------
# Physical Hong Kong ESE Sky, Window Portals & Practical Lights
# ---------------------------------------------------------------------------
def add_world_nishita_sky(time_of_day: float) -> None:
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Flat15World")
    scene.world = world
    if world.node_tree is None:
        world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    out.location = (420, 0)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.location = (180, 0)

    if 6.0 <= time_of_day <= 18.5:
        t = (time_of_day - 6.0) / 12.5
        elev_deg = 8.0 + 48.0 * math.sin(t * math.pi)
        # Morning (t ~ 0.28 at 9:30am): sun streams in from ESE (+X in Blender)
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
        sky.sun_intensity = 1.0
        sky.sun_elevation = math.radians(elev_deg)
        sky.sun_rotation = math.radians(azim_deg)
        if hasattr(sky, "altitude"):
            sky.altitude = 18.0  # ~4/F Hong Kong
        if hasattr(sky, "air_density"):
            sky.air_density = 1.15
        if hasattr(sky, "aerosol_density"):
            sky.aerosol_density = 1.35
        elif hasattr(sky, "dust_density"):
            sky.dust_density = 1.35
        if hasattr(sky, "ozone_density"):
            sky.ozone_density = 1.2

        bg.inputs["Strength"].default_value = 0.35
        nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    else:
        bg.inputs["Color"].default_value = (0.015, 0.025, 0.055, 1.0)
        bg.inputs["Strength"].default_value = 0.25

    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def add_portal_light(
    name: str,
    center_mm: tuple[float, float, float],
    direction: Vector,
    size_x_m: float,
    size_y_m: float,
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
    neutral_4000k = (1.0, 0.94, 0.85)

    # Window Portals (accelerate sky sampling inside tight HK rooms)
    add_portal_light("Portal_East_BR3", (6640, 1520, 1560), Vector((-1, 0, 0)), 2.2, 2.0)
    add_portal_light("Portal_East_BR2", (6640, 3720, 1560), Vector((-1, 0, 0)), 1.9, 2.0)
    add_portal_light("Portal_South_BR1", (4615, 5140, 1650), Vector((0, 1, 0)), 0.5, 1.1)
    add_portal_light("Portal_South_Bath", (2780, 5140, 1650), Vector((0, 1, 0)), 0.7, 1.0)
    add_portal_light("Portal_South_Kit", (1050, 6280, 1650), Vector((0, 1, 0)), 0.9, 1.1)

    # Practical warm 3000K interior ceiling lights
    add_practical_area("Light_Living_Track", (3350, 1742, 2500), 22.0 * boost, warm_3000k, 1.6, 0.14)
    add_practical_area("Light_Foyer_Spot", (1400, 2800, 2470), 12.0 * boost, warm_3000k, 0.25, 0.25)

    # Dining amber pendants
    if plan_id == "planB":
        for i, px in enumerate([1090, 1310, 1530]):
            add_practical_point(f"Light_Pendant_{i+1}", (px, 1725, 1830), 6.0 * boost, (1.0, 0.72, 0.36))
    else:
        pend_x = 1665 if plan_id == "planC" else 1525
        for i, py in enumerate([555, 855, 1155]):
            add_practical_point(f"Light_Pendant_{i+1}", (pend_x, py, 1830), 6.0 * boost, (1.0, 0.72, 0.36))

    # Bedrooms, Kitchen, Bathroom ceiling lamps
    add_practical_area("Light_BR3", (5520, 1200, 2495), 14.0 * boost, warm_3000k, 0.4, 0.4)
    add_practical_area("Light_BR2", (5800, 3200, 2495), 12.0 * boost, warm_3000k, 0.35, 0.35)
    add_practical_area("Light_BR1", (4420, 3950, 2495), 12.0 * boost, warm_3000k, 0.35, 0.35)
    add_practical_area("Light_Kitchen", (1060, 5000, 2500), 22.0 * boost, neutral_4000k, 0.5, 0.5)
    add_practical_area("Light_Bathroom", (2720, 3450, 2500), 20.0 * boost, neutral_4000k, 0.5, 0.5)


# ---------------------------------------------------------------------------
# Cycles Engine, GPU Auto-Detection & Color Management
# ---------------------------------------------------------------------------
def configure_cycles(samples: int, width: int, height: int, device_mode: str) -> None:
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

    # Color management: AgX (Blender 4.0+) with Filmic fallback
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
    scene.view_settings.exposure = 0.0

    # Compute device selection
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
    print(f"[Cycles] Device: {selected_device} | {samples} samples | {width}x{height} | AgX={scene.view_settings.view_transform}")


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


def create_or_update_camera(angle: dict[str, Any]) -> bpy.types.Object:
    cam_name = f"Cam_{slugify(angle.get('id') or angle.get('label') or 'view')}"
    cam_data = bpy.data.cameras.new(cam_name)
    cam_data.lens_unit = "FOV"
    cam_data.sensor_fit = "VERTICAL"
    cam_data.angle = math.radians(float(angle.get("fov", 72)))
    cam_data.clip_start = 0.05
    cam_data.clip_end = 100.0

    cam_obj = bpy.data.objects.new(cam_name, cam_data)
    pos_b = plan_mm_to_blender(*angle["posMm"])
    look_b = plan_mm_to_blender(*angle["lookMm"])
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

    clear_scene()
    import_glb(glb_path)
    apply_micro_bevels(args.bevel_mm)
    upgrade_materials()

    angles, json_time = load_cameras(args.plan, args.preset, cameras_path)
    time_of_day = args.time if args.time is not None else json_time
    setup_lighting(args.plan, time_of_day)
    configure_cycles(args.samples, width, height, args.device)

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
        cam_entries.append((angle, create_or_update_camera(angle)))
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
