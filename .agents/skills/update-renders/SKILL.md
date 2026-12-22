---
name: update-renders
description: >-
  Use this skill whenever the user says "Update the renders", asks to re-render
  the flat or room interior images, or wants updated photorealistic renders
  generated from the camera angles saved in localStorage.
---

# Update Renders Workflow

Re-renders photorealistic interior images for **Wui Hei Court Block A 4/F Flat 15** by capturing exact, HUD-free frames from the live Three.js explorer using the camera angles saved in `localStorage` (automatically synced to `renders/camera-angles.json` in dev mode) and transforming each capture with 3D-guided image-to-image generation.

## Steps

### 1. Ensure the Local Dev Server Is Running
Check active background tasks (`manage_task` `list`). If Vite is not running on `http://127.0.0.1:5173/`, start it as a daemon:
- `npm.cmd run dev -- --port 5173 --host 127.0.0.1` (`BypassSandbox: true`, `IsDaemon: true`).

### 2. Load the Active Camera Angles from `localStorage`
Default plan is `planA` unless the user specifies `planB`.

1. Read `c:\House\renders\camera-angles.json` if it exists (auto-synced from the user's browser `localStorage` keys `wuihei-flat15-cameras-v1-planA` / `wuihei-flat15-cameras-v1-planB` whenever the user views or edits angles on `http://127.0.0.1:5173/`).
2. In the `browser` subagent (`Model: "flash"`), inspect `localStorage.getItem('wuihei-flat15-cameras-v1-planA')` (or `planB`) at `http://127.0.0.1:5173/` if needed to confirm whether a newer custom set exists in the browser session.
3. Prefer the newer non-default angle list between `renders/camera-angles.json` and browser `localStorage`. If neither has saved angles, fall back to `getDefaultCameraAngles(planId)` in [controls.ts](file:///c:/House/src/scene/controls.ts).
4. Filter to angles to render:
   - Include every angle where `angle.includeInRender !== false && (!angle.isOverview || angle.includeInRender === true)`.
   - Overviews (`dollhouse`, `top`) are skipped by default unless the user explicitly checks **"Include in renders"** in the Camera Angles editor.
   - All interior room angles and newly added custom angles are included automatically.

### 3. Capture HUD-Free 3D Reference Frames
Use a landscape `browser` subagent (`Model: "flash"`) — reuse an existing idle landscape browser subagent if available. Capture angles **one message per angle** so each `BROWSER_HOST_FACTS` reports a clean, unambiguous `latest_screenshot`:

```text
http://127.0.0.1:5173/?plan=<planId>&hud=0&ceiling=1&dims=0&doors=open&pos=<posX>,<posY>,<posZ>&look=<lookX>,<lookY>,<lookZ>&fov=<fov>&time=9.5
```

- Wait ~2 seconds for WebGL and lighting to settle; do not click or move the camera.
- Note: `?hud=0` automatically suppresses syncing back to `renders/camera-angles.json` so capture tabs never overwrite saved angles.
- Copy each `BROWSER_HOST_FACTS` `latest_screenshot` to `<ArtifactDir>/scratch/ref-3d-<slug>.png`.
- Inspect every capture via `read_file` to verify clean framing, zero HUD overlays, and no unintended wall/door obstruction before generating renders.

### 4. Generate Photorealistic Renders in Parallel (3D-Guided Img2Img)
Launch one `image-generator` subagent per captured angle in parallel, passing `<ArtifactDir>/scratch/ref-3d-<slug>.png` as the strict geometry reference image.

Every prompt **must** include:
- **CRITICAL GEOMETRY LOCK**: Preserve the exact camera viewpoint, focal length, perspective, room dimensions, wall planes, `2.55 m` ceiling height, window frame & mullions, and every furniture item's exact placement and proportion. Do **not** rearrange, add, remove, mirror, or widen anything.
- **Artifact Removal**: Completely remove all synthetic 3D artifacts and faint diagonal shadow-bias dots on walls, ceilings, floors, and furniture.
- **HouseKing HK Modern Wood Style (`現代木系風格`)**: Warm honey-oak and walnut wood grain, smooth matte greige-beige plaster walls, warm 3000K recessed LED strips/downlights, subtle contact shadows, authentic Hong Kong ESE morning daylight, 20–24mm tilt-shift architectural interior photography, zero CGI look.

Room-specific material cues (apply when matching built-in IDs; use the generic style template for custom angles):
- **`living`**: IKEA TÖRNSBORG greige fabric sofa-bed, wall-mounted 55" LG CX OLED TV + Q950T soundbar on walnut plank shelf, Nintendo Switch 2 dock on low console, white Xiaomi Air Purifier 4 Pro, vertical slatted walnut accents, oak flooring, open walnut 3-section sliding glass door to BR3, ceiling split A/C above sofa.
- **`entrance`**: Honey-oak floor, full-height matte cream-white display & shoe cabinets (incl. tilt-out BISSA shoe cabinet), black Pinarello Dogma F12 rim-brake road bike mounted vertically in its recessed bay under detailed overhead cabinet, ÅLHULT oak dining table + 4 chairs.
- **`bedroom3`**: Elevated storage platform floor, 4ft (`122×190 cm`) mattress with crinkled ivory/sand linen duvet and two pillows, charcoal-taupe upholstered headboard with honey-oak cap rail, split A/C above headboard, Hong Kong casement window with outdoor multi-split condenser on the concrete hood outside the top transom, walnut door jamb / Cabinet 2 with laptop if visible in foreground.
- **`bedroom1`**: Honey-oak under-loft planking with warm 3000K recessed LED strip, matte cream 2-door/2-drawer built-in wardrobe with oak vertical handles, frosted south lightwell window, black-and-crimson racing gaming chair, honey-oak desk with dual matte dark-mode IPS monitors, mechanical keyboard/mouse on extended black mat, and under-desk glass-side-panel PC tower.
- **`bedroom2`**: Warm oak platform single bed (`91×190 cm`) with crisp ivory/blush-taupe linen bedding against the ESE casement window, full-height matte cream/oak wardrobe (`50×61 cm`), compact white split A/C mounted high on the south wall, matte greige plaster walls, warm ceiling light.
- **`kitchen`**: Honed white veined quartz U-shaped countertops (incl. `150 mm` slim ledge), off-white wave-textured matte wall tiles, warm walnut base cabinets, black chimney range hood centered over flush black dual induction cooktop and built-in oven, dark recessed sink with matte-black angular faucet, two-tier L-shaped walnut open shelves with warm under-shelf LED strips and curated ceramic/glass props.
- **`bathroom`**: Large-format warm beige/greige limestone-look wall & floor tiles, matte-black-framed clear glass shower enclosure, open cream door (if visible) framing the sunlit honey-oak foyer & road bike, walnut-and-mirror cabinet with vertical 3000K LED strips, dark stone-look raised counter over recessed white front-load washer + walnut side cabinet, glossy white rectangular vessel basin with matte-black faucet.
- **Custom angles**: Describe the visible surfaces and fixtures strictly as seen in `scratch/ref-3d-<slug>.png`, keeping identical layout and upgrading all materials to the HouseKing HK modern wood style.

### 5. Inspect & Copy Approved Renders to `c:\House\renders\`
- Note: `image-generator` appends a timestamp suffix and writes files directly into the **parent** artifact directory `<ArtifactDir>\` (even if a subagent reply prints its own subagent UUID folder).
- Inspect every generated `.jpg` via `read_file` side-by-side mentally with its `scratch/ref-3d-<slug>.png`. Retry once if a render breaks geometry lock or has noticeable artifacts.
- Save approved images to `c:\House\renders\` using:
  - Built-in IDs:
    - `living` → `render-01-living-dining.jpg`
    - `entrance` → `render-02-foyer-entrance.jpg`
    - `bedroom3` → `render-03-bedroom3-master.jpg`
    - `bedroom1` → `render-04-bedroom1-loft.jpg`
    - `kitchen` → `render-05-kitchen.jpg`
    - `bathroom` → `render-06-bathroom.jpg`
    - `bedroom2` → `render-07-bedroom2.jpg`
  - Custom angle IDs/labels: `render-custom-<slug>.jpg` (lowercase alphanumeric + hyphens).

### 6. Commit, Push & Report
1. Stage and commit the updated `renders/*.jpg` files inside the sandbox (`BypassSandbox: false`). Do **not** stage `renders/camera-angles.json` (gitignored local sync cache).
2. Run `git push origin main` (try sandboxed first; retry `git push origin main` alone with `BypassSandbox: true` using the identical `toolSummary` if sandbox blocks TLS).
3. Reply concisely with clickable `[basename](file:///...)` links to each updated render and a compact table listing the exact camera angles (`Label`, `Pos (mm)`, `Look (mm)`, `FOV`, `Output File`) used from `localStorage`.
