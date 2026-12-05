---
name: backgorund-maker
description: Create or edit detailed pixel-anime backgrounds for Siberia Pets and integrate layered scenes into VS Code, Paseo and Orca. Use for pet scenery, ground layers, scene variants and repeat seams; exclude character sprites and standalone illustrations.
---

# Backgorund Maker

Create an environment in which the existing pets look like inhabitants of one game. Preserve the user's chosen composition and requested scope. Work from this repository; the skill includes its own reference snapshot.

## Reference first

Before generating, inspect [the rendered reference with real pets](assets/reference/scene-with-pets.png), the relevant [night](assets/reference/dark.webp) or [day](assets/reference/light.webp) garden, and the corresponding landmark and floor in `assets/reference/`. Inspect [Naruto](assets/reference/naruto-idle.gif) and [Gojo](assets/reference/gojo-idle.gif) at native size; use their actual pixels or decoded frames as generation references, not just character names. GIFs can be decoded for inspection when the viewer cannot display them.

The reference defines dense, detailed anime scenery, dark plum contours, grouped cel shading, expressive trees, warm lights and atmospheric depth. It does **not** make its particular tree, shrine, palette, 816×272 dimensions or edge pixels mandatory for every scene. Nor does it certify a new tile as seamless: every result needs visual verification. See [art direction and prompts](references/art-direction.md) when shaping a generation request.

## Preserve these decisions

- Match the sprites' drawing language without making the background primitive. Keep intricate foliage, roots, architecture, stones and lighting; reduce visual competition through value grouping, depth and a readable walking zone. Do not equate pixel art with oversized square blocks or remove detail to manufacture consistency.
- Generate a new scene under a new ID by default. Replace an existing scene only when requested. A seam repair changes the edge region, not the camera, subject size, amount of pavement or whole composition. Reject a generator result that turns a close, lush courtyard into a distant small building in an empty square.
- A scene that expands indefinitely needs repeatable **content**, not just touching image rectangles. Trees, rocks and paths can continue; a main house or shrine must not become a row of cloned or fused buildings.
- Do not use mirrored scenery as a seam repair. It creates paired trunks, duplicated lanterns and ornamental symmetry. For new tileable scenes set both background `mirror: false` and floor `mirror: false`. Leave unrelated legacy scenes alone. Only use reflection when the user explicitly chooses that appearance.
- Keep the front floor independent and genuinely transparent above its low ground strip. Do not substitute a crop of the background for a requested foreground layer. Preserve ground alignment and keep feet occlusion shallow.
- Never bake pets into scene assets. Compare using the actual project GIFs, not generated lookalikes.

## Design layers before generating

For a scene with a distinctive focal object, use:

1. A horizontally repeating garden/environment with no unique building baked into it. Repeat in the same orientation, with compatible sky, depth layers, plant silhouettes and ground at both edges.
2. An optional transparent `landmark`: the main shrine/house/tree grouping rendered **once**, centered and scaled with scene height. Keep outer silhouettes complete and check for straight alpha cutoffs, matte fringes and floating foundations.
3. Pets and their runtime shadows.
4. An independent transparent foreground floor, drawn above pets and shadows.

A forest or other environment with no unique focal object may omit the landmark. Do not force a shrine or this exact layer count into unrelated themes. Separate additional depth layers only when the requested result actually needs them.

Use the available image-generation tool and follow its imagegen instructions. Supply the reference images with explicit roles: style reference, current edit target, or composition reference. Request actual alpha for landmark and floor assets. Generate one coherent mode first, then make the other a lighting edit that preserves geometry and ground height. Inspect the result rather than assuming prompt constraints were followed. Do not silently switch to a paid API/CLI fallback if the built-in tool is unavailable.

## Show the first generation and wait for approval

For a new scene or a visual redesign, use this order: **generate the first candidate → show it to the user → wait for their approval → prepare and integrate the approved direction**. Show the first generated candidate before producing further variants, companion lighting modes or production layers. Explain briefly what it establishes and identify any visible defects; do not present an unverified candidate as finished.

Before approval, keep generated files outside the runtime asset directory. Saving candidates and preparing a temporary preview are allowed; copying them into `packages/assets/scenes/`, registering scenes, changing host scene lists or replacing working assets is not. A request to create a background authorizes generation, but does not by itself approve its appearance. Wait for an actual reply; elapsed time is not approval.

Clear approval of the shown candidate, such as “I like it,” “approved” or “use this,” authorizes continuing with that direction and its integration. Do not ask for the same approval again. Requested changes are feedback: make them, show the revised candidate and wait for approval before integration. If a later revision materially changes the approved composition or style, show it for approval again.

After approval, complete the remaining layers, lighting mode and quality checks before integrating. Approval of appearance does not waive seam, alpha or runtime checks. A narrow repair explicitly requested for an already approved scene, such as fixing its seams while preserving the composition, may proceed without reopening approval of that same design. Follow any explicit session instruction to skip or change this approval workflow.

## Inspect before integrating

Check candidates outside the runtime asset directory until selected. Preserve an original when making a local correction. A new generation is not automatically an improvement; compare it with the requested reference before replacing anything.

For every repeating background and floor, follow [seam repair and acceptance](references/seam-repair.md) before registering a new candidate or declaring an edited scene ready. Inspect the **actual neighboring pixels and shapes**, with normal left-to-right copies. A prompt saying “seamless,” matching boundary columns and passing no-gap layout tests do not establish continuous artwork.

**A visibly sliced trunk, disconnected branch or snow cap, abruptly cut rock/paving line, or vertical lighting step is a failed seam.** Do not downgrade it to “wallpaper cadence” or an acceptable minor limitation. Wallpaper cadence means recognizable intact motifs repeat; a broken object at their join is a separate defect. User approval of the scene's style/composition does not waive seam repair. Keep failed candidates outside runtime assets; for an already integrated scene, replace it only with a visually improved, checked candidate.

Read [project integration](references/project-integration.md) before registering or changing assets. Keep the existing renderer and shared catalog; do not introduce a separate preview-only engine as the production fix.

## Visual acceptance

Use the real scene component and real GIFs with the project's size, transparency, foot anchoring, shadows and floor order. An HTML approximation is useful for exploration, but identify it as an approximation. Do not certify host behavior from a generated mockup.

- Check day and night, a narrow sidebar and a wide panel. Include a fractional scale. Useful starting cases are 312×104, 408×136, 1177×127 and 1800×136; adapt to the feature being changed.
- Show at least three normal repeats of the exported runtime images and inspect **each** seam in crops centered on the exact join, at native size and enlarged, both with and without guides. Trace silhouettes, branches, snow and paving across the join; a contact sheet viewed only from afar is insufficient. Also inspect the unique landmark's left/right alpha boundaries and the floor separately.
- On the wide view, confirm exactly one landmark and no reflected scenery. Expansion should reveal more environment, not stretch the shrine or add clones. Check that the narrow crop retains the intended atmosphere and focal composition.
- Look for obvious wallpaper cadence, mirrored ornaments, cut objects, sudden lighting changes, transparency halos, broad repeated empty patches and mismatched paving. Review both pixel continuity and whether the place makes visual sense.
- Readability must come from the scene's design. Do not recolor or resize existing characters merely to hide a background mismatch unless the user requested that change.

If an audit fails, fix the candidate and repeat the relevant visual check. A cyclic-offset repair must also pass an interior check after restoring the original tile position: do not move the cut from the trees onto a house. If the available tool cannot achieve the repair, retain the best reviewable candidate outside runtime assets and explicitly report it as unfinished with the failing crop; do not call it ready, claim perfect seamlessness from tests, or substitute an already rejected composition. Do not keep changing unrelated art direction during retries.

Run the relevant checks from [project integration](references/project-integration.md). Report the scene ID, meaningful changes, current preview and asset paths, generation tool/prompts, checks and any remaining visual limitation in the user's language. Distinguish “no pixel gap,” “continuous artwork,” and “natural repetition”; do not call all three verified when only one was tested. Do not publish or install a plugin unless that is authorized.
