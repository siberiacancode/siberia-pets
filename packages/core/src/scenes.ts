// Scene images: repeating panorama, optional unique landmark, and optional floor in front of pets.
// Paths are inside packages/assets. Import new scenes with tooling/import-scenes.py.

export interface SceneImage {
  /** Path inside packages/assets, or its URL once resolved. */
  uri: string;
  width: number;
  height: number;
}

export interface FloorLayer extends SceneImage {
  /** Ground artwork drawn behind pets rather than covering their feet. */
  behindPets?: boolean;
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
  /** Repeating middle-distance scenery, with its own native tile width. */
  midground?: SceneImage;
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
    light: {
      background: 'scenes/ancient-ruins/light.webp',
      width: 1010,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/ancient-ruins/light-midground.webp',
        width: 1010,
        height: 360
      },
      floor: {
        uri: 'scenes/ancient-ruins/light-floor.webp',
        width: 1010,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/ancient-ruins/dark.webp',
      width: 1010,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/ancient-ruins/dark-midground.webp',
        width: 1010,
        height: 360
      },
      floor: {
        uri: 'scenes/ancient-ruins/dark-floor.webp',
        width: 1010,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'autumn-forest',
    name: 'Autumn Forest',
    light: {
      background: 'scenes/autumn-forest/light.webp',
      width: 1032,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/autumn-forest/light-midground.webp',
        width: 1032,
        height: 360
      },
      floor: {
        uri: 'scenes/autumn-forest/light-floor.webp',
        width: 1032,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/autumn-forest/dark.webp',
      width: 1032,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/autumn-forest/dark-midground.webp',
        width: 1032,
        height: 360
      },
      floor: {
        uri: 'scenes/autumn-forest/dark-floor.webp',
        width: 1032,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'christmas-village',
    name: 'Christmas Village',
    light: {
      background: 'scenes/christmas-village/light.webp',
      width: 1096,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/christmas-village/light-midground.webp',
        width: 1238,
        height: 360
      },
      floor: {
        uri: 'scenes/christmas-village/light-floor.webp',
        width: 1112,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/christmas-village/dark.webp',
      width: 1096,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/christmas-village/dark-midground.webp',
        width: 1238,
        height: 360
      },
      floor: {
        uri: 'scenes/christmas-village/dark-floor.webp',
        width: 1112,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'crystal-cave',
    name: 'Crystal Cave',
    light: {
      background: 'scenes/crystal-cave/light.webp',
      width: 906,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/crystal-cave/light-midground.webp',
        width: 906,
        height: 360
      },
      floor: {
        uri: 'scenes/crystal-cave/light-floor.webp',
        width: 1198,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/crystal-cave/dark.webp',
      width: 906,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/crystal-cave/dark-midground.webp',
        width: 906,
        height: 360
      },
      floor: {
        uri: 'scenes/crystal-cave/dark-floor.webp',
        width: 1198,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'cyberpunk-city',
    name: 'Cyberpunk City',
    light: {
      background: 'scenes/cyberpunk-city/light.webp',
      width: 1104,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/cyberpunk-city/light-midground.webp',
        width: 880,
        height: 360
      },
      floor: {
        uri: 'scenes/cyberpunk-city/light-floor.webp',
        width: 356,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/cyberpunk-city/dark.webp',
      width: 1104,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/cyberpunk-city/dark-midground.webp',
        width: 880,
        height: 360
      },
      floor: {
        uri: 'scenes/cyberpunk-city/dark-floor.webp',
        width: 356,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'desert',
    name: 'Desert',
    light: {
      background: 'scenes/desert/light.webp',
      width: 1246,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/desert/light-midground.webp',
        width: 1246,
        height: 360
      },
      floor: {
        uri: 'scenes/desert/light-floor.webp',
        width: 1246,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/desert/dark.webp',
      width: 1246,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/desert/dark-midground.webp',
        width: 1246,
        height: 360
      },
      floor: {
        uri: 'scenes/desert/dark-floor.webp',
        width: 1246,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'golden-cavern',
    name: 'Golden Cavern',
    light: {
      background: 'scenes/golden-cavern/light.webp',
      width: 1032,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/golden-cavern/light-midground.webp',
        width: 1032,
        height: 360
      },
      floor: {
        uri: 'scenes/golden-cavern/light-floor.webp',
        width: 1032,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/golden-cavern/dark.webp',
      width: 1032,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/golden-cavern/dark-midground.webp',
        width: 1032,
        height: 360
      },
      floor: {
        uri: 'scenes/golden-cavern/dark-floor.webp',
        width: 1032,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'japanese-village',
    name: 'Japanese Village',
    light: {
      background: 'scenes/japanese-village/light.webp',
      width: 984,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/japanese-village/light-midground.webp',
        width: 984,
        height: 360
      },
      floor: {
        uri: 'scenes/japanese-village/light-floor.webp',
        width: 994,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/japanese-village/dark.webp',
      width: 984,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/japanese-village/dark-midground.webp',
        width: 984,
        height: 360
      },
      floor: {
        uri: 'scenes/japanese-village/dark-floor.webp',
        width: 994,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'magic-forest',
    name: 'Magic Forest',
    light: {
      background: 'scenes/magic-forest/light.webp',
      width: 1538,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/magic-forest/light-midground.webp',
        width: 1538,
        height: 360
      },
      floor: {
        uri: 'scenes/magic-forest/light-floor.webp',
        width: 1538,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/magic-forest/dark.webp',
      width: 1538,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/magic-forest/dark-midground.webp',
        width: 1538,
        height: 360
      },
      floor: {
        uri: 'scenes/magic-forest/dark-floor.webp',
        width: 1538,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'new-york-city',
    name: 'New York City',
    light: {
      background: 'scenes/new-york-city/light.webp',
      width: 1590,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/new-york-city/light-midground.webp',
        width: 1198,
        height: 360
      },
      floor: {
        uri: 'scenes/new-york-city/light-floor.webp',
        width: 1590,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/new-york-city/dark.webp',
      width: 1590,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/new-york-city/dark-midground.webp',
        width: 1198,
        height: 360
      },
      floor: {
        uri: 'scenes/new-york-city/dark-floor.webp',
        width: 1590,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'sakura-forest',
    name: 'Sakura Forest',
    light: {
      background: 'scenes/sakura-forest/light.webp',
      width: 914,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/sakura-forest/light-midground.webp',
        width: 894,
        height: 360
      },
      floor: {
        uri: 'scenes/sakura-forest/light-floor.webp',
        width: 914,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/sakura-forest/dark.webp',
      width: 914,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/sakura-forest/dark-midground.webp',
        width: 894,
        height: 360
      },
      floor: {
        uri: 'scenes/sakura-forest/dark-floor.webp',
        width: 914,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'tropical-beach',
    name: 'Tropical Beach',
    light: {
      background: 'scenes/tropical-beach/light.webp',
      width: 1012,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/tropical-beach/light-midground.webp',
        width: 904,
        height: 360
      },
      floor: {
        uri: 'scenes/tropical-beach/light-floor.webp',
        width: 1012,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/tropical-beach/dark.webp',
      width: 1012,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/tropical-beach/dark-midground.webp',
        width: 904,
        height: 360
      },
      floor: {
        uri: 'scenes/tropical-beach/dark-floor.webp',
        width: 1012,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    }
  },
  {
    id: 'winter-forest',
    name: 'Winter Valley',
    light: {
      background: 'scenes/winter-forest/light.webp',
      width: 980,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/winter-forest/light-midground.webp',
        width: 998,
        height: 360
      },
      floor: {
        uri: 'scenes/winter-forest/light-floor.webp',
        width: 998,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
      }
    },
    dark: {
      background: 'scenes/winter-forest/dark.webp',
      width: 980,
      height: 360,
      groundY: 346,
      mirror: false,
      midground: {
        uri: 'scenes/winter-forest/dark-midground.webp',
        width: 998,
        height: 360
      },
      floor: {
        uri: 'scenes/winter-forest/dark-floor.webp',
        width: 998,
        height: 360,
        groundY: 346,
        mirror: false,
        behindPets: true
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
          ...(layers.midground ? [layers.midground.uri] : []),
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
      ...(value.midground
        ? { midground: { ...value.midground, uri: resolve(value.midground.uri) } }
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
