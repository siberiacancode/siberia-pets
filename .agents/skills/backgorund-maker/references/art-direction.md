# Art direction and prompt guidance

## What the reference means

The bundled Sakura Courtyard snapshot contains two repeating gardens, two unique transparent shrine/sakura groupings and two independent transparent floor strips. `scene-with-pets.png` records how the layers look with real sprites at several widths. The files are a style and composition reference, not a guarantee of invisible repeat boundaries. Recheck seams in every new candidate, including edits derived from this snapshot.

The desired family resemblance is detailed pixel-anime/JRPG art: confident dark plum outlines, readable shapes, deliberate clusters of shading, finely drawn foliage and roots, textured stone, attractive architecture, warm local lighting and cooler depth layers. Character packs have different native grids; choose a coherent apparent scale and review the combination rather than forcing everything onto one coarse grid.

Keep the environment interesting when viewed by itself. Use calmer values immediately behind the pets while preserving detail around them. Depth, grouped shadows and a controlled palette work better than removing objects or emptying the ground. Keep paths plausible for side-on walking: a continuous ground line, scenery behind the pets, and only shallow foreground occlusion.

## Lessons from rejected versions

| Failure                                                | Better decision                                                                                                                      |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Huge square blossom blocks and featureless earth       | Preserve nuanced silhouettes and rich detail; match outlines and shading instead of merely enlarging pixels.                         |
| Beautiful background checked without actual sprites    | Inspect native GIFs before generation and place the actual files in the real renderer afterward.                                     |
| Shrine baked into a repeated panorama                  | Extract a transparent unique landmark; continue only garden/environment to either side.                                              |
| Mirroring used to make edge pixels identical           | Design ordinary wraparound; reject paired trunks, fused buildings and kaleidoscopic decorations.                                     |
| Entire scene regenerated for a border repair           | Keep the original framing and subject scale; reject unrelated changes even if the border looks cleaner.                              |
| Shrine shrunk, empty paving and fence extended         | Preserve close, lush composition and walking-zone proportions.                                                                       |
| Floor approximated by a background crop                | Supply a real independent alpha floor aligned to the ground.                                                                         |
| Zero gaps or zero boundary difference called “perfect” | Inspect visual continuity, composition and repeat logic independently.                                                               |
| Sliced fir/snow at a join excused as wallpaper cadence | Reject the broken drawing; offset the join into the image center, repair locally, then check the restored tile's joins and interior. |
| Old preview shown after the runtime changed            | Re-render the current candidate and identify whether it uses a real component or an approximation.                                   |

These are decisions for this project's requested style. Do not turn them into a demand that every scene has cherry blossoms, shrines or the same palette.

## Prompt patterns

Adapt subject and composition to the user's request. State what is allowed to change and what must remain. These patterns are not evidence that the generator complied.

### Repeating environment

```text
Detailed pixel-anime game environment matching the supplied sprite/style references.
Theme: [requested place]. Repeatable content only; no unique main building baked in.
True horizontal wrap, repeated in the same orientation, no mirrored or bilateral arrangement.
At the left and right boundaries: compatible sky colors and cloud shapes, matching heights
of distant layers and ground, naturally continuing vegetation and paving.
Keep prominent trunks, architecture and boulders away from boundaries unless the drawing
explicitly continues them across the wrap. Preserve asymmetry and rich detail inside the tile.
Continuous side-on walking zone at [measured ground location], readable behind the pets.
Dark plum contours, grouped cel shading, coherent apparent pixel scale, atmospheric depth.
No pets, interface, lettering, border, blur or oversized primitive pixel blocks.
```

### Unique landmark

```text
Isolate/design [main subject] as one transparent centered game layer.
Preserve [composition, subject scale, identity, lights, roots/foundation].
Remove sky, distant environment and broad pavement. Keep real alpha through silhouette gaps.
Complete the outer silhouettes; no straight edge cutoffs or colored matte fringes.
Align bases with [environment's coordinate/ground system]. Same scene-height canvas.
This grouping appears once. Do not repeat, mirror or add duplicate main buildings.
Match environment and actual sprite contour/shading style. No pets or baked shadows.
```

### Foreground floor

```text
Independent RGBA foreground floor matching [environment material and lighting].
Mostly transparent scene-height canvas; shallow continuous solid ground along the bottom.
Small irregular top silhouette with [petals/moss/pebbles appropriate to the scene].
Compatible normal left/right wrap, no symmetrical ornament, no isolated tall obstacle.
Solid base reaches the bottom across the width; preserve real transparency above it.
Occlude only the pets' feet, not bodies. No scenery, characters, fake checkerboard or matte.
```

### Day/night edit

```text
Change only time of day to [lighting]. Preserve geometry, pixel scale, canvas, object positions,
edge structure, silhouettes, alpha and ground height. Match all layers' palette and illumination.
Do not redesign, zoom out, move the landmark or enlarge the walking zone.
```

For seam-only edits, read [seam repair and acceptance](seam-repair.md). Limit the changed region and preserve the selected composition. When the target is cyclically offset, the repair region is the former join inside the image, and its outer boundaries must be preserved. Compare the output before integrating: a compliant-looking prompt can still produce a full redraw or move the defect elsewhere.
