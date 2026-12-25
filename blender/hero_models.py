"""
Hero Model Auto-Swapper for Wui Hei Court Block A 4/F Flat 15 (Blender Cycles)
------------------------------------------------------------------------------
For each tagged `Hero_*` group exported from Three.js:
  1. If an external `.glb` / `.gltf` / `.blend` override exists in
     `blender/assets/models/` (configured via `blender/assets/manifest.json`),
     imports it and snaps/scales it cleanly inside the exact locked world bbox.
  2. Otherwise swaps in a built-in high-poly sculpted procedural hero model
     locked 1:1 to the placeholder's exact architectural bounding box:
       - `Hero_Sofa_Tornsborg`    (crowned cushions, welt piping, throw pillows, draped blanket)
       - `Hero_Bedding_BR3/BR2`   (flush tailored mattress, folded-cuff duvet, flanged Oxford pillows)
       - `Hero_Curtain_*`         (continuous 72×20 S-wave sinusoidal draped linen sheets)
       - `Hero_GamingChair_BR1`   (curved 5-star casters, sculpted bucket seat, bolsters, harness slots, pillows)
       - `Hero_RoadBike_DogmaF12` (Bezier aero frame, Onda S-fork/seatstays, rim brakes, 64-seg rims, Talon cockpit)
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any, Callable, Optional

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

DEFAULT_CX_MM = 3350.0
DEFAULT_CY_MM = 2950.0


def p2b(x_mm: float, y_mm: float, z_mm: float) -> Vector:
    return Vector(((x_mm - DEFAULT_CX_MM) / 1000.0, -(y_mm - DEFAULT_CY_MM) / 1000.0, z_mm / 1000.0))


def set_smooth(mesh: bpy.types.Mesh) -> None:
    if len(mesh.polygons) > 0:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
        mesh.update()


def set_clamp_bevel(mod: bpy.types.Modifier) -> None:
    if hasattr(mod, "use_clamp_overlap"):
        mod.use_clamp_overlap = True
    elif hasattr(mod, "clamp_overlap"):
        mod.clamp_overlap = True


def collect_mesh_descendants(root_obj: bpy.types.Object) -> list[bpy.types.Object]:
    meshes: list[bpy.types.Object] = []
    stack = list(root_obj.children)
    if root_obj.type == "MESH":
        meshes.append(root_obj)
    while stack:
        node = stack.pop()
        if node.type == "MESH":
            meshes.append(node)
        stack.extend(node.children)
    return meshes


def combined_world_bbox(objs: list[bpy.types.Object]) -> Optional[tuple[Vector, Vector, Vector, Vector]]:
    if not objs:
        return None
    xs: list[float] = []
    ys: list[float] = []
    zs: list[float] = []
    for o in objs:
        for corner in o.bound_box:
            p = o.matrix_world @ Vector(corner)
            xs.append(p.x)
            ys.append(p.y)
            zs.append(p.z)
    if not xs:
        return None
    min_v = Vector((min(xs), min(ys), min(zs)))
    max_v = Vector((max(xs), max(ys), max(zs)))
    return min_v, max_v, (min_v + max_v) * 0.5, max_v - min_v


def link_to_collection(obj: bpy.types.Object, coll: bpy.types.Collection) -> None:
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    coll.objects.link(obj)


def find_material(prefix: str, fallback_color: tuple[float, float, float, float] = (0.7, 0.7, 0.7, 1.0)) -> bpy.types.Material:
    p_low = prefix.lower()
    for m in bpy.data.materials:
        name_clean = m.name.lower().split(".")[0]
        if name_clean == p_low:
            return m
    for m in bpy.data.materials:
        if m.name.lower().startswith(p_low):
            return m
    mat = bpy.data.materials.new(prefix)
    if getattr(mat, "node_tree", None) is None:
        mat.use_nodes = True
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is not None and bsdf.inputs.get("Base Color") is not None:
        bsdf.inputs["Base Color"].default_value = fallback_color
    return mat


def make_displace_tex(name: str, scale: float = 0.22, depth: int = 3) -> bpy.types.Texture:
    tex = bpy.data.textures.get(name)
    if tex is None:
        tex = bpy.data.textures.new(name=name, type="CLOUDS")
        tex.noise_scale = scale
        tex.noise_depth = depth
        tex.noise_type = "SOFT_NOISE"
    return tex


def make_box(
    name: str,
    center: Vector,
    size: Vector,
    mat: bpy.types.Material,
    coll: bpy.types.Collection,
    bevel_w: float = 0.008,
    bevel_segs: int = 3,
    rot: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = center
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    if bevel_w > 0:
        bev = obj.modifiers.new("Bevel", type="BEVEL")
        bev.width = min(bevel_w, min(size.x, size.y, size.z) * 0.42)
        bev.segments = bevel_segs
        set_clamp_bevel(bev)
    set_smooth(mesh)
    coll.objects.link(obj)
    return obj


def make_curve_tube(
    name: str,
    points: list[Vector],
    radius: float,
    mat: bpy.types.Material,
    coll: bpy.types.Collection,
    scale_x: float = 1.0,
    scale_y: float = 1.0,
    res_u: int = 18,
    bevel_res: int = 8,
) -> bpy.types.Object:
    cdata = bpy.data.curves.new(name=name, type="CURVE")
    cdata.dimensions = "3D"
    cdata.resolution_u = res_u
    cdata.bevel_depth = radius
    cdata.bevel_resolution = bevel_res
    cdata.fill_mode = "FULL"
    cdata.use_fill_caps = True

    spline = cdata.splines.new("POLY" if len(points) <= 2 else "NURBS")
    spline.points.add(len(points) - 1)
    for i, pt in enumerate(points):
        spline.points[i].co = (pt.x, pt.y, pt.z, 1.0)
    if len(points) > 2:
        spline.use_endpoint_u = True
        spline.order_u = min(4, len(points))

    obj = bpy.data.objects.new(name, cdata)
    obj.scale = (scale_x, scale_y, 1.0)
    obj.data.materials.append(mat)
    coll.objects.link(obj)
    return obj


def make_straight_tube(
    name: str,
    p1: Vector,
    p2: Vector,
    radius: float,
    mat: bpy.types.Material,
    coll: bpy.types.Collection,
    verts: int = 20,
) -> bpy.types.Object:
    vec = p2 - p1
    length = vec.length
    if length < 1e-5:
        length = 1e-4
        vec = Vector((0, 0, length))
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=verts, radius1=radius, radius2=radius, depth=length)
    bm.to_mesh(mesh)
    bm.free()
    set_smooth(mesh)
    obj = bpy.data.objects.new(name, mesh)
    obj.location = (p1 + p2) * 0.5
    obj.rotation_euler = vec.normalized().to_track_quat("Z", "Y").to_euler()
    obj.data.materials.append(mat)
    coll.objects.link(obj)
    return obj


def make_torus(
    name: str,
    center: Vector,
    major_r: float,
    minor_r: float,
    mat: bpy.types.Material,
    coll: bpy.types.Collection,
    major_segs: int = 64,
    minor_segs: int = 16,
    rot: tuple[float, float, float] = (0.0, math.pi * 0.5, 0.0),
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_torus_add(
        major_segments=major_segs,
        minor_segments=minor_segs,
        major_radius=major_r,
        minor_radius=minor_r,
        location=center,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    set_smooth(obj.data)
    obj.data.materials.append(mat)
    link_to_collection(obj, coll)
    return obj


def make_crowned_cushion(
    name: str,
    center: Vector,
    size: Vector,
    mat: bpy.types.Material,
    coll: bpy.types.Collection,
    crown_axis: str = "Z",
    crown_amp: float = 0.018,
    add_piping: bool = True,
    piping_mat: Optional[bpy.types.Material] = None,
    wrinkle_strength: float = 0.0035,
    rot: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=5, use_grid_fill=True)
    for v in bm.verts:
        nx = v.co.x / (size.x * 0.5 + 1e-5)
        ny = v.co.y / (size.y * 0.5 + 1e-5)
        nz = v.co.z / (size.z * 0.5 + 1e-5)
        if crown_axis == "Z":
            dome = max(0.0, (1.0 - nx * nx) * (1.0 - ny * ny))
            v.co.z += (1.0 if nz >= 0 else -0.35) * crown_amp * dome
        else:
            dome = max(0.0, (1.0 - nx * nx) * (1.0 - nz * nz))
            v.co.y += (-1.0 if ny <= 0 else 0.4) * crown_amp * dome
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    set_smooth(mesh)

    obj = bpy.data.objects.new(name, mesh)
    obj.location = center
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)

    sub = obj.modifiers.new("Subsurf", type="SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    if wrinkle_strength > 0:
        disp = obj.modifiers.new("SoftWrinkle", type="DISPLACE")
        disp.texture = make_displace_tex("HeroFabricWrinkle", scale=0.20, depth=3)
        disp.strength = wrinkle_strength
        disp.mid_level = 0.5
    coll.objects.link(obj)

    if add_piping:
        pm = piping_mat or mat
        hx, hy, hz = size.x * 0.495, size.y * 0.495, size.z * 0.46
        if crown_axis == "Z":
            ring_pts = [
                Vector((-hx, -hy, hz)),
                Vector((hx, -hy, hz)),
                Vector((hx, hy, hz)),
                Vector((-hx, hy, hz)),
                Vector((-hx, -hy, hz)),
            ]
        else:
            ring_pts = [
                Vector((-hx, -hy, -hz)),
                Vector((hx, -hy, -hz)),
                Vector((hx, -hy, hz)),
                Vector((-hx, -hy, hz)),
                Vector((-hx, -hy, -hz)),
            ]
        pipe_obj = make_curve_tube(f"{name}_Piping", ring_pts, 0.0045, pm, coll, res_u=6, bevel_res=5)
        pipe_obj.parent = obj
    return obj


def make_flanged_pillow(
    name: str,
    center: Vector,
    dims: tuple[float, float, float],
    mat: bpy.types.Material,
    coll: bpy.types.Collection,
    rot: tuple[float, float, float] = (0.0, 0.0, 0.0),
    flange: bool = True,
) -> bpy.types.Object:
    sx, sy, sz = dims
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=6, use_grid_fill=True)
    for v in bm.verts:
        nx = v.co.x / (sx * 0.5 + 1e-5)
        nz = v.co.z / (sz * 0.5 + 1e-5)
        r2 = min(1.0, 0.55 * (nx * nx + nz * nz))
        puff = max(0.0, 1.0 - r2)
        if flange:
            edge_pinch = 1.0 if max(abs(nx), abs(nz)) > 0.86 else 0.0
            v.co.y *= (0.14 if edge_pinch else 0.25) + 1.05 * (puff ** 0.7)
        else:
            v.co.y *= 0.28 + 1.02 * (puff ** 0.65)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    set_smooth(mesh)

    obj = bpy.data.objects.new(name, mesh)
    obj.location = center
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    sub = obj.modifiers.new("Subsurf", type="SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    disp = obj.modifiers.new("Crease", type="DISPLACE")
    disp.texture = make_displace_tex("HeroPillowCrease", scale=0.14, depth=3)
    disp.strength = 0.0055
    disp.mid_level = 0.5
    coll.objects.link(obj)
    return obj


# ---------------------------------------------------------------------------
# 1. External .glb / .blend Auto-Swapper
# ---------------------------------------------------------------------------
def swap_with_external_model(
    group_name: str,
    target_bbox: tuple[Vector, Vector, Vector, Vector],
    spec: dict[str, Any],
    models_dir: Path,
    coll: bpy.types.Collection,
) -> bool:
    rel_model = spec.get("model")
    if not rel_model:
        return False
    model_path = models_dir / str(rel_model)
    if not model_path.exists():
        return False

    ext = model_path.suffix.lower()
    before_objs = set(bpy.data.objects)
    try:
        if ext in {".glb", ".gltf"}:
            bpy.ops.import_scene.gltf(filepath=str(model_path))
        elif ext == ".obj":
            bpy.ops.wm.obj_import(filepath=str(model_path))
        elif ext == ".fbx":
            bpy.ops.import_scene.fbx(filepath=str(model_path))
        elif ext == ".blend":
            with bpy.data.libraries.load(str(model_path), link=False) as (data_from, data_to):
                data_to.objects = list(data_from.objects)
            for o in data_to.objects:
                if o is not None:
                    coll.objects.link(o)
        else:
            return False
    except Exception as err:
        print(f"[Hero] Warning: failed to import {model_path}: {err}")
        return False

    imported = [o for o in bpy.data.objects if o not in before_objs]
    imported_meshes = [o for o in imported if o.type == "MESH"]
    imp_bbox = combined_world_bbox(imported_meshes)
    if imp_bbox is None:
        return False

    parent = bpy.data.objects.new(f"Ext_{group_name}", None)
    coll.objects.link(parent)
    for o in imported:
        if o.parent is None or o.parent not in imported:
            o.parent = parent
        link_to_collection(o, coll)

    rot_z = math.radians(float(spec.get("rotate_z_deg", 0.0)))
    parent.rotation_euler = Euler((0.0, 0.0, rot_z), "XYZ")
    bpy.context.view_layer.update()

    imp_min, imp_max, imp_center, imp_size = combined_world_bbox(imported_meshes)
    tgt_min, tgt_max, tgt_center, tgt_size = target_bbox

    fit_mode = str(spec.get("fit_mode", "contain_bottom"))
    sx = tgt_size.x / max(imp_size.x, 1e-4)
    sy = tgt_size.y / max(imp_size.y, 1e-4)
    sz = tgt_size.z / max(imp_size.z, 1e-4)
    if fit_mode == "exact":
        parent.scale = (sx, sy, sz)
    else:
        u = min(sx, sy, sz)
        parent.scale = (u, u, u)
    bpy.context.view_layer.update()

    new_min, new_max, new_center, _ = combined_world_bbox(imported_meshes)
    dx = tgt_center.x - new_center.x
    dy = tgt_center.y - new_center.y
    dz = (tgt_min.z - new_min.z) if fit_mode == "contain_bottom" else (tgt_center.z - new_center.z)
    parent.location += Vector((dx, dy, dz))
    bpy.context.view_layer.update()

    print(f"[Hero] Swapped '{group_name}' with external model: {model_path.name} ({fit_mode})")
    return True


# ---------------------------------------------------------------------------
# 2. Built-In High-Poly Sculpted Hero Models
# ---------------------------------------------------------------------------
def build_highpoly_sofa(bbox: tuple[Vector, Vector, Vector, Vector], coll: bpy.types.Collection) -> None:
    """High-poly IKEA TÖRNSBORG sofa-bed (faces South -Y; backrest at max_v.y)."""
    min_v, max_v, center_v, size = bbox
    oak_mat = find_material("mat_honey_oak_frame", (0.72, 0.54, 0.35, 1.0))
    fab_mat = find_material("mat_taupe_fabric", (0.74, 0.68, 0.60, 1.0))

    arm_w = 0.068
    inner_w = size.x - arm_w * 2.0
    seat_half_w = (inner_w - 0.008) * 0.5
    front_y = min_v.y
    back_y = max_v.y
    floor_z = min_v.z
    arm_z = floor_z + 0.59

    # Chamfered oak armrests, legs, and trundle rails
    for side in (-1, 1):
        ax = center_v.x + side * (size.x * 0.5 - arm_w * 0.5)
        make_box(f"Sofa_LegRear_{side}", Vector((ax, back_y - 0.036, floor_z + 0.28)), Vector((0.062, 0.062, 0.56)), oak_mat, coll, 0.009)
        make_box(f"Sofa_LegFront_{side}", Vector((ax, front_y + 0.036, floor_z + 0.28)), Vector((0.062, 0.062, 0.56)), oak_mat, coll, 0.009)
        make_box(f"Sofa_ArmRail_{side}", Vector((ax, center_v.y, arm_z - 0.022)), Vector((0.072, size.y, 0.044)), oak_mat, coll, 0.012, 4)
        make_box(f"Sofa_SideRail_{side}", Vector((ax, center_v.y, floor_z + 0.20)), Vector((0.048, size.y - 0.08, 0.145)), oak_mat, coll, 0.008)

    make_box("Sofa_FrontFascia", Vector((center_v.x, front_y + 0.024, floor_z + 0.158)), Vector((inner_w + 0.004, 0.042, 0.225)), oak_mat, coll, 0.007)
    make_box("Sofa_RearRail", Vector((center_v.x, back_y - 0.028, floor_z + 0.24)), Vector((inner_w, 0.048, 0.26)), oak_mat, coll, 0.006)
    make_box("Sofa_SubDeck", Vector((center_v.x, center_v.y, floor_z + 0.26)), Vector((inner_w, size.y - 0.10, 0.045)), oak_mat, coll, 0.004)

    # 2 crowned seat cushions with perimeter welt piping
    seat_d = size.y - 0.165
    seat_y = front_y + 0.045 + seat_d * 0.5
    seat_z_top = floor_z + 0.398
    for i, side in enumerate((-1, 1)):
        cx = center_v.x + side * (seat_half_w * 0.5 + 0.003)
        make_crowned_cushion(
            f"Sofa_Seat_{i+1}",
            Vector((cx, seat_y, floor_z + 0.335)),
            Vector((seat_half_w, seat_d, 0.125)),
            fab_mat,
            coll,
            crown_axis="Z",
            crown_amp=0.018,
            add_piping=True,
            wrinkle_strength=0.0032,
        )

    # 2 plush angled backrest cushions leaning softly against north rail
    back_h = max(0.42, max_v.z - (floor_z + 0.38))
    for i, side in enumerate((-1, 1)):
        cx = center_v.x + side * (seat_half_w * 0.5 + 0.003)
        make_crowned_cushion(
            f"Sofa_Back_{i+1}",
            Vector((cx, back_y - 0.105, floor_z + 0.39 + back_h * 0.48)),
            Vector((seat_half_w, 0.135, back_h)),
            fab_mat,
            coll,
            crown_axis="Y",
            crown_amp=0.022,
            add_piping=True,
            wrinkle_strength=0.0035,
            rot=(-0.10, 0.0, 0.0),
        )

    # 2 accent throw pillows nestled cleanly ON the seat cushions leaning BACK onto the backrest
    pillow_specs = [
        ("Sofa_Throw_Oatmeal", -inner_w * 0.34, (0.85, 0.80, 0.72, 1.0), (0.36, 0.115, 0.36), (-0.28, 0.08, -0.22)),
        ("Sofa_Throw_Terracotta", inner_w * 0.34, (0.71, 0.44, 0.31, 1.0), (0.34, 0.11, 0.34), (-0.26, -0.09, 0.24)),
    ]
    for pname, dx, rgba, dims, rot in pillow_specs:
        pmat = bpy.data.materials.new(f"mat_{pname.lower()}")
        if getattr(pmat, "node_tree", None) is None:
            pmat.use_nodes = True
        bsdf = next((n for n in pmat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf is not None:
            bsdf.inputs["Base Color"].default_value = rgba
            bsdf.inputs["Roughness"].default_value = 0.89
            if bsdf.inputs.get("Sheen Weight") is not None:
                bsdf.inputs["Sheen Weight"].default_value = 0.78
        make_flanged_pillow(
            pname,
            Vector((center_v.x + dx, back_y - 0.23, seat_z_top + dims[2] * 0.43)),
            dims,
            pmat,
            coll,
            rot=rot,
            flange=False,
        )

    # Draped knit throw blanket folded naturally over the left oak armrest
    blanket_mat = bpy.data.materials.new("mat_sofa_throw_blanket")
    if getattr(blanket_mat, "node_tree", None) is None:
        blanket_mat.use_nodes = True
    b_bsdf = next((n for n in blanket_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if b_bsdf is not None:
        b_bsdf.inputs["Base Color"].default_value = (0.80, 0.74, 0.66, 1.0)
        b_bsdf.inputs["Roughness"].default_value = 0.93
        if b_bsdf.inputs.get("Sheen Weight") is not None:
            b_bsdf.inputs["Sheen Weight"].default_value = 0.85

    bm = bmesh.new()
    segs_y, segs_u = 18, 22
    arm_x = min_v.x + arm_w * 0.5
    b_y0 = front_y + 0.19
    b_y1 = front_y + 0.60
    verts_grid: list[list[bmesh.types.BMVert]] = []
    for iy in range(segs_y + 1):
        ty = iy / segs_y
        y = b_y0 + (b_y1 - b_y0) * ty
        row: list[bmesh.types.BMVert] = []
        for iu in range(segs_u + 1):
            tu = iu / segs_u
            # Profile wraps smoothly up the outside of the arm, across the top, and down the inside
            if tu < 0.38:
                s = tu / 0.38
                x = arm_x - 0.050 - math.sin(s * math.pi) * 0.012
                z = (arm_z - 0.29) + s * 0.29
            elif tu < 0.66:
                s = (tu - 0.38) / 0.28
                x = arm_x - 0.044 + s * 0.088
                z = arm_z + 0.008 + math.sin(s * math.pi) * 0.010
            else:
                s = (tu - 0.66) / 0.34
                x = arm_x + 0.048 + math.sin(s * math.pi) * 0.014
                z = (arm_z + 0.002) - s * 0.21
            fold = math.sin(ty * math.pi * 5.0 + tu * 2.0) * 0.006
            row.append(bm.verts.new((x + fold, y, z)))
        verts_grid.append(row)
    for iy in range(segs_y):
        for iu in range(segs_u):
            bm.faces.new((verts_grid[iy][iu], verts_grid[iy + 1][iu], verts_grid[iy + 1][iu + 1], verts_grid[iy][iu + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh_data = bpy.data.meshes.new("Sofa_DrapedBlanket")
    bm.to_mesh(bmesh_data)
    bm.free()
    set_smooth(bmesh_data)
    blanket = bpy.data.objects.new("Sofa_DrapedBlanket", bmesh_data)
    blanket.data.materials.append(blanket_mat)
    sol = blanket.modifiers.new("Thickness", type="SOLIDIFY")
    sol.thickness = 0.008
    sub = blanket.modifiers.new("Subsurf", type="SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    coll.objects.link(blanket)


def build_highpoly_bedding(
    group_name: str, bbox: tuple[Vector, Vector, Vector, Vector], coll: bpy.types.Collection
) -> None:
    """High-poly flush mattress + folded-cuff linen duvet + plump flanged Oxford pillows."""
    min_v, max_v, center_v, size = bbox
    is_br3 = "BR3" in group_name
    matt_mat = find_material("mat_linen_bedding" if is_br3 else "mat_blush_bedding", (0.93, 0.90, 0.85, 1.0))
    duvet_mat = find_material("mat_linen_accent" if is_br3 else "mat_linen_bedding", (0.88, 0.84, 0.78, 1.0))
    pillow_mat = find_material("mat_linen_bedding" if is_br3 else "mat_stone_white", (0.96, 0.95, 0.93, 1.0))

    matt_h = 0.19 if is_br3 else 0.16
    matt_z0 = min_v.z
    matt_z_top = matt_z0 + matt_h

    # 1. Full-width, 100% FLUSH tailored mattress (zero gap against east window wall or headboard!)
    matt_center = Vector((center_v.x, center_v.y, matt_z0 + matt_h * 0.5))
    matt_size = Vector((size.x, size.y, matt_h))
    make_box(f"{group_name}_Mattress", matt_center, matt_size, matt_mat, coll, bevel_w=0.022, bevel_segs=4)

    # 2. High-res draped linen duvet with turned-down top cuff
    duvet_y_top = max_v.y - (0.48 if is_br3 else 0.44)
    duvet_y_bot = min_v.y + 0.008
    duvet_len = max(0.4, duvet_y_top - duvet_y_bot)
    nx, ny = 28, 36
    bm = bmesh.new()
    grid: list[list[bmesh.types.BMVert]] = []
    for iy in range(ny + 1):
        ty = iy / ny
        y = duvet_y_bot + duvet_len * ty
        row: list[bmesh.types.BMVert] = []
        for ix in range(nx + 1):
            tx = ix / nx
            x = (min_v.x + 0.006) + (size.x - 0.012) * tx
            edge_x = min(tx, 1.0 - tx)
            edge_y = min(ty, 1.0 - ty)
            drape = 0.0
            if edge_x < 0.07:
                drape -= (0.07 - edge_x) / 0.07 * (0.055 if tx < 0.5 else 0.020)
            if edge_y < 0.05 and ty < 0.5:
                drape -= (0.05 - edge_y) / 0.05 * 0.04
            puff = 0.036 + math.sin(tx * math.pi) * 0.022 * math.sin(ty * math.pi * 0.92 + 0.08)
            wrinkle = (
                math.sin(tx * 17.0 + ty * 9.0) * 0.0045
                + math.cos(tx * 9.0 - ty * 23.0) * 0.0038
            )
            row.append(bm.verts.new((x, y, matt_z_top + puff + drape + wrinkle)))
        grid.append(row)
    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((grid[iy][ix], grid[iy][ix + 1], grid[iy + 1][ix + 1], grid[iy + 1][ix]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    duv_mesh = bpy.data.meshes.new(f"{group_name}_Duvet")
    bm.to_mesh(duv_mesh)
    bm.free()
    set_smooth(duv_mesh)
    duv_obj = bpy.data.objects.new(f"{group_name}_Duvet", duv_mesh)
    duv_obj.data.materials.append(duvet_mat)
    sol = duv_obj.modifiers.new("DuvetLoft", type="SOLIDIFY")
    sol.thickness = 0.026
    sol.offset = 1.0
    sub = duv_obj.modifiers.new("Subsurf", type="SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    coll.objects.link(duv_obj)

    # Turned-down top duvet cuff
    cuff_center = Vector((center_v.x, duvet_y_top - 0.11, matt_z_top + 0.058))
    cuff_size = Vector((size.x - 0.018, 0.22, 0.040))
    make_crowned_cushion(
        f"{group_name}_DuvetCuff",
        cuff_center,
        cuff_size,
        pillow_mat,
        coll,
        crown_axis="Z",
        crown_amp=0.014,
        add_piping=False,
        wrinkle_strength=0.0045,
    )

    # 3. Plump flanged Oxford pillows
    if is_br3:
        pw = min(0.54, size.x * 0.42)
        for idx, px in enumerate((center_v.x - size.x * 0.24, center_v.x + size.x * 0.24)):
            make_flanged_pillow(
                f"{group_name}_Pillow_{idx+1}",
                Vector((px, max_v.y - 0.21, matt_z_top + 0.095)),
                (pw, 0.135, 0.34),
                pillow_mat,
                coll,
                rot=(-0.62, 0.0, 0.03 if idx == 0 else -0.03),
                flange=True,
            )
    else:
        pw = min(0.58, size.x * 0.68)
        make_flanged_pillow(
            f"{group_name}_Pillow_1",
            Vector((center_v.x, max_v.y - 0.20, matt_z_top + 0.095)),
            (pw, 0.135, 0.34),
            pillow_mat,
            coll,
            rot=(-0.62, 0.0, 0.0),
            flange=True,
        )


def build_highpoly_curtains(
    group_name: str, member_meshes: list[bpy.types.Object], coll: bpy.types.Collection
) -> None:
    """Replace blocky curtain pleats with continuous 72×20 sinusoidal S-wave draped linen sheets."""
    curt_mat = find_material("mat_curtain_linen", (0.87, 0.83, 0.76, 1.0))
    track_mat = find_material("mat_dark_metal", (0.08, 0.08, 0.08, 1.0))

    # Separate track rail from fabric leaf meshes
    leaves_by_parent: dict[str, list[bpy.types.Object]] = {}
    track_objs: list[bpy.types.Object] = []
    for o in member_meshes:
        mnames = {m.name.lower().split(".")[0] for m in o.data.materials if m}
        if "mat_curtain_linen" in mnames or "mat_curtain_pleat" in mnames:
            pkey = o.parent.name if o.parent else "root"
            leaves_by_parent.setdefault(pkey, []).append(o)
        else:
            track_objs.append(o)

    # Preserve track rail cleanly
    for ti, to in enumerate(track_objs):
        tmin, tmax, tcent, tsize = combined_world_bbox([to])
        make_box(f"{group_name}_Track_{ti}", tcent, tsize, track_mat, coll, bevel_w=0.002, bevel_segs=2)

    is_x_axis = "BR1" in group_name
    for li, (_, leaf_objs) in enumerate(leaves_by_parent.items()):
        lbbox = combined_world_bbox(leaf_objs)
        if lbbox is None:
            continue
        lmin, lmax, lcent, lsize = lbbox
        span = lsize.x if is_x_axis else lsize.y
        depth = max(0.036, (lsize.y if is_x_axis else lsize.x) * 0.90)
        z_bot, z_top = lmin.z, lmax.z
        waves = 6 if "BR1" in group_name else 9
        segs_u = max(48, waves * 8)
        segs_v = 18

        bm = bmesh.new()
        grid: list[list[bmesh.types.BMVert]] = []
        for iv in range(segs_v + 1):
            tv = iv / segs_v  # 0 = top header, 1 = bottom hem
            z = z_top - (z_top - z_bot) * tv
            amp_factor = 0.68 + 0.42 * math.sin(tv * math.pi * 0.8)
            row: list[bmesh.types.BMVert] = []
            for iu in range(segs_u + 1):
                tu = iu / segs_u
                wave = math.sin(tu * math.pi * 2.0 * waves + tv * 0.35) * (depth * 0.48 * amp_factor)
                if is_x_axis:
                    x = lmin.x + span * tu
                    y = lcent.y + wave
                else:
                    y = lmin.y + span * tu
                    x = lcent.x + wave
                row.append(bm.verts.new((x, y, z)))
            grid.append(row)

        for iv in range(segs_v):
            for iu in range(segs_u):
                bm.faces.new((grid[iv][iu], grid[iv][iu + 1], grid[iv + 1][iu + 1], grid[iv + 1][iu]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(f"{group_name}_Drapery_{li}")
        bm.to_mesh(mesh)
        bm.free()
        set_smooth(mesh)
        obj = bpy.data.objects.new(f"{group_name}_Drapery_{li}", mesh)
        obj.data.materials.append(curt_mat)
        sol = obj.modifiers.new("FabricThick", type="SOLIDIFY")
        sol.thickness = 0.0028
        coll.objects.link(obj)


def build_highpoly_gaming_chair(bbox: tuple[Vector, Vector, Vector, Vector], coll: bpy.types.Collection) -> None:
    """High-poly ergonomic racing chair (faces West -X; backrest near max_v.x)."""
    min_v, max_v, center_v, size = bbox
    cx = (min_v.x + max_v.x) * 0.5 - 0.02
    cy = center_v.y
    floor_z = min_v.z

    black_mat = find_material("mat_piano_black", (0.04, 0.04, 0.05, 1.0))
    red_mat = find_material("mat_accent_red", (0.72, 0.08, 0.09, 1.0))
    metal_mat = find_material("mat_dark_metal", (0.14, 0.15, 0.17, 1.0))
    chrome_mat = find_material("mat_chrome", (0.85, 0.86, 0.88, 1.0))
    tire_mat = find_material("mat_bike_tire", (0.03, 0.03, 0.04, 1.0))

    # 1. Curved 5-star alloy wheelbase + twin-wheel casters
    for i in range(5):
        ang = (i * 2.0 * math.pi) / 5.0
        ex = cx + math.cos(ang) * 0.285
        ey = cy + math.sin(ang) * 0.285
        pts = [
            Vector((cx, cy, floor_z + 0.095)),
            Vector((cx + math.cos(ang) * 0.14, cy + math.sin(ang) * 0.14, floor_z + 0.082)),
            Vector((ex, ey, floor_z + 0.056)),
        ]
        make_curve_tube(f"Chair_Leg_{i}", pts, 0.017, metal_mat, coll, res_u=10, bevel_res=6)
        make_straight_tube(f"Chair_Stem_{i}", Vector((ex, ey, floor_z + 0.056)), Vector((ex, ey, floor_z + 0.026)), 0.008, chrome_mat, coll, 12)
        for ws in (-0.014, 0.014):
            perp = Vector((-math.sin(ang), math.cos(ang), 0.0)) * ws
            bpy.ops.mesh.primitive_cylinder_add(
                vertices=24,
                radius=0.026,
                depth=0.011,
                location=Vector((ex, ey, floor_z + 0.026)) + perp,
                rotation=(math.pi * 0.5, 0.0, ang),
            )
            wheel = bpy.context.active_object
            wheel.name = f"Chair_Wheel_{i}_{'L' if ws < 0 else 'R'}"
            set_smooth(wheel.data)
            wheel.data.materials.append(tire_mat)
            link_to_collection(wheel, coll)

    # 2. Gas lift cylinder & under-seat tilt mechanism
    make_straight_tube("Chair_GasLift", Vector((cx, cy, floor_z + 0.070)), Vector((cx, cy, floor_z + 0.415)), 0.024, chrome_mat, coll, 24)
    make_straight_tube("Chair_GasSleeve", Vector((cx, cy, floor_z + 0.095)), Vector((cx, cy, floor_z + 0.255)), 0.032, black_mat, coll, 24)
    make_box("Chair_TiltBox", Vector((cx, cy, floor_z + 0.415)), Vector((0.18, 0.16, 0.055)), metal_mat, coll, 0.008)

    # 3. Sculpted ergonomic bucket seat + raised crimson bolsters
    seat_cx = cx - 0.015
    seat_z = floor_z + 0.468
    make_crowned_cushion(
        "Chair_SeatCushion",
        Vector((seat_cx, cy, seat_z)),
        Vector((0.41, 0.37, 0.078)),
        black_mat,
        coll,
        crown_axis="Z",
        crown_amp=0.012,
        add_piping=False,
        wrinkle_strength=0.002,
    )
    for side in (-1, 1):
        make_box(
            f"Chair_ThighBolster_{side}",
            Vector((seat_cx, cy + side * 0.205, seat_z + 0.032)),
            Vector((0.41, 0.072, 0.096)),
            red_mat,
            coll,
            bevel_w=0.024,
            bevel_segs=4,
            rot=(side * -0.28, 0.0, 0.0),
        )

    # 4. Contoured 4D armrests
    for side in (-1, 1):
        ay = cy + side * 0.265
        make_box(f"Chair_ArmStem_{side}", Vector((cx + 0.02, ay, floor_z + 0.56)), Vector((0.044, 0.030, 0.20)), metal_mat, coll, 0.008)
        make_box(f"Chair_ArmPad_{side}", Vector((cx - 0.02, ay, floor_z + 0.668)), Vector((0.26, 0.088, 0.028)), metal_mat, coll, 0.011, 4)

    # 5. Sweeping high-back racing shell (leaning slightly east +X)
    back_x = seat_cx + 0.195
    back_tilt = 0.09
    make_box("Chair_BackMain", Vector((back_x, cy, floor_z + 0.855)), Vector((0.082, 0.36, 0.74)), black_mat, coll, 0.028, 4, rot=(0.0, back_tilt, 0.0))
    for side in (-1, 1):
        make_box(
            f"Chair_ShoulderWing_{side}",
            Vector((back_x - 0.028, cy + side * 0.208, floor_z + 0.88)),
            Vector((0.092, 0.095, 0.48)),
            red_mat,
            coll,
            bevel_w=0.030,
            bevel_segs=4,
            rot=(0.0, back_tilt, side * -0.34),
        )
        # Racing harness cutout bezel below headrest
        make_box(
            f"Chair_HarnessSlot_{side}",
            Vector((back_x - 0.038, cy + side * 0.085, floor_z + 1.045)),
            Vector((0.024, 0.072, 0.052)),
            metal_mat,
            coll,
            bevel_w=0.010,
            bevel_segs=3,
            rot=(0.0, back_tilt, 0.0),
        )

    # 6. Contoured lumbar pillow & ergonomic neck headrest pillow
    make_flanged_pillow(
        "Chair_LumbarPillow",
        Vector((back_x - 0.075, cy, floor_z + 0.615)),
        (0.28, 0.088, 0.145),
        red_mat,
        coll,
        rot=(0.0, back_tilt, math.pi * 0.5),
        flange=False,
    )
    make_flanged_pillow(
        "Chair_NeckPillow",
        Vector((back_x - 0.048, cy, floor_z + 1.115)),
        (0.23, 0.076, 0.125),
        red_mat,
        coll,
        rot=(0.0, back_tilt, math.pi * 0.5),
        flange=False,
    )


def build_highpoly_dogma_f12(bbox: tuple[Vector, Vector, Vector, Vector], coll: bpy.types.Collection) -> None:
    """High-poly spline-swept Pinarello Dogma F12 Rim Brake (Black on Black) inside exact foyer bay."""
    matte_c = find_material("mat_dogma_matte", (0.04, 0.045, 0.055, 1.0))
    gloss_c = find_material("mat_dogma_gloss", (0.015, 0.018, 0.022, 1.0))
    tire_m = find_material("mat_bike_tire", (0.025, 0.025, 0.03, 1.0))
    brake_m = find_material("mat_brushed_metal", (0.45, 0.47, 0.50, 1.0))

    # Original un-elevated Dogma F12 rear tire bottom was at Z = 0.178 m (520 - 342 mm)
    z_shift_mm = round((bbox[0].z - 0.178) * 1000.0)

    def p2b_bike(x: float, y: float, z: float) -> Vector:
        return p2b(x, y, z + z_shift_mm)

    # 1. Deep-section 50mm carbon aero wheelsets (rim-brake tracks, 16 bladed spokes each, NO disc rotors)
    for tag, wz in (("Rear", 520), ("Front", 1510)):
        c = p2b_bike(505, 1680, wz)
        make_torus(f"Dogma_Tire_{tag}", c, 0.328, 0.0145, tire_m, coll, 64, 18)
        make_torus(f"Dogma_AeroRim_{tag}", c, 0.296, 0.024, matte_c, coll, 64, 16)
        make_torus(f"Dogma_BrakeTrack_{tag}", c, 0.314, 0.0048, brake_m, coll, 64, 12)
        make_straight_tube(f"Dogma_Hub_{tag}", p2b_bike(458, 1680, wz), p2b_bike(552, 1680, wz), 0.015, gloss_c, coll, 24)
        for s in range(16):
            ang = (2.0 * math.pi * s) / 16.0
            dy = math.cos(ang) * 290.0
            dz = math.sin(ang) * 290.0
            flange_x = 505 + (24 if s % 2 == 0 else -24)
            make_straight_tube(f"Dogma_Spoke_{tag}_{s}", p2b_bike(flange_x, 1680, wz), p2b_bike(505, 1680 + dy, wz + dz), 0.0018, matte_c, coll, 8)

    # Rear 11-speed cassette stack
    for ci, (cx1, cx2, rad) in enumerate(((524, 529, 0.058), (529, 534, 0.049), (534, 539, 0.041), (539, 544, 0.034), (544, 549, 0.027))):
        bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=rad, depth=(cx2 - cx1) / 1000.0, location=p2b_bike((cx1 + cx2) * 0.5, 1680, 520), rotation=(0, math.pi * 0.5, 0))
        cog = bpy.context.active_object
        cog.name = f"Dogma_Cassette_{ci}"
        set_smooth(cog.data)
        cog.data.materials.append(gloss_c)
        link_to_collection(cog, coll)

    # 2. Smooth Bezier/NURBS swept asymmetric Dogma F12 aero carbon frame
    make_curve_tube("Dogma_DownTube", [p2b_bike(505, 1610, 925), p2b_bike(505, 1715, 1140), p2b_bike(505, 1825, 1365)], 0.024, matte_c, coll, res_u=20, bevel_res=10)
    make_curve_tube("Dogma_TopTube", [p2b_bike(505, 2080, 790), p2b_bike(505, 2035, 1060), p2b_bike(505, 1965, 1325)], 0.017, matte_c, coll, res_u=20, bevel_res=10)
    make_curve_tube("Dogma_SeatTube", [p2b_bike(505, 1610, 925), p2b_bike(505, 1845, 858), p2b_bike(505, 2080, 790)], 0.017, matte_c, coll, res_u=16, bevel_res=10)
    make_straight_tube("Dogma_HeadTube", p2b_bike(505, 1825, 1365), p2b_bike(505, 1965, 1325), 0.021, gloss_c, coll, 24)
    make_straight_tube("Dogma_BB", p2b_bike(468, 1610, 925), p2b_bike(542, 1610, 925), 0.026, gloss_c, coll, 24)

    # Signature ONDA S-curved front fork & dropped seatstays + chainstays
    for side in (-1, 1):
        make_curve_tube(
            f"Dogma_OndaFork_{side}",
            [p2b_bike(505 + side * 17, 1825, 1365), p2b_bike(505 + side * 25, 1790, 1416), p2b_bike(505 + side * 30, 1720, 1468), p2b_bike(505 + side * 34, 1680, 1510)],
            0.0105,
            matte_c,
            coll,
            res_u=20,
            bevel_res=8,
        )
        make_curve_tube(
            f"Dogma_SeatStay_{side}",
            [p2b_bike(505 + side * 8, 2030, 804), p2b_bike(505 + side * 21, 1900, 706), p2b_bike(505 + side * 30, 1775, 610), p2b_bike(505 + side * 36, 1680, 520)],
            0.0085,
            matte_c,
            coll,
            res_u=20,
            bevel_res=8,
        )
        make_curve_tube(
            f"Dogma_ChainStay_{side}",
            [p2b_bike(505 + side * 18, 1610, 925), p2b_bike(505 + side * 32, 1648, 720), p2b_bike(505 + side * 36, 1680, 520)],
            0.0105,
            matte_c,
            coll,
            res_u=16,
            bevel_res=8,
        )

    # Direct-mount rim-brake calipers (front & rear)
    for btag, by, bz in (("Front", 1815, 1388), ("Rear", 1868, 682)):
        make_box(f"Dogma_Caliper_{btag}", p2b_bike(505, by, bz), Vector((0.068, 0.042, 0.036)), gloss_c, coll, 0.006)
        make_box(f"Dogma_PadL_{btag}", p2b_bike(480, by - 16, bz + 12), Vector((0.016, 0.036, 0.014)), matte_c, coll, 0.003)
        make_box(f"Dogma_PadR_{btag}", p2b_bike(530, by - 16, bz + 12), Vector((0.016, 0.036, 0.014)), matte_c, coll, 0.003)

    # Aero seatpost & sculpted racing saddle
    make_straight_tube("Dogma_Seatpost", p2b_bike(505, 2080, 790), p2b_bike(505, 2205, 754), 0.013, gloss_c, coll, 20)
    make_crowned_cushion("Dogma_Saddle", p2b_bike(505, 2218, 760), Vector((0.132, 0.028, 0.255)), tire_m, coll, crown_axis="Y", crown_amp=0.012, add_piping=False, wrinkle_strength=0.0)

    # MOST Talon Ultra 1-piece swept aero carbon cockpit + curved STI levers
    make_curve_tube("Dogma_Stem", [p2b_bike(505, 1965, 1325), p2b_bike(505, 2012, 1398), p2b_bike(505, 2028, 1420)], 0.015, gloss_c, coll, res_u=14, bevel_res=8)
    make_curve_tube("Dogma_AeroBar", [p2b_bike(310, 2024, 1412), p2b_bike(405, 2032, 1418), p2b_bike(505, 2028, 1420), p2b_bike(605, 2032, 1418), p2b_bike(700, 2024, 1412)], 0.0135, gloss_c, coll, res_u=24, bevel_res=8)
    for hx in (310, 700):
        make_curve_tube(
            f"Dogma_Drop_{hx}",
            [p2b_bike(hx, 2024, 1412), p2b_bike(hx, 2024, 1495), p2b_bike(hx, 1965, 1510), p2b_bike(hx, 1905, 1472), p2b_bike(hx, 1905, 1388)],
            0.0115,
            tire_m,
            coll,
            res_u=20,
            bevel_res=8,
        )
        make_box(f"Dogma_Hood_{hx}", p2b_bike(hx, 2052, 1502), Vector((0.028, 0.056, 0.052)), tire_m, coll, 0.008)
        make_curve_tube(f"Dogma_Lever_{hx}", [p2b_bike(hx, 2030, 1508), p2b_bike(hx, 1982, 1528), p2b_bike(hx, 1938, 1522)], 0.0045, brake_m, coll, res_u=12, bevel_res=6)

    # 52/36T chainring, crank arms, pedals, derailleur & chain
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.102, depth=0.006, location=p2b_bike(550, 1610, 925), rotation=(0, math.pi * 0.5, 0))
    ring = bpy.context.active_object
    ring.name = "Dogma_Chainring"
    set_smooth(ring.data)
    ring.data.materials.append(gloss_c)
    link_to_collection(ring, coll)
    make_straight_tube("Dogma_CrankR", p2b_bike(553, 1610, 925), p2b_bike(553, 1480, 1030), 0.010, gloss_c, coll, 16)
    make_straight_tube("Dogma_CrankL", p2b_bike(455, 1610, 925), p2b_bike(455, 1740, 820), 0.010, gloss_c, coll, 16)
    make_box("Dogma_PedalR", p2b_bike(576, 1480, 1030), Vector((0.044, 0.032, 0.022)), matte_c, coll, 0.004)
    make_box("Dogma_PedalL", p2b_bike(432, 1740, 820), Vector((0.044, 0.032, 0.022)), matte_c, coll, 0.004)
    make_box("Dogma_Derailleur", p2b_bike(546, 1595, 502), Vector((0.022, 0.058, 0.042)), gloss_c, coll, 0.005)
    make_straight_tube("Dogma_ChainTop", p2b_bike(548, 1708, 925), p2b_bike(548, 1732, 520), 0.0028, brake_m, coll, 8)
    make_straight_tube("Dogma_ChainBot", p2b_bike(548, 1518, 925), p2b_bike(548, 1588, 505), 0.0028, brake_m, coll, 8)


BUILTIN_BUILDERS: dict[str, Callable[[str, tuple[Vector, Vector, Vector, Vector], list[bpy.types.Object], bpy.types.Collection], None]] = {
    "Hero_Sofa_Tornsborg": lambda n, b, m, c: build_highpoly_sofa(b, c),
    "Hero_Bedding_BR3": lambda n, b, m, c: build_highpoly_bedding(n, b, c),
    "Hero_Bedding_BR2": lambda n, b, m, c: build_highpoly_bedding(n, b, c),
    "Hero_Curtain_BR1": lambda n, b, m, c: build_highpoly_curtains(n, m, c),
    "Hero_Curtain_BR2": lambda n, b, m, c: build_highpoly_curtains(n, m, c),
    "Hero_Curtain_BR3_Win": lambda n, b, m, c: build_highpoly_curtains(n, m, c),
    "Hero_Curtain_BR3_Door": lambda n, b, m, c: build_highpoly_curtains(n, m, c),
    "Hero_GamingChair_BR1": lambda n, b, m, c: build_highpoly_gaming_chair(b, c),
    "Hero_RoadBike_DogmaF12": lambda n, b, m, c: build_highpoly_dogma_f12(b, c),
}


def swap_hero_assemblies(manifest_path: Path, repo_root: Path) -> set[int]:
    """
    Locate all tagged `Hero_*` placeholder groups, swap each with either an external
    `.glb/.blend` model from `manifest.json` or its built-in high-poly sculpted model,
    hide the original blocky placeholders, and return pointers to skip in micro-bevels.
    """
    manifest: dict[str, Any] = {}
    if manifest_path.exists():
        try:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        except Exception as err:
            print(f"[Hero] Warning: failed to read manifest {manifest_path}: {err}")

    models_dir = repo_root / str(manifest.get("modelsDir", "blender/assets/models"))
    heroes_cfg: dict[str, Any] = manifest.get("heroes", {})

    coll = bpy.data.collections.get("Hero_Swapped")
    if coll is None:
        coll = bpy.data.collections.new("Hero_Swapped")
        bpy.context.scene.collection.children.link(coll)

    skip_ptrs: set[int] = set()
    swapped_count = 0

    for obj in list(bpy.data.objects):
        clean_name = obj.name.split(".")[0]
        if clean_name not in BUILTIN_BUILDERS and clean_name not in heroes_cfg:
            continue
        desc = collect_mesh_descendants(obj)
        bbox = combined_world_bbox(desc)
        if bbox is None:
            continue

        spec = heroes_cfg.get(clean_name, {})
        did_ext = swap_with_external_model(clean_name, bbox, spec, models_dir, coll)
        if not did_ext and clean_name in BUILTIN_BUILDERS:
            BUILTIN_BUILDERS[clean_name](clean_name, bbox, desc, coll)
            print(f"[Hero] Swapped '{clean_name}' with high-poly sculpted model")

        # Hide blocky placeholder meshes and mark pointers skipped for micro-bevel
        for d in desc:
            d.hide_render = True
            d.hide_viewport = True
            skip_ptrs.add(d.as_pointer())
        swapped_count += 1

    # Also skip newly generated hero objects from cabinet MicroBevel pass
    for o in coll.objects:
        skip_ptrs.add(o.as_pointer())

    print(f"[Hero] Total hero assemblies swapped: {swapped_count}")
    return skip_ptrs
