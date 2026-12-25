---
name: create-blender-renders
description: >-
  Use this skill whenever the user says "create blender renders", asks to
  render via Blender Cycles (including remotely on another more powerful PC),
  or asks to generate and git-push Blender renders.
---

# Create Blender Renders Workflow

Runs a hands-free, end-to-end **Blender Cycles** path-tracing render pipeline for **Wui Hei Court Block A 4/F Flat 15** — syncing the latest repo geometry and tracked camera angles, exporting a fresh `.glb`, fetching 4K PBR textures if missing, rendering via Blender Cycles (GPU auto-detected), inspecting the output PNGs, and committing & pushing the renders to `origin/main`.

Default plan is `planC` unless the user specifies `planA` or `planB`.

## Steps

### 1. Sync Repo & Dependencies
1. Check `git status -s`. If the working tree has no conflicting code edits, run `git pull --rebase origin main` so you have the latest 3D geometry, materials, and tracked `blender/exports/cameras-<plan>.json`.
2. If `node_modules/` does not exist (first run on a remote PC), run `npm.cmd install` on Windows (or `npm install` on macOS/Linux).

### 2. Export Fresh `.glb` Geometry Headlessly
Export the active plan's latest 3D geometry into `blender/exports/wuihei-flat15-<plan>.glb` without opening a visible browser window and without overwriting `blender/exports/cameras-<plan>.json`:
- **Windows**: `npm.cmd run export:glb -- --plan <plan>` (default `planC`)
- **macOS / Linux**: `npm run export:glb -- --plan <plan>`

This spins up a temporary Vite server on port `5189`, loads `?plan=<plan>&autoExportGlb=1&hud=0` in headless Chrome/Edge/Chromium, writes `blender/exports/wuihei-flat15-<plan>.glb` atomically, and shuts down both processes cleanly.
- If the sandbox blocks local port binding or spawning headless Chrome, retry with `BypassSandbox: true` (keeping the identical `toolSummary`).
- Verify `blender/exports/wuihei-flat15-<plan>.glb` exists with a fresh timestamp and size > 2 MB.

### 3. Ensure 4K PBR Textures Are Present
Verify all 8 texture directories exist under `blender/assets/textures/`:
- `oak_floor`
- `honey_oak`
- `walnut_wood`
- `plaster_wall`
- `sofa_fabric`
- `linen_cloth`
- `ceramic_tile`
- `marble_tile`

If any directory is missing or empty (e.g., first run on a new PC because `blender/assets/textures/` is gitignored), run:
- `npm.cmd run fetch:pbr` (`BypassSandbox: true` for network access to download CC0 4K PBR textures).

### 4. Render via Blender Cycles
Choose the command matching the user's request and OS:
- **Standard full quality (Windows, default — 256 samples, 1920×1200, `planC`, `--preset cameras`)**:
  ```powershell
  npm.cmd run render:cycles
  ```
- **Draft / fast preview (Windows — 64 samples, 1280×800, `planC`, `--preset cameras`)**:
  ```powershell
  npm.cmd run render:cycles:draft
  ```
- **Custom plan, resolution, samples, or subset of views (Windows)**:
  ```powershell
  powershell -ExecutionPolicy Bypass -File scripts/render-cycles.ps1 --plan <plan> --preset cameras --samples <N> --res <WxH> [--angles <comma-separated-ids>]
  ```
- **macOS / Linux**:
  ```bash
  blender -b --python-exit-code 1 --python blender/render_cycles.py -- --plan <plan> --preset cameras --samples <N> --res <WxH>
  ```

**GPU & Execution Notes**:
- `blender/render_cycles.py` automatically detects and selects `OPTIX` → `CUDA` → `HIP` → `ONEAPI` → `METAL` → `CPU`.
- Try running sandboxed first. If Blender fails to launch or falls back to `CPU` inside the sandbox on a GPU-equipped PC, retry once with `BypassSandbox: true` (keeping the identical `toolSummary`) so hardware GPU raytracing is used.
- Use `NotificationTimeoutSeconds: 600` (or higher for multi-angle CPU renders) and wait reactively without polling.

### 5. Inspect Rendered PNGs
Inspect the generated PNG images in `renders/cycles/<plan>/` via `read_file` to verify clean framing, lighting, AgX exposure, material response, and geometry accuracy.

### 6. Git Commit & Push Renders
1. Run `git status -s`. Stage **only** `renders/cycles/<plan>/*.png` (and `blender/exports/cameras-<plan>.json` if it was intentionally updated).
   - **Never** stage `.glb`, `.blend`, `.blend1`, `.exe`, `renders/camera-angles.json`, or `blender/assets/textures/`.
2. Commit with a descriptive message:
   ```text
   Render Blender Cycles images for <Plan> (<samples> spp, <res>)
   ```
3. Push to `origin main` (try sandboxed first; retry with `BypassSandbox: true` and identical `toolSummary` if `.git/index.lock` or TLS blocks in sandbox).
4. Reply concisely with:
   - Clickable `[basename](file:///...)` links to each rendered PNG,
   - The render device (`GPU` backend / model or `CPU`), samples, resolution, and plan reported by Cycles,
   - The pushed commit hash on `origin/main`.
