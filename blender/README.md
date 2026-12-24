# Blender Cycles Path-Tracing Pipeline

True physically based path-traced rendering for **Wui Hei Court Block A 4/F Flat 15** using exact 1:1 millimeter geometry exported directly from the Three.js explorer.

## 1. Install Blender (One-Time)
```powershell
winget install BlenderFoundation.Blender
```
*(Or download Blender 4.x from blender.org. `scripts/render-cycles.ps1` auto-detects `blender.exe` from `PATH` or `C:\Program Files\Blender Foundation\`.)*

## 2. Export the Active Flat Plan (`.glb`)
1. Run the local dev server:
   ```powershell
   npm run dev
   ```
2. Select **Plan A**, **Plan B**, or **Plan C** in the explorer.
3. Open the **Studio Panel** → **Blender Cycles (.glb)** → click **Export `.glb` for Blender**.
   - In local dev mode, this automatically writes:
     - `blender/exports/wuihei-flat15-<planId>.glb`
     - `blender/exports/cameras-<planId>.json`
   - It also downloads the `.glb` in your browser (works even on GitHub Pages; click **Cameras JSON** too when exporting from a static host).

## 3. Render with Cycles Path Tracing
**Fast draft (1280×800, 64 samples):**
```powershell
npm run render:cycles:draft
```

**Final studio quality (1920×1200, 256 samples, OIDN + AgX):**
```powershell
npm run render:cycles
```

Outputs are written to `renders/cycles/<planId>/`.

## 4. Custom Flags & Interactive `.blend` Editing
Pass any flags after `--` to `scripts/render-cycles.ps1`:

| Flag | Default | Description |
| :--- | :--- | :--- |
| `--plan` | `planC` | `planA`, `planB`, or `planC` |
| `--preset` | `cameras` | `cameras` (uses exported JSON) or `showcase` (curated unobstructed room angles) |
| `--samples` | `256` | Cycles samples per pixel (adaptive sampling + OIDN enabled) |
| `--res` | `1920x1200` | Output resolution `WxH` |
| `--time` | `9.5` | Hour of day (`6..22`) for Hong Kong ESE Nishita sky |
| `--angles` | all | Comma-separated angle filter, e.g. `--angles living,bedroom3` |
| `--device` | `AUTO` | `AUTO`, `GPU` (OptiX/CUDA/HIP/oneAPI/Metal), or `CPU` |
| `--bevel-mm` | `2.5` | Micro-bevel width on sharp interior boxes (`0` disables) |
| `--no-hero-upgrades` | off | Skip sculpted cushions, throw pillows, channeled headboards, curved curtains & ribbed pendants |
| `--no-skyline` | off | Skip procedural Hong Kong residential tower exterior context |
| `--no-dof` | off | Disable physical camera depth of field (`f/8`) |
| `--no-glare` | off | Disable compositor Fog Glow lens bloom |
| `--no-pbr-textures` | off | Disable 4K CC0 PBR image maps (use procedural fallbacks) |
| `--no-hero-swap` | off | Keep original placeholder meshes instead of swapping high-poly hero models |
| `--save-blend` | none | Save the upgraded `.blend` scene to tweak lights/models in Blender GUI |
| `--no-render` | off | Build and save `.blend` without rendering |

## 4K CC0 PBR Textures & Drop-In High-Poly Hero Models
1. **Download 4K CC0 PBR texture sets (one-time, from Poly Haven API)**:
   ```powershell
   npm run fetch:pbr
   ```
   Downloads `albedo`, `roughness`, and OpenGL `normal` maps into `blender/assets/textures/<slot>/` (gitignored) for `oak_floor`, `honey_oak`, `walnut_wood`, `plaster_wall`, `sofa_fabric`, `linen_cloth`, `marble_tile`, and `ceramic_tile`. Any missing slot falls back automatically to procedural Cycles PBR shaders.
2. **Automatic High-Poly Hero Model Swaps** ([hero_models.py](file:///c:/House/blender/hero_models.py)):
   - Every exported `Hero_*` group (`Hero_Sofa_Tornsborg`, `Hero_Bedding_BR3`, `Hero_Bedding_BR2`, `Hero_Curtain_*`, `Hero_GamingChair_BR1`, `Hero_RoadBike_DogmaF12`) is automatically replaced at its exact locked world bounding box.
   - By default, **built-in high-poly sculpted models** are generated automatically (piped cushions + throw pillows + draped blanket, folded-cuff linen duvets + flanged Oxford pillows, continuous S-wave draped curtains, ergonomic racing chair with harness cutouts, spline-swept Pinarello Dogma F12 rim-brake road bike).
   - To substitute an even higher-detail custom **`.glb` / `.blend` / `.fbx` / `.obj`** asset, drop it into `blender/assets/models/` using the filename mapped in `blender/assets/manifest.json` — no code edits required!

Example — build an editable `.blend` scene without rendering:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/render-cycles.ps1 --plan planC --preset showcase --save-blend blender/exports/flat15-planC.blend --no-render
```

## The 4 Photographic Upgrades Built Into `render_cycles.py`
1. **Multi-Map Procedural PBR Shaders** — Drives **Base Color + Roughness Map + Bump/Normal** on oak planks, fluted honey-oak/walnut grain, cross-woven upholstery, crinkled linen bedding, backlit translucent curtains, dot-free matte trowel plaster, glazed tiles with matte grout roughness, architectural thin glass, fluted amber glass, and glossy `0.025` roughness LG CX OLED glass.
2. **Physical Hong Kong Sky, Urban Skyline & Practical Lighting** — Hides the flat dark ground void, places procedural Hong Kong residential towers outside the East/South windows (eliminating dark horizon voids in views and OLED reflections), and combines physical multiple-scattering/Nishita sky + window portals + calibrated 3000K architectural cove lights and 2600K Edison pendant bulbs.
3. **Beveled Edges & Sculpted Hero Geometry** — Replaces flat box details at exact bounding-box transforms with plush beveled sofa & dining cushions (+ 2 sculpted throw pillows), crinkled plump bedding & pillows, vertically channeled upholstered headboards, smooth draped curtain pleats, 64-sided vertically ribbed amber pendant shades with glowing filament bulbs, and `2.5 mm` micro-bevels on solid cabinetry.
4. **Calibrated `AgX`, Camera DoF & Lens Glare** — Uses `AgX - Medium High Contrast` (`+0.12 EV` day / `+0.35 EV` evening), architectural `f/8` camera depth of field, subtle compositor Fog Glow halation, OpenImageDenoise (OIDN), and CPU OpenPGL Path Guiding.
