# Siberia Pets scene integration

Work from the monorepo root. Inspect current source before modifying it; these paths describe the shared contract at skill creation.

## Runtime assets and definitions

- Integrate only after the user has approved the shown visual candidate under the first-generation approval workflow in `SKILL.md`, and the required quality checks pass. Before that, keep candidates and temporary previews outside runtime assets and leave the shared catalog and host scene lists unchanged. Do not request approval again for a direction already approved in the session.
- Put selected runtime files in `packages/assets/scenes/<scene-id>/`. Use stable IDs when editing; use a new ID for a new scene unless replacement was requested.
- Register both theme modes in `packages/core/src/scenes.ts`. Paths are relative to `packages/assets`. `scenePaths` and `createScenes(resolve)` include background, optional landmark and optional floor; keep both updated when extending the schema.
- Background metrics are `width`, `height`, `groundY`, `mirror`. New normally repeating artwork uses `mirror: false`.
- `background` is the static image. Optional `animatedBackground` points to an animated WebP with the same dimensions, geometry and ground registration; hosts use it when motion is allowed and fall back to `background` for reduced motion. Include both paths in `scenePaths` and resolve both in `createScenes`. Keep environmental animation in the asset rather than adding scene IDs, weather-specific components or particle timers to renderers.
- For a looping snowfall asset, `tooling/animate-scene-snow.py STATIC.webp ANIMATED.webp --ground-y ROW` preserves the static art and exports a 12-second animated WebP. This is offline asset preparation; hosts only select the supplied image. Check temporal looping, ordinary horizontal repeats and bundle size as well as static seams. Validate playback in the target host; passing builds alone does not establish animated-image support on every platform.
- `landmark` has `uri`, `width`, `height`. It is drawn once with `sceneLayout(..., false)`, centered using viewport width and scaled using scene height. Do not route it through a repeated background layer.
- `floor` has `uri`, `width`, `height`, `groundY`, optional `mirror`. Set `mirror: false` explicitly for new normally repeating floors; omitted means true for legacy strips. Renderers must respect that setting rather than hardcode floor reflection.
- Day and night must agree on layout and ground registration. Match canvas dimensions where practical. In the bundled reference all canvases are 816×272 and `groundY` is 250; those are reference measurements, not universal constants.
- Runtime images are WebP. Preserve alpha when converting/resizing landmarks and floors; inspect the exported runtime files, not only the large generated originals. Existing import tooling caps scene height at 272 for compact delivery. Use suitable dimensions for actual display density and fine pixel detail.
- Keep rejected candidates and unregistered WebP/GIF files outside `packages/assets`: the core test rejects unused runtime images. Temporary generated PNGs and previews do not belong in the runtime scene folder.

The current layer order is background → unique landmark → pet shadows → pets → foreground floor. The floor's `groundY` determines the feet line when present. Its upper decorative protrusions can be irregular, but the solid base must support the feet consistently across the full width. Check every source's real alpha; a black viewer background does not establish transparency.

## Host wiring

- Shared layout: `packages/core/src/scene-layout.ts`; size defaults: `packages/core/src/scene-size.ts`.
- VS Code renderer: `apps/vscode/src/webview/scene.tsx`.
- Orca renderer: `apps/orca/src/scene.tsx`.
- Paseo renderer: `apps/paseo/src/client/pets.tsx` and `scene-layer.tsx`.
- For a new scene, add its ID and matching display label to `apps/vscode/package.json` and `apps/orca/orca-plugin.json`. Preserve array alignment and existing defaults unless the user requested a default change. Paseo uses the shared definitions.
- Paseo inlines `packages/assets/scenes/**/*.webp` in `apps/paseo/src/client/assets.ts`. VS Code and Orca builds copy scene files. Verify any new layer is included by each host, not just present on disk.

Read actual character metadata and render code when preparing a preview. GIF canvas size differs from visible character bounds; use the existing `footOffset`, sizing, render-scale and shadow behavior instead of inventing new placement. Inspect current Naruto/Gojo or relevant requested pets; do not rely solely on the bundled snapshot after characters change.

## Verification

For an asset-only addition, run core tests and relevant host builds. For schema/renderer changes also run type checks and the renderer tests:

```sh
pnpm --filter @siberia-pets/core test
pnpm --filter vscode-pixel-pets test
pnpm typecheck
pnpm build
```

`pnpm test` runs the whole existing suite when needed. Keep scene-count expectations consistent when adding a scene. Add meaningful regression coverage when behavior changes: exactly one landmark at wide widths, correct layer order, URL resolution, host asset delivery and scenery reflection settings. Preserve unrelated legacy scene behavior. Do not write tests that just check prompt wording or claim artistic quality from layout arithmetic.

For visual verification, mount the actual scene component with real catalog GIFs and image URLs. Resize the same component, wait for images and layout, and capture current day/night outputs. Inspect the full wide composition and enlarged seams, including a normal repeat with no overlays hiding the joint. On fractional scales verify no blank pixel gap. Report separately what was tested in the component and what was checked in a running host app.

Rebuild after asset or configuration changes. In a running VS Code development window, `Developer: Reload Window` loads the updated extension build. Do not install or publish packages as part of merely generating a scene unless the user authorized that step.
