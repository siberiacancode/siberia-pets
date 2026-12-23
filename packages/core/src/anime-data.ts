function animeSprites(id: string) {
  const folder = id === 'akita-inu' ? 'animals/dog/akita-inu' : `anime/${id}/default`;
  return {
    id,
    frameWidth: 80,
    frameHeight: 80,
    footY: 75,
    frames: {
      idle: `${folder}/idle.gif`,
      walk: `${folder}/walk.gif`,
      run: `${folder}/run.gif`,
      sleep: `${folder}/sleep.gif`,
      happy: `${folder}/happy.gif`,
      held: `${folder}/held.gif`,
      fall: `${folder}/fall.gif`,
      with_ball: `${folder}/with_ball.gif`
    }
  };
}

// Runtime metadata imported from the Anime Pets reference.
export const animeCharacters = [
  {
    ...animeSprites('akita-inu'),
    name: 'Akita Inu',
    pack: 'animals',
    frameWidth: 64,
    frameHeight: 64,
    footY: 60,
    renderScale: 0.84,
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('naruto'),
    name: 'Naruto',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('gojo'),
    name: 'Gojo',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('luffy'),
    name: 'Luffy',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('chainsaw-man'),
    name: 'Chainsaw Man',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 3,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('makima'),
    name: 'Makima',
    behavior: {
      speed: 30,
      weights: {
        idle: 5,
        walk: 5,
        run: 1,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('yuji-itadori'),
    name: 'Yuji Itadori',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 3,
        sleep: 0.25,
        happy: 2
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('seishiro-nagi'),
    name: 'Seishiro Nagi',
    behavior: {
      speed: 30,
      weights: {
        idle: 5,
        walk: 4,
        run: 2,
        sleep: 3,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('yoichi-isagi'),
    name: 'Yoichi Isagi',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('izede'),
    name: 'izede',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('siberiacancode'),
    name: 'siberiacancode',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('vlad'),
    name: 'vlad',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('kvvelian'),
    name: 'kvvelian',
    behavior: {
      speed: 42,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 2
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('gintoki'),
    name: 'Gintoki Sakata',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 2
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('ichigo-hollow'),
    name: 'Hollow Ichigo',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 2
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('saitama'),
    name: 'Saitama',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 2
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('colossal-titan'),
    name: 'Colossal Titan',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 2
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('toji-fushiguro'),
    name: 'Toji Fushiguro',
    renderScale: 1.176,
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  },
  {
    ...animeSprites('megumi-fushiguro'),
    name: 'Megumi Fushiguro',
    behavior: {
      speed: 30,
      weights: {
        idle: 3,
        walk: 5,
        run: 2,
        sleep: 0.25,
        happy: 1
      },
      happyDuration: 0.68
    }
  }
] as const;
