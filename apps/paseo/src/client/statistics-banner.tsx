import type { PluginTheme } from '@getpaseo/plugin';
import type { PetRankingEntry, SceneLayers } from '@siberia-pets/core';
import type { ReactNode } from 'react';

import { footOffset, sceneThumbnail } from '@siberia-pets/core';
import { useState } from 'react';
import { Image, View } from 'react-native';

import { SceneLayer } from './scene-layer';

interface BannerProps {
  children: ReactNode;
  colors: PluginTheme['colors'];
  compact: boolean;
  entries: PetRankingEntry[];
  layers: SceneLayers | null;
}

export const StatisticsBanner = ({ children, colors, compact, entries, layers }: BannerProps) => {
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const { width, height } = bounds;
  const floor = layers?.floor ?? layers;
  const ground = floor ? height * (1 - floor.groundY / floor.height) : height * 0.13;
  const size = Math.floor(Math.min(height * 0.72, (width * 0.75) / entries.length));
  return (
    <View
      style={{
        minHeight: compact ? 122 : 154,
        justifyContent: 'center',
        backgroundColor: colors.surface1,
        overflow: 'hidden'
      }}
    >
      <View
        aria-hidden
        pointerEvents='none'
        style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: '60%' }}
        onLayout={({ nativeEvent: { layout } }) => setBounds(layout)}
      >
        {layers &&
          width > 0 &&
          height > 0 &&
          sceneThumbnail(layers, width, height).map((layer) => (
            <SceneLayer key={layer.uri} {...layer} />
          ))}
        {/* Fade into the title in the current theme on both native and web. */}
        {layers && (
          <View style={{ width: '40%', height: '100%', flexDirection: 'row' }}>
            {Array.from({ length: 32 }, (_, i) => (
              <View
                key={i}
                style={{ flex: 1, backgroundColor: colors.surface1, opacity: 1 - i / 32 }}
              />
            ))}
          </View>
        )}
        <View
          style={{
            position: 'absolute',
            left: '25%',
            right: 0,
            bottom: ground,
            flexDirection: 'row',
            justifyContent: 'center'
          }}
        >
          {entries.map(({ pet, species }) => (
            <Image
              key={pet.id}
              style={{
                width: size,
                height: size,
                top: footOffset(species, size),
                transform: [{ scaleX: -1 }]
              }}
              resizeMode='contain'
              source={{ uri: species.idle }}
            />
          ))}
        </View>
      </View>
      <View style={{ width: '55%', padding: compact ? 14 : 26, gap: 5 }}>{children}</View>
    </View>
  );
};
