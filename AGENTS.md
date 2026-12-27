# Project Agent Guidelines

## Automatic Commit & Push

After completing and verifying any requested code, asset, or documentation change in this repository, **automatically commit and push to `origin main`**:

1. **Verify before pushing**: After code changes, run `npm run build` (`tsc --noEmit && vite build`) to ensure broken builds are never pushed to `main`. (Pushing to `main` triggers automatic GitHub Pages deployment via `.github/workflows/deploy.yml`.)
2. **Stage intentionally**: Review `git status -s` and stage only files created or modified for the task. Do **not** run `git add -A` blindly.
   - Never commit transient/generated local files such as `.cache/`, `optix7cache.db`, `blender/exports/*.glb`, `*.blend`, `*.blend1`, `blender/exports/*.exe`, `renders/camera-angles.json`, `blender/assets/textures/`, or duplicate render PNGs in `public/`.
3. **Commit & push**: Commit with a clear, descriptive message and push to `origin main` without waiting for the user to ask — unless the user explicitly says not to commit or push.
4. **Report the commit**: Include the pushed commit hash on `origin/main` in your final response.
