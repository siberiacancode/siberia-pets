---
name: animal-pet-maker
description: Build and verify 100×100 layered pixel animal animations for Siberia Pets using Dmitry Babin’s method. Use for new animals, remaking animal GIFs, repairing a gait or blink, or comparing a prototype against an existing pet. For issues affecting every monitor or pack, inspect the renderer first.
---

# Animal Pet Maker

Work from the Siberia Pets repository root with Node and workspace dependencies installed. The scripts use the same Sharp dependency as the web app. Put prototypes in a separate work directory, outside the runtime asset tree. Keep the existing pet available for comparison. Publication and releases belong to Dima.

## Reproduce the red fox

```sh
skill=.agents/skills/animal-pet-maker
work=$(mktemp -d)
node "$skill/scripts/build.cjs" "$skill/scripts/fox.cjs" \
  "$skill/assets/fox-idle.png" packages/assets/animals/fox/red "$work"
printf '%s\n' "$work/index.html"
```

Open the local index in a browser. The two players use the same elapsed time and each file's own delays. Use the arrows to step through the prototype and the layer tab to check occlusion. Keep the adjacent GIFs and atlas with the page for downloads.

## Adapt to another animal

1. **Study the source.** Decode original GIFs as complete frames including disposal, palette and delays. Choose an open-eyed idle frame without props. Record the silhouette, markings, joints and ground. Use one scale and origin for all actions. The project cell is 100 × 100, with feet ending on row 93 inclusive. Runtime footY is 94. Keep room for ears, tail, jump and ball.
2. **Freeze the target pose.** Draw the complete resting animal on the grid, using transparent black for empty pixels and opaque colors elsewhere. Save the selected pose as a separate RGBA PNG. For a redesign, compare this target visually against the old pet. The zero-difference check concerns reconstruction of the new pose. Keep its PNG fixed during rig edits.
3. **Build the rig.** Use [fox.cjs](scripts/fox.cjs) as a worked example. Copy into the work directory and replace anatomy, layers and motion tracks. Export CommonJS `{title, palette, pose}`. Palette values are six-digit RGB strings without #. `pose(action, zeroBasedIndex, blink)` returns back-to-front layers, each `{name, cells}` with a Map from `y*100+x` to palette key. Check both coordinates before flattening. Draw the hidden surfaces where joints separate. Keep face details in the head's coordinate system and lock the ball to the mouth from frame one. The [raster helper](scripts/raster.cjs) provides `image(raster(layers, palette)).png().toFile(path)` to snapshot a candidate before freezing it.
4. **Animate to [standard.json](assets/standard.json).** This timing data comes from Dmitry Babin's dino-method. Use its keys as phase labels, including fractional labels. Lock rows 84–99 in idle and with_ball. A blink changes only the eye mask. Stagger four feet for walking, add a flight phase to running, and check weight transfer. Give happy a crouch, push, apex, landing and recovery. Let paws hang in held and fan out in fall. The engine supplies vertical travel. Draw a folded pose for sleep. Animate the back while the head rests. Preserve pixel clusters and use integer offsets.
5. **Export and inspect.** Invoke the example command with the new rig, frozen target, baseline GIF directory and a fresh output directory. For a new species use a similar existing animal as a clearly identified visual baseline. The baseline must provide eight square GIFs named as in the standard. Check 64 px first, then 100 and 200 px. Watch full loops at normal speed and inspect feet, eyes, outline, ball contact and the last-to-first seam frame by frame. Check transparency between limbs. Fix the responsible layer or motion track and rerun.

The exporter checks the idle reconstruction, palette, silhouette connectivity, ground, planted feet and GIF decode against rendered pixels and delays. It exports 75 base poses in a 12 × 8 atlas, two blink alternatives, eight GIFs, model.json with the resting layers, report.json with measurements and the comparison page. Idle and with_ball each span ten cycles to schedule blinking. A single connected silhouette is expected here. For detached effects, validate the animal separately.

When integration is requested, keep the saved ID stable, use the catalog's sprite paths and register the actual geometry and happy duration. Regenerate shadow bounds and test the scene before replacing the prototype preview.
