# Seam repair and acceptance

Use this for horizontally repeating backgrounds and independent foreground floors. Review the exported runtime files, not only the large generator output.

## Identify the defect

Render three copies in the same orientation. Mark the exact joins, then inspect each join without the marks at native size and at least 2×. Include the whole scene height: sky and wires, distant layers, trunks and branches, snow/rocks, walking surface and floor alpha. Frame the crops around the join so objects on both sides are visible.

Trace the drawing across the boundary. A tree can cross a tile edge, but its trunk, branch tiers and snow caps must form one believable tree when the next copy is beside it. Reject half-trunks fused to a different tree, disconnected needles, vertically sliced snow mounds, broken paving and sudden color/value changes. No blank pixels is only a coverage check. It cannot pass these defects.

Repeated intact houses or trees can create cadence on a wide panel. Describe that separately; never use cadence to excuse a sliced object. Do not infer acceptance from the user liking the standalone composition.

## Repair with the join visible

When direct edge editing leaves a split object, use a cyclic horizontal offset to put the original left/right join inside one image, normally at its center. Both sides of the damaged object must be visible to the image editor at once. Prepare the input without rescaling or reflecting its parts; record the exact shift so it can be reversed. Use the available image-generation/editing workflow for the actual drawing repair, respecting that tool's input-preparation rules.

Identify the offset image as the edit target. Describe the concrete defect and limit the repair to its local region. Preserve the selected camera, composition, building scale, density, walking-zone proportions, palette and ground registration. The offset image's outer boundaries usually cut a previously continuous object; tell the editor to preserve those boundaries rather than “fixing” them too. Do not fill the join with blur, a blank strip, mirrored trees or an unrelated new composition.

Restore the original tile position using the recorded inverse shift. Compare against the selected scene, export the runtime version, and inspect:

- Both joins of three normal repeats, with and without guides.
- The interior location where the offset image's outer edges now meet. A repaired grove does not pass if a new cut appeared through the central house, roof, wire or pavement.
- The real component at narrow and wide sizes, including a fractional scale. Check the floor independently and with pets.

If either the old join or a new interior join fails, repair it and repeat these checks. Preserve the original and rejected candidates outside the runtime directory. Do not replace a failed runtime scene with another unchecked candidate.

Fix and accept one coherent lighting mode before deriving the other. Use the repaired geometry as the edit target for relighting; an older day/night image may supply palette only, because its broken silhouettes must not return. Recheck both modes after export even when the prompt requested unchanged geometry.

## Evidence before calling it ready

Save current seam crops and the real-component preview. Report separately: tile coverage, continuity of the drawing, and naturalness of repetition. Passing tests or matching edge pixels supports only the claim actually measured. A visually broken join blocks a “ready” claim even when every automated check passes.

If the editor cannot finish the repair, show the failing crop, state the remaining defect and leave the candidate unfinished. Do not silently integrate it or weaken the acceptance criterion to end the task.
