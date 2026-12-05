import type { sceneLayout } from '@siberia-pets/core';

import { memo } from 'react';
import { Image, View } from 'react-native';

/**
 * Draws one image across the scene. With `clipTop`, only the part below that row is drawn:
 * the panorama's own floor laid over the pets' feet.
 */
export const SceneLayer = memo(
  ({
    uri,
    geometry,
    mirror,
    clipTop = 0
  }: {
    uri: string;
    geometry: ReturnType<typeof sceneLayout>;
    mirror: boolean;
    clipTop?: number;
  }) => (
    <View
      style={{
        position: 'absolute',
        top: clipTop,
        right: 0,
        bottom: 0,
        left: 0,
        overflow: 'hidden'
      }}
      pointerEvents='none'
    >
      {geometry.drawTiles.map((tile) => (
        <Image
          key={tile.left}
          style={{
            position: 'absolute',
            left: tile.left,
            top: -clipTop,
            width: tile.width,
            height: geometry.tileHeight,
            transform: mirror && tile.odd ? [{ scaleX: -1 }] : undefined
          }}
          fadeDuration={0}
          resizeMode='stretch'
          source={{ uri }}
        />
      ))}
    </View>
  )
);
