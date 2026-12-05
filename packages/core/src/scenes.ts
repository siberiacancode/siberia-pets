// Scene images: repeating panorama, optional unique landmark, and optional floor in front of pets.
// Paths are inside packages/assets. Import new scenes with tooling/import-scenes.py.

export interface SceneImage {
  /** Path inside packages/assets, or its URL once resolved. */
  uri: string;
  width: number;
  height: number;
}

export interface FloorLayer extends SceneImage {
  /** Existing floor strips mirror by default; tileable strips can repeat normally. */
  mirror?: boolean;
  /** Row of the strip where pets stand: its first solid row. */
  groundY: number;
}

export interface SceneLayers {
  /** Animated asset used instead of the static background when motion is allowed. */
  animatedBackground?: string;
  /** Path inside packages/assets, or its URL once resolved. */
  background: string;
  width: number;
  height: number;
  /** Row of the panorama where pets stand when the scene has no floor strip. */
  groundY: number;
  /** Mirror every other copy so the edges of a panorama that is not seamless still meet. */
  mirror: boolean;
  /** Ground strip drawn over the pets' feet; laid out on its own, with the same height as the scene. */
  floor?: FloorLayer;
  /** Unique centered scenery behind pets, scaled with scene height and never repeated. */
  landmark?: SceneImage;
}

export const sceneDefinitions: readonly {
  id: string;
  name: string;
  dark: SceneLayers | null;
  light: SceneLayers | null;
}[] = [
  { id: 'none', name: 'None', dark: null, light: null },
  {
    id: 'ancient-ruins',
    name: 'Ancient Ruins',
    dark: {
      background: 'scenes/ancient-ruins/dark.webp',
      width: 1646,
      height: 272,
      groundY: 248,
      mirror: true,
      floor: {
        uri: 'scenes/ancient-ruins/dark-floor.webp',
        width: 1632,
        height: 272,
        groundY: 246
      }
    },
    light: {
      background: 'scenes/ancient-ruins/light.webp',
      width: 1646,
      height: 272,
      groundY: 248,
      mirror: true,
      floor: {
        uri: 'scenes/ancient-ruins/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 246
      }
    }
  },
  {
    id: 'autumn-forest',
    name: 'Autumn Forest',
    dark: {
      background: 'scenes/autumn-forest/dark.webp',
      width: 427,
      height: 272,
      groundY: 243,
      mirror: false,
      floor: {
        uri: 'scenes/autumn-forest/dark-floor.webp',
        width: 1632,
        height: 272,
        groundY: 249
      }
    },
    light: {
      background: 'scenes/autumn-forest/light.webp',
      width: 427,
      height: 272,
      groundY: 243,
      mirror: false,
      floor: {
        uri: 'scenes/autumn-forest/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 249
      }
    }
  },
  {
    id: 'crystal-cave',
    name: 'Crystal Cave',
    dark: {
      background: 'scenes/crystal-cave/dark.webp',
      width: 1698,
      height: 272,
      groundY: 254,
      mirror: true,
      floor: { uri: 'scenes/crystal-cave/dark-floor.webp', width: 1632, height: 272, groundY: 254 }
    },
    light: {
      background: 'scenes/crystal-cave/light.webp',
      width: 1698,
      height: 272,
      groundY: 254,
      mirror: true,
      floor: {
        uri: 'scenes/crystal-cave/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 253
      }
    }
  },
  {
    id: 'cyberpunk-city',
    name: 'Cyberpunk City',
    dark: {
      background: 'scenes/cyberpunk-city/dark.webp',
      width: 1660,
      height: 272,
      groundY: 258,
      mirror: true,
      floor: {
        uri: 'scenes/cyberpunk-city/dark-floor.webp',
        width: 1632,
        height: 272,
        groundY: 249
      }
    },
    light: {
      background: 'scenes/cyberpunk-city/light.webp',
      width: 1660,
      height: 272,
      groundY: 258,
      mirror: true,
      floor: {
        uri: 'scenes/cyberpunk-city/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 251
      }
    }
  },
  {
    id: 'desert',
    name: 'Desert',
    dark: {
      background: 'scenes/desert/dark.webp',
      width: 1646,
      height: 272,
      groundY: 246,
      mirror: true,
      floor: { uri: 'scenes/desert/dark-floor.webp', width: 1632, height: 272, groundY: 255 }
    },
    light: {
      background: 'scenes/desert/light.webp',
      width: 1646,
      height: 272,
      groundY: 246,
      mirror: true,
      floor: { uri: 'scenes/desert/light-floor.webp', width: 1632, height: 272, groundY: 256 }
    }
  },
  {
    id: 'golden-cavern',
    name: 'Golden Cavern',
    dark: {
      background: 'scenes/golden-cavern/dark.webp',
      width: 1646,
      height: 272,
      groundY: 250,
      mirror: true,
      floor: {
        uri: 'scenes/golden-cavern/dark-floor.webp',
        width: 1632,
        height: 272,
        groundY: 253
      }
    },
    light: {
      background: 'scenes/golden-cavern/light.webp',
      width: 1646,
      height: 272,
      groundY: 250,
      mirror: true,
      floor: {
        uri: 'scenes/golden-cavern/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 254
      }
    }
  },
  {
    id: 'japanese-room',
    name: 'Japanese Room',
    dark: {
      background: 'scenes/japanese-room/dark.webp',
      width: 816,
      height: 272,
      groundY: 239,
      mirror: false,
      landmark: { uri: 'scenes/japanese-room/dark-landmark.webp', width: 816, height: 272 },
      floor: {
        uri: 'scenes/japanese-room/dark-floor.webp',
        mirror: false,
        width: 816,
        height: 272,
        groundY: 239
      }
    },
    light: {
      background: 'scenes/japanese-room/light.webp',
      width: 816,
      height: 272,
      groundY: 239,
      mirror: false,
      landmark: { uri: 'scenes/japanese-room/light-landmark.webp', width: 816, height: 272 },
      floor: {
        uri: 'scenes/japanese-room/light-floor.webp',
        mirror: false,
        width: 816,
        height: 272,
        groundY: 239
      }
    }
  },
  {
    id: 'japanese-room-pixel',
    name: 'Japanese Room Pixel',
    dark: {
      background: 'scenes/japanese-room-pixel/dark.webp',
      width: 384,
      height: 128,
      groundY: 118,
      mirror: false,
      landmark: { uri: 'scenes/japanese-room-pixel/dark-landmark.webp', width: 384, height: 128 },
      floor: {
        uri: 'scenes/japanese-room-pixel/dark-floor.webp',
        mirror: false,
        width: 384,
        height: 128,
        groundY: 118
      }
    },
    light: {
      background: 'scenes/japanese-room-pixel/light.webp',
      width: 384,
      height: 128,
      groundY: 118,
      mirror: false,
      landmark: { uri: 'scenes/japanese-room-pixel/light-landmark.webp', width: 384, height: 128 },
      floor: {
        uri: 'scenes/japanese-room-pixel/light-floor.webp',
        mirror: false,
        width: 384,
        height: 128,
        groundY: 118
      }
    }
  },
  {
    id: 'japanese-village',
    name: 'Japanese Village',
    dark: {
      background: 'scenes/japanese-village/dark.webp',
      width: 1655,
      height: 272,
      groundY: 252,
      mirror: true,
      floor: {
        uri: 'scenes/japanese-village/dark-floor.webp',
        width: 1632,
        height: 272,
        groundY: 258
      }
    },
    light: {
      background: 'scenes/japanese-village/light.webp',
      width: 1655,
      height: 272,
      groundY: 252,
      mirror: true,
      floor: {
        uri: 'scenes/japanese-village/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 258
      }
    }
  },
  {
    id: 'magic-forest',
    name: 'Magic Forest',
    dark: {
      background: 'scenes/magic-forest/dark.webp',
      width: 1650,
      height: 272,
      groundY: 252,
      mirror: true,
      floor: { uri: 'scenes/magic-forest/dark-floor.webp', width: 1632, height: 272, groundY: 253 }
    },
    light: {
      background: 'scenes/magic-forest/light.webp',
      width: 1650,
      height: 272,
      groundY: 252,
      mirror: true,
      floor: {
        uri: 'scenes/magic-forest/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 253
      }
    }
  },
  {
    id: 'new-year-town',
    name: 'New Year Town',
    dark: {
      background: 'scenes/new-year-town/dark.webp',
      animatedBackground: 'scenes/new-year-town/dark-animated.webp',
      width: 816,
      height: 272,
      groundY: 253,
      mirror: false,
      landmark: { uri: 'scenes/new-year-town/dark-landmark.webp', width: 816, height: 272 },
      floor: {
        uri: 'scenes/new-year-town/dark-floor.webp',
        width: 816,
        height: 272,
        groundY: 253,
        mirror: false
      }
    },
    light: {
      background: 'scenes/new-year-town/light.webp',
      animatedBackground: 'scenes/new-year-town/light-animated.webp',
      width: 816,
      height: 272,
      groundY: 253,
      mirror: false,
      landmark: { uri: 'scenes/new-year-town/light-landmark.webp', width: 816, height: 272 },
      floor: {
        uri: 'scenes/new-year-town/light-floor.webp',
        width: 816,
        height: 272,
        groundY: 253,
        mirror: false
      }
    }
  },
  {
    id: 'new-york-city',
    name: 'New York City',
    dark: {
      background: 'scenes/new-york-city/dark.webp',
      width: 1655,
      height: 272,
      groundY: 253,
      mirror: true,
      floor: {
        uri: 'scenes/new-york-city/dark-floor.webp',
        width: 1632,
        height: 272,
        groundY: 243
      }
    },
    light: {
      background: 'scenes/new-york-city/light.webp',
      width: 1655,
      height: 272,
      groundY: 253,
      mirror: true,
      floor: {
        uri: 'scenes/new-york-city/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 245
      }
    }
  },
  {
    id: 'sakura-courtyard',
    name: 'Sakura Courtyard',
    dark: {
      background: 'scenes/sakura-courtyard/dark.webp',
      width: 816,
      height: 272,
      groundY: 250,
      mirror: false,
      landmark: { uri: 'scenes/sakura-courtyard/dark-landmark.webp', width: 816, height: 272 },
      floor: {
        uri: 'scenes/sakura-courtyard/dark-floor.webp',
        mirror: false,
        width: 816,
        height: 272,
        groundY: 250
      }
    },
    light: {
      background: 'scenes/sakura-courtyard/light.webp',
      width: 816,
      height: 272,
      groundY: 250,
      mirror: false,
      landmark: { uri: 'scenes/sakura-courtyard/light-landmark.webp', width: 816, height: 272 },
      floor: {
        uri: 'scenes/sakura-courtyard/light-floor.webp',
        mirror: false,
        width: 816,
        height: 272,
        groundY: 250
      }
    }
  },
  {
    id: 'sakura-forest',
    name: 'Sakura Forest',
    dark: {
      background: 'scenes/sakura-forest/dark.webp',
      width: 1646,
      height: 272,
      groundY: 245,
      mirror: true,
      floor: {
        uri: 'scenes/sakura-forest/dark-floor.webp',
        width: 1632,
        height: 272,
        groundY: 255
      }
    },
    light: {
      background: 'scenes/sakura-forest/light.webp',
      width: 1646,
      height: 272,
      groundY: 245,
      mirror: true,
      floor: {
        uri: 'scenes/sakura-forest/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 255
      }
    }
  },
  {
    id: 'space',
    name: 'Space',
    dark: {
      background: 'scenes/space/dark.webp',
      width: 1646,
      height: 272,
      groundY: 245,
      mirror: true,
      floor: { uri: 'scenes/space/dark-floor.webp', width: 1632, height: 272, groundY: 256 }
    },
    light: {
      background: 'scenes/space/light.webp',
      width: 1646,
      height: 272,
      groundY: 245,
      mirror: true,
      floor: { uri: 'scenes/space/light-floor.webp', width: 1632, height: 272, groundY: 258 }
    }
  },
  {
    id: 'tropical-beach',
    name: 'Tropical Beach',
    dark: {
      background: 'scenes/tropical-beach/dark.webp',
      width: 1646,
      height: 272,
      groundY: 245,
      mirror: true,
      floor: {
        uri: 'scenes/tropical-beach/dark-floor.webp',
        width: 1632,
        height: 272,
        groundY: 257
      }
    },
    light: {
      background: 'scenes/tropical-beach/light.webp',
      width: 1646,
      height: 272,
      groundY: 245,
      mirror: true,
      floor: {
        uri: 'scenes/tropical-beach/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 258
      }
    }
  },
  {
    id: 'winter-forest',
    name: 'Aurora Valley',
    dark: {
      background: 'scenes/winter-forest/dark.webp',
      width: 1646,
      height: 272,
      groundY: 246,
      mirror: true,
      floor: {
        uri: 'scenes/winter-forest/dark-floor.webp',
        width: 1632,
        height: 272,
        groundY: 255
      }
    },
    light: {
      background: 'scenes/winter-forest/light.webp',
      width: 1646,
      height: 272,
      groundY: 246,
      mirror: true,
      floor: {
        uri: 'scenes/winter-forest/light-floor.webp',
        width: 1632,
        height: 272,
        groundY: 256
      }
    }
  }
];
export type Scene = (typeof sceneDefinitions)[number];

/** Every scene image path. */
export const scenePaths: readonly string[] = sceneDefinitions.flatMap((scene) =>
  [scene.light, scene.dark].flatMap((layers) =>
    layers
      ? [
          layers.background,
          ...(layers.animatedBackground ? [layers.animatedBackground] : []),
          ...(layers.landmark ? [layers.landmark.uri] : []),
          ...(layers.floor ? [layers.floor.uri] : [])
        ]
      : []
  )
);

/** The scenes with image URLs from `resolve`, which turns a path inside packages/assets into a URL. */
export function createScenes(resolve: (path: string) => string): readonly Scene[] {
  const layers = (value: SceneLayers | null): SceneLayers | null =>
    value && {
      ...value,
      background: resolve(value.background),
      ...(value.animatedBackground
        ? { animatedBackground: resolve(value.animatedBackground) }
        : {}),
      ...(value.landmark
        ? { landmark: { ...value.landmark, uri: resolve(value.landmark.uri) } }
        : {}),
      ...(value.floor ? { floor: { ...value.floor, uri: resolve(value.floor.uri) } } : {})
    };
  return sceneDefinitions.map((scene) => ({
    ...scene,
    light: layers(scene.light),
    dark: layers(scene.dark)
  }));
}

/** Light or dark scene for a host surface color; null when the color is not a #rrggbb hex. */
export function sceneModeForColor(color: string): 'dark' | 'light' | null {
  const hex = color.replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 140 ? 'light' : 'dark';
}
