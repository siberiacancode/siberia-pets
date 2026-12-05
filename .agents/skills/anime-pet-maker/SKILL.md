---
name: anime-pet-maker
description: Create or edit pixel anime companions for Siberia Pets and integrate their GIF animations into the shared catalog used by VS Code, Paseo and Orca. Use for character requests, sprite sheets, outfits and size adjustments; exclude ChatGPT Work Pets and standalone illustrations.
---

# Anime Pet Maker

The user supplies a character name or an edit request. Handle generation, preparation and integration without requiring a separate project configuration or source-art archive.

## Reference and style

Inspect [the Naruto reference atlas](assets/reference.png) before generating a character. It defines the style only: large head and small body, dark plum outlines, deliberate pixel clusters, restrained colors and clear silhouettes. Give the requested character their own recognizable hair, face and clothes. Match the reference's apparent scale at native size, accounting for bulky hair and hats.

## Show the first generation and wait for approval

For a new character or a visual redesign, use this order: **generate the first candidate → show it to the user → wait for their approval → prepare animations and integrate the approved direction**. Show the first generated image or atlas before generating further variants or additional animation assets. If the first output is already a full atlas, show that output; do not generate it again just to create an approval step. Briefly identify the character's appearance and any visible defects. Do not present an unverified candidate as finished.

Before approval, keep all candidates outside runtime assets. Saving images and preparing temporary native-size or animated previews are allowed; copying GIFs into `packages/assets/anime/`, registering or modifying catalog entries, replacing working sprites or changing project provenance files is not. A request to create a character authorizes generation, but does not by itself approve the generated appearance. Wait for an actual reply; elapsed time is not approval.

Clear approval of the shown candidate, such as “I like it,” “approved” or “use this,” authorizes continuing with that direction and its integration. Do not ask for the same approval again. Requested appearance changes are feedback: make them, show the revised candidate and wait for approval before integration. If later work materially changes the approved identity, proportions, outfit or style, show the revision for approval again.

After approval, finish the required animations, extraction, alignment and visual checks before integrating. Approval of appearance does not waive animation or transparency checks. A narrow repair explicitly requested for an already approved character, such as fixing frame alignment or applying a specified size factor while preserving its design, may proceed without reopening approval of that same design. Follow any explicit session instruction to skip or change this approval workflow.

## Monorepo integration

Work from the repository root. This skill and its reference are checked into `.agents/skills/anime-pet-maker`; no sibling repository or personal installation is required.

- Integrate only after the user has approved the shown visual candidate under the workflow above and the required quality checks pass. Before that, leave runtime sprites, the shared catalog and project provenance files unchanged.
- Register characters in `packages/core/src/anime-data.ts`. Each entry has `id`, a ready-to-display `name`, `frameWidth`, `frameHeight`, `footY`, weighted `behavior` and `frames` paths.
- Store runtime GIFs in `packages/assets/anime/<id>/{idle,walk,run,sleep,happy}.gif`. Catalog paths are relative to `packages/assets`, for example `anime/izede/idle.gif`.
- Use existing entries as the schema reference. Behavior has `speed`, weights for the five animations and `happyDuration` in seconds, measured as the sum of all frame delays in one cycle of the actual happy GIF/WebP. Do not use `holdMin`/`holdMax`: the shared engine fixes idle at 5 seconds, walk at 10, run at 4 and sleep at 20; happy lasts one animation cycle and returns to idle. Ordinary choices exclude the current action. Preserve requested name spelling and case: interfaces display `name` directly.
- The shared catalog in `packages/core/src/catalog.ts` turns entries into `Species` with IDs `anime:<id>:default`. `createWeightedBehavior` converts their weights to the common state graph. Keep generation independent of host interfaces; existing menus and build pipelines include registered characters automatically.
- Scenes and pixel shadows are supplied by the common renderer. Do not bake a ground, shadow or scenery into character images, or introduce a second engine or app.
- Keep source atlases, PNG strips and previews in a temporary directory unless the user requests permanent editable sources. The runtime consumes GIFs. Avoid adding unused GIFs: the core checks require every runtime sprite to be registered and used.
- Record new artwork provenance in `packages/assets/licenses/` alongside the existing Anime Pets notes when it is available. Preserve existing notices.

Keep stable IDs when editing an existing character so saved pets continue to resolve. If the user explicitly renames its ID or asset folder, update the catalog ID, directory and all frame paths together.

## New character

Use the available image-generation tool and follow its imagegen instructions. Supply the bundled atlas as style/grid reference and request genuine transparency. Preserve the character's identity across all frames.

For this atlas format, generate four columns and five rows, in this order:

1. Idle: neutral, inhale, blink, exhale.
2. Walk: four distinct right-facing poses, alternating feet and opposing arms.
3. Run: four right-facing athletic poses, alternating feet and airborne phases.
4. Sleep: lying down in every frame, gentle breathing.
5. Happy: anticipation, personality-specific gesture, peak, recovery. Specify a grounded wave or jump as appropriate.

Keep equal cells, consistent figure proportions and enough margin for every accessory. No labels, grid, drawn ground or baked shadows. Inspect the result; don't assume the generator obeyed the grid or poses.

Prepare transparent 64×64 frames, horizontal 256×64 strips, four-frame GIFs and a 64×64 preview when the engine uses this format. Standard FPS are 4/8/10/3/6, foot baseline 60. Follow the actual catalog if its contract differs. Match an occupied idle figure height near 45 pixels, then check visually beside the reference character.

A bundled macOS helper can extract a compatible generated atlas:

```text
swift -module-cache-path /tmp/anime-pet-maker-swift-cache .agents/skills/anime-pet-maker/scripts/extract-atlas.swift SOURCE_ATLAS TEMP_OUTPUT [--grounded-happy] [--scale=NUMBER]
```

The bundled helper requires macOS and Swift (AppKit and ImageIO). On another OS use an available image-processing tool to produce the same frame and GIF contract; do not assume Swift is available. Create the temporary output directory first. The helper uses nearest-neighbor sampling, keeps grounded feet at row 60 and raises airborne phases. It keeps only the largest opaque component in a cell: inspect that it has not discarded a detached accessory. It assumes this exact four-column/five-row format; adapt processing when necessary. Use a writable temporary module cache if Swift requires it.

After the user's visual approval and the required quality checks, copy only the five finished GIFs to `packages/assets/anime/<id>/` and register their paths and behavior in `packages/core/src/anime-data.ts`. Keep the generated strips and preview in the temporary output for inspection.

## Edit existing character

Read the current catalog entry and inspect the existing runtime images. Use those as the edit reference; the Naruto atlas remains the style guide. Change the requested feature while preserving other identity details, frame order, animation timing and grounded/airborne behavior.

For size-only requests, resample the current figure inside each frame with nearest-neighbor pixels, preserving the canvas, horizontal center and foot baseline. Apply the requested factor to the current size: another 5% reduction means current size × 0.95. Do not generate a different-looking character just to shrink it. Update all five runtime GIFs. If editable strips or previews were requested or are being used for this edit, update those too; small changes round to whole pixels.

## Finish

Verify transparency, all poses, loop continuity, direction and alignment. Compare the rendered result beside an existing character on light and dark backgrounds, including a narrow scene. From the repository root, run:

```sh
pnpm --filter @siberia-pets/core test
pnpm typecheck
pnpm build
```

The core check verifies registered files and behavior graphs; builds check host-specific asset delivery, including Orca's sprite packs. These checks do not prove visual quality: inspect the animations as well. If a live app or UI automation is unavailable, state which visual checks remain unverified.

Rebuild the installable package when that is part of the established task; do not publish or install it without authorization.

Report the character, meaningful change, preview/package paths and checks briefly in the user's language. For generated art, report the generation tool and prompt as required by its instructions, without creating a permanent project archive by default.
