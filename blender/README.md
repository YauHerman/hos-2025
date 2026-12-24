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
| `--bevel-mm` | `2.0` | Micro-bevel width on sharp interior boxes (`0` disables) |
| `--save-blend` | none | Save the upgraded `.blend` scene to tweak lights/models in Blender GUI |
| `--no-render` | off | Build and save `.blend` without rendering |

Example — build an editable `.blend` scene without rendering:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/render-cycles.ps1 --plan planC --preset showcase --save-blend blender/exports/flat15-planC.blend --no-render
```

## What `render_cycles.py` Upgrades Automatically
- **Micro-bevels** (`2 mm`, 2 segments) on interior cabinetry & furniture for realistic specular edge highlights.
- **Architectural thin glass** on windows, sliding doors & fluted cabinets (`Light Path.Is Shadow Ray` transparency so sunlight passes through with zero fireflies).
- **Cycles PBR wood, plaster, stone, metal & fabric shaders** keyed off semantic `mat_*` material names exported from Three.js (including translucent backlit linen curtains and glossy `0.03` roughness LG CX OLED glass).
- **Physical Hong Kong ESE Nishita sky + window portals + 3000K practical lights**.
- **OpenImageDenoise (OIDN)** with `RGB_ALBEDO_NORMAL` passes and **AgX** color management.
