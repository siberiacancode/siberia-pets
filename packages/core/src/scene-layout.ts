export interface SceneMetrics {
  groundY: number;
  height: number;
  width: number;
}

/** A scene is never taller than its width divided by this, so narrow sidebars show more of a panorama. */
export const MIN_SCENE_ASPECT = 3;

export const sceneHeight = (preferred: number, viewportWidth: number) =>
  Math.max(56, Math.min(preferred, Math.round(viewportWidth / MIN_SCENE_ASPECT)));

// All layers share one coordinate system. Width never determines scale.
// A landmark uses repeat=false: one centered image even when the viewport spans many tiles.
export function sceneLayout(
  metrics: SceneMetrics,
  viewportWidth: number,
  viewportHeight: number,
  repeat = true
) {
  const scale = viewportHeight / metrics.height;
  const tileWidth = metrics.width * scale;
  // One copy sits in the middle of the viewport, so the centre of a panorama is what shows first.
  const centre = (viewportWidth - tileWidth) / 2;
  const startIndex = repeat ? -Math.ceil(centre / tileWidth) : 0;
  const count = repeat
    ? Math.max(1, Math.ceil((viewportWidth - (centre + startIndex * tileWidth)) / tileWidth))
    : 1;
  const indices = Array.from({ length: count }, (_, i) => startIndex + i);
  const tiles = indices.map((k) => centre + k * tileWidth);
  return {
    tileWidth,
    tileHeight: viewportHeight,
    ground: (metrics.height - metrics.groundY) * scale,
    tiles,
    // Fractional tile edges leave a hairline seam where the browser anti-aliases both images.
    // Draw each tile from a whole pixel and reach 1px under the next one so neighbours overlap.
    // `odd` marks every other copy, counted from the centred one, for panoramas that are mirrored.
    drawTiles: tiles.map((left, i) => {
      const start = Math.floor(left);
      return {
        left: start,
        width: Math.ceil(left + tileWidth) - start + 1,
        odd: Math.abs(indices[i]) % 2 === 1
      };
    })
  };
}
