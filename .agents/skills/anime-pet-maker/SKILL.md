---
name: anime-pet-maker
description: Create or edit Siberia Pets anime companions, their eight pixel animations and shared catalog entries for VS Code, Paseo, Orca and web. Use for sprites, outfits, proportions, pickup, falling and tossing a ball. Excludes ChatGPT Work Pets and standalone illustrations.
---

# Anime Pet Maker

Work from the Siberia Pets repository root. Read `packages/core/src/anime-data.ts` and inspect the relevant GIFs before editing. The shared catalog and behavior graph drive all four hosts.

## Preserve the model

Inspect [the Naruto atlas](assets/reference.png) for the base grid, compact proportions, deliberate pixel clusters, dark plum outlines and restrained colors. Use the user's reference for identity. For an existing pet, use its own original GIFs as the primary model. Inspect `packages/assets/anime/vlad/default/` for an example of a complete set.

At **80×80** measure the visible height, head width, crown to chin, eye line, chin to clothing hem and hem to soles. Include these proportions and the character's own features in the image prompt. Measure bulky hats, hair and accessories separately. A matching total height can hide a smaller head and much longer legs. Compare the same pet at identical scale in idle and in each new action.

Use the available ImageGen tool for fresh full-body poses with genuine transparency. Ask for the same face, outfit, palette, pixel density, limb lengths and silhouette throughout. Regenerate a drifting pose using the original as reference. Avoid cutting up and rotating limbs, stretching body parts or warping an idle sprite to simulate motion. Technical cropping, registration, uniform scaling and palette matching belong in export.

## Preview and approval

For a new character or visual redesign, show the first image or atlas before generating further variants or additional animation assets. Keep candidates, templates and previews in a temporary directory. A native-size or animated preview is fine. Identify visible defects. Wait for the user's actual approval before changing runtime assets, the catalog or provenance. If the first result is a full atlas, show it directly.

Clear approval authorizes finishing that direction and integrating it. Requested changes to the design call for another preview. Reopen approval only if the appearance changes materially. Narrow requested repairs and size adjustments to an approved design can proceed directly. Follow explicit session instructions about approval and batch scope.

## Generate the poses

For a new pet, prepare five base actions and three interactions. Prefer two sheets with four equal columns and clear margins. A combined eight-row sheet also works in the order below. Use complete isolated figures without text, cell borders, ground, shadows, cursor, strings or scenery. Inspect the grid before slicing.

| Row and GIF     | Action from left to right                                                                                                                                                 | Typical frame delays in ms |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| 1 · `idle`      | Rest, inhale, blink, exhale                                                                                                                                               | 250 × 4                    |
| 2 · `walk`      | Four right-facing phases with opposite arm and foot swings                                                                                                                | 130 × 4                    |
| 3 · `run`       | Right-facing push-off, flight, opposite push-off, flight                                                                                                                  | 100 × 4                    |
| 4 · `sleep`     | Lying down throughout, breathing gently                                                                                                                                   | 330 × 4                    |
| 5 · `happy`     | Anticipation, gesture, peak, recovery. Specify a jump or grounded gesture                                                                                                 | 170 × 4                    |
| 6 · `held`      | Shoulders up, loose hands, gentle countertilt. Left foot lifts, feet apart, right foot lifts, relaxed return. Keep both short legs visibly separate even in passing poses | 210, 150, 210, 150         |
| 7 · `fall`      | Arms spread for balance, clothes and hair lift, knees alternate. Preserve the usual eye shape                                                                             | 140, 110, 140, 110         |
| 8 · `with_ball` | Ball in an open palm, release, peak, descent. Follow the ball with the eyes and head                                                                                      | 200, 150, 250, 150         |

On the separate interactions sheet, rows 6–8 become rows 1–3. Show exactly one small green ball in every frame of `with_ball` only. Keep its size and palette consistent with `packages/core/src/ball-sprite.ts`. Preserve the gap between the ball and the hand in flight. The descent should loop smoothly back to the open palm.

For existing pets, change only the requested actions. Build a separate reference grid for each pet from its own idle and happy GIFs. The following commands use the workspace's Next.js installation of Sharp. Replace `vlad` with the pet ID or point the helper at temporary base GIFs.

```sh
skill=.agents/skills/anime-pet-maker
work=$(mktemp -d)
node "$skill/scripts/interaction-template.cjs" packages/assets/anime/vlad/default "$work/template.png"
```

Inspect the template and supply it to ImageGen as the model and grid for the three new actions. Use the original color palette for GIF export where practical. Keep the existing five GIFs unchanged when adding interactions.

## Export and verify

Export transparent 80×80 GIFs with horizontal 320×80 working strips and a foot anchor of 75. On macOS the [Swift extractor](scripts/extract-atlas.swift) uses AppKit and ImageIO. With the two generated sheets saved under `$work`, run these from the root.

```sh
swift -module-cache-path "$work/cache" "$skill/scripts/extract-atlas.swift" "$work/base.png" "$work/out" --layout=base
swift -module-cache-path "$work/cache" "$skill/scripts/extract-atlas.swift" "$work/interactions.png" "$work/out" --layout=interactions
```

- Use `--layout=full` for the combined 4×8 sheet or `--layout=interactions` for the 4×3 sheet. The default is `base` (4×5). The helper expects approximately square cells. Check row boundaries, detached accessories and alpha after export.
- For a grounded happy pose use `--grounded-happy`. Use `--scale=0.90` for a 10% reduction of the entire sheet. Use `--aligned` for a sheet already registered on a uniform grid, to preserve its offsets and airborne phases. Leave scale at 1 for an exact grid.
- On other platforms use an available image tool with the same layout, transparency, alignment, frame delays and loop rules. Custom clips can have intermediate frames. Preserve their timing when editing.
- Keep the head steady when held, the feet planted for tosses and each detached ball in its original position relative to the body. Inspect all frames for stray pixels, clipping, duplicated poses, palette drift, sliding feet or jumping at loop boundaries.
- For display-only resizing use the existing `renderScale` (default 1.25) and apply relative adjustments to the current value. For a requested asset resize, resample all eight GIFs uniformly with nearest-neighbor pixels around their anchor, preserving delays and loops.

## Integrate and test

Copy only approved runtime GIFs to `packages/assets/anime/<id>/default/`. Keep source art and previews temporary unless requested. Add a new entry using `...animeSprites('<id>')` in `packages/core/src/anime-data.ts`, with the requested `name` and `behavior`. Preserve spelling, case and saved IDs (`anime:<id>:default`). Follow a neighboring Anime entry for speed and weights. Keep the existing provenance notices and record new artwork in `packages/assets/licenses/`.

Only idle, walk, run, sleep and happy receive autonomous weights. Idle lasts 5 seconds, walk 10, run 4 and sleep 20. Set `happyDuration` to one cycle in seconds, measured from the actual GIF. The shared graph in `packages/core/src/behavior-data.ts` maps pickup to `held`, release to `dropped` using `fall.gif`, and pursuit to `chase` using `run.gif`. On contact, enter `idleWithBall` immediately and loop `with_ball.gif` for four 750 ms cycles (3 seconds) before idle. All eight GIFs loop. Keep physics, ball ownership and rendering in the shared engine.

For a new pet or changed idle silhouette, run `node tooling/import-shadow-bounds.cjs` and inspect the resulting diff in `packages/core/src/shadow-bounds.ts`. Check the catalog, behavior and host builds.

```sh
pnpm --filter @siberia-pets/core test
pnpm typecheck
pnpm build
```

Check a light, dark and narrow scene. Compare with a neighboring pet, drag and release, re-grab during a drop, throw a ball and watch through the return to idle. Confirm there is never a second scene ball at contact. Keep shared assets in the monorepo. Rebuild installable packages when requested. Publishing or installing needs authorization.

Report the result, previews, actual checks and any gaps in the user's language. For generated art include the tool and prompt or a link to it.
