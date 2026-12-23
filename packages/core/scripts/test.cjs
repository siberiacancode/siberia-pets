// Engine, scene and catalog tests for @siberia-pets/core. Run from the package folder: node scripts/test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const cache = new Map();
function load(file) {
  const absolute = path.resolve(file);
  if (cache.has(absolute)) return cache.get(absolute).exports;
  const mod = { exports: {} };
  cache.set(absolute, mod);
  const code = ts.transpileModule(fs.readFileSync(absolute, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  vm.compileFunction(code, ['require', 'exports', 'module'])(
    (id) => {
      if (!id.startsWith('.')) throw new Error(`Unexpected dependency ${id}`);
      const base = path.resolve(path.dirname(absolute), id);
      return load(fs.existsSync(`${base}.ts`) ? `${base}.ts` : path.join(base, 'index.ts'));
    },
    mod.exports,
    mod
  );
  return mod.exports;
}
const core = load('src/index.ts');
const {
  initialFrame,
  step,
  sprite,
  facing,
  advanceBall,
  reactToActivity,
  sceneLayout,
  sceneHeight,
  searchCatalog,
  crispSize
} = core;
const ASSETS = path.resolve('../assets');

// Every path the catalog and scenes use exists in packages/assets, and no sprite or scene file is left unused.
const missing = [...core.spritePaths, ...core.scenePaths].filter(
  (file) => !fs.existsSync(path.join(ASSETS, file))
);
assert.deepEqual(missing, [], 'Missing assets');
const onDisk = (dir) =>
  fs
    .readdirSync(path.join(ASSETS, dir), { recursive: true })
    .filter((file) => /\.(?:gif|webp)$/.test(file))
    .map((file) => `${dir}/${file.split(path.sep).join('/')}`);
const used = new Set([...core.spritePaths, ...core.scenePaths]);
assert.deepEqual(
  [...onDisk('animals'), ...onDisk('pokemon'), ...onDisk('anime'), ...onDisk('scenes')].filter(
    (file) => !used.has(file)
  ),
  [],
  'Unused assets'
);
const { catalog, byId } = core.createCatalog((file) => file);

// Reference shadows remain centered, use three pixel rows, and shrink in the air.
assert.equal(core.sceneShadowColor('winter-forest', 'light'), 'rgba(70,100,170,0.28)');
assert.equal(core.sceneShadowColor('winter-forest', 'dark'), 'rgba(5,10,40,0.38)');
assert.equal(core.sceneShadowColor('none', 'dark'), core.SHADOW_COLOR);
const { shadowBounds } = load('src/shadow-bounds.ts');
assert.equal(Object.keys(shadowBounds).length, catalog.length, 'No unused sprite bounds');
for (const species of catalog) {
  assert(shadowBounds[species.id], `${species.id}: measured visible bounds are present`);
  for (const size of [20, 64, 128]) {
    const grounded = core.petShadowGeometry(species, size);
    const airborne = core.petShadowGeometry(species, size, size);
    assert.equal(grounded.height, grounded.pixel * 3);
    assert(Math.abs(grounded.left + grounded.width / 2 - size / 2) <= 0.5);
    assert(grounded.width > grounded.inset * 2);
    assert(airborne.width <= grounded.width);
    assert(airborne.opacity < grounded.opacity);
    assert.equal(grounded.opacity, 1, 'Ground opacity comes from the scene palette once');
  }
}

const backgrounds = core.createScenes((file) => file);
assert.equal(new Set(catalog.map((s) => s.id)).size, catalog.length);
assert(catalog.every((s) => s.idle && s.walk));

const animal = {
  id: 'cat',
  name: 'cat',
  pack: 'animals',
  frames: {
    idle: 'idle',
    walk: 'walk',
    walk_fast: 'fast',
    wallclimb: 'climb',
    wallgrab: 'grab',
    fall_from_grab: 'fall',
    land: 'land',
    run: 'run',
    with_ball: 'ball'
  },
  idle: 'idle',
  walk: 'walk'
};
animal.behavior = core.createAnimalBehavior(animal.name, animal.frames);
const pokemon = {
  ...animal,
  name: 'pikachu',
  pack: 'pokemon',
  frames: { idle: 'idle', walk: 'walk', walk_left: 'left' }
};
pokemon.behavior = core.createAnimalBehavior(pokemon.name, pokemon.frames, true);
const seed = {
  ...initialFrame({ id: '1', species: 'cat' }, animal, 200, 30),
  x: 50,
  speed: 30,
  state: 'walkRight',
  remaining: 5
};
let next = step(seed, animal, 200, 100, 30, 1, null, 'idle').frame;
assert.equal(next.x, 53);
assert.equal(
  step({ ...seed, state: 'runRight' }, animal, 200, 100, 30, 1, null, 'idle').frame.x,
  54.8
);
assert.equal(
  step({ ...seed, state: 'walkLeft', x: 1 }, animal, 200, 100, 30, 1, null, 'idle').frame.x,
  0
);
assert.equal(
  step({ ...seed, state: 'climbWallLeft', x: 0, y: 0 }, animal, 200, 100, 30, 1, null, 'idle').frame
    .y,
  1
);
assert.equal(
  step({ ...seed, state: 'jumpDownLeft', x: 0, y: 3 }, animal, 200, 100, 30, 1, null, 'idle').frame
    .y,
  0
);
assert.equal(sprite({ ...seed, state: 'walkLeft', direction: -1 }, pokemon), 'left');
assert.equal(facing({ ...seed, state: 'walkLeft', direction: -1 }, pokemon), 1);
assert.equal(
  step(seed, animal, 200, 100, 30, 1, { x: 65, y: 4, vx: 0, vy: 0, age: 0 }, 'idle').caught,
  true
);
let b = { x: 100, y: 80, vx: 4, vy: 5, age: 0 };
for (let i = 0; i < 500; i++) {
  b = advanceBall(b, 200, 100, 4);
  assert(b.x >= 4 && b.x <= 196 && b.y >= 4 && b.y <= 96);
}
for (let i = 0; i < 1000; i++) {
  next = step(next, animal, 200, 100, 30, 1, null, 'idle').frame;
  assert(next.x >= 0 && next.x <= 160 && next.y >= 0 && next.y <= 70);
  assert.notEqual(next.state, 'chaseFriend');
}

assert.equal(backgrounds.length, 14);
// Should preview each theme using the still panorama and a single centered landmark.
for (const scene of backgrounds) {
  for (const mode of ['light', 'dark']) {
    const layers = scene[mode];
    if (scene.id === 'none') {
      assert.equal(layers, null);
      continue;
    }
    const thumbnail = core.sceneThumbnail(layers, 80, 36);
    assert.deepEqual(
      thumbnail.map((item) => item.uri),
      [layers.background, layers.midground?.uri, layers.landmark?.uri, layers.floor?.uri].filter(
        Boolean
      )
    );
    assert.equal(thumbnail[0].mirror, layers.mirror);
    for (const item of thumbnail) {
      assert.equal(item.geometry.tileHeight, 36);
      if (item.uri === layers.landmark?.uri) {
        assert.equal(item.geometry.drawTiles.length, 1);
        assert.equal(item.mirror, false);
      }
    }
  }
}
let count = 0;
let layouts = 0;
for (const bg of backgrounds.filter((bg) => bg.id !== 'none'))
  for (const mode of ['light', 'dark'])
    for (const height of [80, 104, 136]) {
      const m = bg[mode];
      assert(
        m.groundY > m.height * 0.8 && m.groundY < m.height,
        `${bg.id} ${mode}: ground row should be in the bottom fifth`
      );
      assert.equal(
        Boolean(bg.light.floor),
        Boolean(bg.dark.floor),
        `${bg.id}: floor in one theme only`
      );
      if (m.floor) {
        assert(
          m.floor.groundY > m.floor.height * 0.8 && m.floor.groundY < m.floor.height,
          `${bg.id} ${mode}: floor ground row should be in its bottom fifth`
        );
        const f = sceneLayout(m.floor, 320, height);
        assert(f.ground > 0 && f.ground < height * 0.2);
      }
      for (const width of [120, 160, 220, 320, 480, 800, 1400]) {
        if (m.landmark) {
          const unique = sceneLayout(
            { ...m.landmark, groundY: m.landmark.height },
            width,
            height,
            false
          );
          assert.equal(unique.drawTiles.length, 1, 'Landmark stays unique when the viewport grows');
          assert.equal(
            unique.tiles[0],
            (width - unique.tileWidth) / 2,
            'Landmark remains centered'
          );
          assert.equal(unique.tileHeight, height);
          assert.equal(unique.drawTiles[0].odd, false, 'Landmark is never reflected');
        }
        layouts++;
        const g = sceneLayout(m, width, height);
        assert(Math.abs(g.tileWidth / g.tileHeight - m.width / m.height) < 1e-10);
        assert(g.tiles.at(-1) + g.tileWidth >= width - 1e-9);
        assert(g.ground >= 0 && g.ground < height);
        assert(
          g.tiles[0] <= 1e-9 && g.tiles[0] > -g.tileWidth,
          'first copy starts at or before the left edge'
        );
        assert(
          g.tiles.some((t) => Math.abs(t - (width - g.tileWidth) / 2) < 1e-9),
          'one copy is centred'
        );
        const centred = g.tiles.findIndex((t) => Math.abs(t - (width - g.tileWidth) / 2) < 1e-9);
        assert.equal(g.drawTiles[centred].odd, false);
        for (let i = 1; i < g.drawTiles.length; i++)
          assert.notEqual(g.drawTiles[i].odd, g.drawTiles[i - 1].odd);
        for (let i = 1; i < g.tiles.length; i++)
          assert(Math.abs(g.tiles[i] - g.tiles[i - 1] - g.tileWidth) < 1e-9);
        assert.equal(g.ground, sceneLayout(m, 120, height).ground);
        for (let i = 0; i < g.drawTiles.length; i++) {
          const t = g.drawTiles[i];
          assert(Number.isInteger(t.left) && Number.isInteger(t.width));
          assert(t.left <= g.tiles[i] && t.left + t.width >= g.tiles[i] + g.tileWidth + 1 - 1e-9);
          if (i > 0) assert(t.left < g.drawTiles[i - 1].left + g.drawTiles[i - 1].width);
        }
      }
      count++;
    }
assert.equal(count, 78);
assert.equal(sceneHeight(136, 300), 100);
assert.equal(sceneHeight(104, 600), 104);
assert.equal(sceneHeight(80, 120), 56);
for (const w of [150, 240, 300, 350, 420, 600])
  for (const h of [80, 104, 136]) assert(sceneHeight(h, w) <= Math.max(56, w / 3) + 0.5);
for (const shiny of [false, true]) {
  const list = searchCatalog(catalog, 'pokemon', '', shiny);
  assert(list.length > 500);
  assert.equal(list[0].dexId, 1);
  for (let i = 1; i < list.length; i++) assert(list[i - 1].dexId <= list[i].dexId);
  assert(searchCatalog(catalog, 'pokemon', '#025', shiny).some((p) => p.name === 'Pikachu'));
  assert(searchCatalog(catalog, 'pokemon', 'pikachu', shiny).every((p) => p.dexId === 25));
}
assert.deepEqual(
  new Set(searchCatalog(catalog, 'pokemon', '#025').map((p) => p.variant)),
  new Set(['default', 'shiny'])
);
const animals = searchCatalog(catalog, 'animals', '');
const labels = animals.map((pet) => `${pet.name} ${pet.variant}`);
assert.equal(new Set(labels).size, animals.length, 'Animal labels must be unique');
for (const pet of animals) {
  assert.notEqual(pet.variant.toLowerCase(), 'default', pet.id);
  assert(searchCatalog(catalog, 'animals', `${pet.name} ${pet.variant}`).includes(pet), pet.id);
}
assert.deepEqual(
  searchCatalog(catalog, 'animals', 'dino').map((pet) => [pet.name, pet.variant]),
  [
    ['Dinosaur', 'Brachiosaurus'],
    ['Dinosaur', 'T-Rex'],
    ['Dinosaur', 'Triceratops']
  ]
);
const parrots = searchCatalog(catalog, 'animals', 'parrot');
assert.deepEqual(
  parrots.map((pet) => pet.variant),
  ['Brown', 'Gray', 'Pied Pearl', 'Whiteface']
);
assert(parrots.every((pet) => pet.name === 'Parrot'));
assert.deepEqual(searchCatalog(catalog, 'animals', 'cockatiel'), parrots);
for (const [oldQuery, label] of [
  ['deno green', 'Dinosaur Brachiosaurus'],
  ['cockatiel piedpearl', 'Parrot Pied Pearl'],
  ['cockatiel pied pearl', 'Parrot Pied Pearl'],
  ['horse magical', 'Horse Unicorn'],
  ['horse warrior', 'Horse Flame'],
  ['panda black', 'Panda Giant'],
  ['red panda', 'Panda Red']
]) {
  const [pet] = searchCatalog(catalog, 'animals', oldQuery);
  assert.equal(`${pet.name} ${pet.variant}`, label);
}
const dogs = searchCatalog(catalog, 'animals', 'dog');
assert.equal(dogs.length, 7);
assert(dogs.every((dog) => dog.name === 'Dog' && dog.pack === 'animals'));
for (const [id, breed, color] of [
  ['anime:akita-inu:default', 'Akita Inu'],
  ['animals:corgi:default', 'Corgi'],
  ['animals:dog:akita', 'Labrador'],
  ['animals:dog:black', 'Border Collie', 'black'],
  ['animals:dog:brown', 'Beagle', 'brown'],
  ['animals:dog:red', 'Cocker Spaniel', 'red'],
  ['animals:dog:white', 'Samoyed', 'white']
]) {
  const dog = dogs.find((entry) => entry.id === id);
  assert.equal(dog?.variant, breed);
  assert.deepEqual(searchCatalog(catalog, 'animals', breed.toLowerCase()), [dog]);
  if (color) assert.deepEqual(searchCatalog(catalog, 'animals', `dog ${color}`), [dog]);
}

// Agent reactions
const cat = { ...animal, frames: { ...animal.frames, lie: 'lie', swipe: 'swipe' } };
cat.behavior = core.createAnimalBehavior(cat.name, cat.frames);
const ground = { ...seed, state: 'walkRight', y: 0, direction: 1 };
assert.equal(reactToActivity(ground, cat, 'working', false).state, 'runRight');
assert.equal(reactToActivity(ground, cat, 'working', true).state, 'sitIdle');
assert.equal(reactToActivity(ground, cat, 'error', false).state, 'lie');
assert.equal(reactToActivity(ground, animal, 'permission', false).state, 'sitIdle');
assert.equal(reactToActivity(ground, cat, 'completed', false).state, 'swipe');
const jumping = { ...ground, y: 5 };
assert.equal(reactToActivity(jumping, cat, 'error', false), jumping);
assert.equal(reactToActivity(ground, cat, 'idle', false), ground);
for (const ratio of [1, 1.25, 1.5, 2])
  for (const wanted of [20, 32, 44, 64]) {
    const px = crispSize(wanted, ratio) * ratio;
    assert(
      Math.abs(px / 8 - Math.round(px / 8)) < 1e-9,
      'sprite size is a whole number of 8 screen px'
    );
  }

// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log(
  `Core tests passed: engine, agent reactions, ${count} scene and height pairs, ${layouts} scene layouts, ${catalog.length} species, every asset present and used.`
);

// Should expose anime characters through the same catalog, resolver and search as other packs.
const anime = catalog.filter((s) => s.pack === 'anime');
assert(anime.length >= 18);
for (const [id, name] of [
  ['naruto', 'Naruto'],
  ['toji-fushiguro', 'Toji Fushiguro'],
  ['megumi-fushiguro', 'Megumi Fushiguro'],
  ['yuji-itadori', 'Yuji Itadori']
]) {
  const [species] = searchCatalog(catalog, 'anime', name, false);
  assert.equal(species?.id, `anime:${id}:default`);
}
assert(anime.every((s) => s.geometry.footY <= s.geometry.height));
const naruto = anime.find((s) => s.name === 'Naruto');
const [totoro] = searchCatalog(catalog, 'anime', 'Totoro', false);
assert.equal(totoro.id, 'animals:totoro:gray');
assert.equal(totoro.variant, 'default');
assert.equal(searchCatalog(catalog, 'animals', 'Totoro', false).length, 0);
// The first idle frames have 37 and 59 visible rows on different canvases.
const totoroHeight = (37 * totoro.renderScale) / totoro.geometry.height;
const narutoHeight = (59 * naruto.renderScale) / naruto.geometry.height;
assert(totoroHeight > narutoHeight && totoroHeight < narutoHeight * 1.2);
const animeSeed = {
  ...initialFrame({ id: 'anime', species: naruto.id }, naruto, 1000, 64),
  x: 100,
  state: 'walk',
  remaining: 4
};
// Should move the same distance at different callback rates and cap gaps after a pause.
const fullStep = step(animeSeed, naruto, 1000, 200, 64, 1, null, 'idle', 0.1).frame;
let splitStep = animeSeed;
for (let i = 0; i < 10; i++)
  splitStep = step(splitStep, naruto, 1000, 200, 64, 1, null, 'idle', 0.01).frame;
assert(Math.abs(fullStep.x - splitStep.x) < 1e-9);
assert(Math.abs(fullStep.remaining - splitStep.remaining) < 1e-9);
assert.equal(step(animeSeed, naruto, 1000, 200, 64, 1, null, 'idle', 10).frame.x, fullStep.x);
assert.equal(step(animeSeed, naruto, 1000, 200, 64, 1, null, 'idle', 0).frame, animeSeed);
assert.equal(step(seed, animal, 200, 100, 30, 1, null, 'idle', 0.05).frame.x, 51.5);
// Should select every configured weighted state without hardcoded character names.
let roll = 0;
const choices = naruto.behavior.states.walk.next;
const total = choices.reduce((sum, choice) => sum + choice.weight, 0);
for (const { state, weight } of choices) {
  const value = (roll + weight / 2) / total;
  const frame = step(
    { ...animeSeed, remaining: 0 },
    naruto,
    1000,
    200,
    64,
    1,
    null,
    'idle',
    0.1,
    () => value
  ).frame;
  assert.equal(frame.state, state);
  assert.equal(sprite(frame, naruto), naruto.frames[state]);
  roll += weight;
}
// Should clamp on resize and use supported agent reactions.
const small = step(animeSeed, naruto, 20, 20, 64, 1, null, 'idle').frame;
assert.equal(small.x, 0);
assert.equal(small.y, 0);
for (const [activity, state] of [
  ['working', 'run'],
  ['error', 'sleep'],
  ['completed', 'happy'],
  ['permission', 'happy']
])
  assert.equal(reactToActivity(animeSeed, naruto, activity, false).state, state);
assert.equal(reactToActivity(animeSeed, naruto, 'working', true).state, 'idle');
assert.equal(core.cheer(animeSeed, naruto).state, 'happy');
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log('Unified catalog and elapsed-time behavior checks passed.');

// Should align transparent GIF canvases by their feet and ignore unavailable weighted animations.
assert.equal(core.footOffset(naruto, 64), 4);
assert.equal(core.footOffset(animal, 64), 0);
const catalogPokemon = catalog.find((species) => species.pack === 'pokemon');
assert.equal(catalogPokemon.renderScale, 0.9);
assert.equal(core.footOffset(catalogPokemon, 64), 3.6);
// A pack with only the original five animations still supports pickup, falling and catching.
const basicActions = ['idle', 'walk', 'run', 'sleep', 'happy'];
const basicFrames = Object.fromEntries(
  basicActions.map((action) => [action, naruto.frames[action]])
);
const limited = {
  ...naruto,
  frames: basicFrames,
  behavior: core.createWeightedBehavior(
    { speed: 42, happyDuration: 0.68, weights: { missing: 100, idle: 1 } },
    basicFrames
  )
};
assert.equal(
  step({ ...animeSeed, remaining: 0 }, limited, 1000, 200, 64, 1, null, 'idle', 0.1, () => 0).frame
    .state,
  'idle'
);
const catchResult = step(
  animeSeed,
  limited,
  1000,
  200,
  64,
  1,
  { x: 132, y: 4, vx: 0, vy: 0, age: 0 },
  'idle'
);
assert(catchResult.caught);
assert.equal(catchResult.frame.state, 'idleWithBall');
assert.equal(sprite(catchResult.frame, limited), limited.frames.happy);
assert.equal(catchResult.frame.remaining, 0.68);

// Should give every catalog entry a complete graph with only supported animation references.
for (const species of catalog) {
  const behavior = species.behavior;
  for (const name of [behavior.initial, behavior.chase, behavior.caught])
    assert(behavior.states[name], `${species.id}: missing ${name}`);
  for (const state of Object.values(behavior.states)) {
    assert(species.frames[state.sprite], `${species.id}: missing ${state.sprite} animation`);
    if (state.leftSprite) assert(species.frames[state.leftSprite]);
    assert(state.duration[0] > 0 && state.duration[1] >= state.duration[0]);
    for (const choice of state.next) assert(choice.weight > 0 && behavior.states[choice.state]);
  }
  let frame = initialFrame({ id: 'check', species: species.id }, species, 240, 32, () => 0.5);
  for (let i = 0; i < 80; i++) {
    frame = step(frame, species, 240, 104, 32, 1, null, 'idle', 0.1, () => 0.5).frame;
    assert(Number.isFinite(frame.x) && frame.x >= 0 && frame.x <= 196);
    assert(Number.isFinite(frame.y) && frame.y >= 0 && frame.y <= 72);
    assert(!Number.isNaN(frame.remaining));
    assert(behavior.states[frame.state]);
  }
}

// Should run behavior from data regardless of the character's name or pack.
const renamed = { ...animal, name: 'New character', pack: 'anime' };
assert.deepEqual(
  step(seed, animal, 200, 100, 30, 1, null, 'idle', 0.1, () => 0.5),
  step(seed, renamed, 200, 100, 30, 1, null, 'idle', 0.1, () => 0.5)
);
const squirrel = {
  ...animal,
  name: 'squirrel',
  frames: { ...animal.frames, walldig: 'dig', wallnap: 'nap' }
};
squirrel.behavior = core.createAnimalBehavior(squirrel.name, squirrel.frames);
let climbing = {
  ...initialFrame({ id: 'squirrel', species: 'squirrel' }, squirrel, 200, 30),
  x: 0,
  y: 0,
  state: 'climbWallLeft',
  remaining: 5
};
assert.equal(step(climbing, squirrel, 200, 100, 30, 1, null, 'idle').frame.y, 7);
// Should preserve the full climb, dig, nap, hang, fall and landing cycle.
const visited = new Set([climbing.state]);
for (let i = 0; i < 500; i++) {
  climbing = step(climbing, squirrel, 200, 100, 30, 1, null, 'idle', 0.1, () => 0).frame;
  visited.add(climbing.state);
  if (climbing.state === 'land') break;
}
for (const state of [
  'climbWallLeft',
  'wallDigLeft',
  'wallNap',
  'wallHangLeft',
  'jumpDownLeft',
  'land'
])
  assert(visited.has(state), `Lost wall state: ${state}`);
assert.equal(climbing.y, 0);
// The mirrored climbing and hanging poses must touch the left wall even on the first tick.
// Reach is measured from the centre to the closest paw extension across both GIFs.
for (const [id, reach] of [
  ['animals:cat:ginger', 18],
  ['animals:cat:black', 16],
  ['animals:cat:calico', 16],
  ['animals:totoro:gray', 15]
]) {
  const species = catalog.find((entry) => entry.id === id);
  const roll = () => (species.name === 'Totoro' ? 0.9 : 0.4);
  const tick = (frame, size) =>
    step(frame, species, 480, 240, size, 1, null, 'idle', 0.1, roll).frame;
  const checkGrip = (frame, size) => {
    assert.equal(facing(frame, species), -1);
    const pawX = frame.x + size / 2 - (size * species.renderScale * reach) / 64;
    assert(Math.abs(pawX) < 0.001, `${id} ${frame.state} at ${size}px: gap ${pawX}`);
  };
  for (const size of [20, 32, 64, 128]) {
    let frame = { ...seed, x: 1, direction: -1, state: 'walkLeft', remaining: Infinity };
    for (let i = 0; i < 30 && frame.state === 'walkLeft'; i++) frame = tick(frame, size);
    assert.equal(frame.state, 'climbWallLeft', id);
    checkGrip(frame, size);
    frame = tick(frame, size);
    assert(frame.y > 0);
    checkGrip(frame, size);
    frame = tick({ ...frame, y: 99 }, size);
    assert.equal(frame.state, 'wallHangLeft', id);
    checkGrip(frame, size);
    checkGrip(tick(frame, size * 0.75), size * 0.75);
    frame = tick({ ...frame, remaining: 0 }, size);
    assert.equal(frame.state, 'jumpDownLeft', id);
    for (let i = 0; i < 25 && frame.y > 0; i++) {
      const previousX = frame.x;
      frame = tick(frame, size);
      assert(frame.x >= previousX && frame.x <= 0, id);
    }
    assert.equal(frame.state, 'land', id);
    assert.equal(frame.x, 0);
  }
}
// Should prevent climbing away from a wall and preserve left-facing Pokémon GIFs.
const nearWall = { ...seed, state: 'walkLeft', x: 60, remaining: 0 };
for (const roll of [0, 0.5, 0.99])
  assert.notEqual(
    step(nearWall, animal, 200, 100, 30, 1, null, 'idle', 0.1, () => roll).frame.state,
    'climbWallLeft'
  );
assert.equal(facing({ ...seed, state: 'walkLeft', direction: -1 }, pokemon), 1);
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log(`All ${catalog.length} behavior graphs and special animal abilities passed.`);

// Should greet without randomly reversing and retain directional sprites while chasing.
assert.equal(core.cheer({ ...animeSeed, direction: -1 }, naruto).direction, -1);
assert.equal(sprite({ ...seed, state: pokemon.behavior.chase, direction: -1 }, pokemon), 'left');

// Keep the stride without stretching the GIF or moving resting animals.
assert.equal(core.bodyLift('run', 0.1, 100), 3);
assert.equal(core.bodyLift('walk', 0.125, 100), 1.5);
for (const kind of ['breathe', 'none', 'sleep']) assert.equal(core.bodyLift(kind, 1.5, 100), 0);
for (const kind of ['run', 'walk']) assert.equal(core.bodyLift(kind, 0.1, 64, true), 0);

for (const ratio of [1, 1.25, 1.5, 2]) {
  for (const species of [byId.get('animals:corgi:default'), naruto, totoro, catalogPokemon]) {
    for (const wanted of [20, 32, 44, 64, 128]) {
      const size = crispSize(wanted, ratio);
      const box = core.spriteBox(species, size, ratio);
      const frame = Object.freeze({ x: 23.41, y: 7.72, state: 'run' });
      const position = core.spritePosition(frame, species, size, ratio, 0.1);
      for (const value of [...Object.values(box), ...Object.values(position)])
        assert(Math.abs(value * ratio - Math.round(value * ratio)) < 1e-8, species.id);
      assert.equal(box.width, box.height);
      assert(Math.abs(box.width - size * species.renderScale) * ratio <= 0.50001);
      const anchor = species.geometry ? species.geometry.footY / species.geometry.height : 1;
      const feet = box.top + box.height * anchor;
      assert(Math.abs(feet - (size * anchor + core.footOffset(species, size))) * ratio <= 0.50001);
    }
  }
}
assert.equal(animal.behavior.states.climbWallLeft.bodyMotion, 'none');
assert.equal(naruto.behavior.states.run.bodyMotion, 'run');
assert.equal(naruto.behavior.states.happy.bodyMotion, 'none');

// Read actual animation timing so changing artwork cannot silently break the one-cycle gesture.
function animationSeconds(file) {
  const bytes = fs.readFileSync(path.join(ASSETS, file));
  let milliseconds = 0;
  if (bytes.toString('ascii', 0, 3) === 'GIF') {
    let cursor = 13 + (bytes[10] & 128 ? 3 * 2 ** ((bytes[10] & 7) + 1) : 0);
    const skipBlocks = () => {
      while (bytes[cursor] > 0) cursor += bytes[cursor] + 1;
      cursor++;
    };
    while (cursor < bytes.length) {
      const marker = bytes[cursor++];
      if (marker === 0x3b) break;
      if (marker === 0x21) {
        const type = bytes[cursor++];
        if (type === 0xf9) milliseconds += bytes.readUInt16LE(cursor + 2) * 10;
        skipBlocks();
      } else if (marker === 0x2c) {
        const flags = bytes[cursor + 8];
        cursor += 9 + (flags & 128 ? 3 * 2 ** ((flags & 7) + 1) : 0);
        cursor++; // LZW minimum code size
        skipBlocks();
      } else assert.fail(`Invalid GIF block in ${file}`);
    }
  } else {
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    for (let cursor = 12; cursor + 8 <= bytes.length;) {
      const length = bytes.readUInt32LE(cursor + 4);
      if (bytes.toString('ascii', cursor, cursor + 4) === 'ANMF')
        milliseconds += bytes.readUIntLE(cursor + 20, 3);
      cursor += 8 + length + (length % 2);
    }
  }
  assert(milliseconds > 0, `Animation has no duration: ${file}`);
  return milliseconds / 1000;
}
// The replacement sheets have their own canvas, baseline and gesture timing.
for (const key of [
  'deno:green',
  'dinosaur:t-rex',
  'dinosaur:triceratops',
  'chicken:brown',
  'chicken:gray',
  'chicken:white',
  'corgi:default',
  'dog:red'
]) {
  const species = byId.get(`animals:${key}`);
  const { states } = species.behavior;
  assert.deepEqual(species.geometry, { width: 100, height: 100, footY: 94 }, key);
  assert.equal(states.swipe.reactionDuration, animationSeconds(species.frames.happy), key);
  assert(
    states.sitIdle.next.some((choice) => choice.state === 'lie'),
    key
  );
  assert.equal(states.lie.sprite, 'sleep', key);
  for (const action of ['idle', 'walk', 'run', 'happy', 'sleep', 'held', 'fall', 'with_ball']) {
    const file = species.frames[action];
    assert.match(file, new RegExp(`^animals/[^/]+/[^/]+/${action}\\.gif$`));
    const gif = fs.readFileSync(path.join(ASSETS, file));
    assert.equal(gif.readUInt16LE(6), species.geometry.width, file);
    assert.equal(gif.readUInt16LE(8), species.geometry.height, file);
  }
}

const interactionActions = ['held', 'fall', 'with_ball'];
for (const species of catalog.filter((entry) => entry.id.startsWith('anime:'))) {
  const [, id] = species.id.split(':');
  const { frames } = species;
  for (const action of [...basicActions, ...interactionActions])
    assert.equal(
      frames[action],
      id === 'akita-inu'
        ? `animals/dog/akita-inu/${action}.gif`
        : `anime/${id}/default/${action}.gif`
    );
  const happySeconds = animationSeconds(frames.happy);
  const expected = { idle: 5, walk: 10, run: 4, sleep: 20, happy: happySeconds };
  const start = initialFrame({ id: 'timing', species: species.id }, species, 1000, 64, () => 0.5);
  assert.equal(start.remaining, 5);
  for (const [state, seconds] of Object.entries(expected)) {
    const definition = species.behavior.states[state];
    assert.deepEqual(definition.duration, [seconds, seconds]);
    assert(
      !definition.next.some((choice) => choice.state === state),
      `${species.id}: repeated ${state}`
    );
  }
  const happy = core.cheer({ ...start, state: 'sleep', remaining: 19 }, species);
  assert.equal(happy.state, 'happy');
  assert.equal(happy.remaining, happySeconds);
  const rest = step(
    { ...happy, remaining: 0 },
    species,
    1000,
    200,
    64,
    1,
    null,
    'idle',
    0.1,
    () => 0
  ).frame;
  assert.equal(rest.state, 'idle');
  assert.equal(rest.remaining, 5);
  assert.equal(reactToActivity(start, species, 'error', false).remaining, 20);
  assert.equal(reactToActivity(start, species, 'completed', false).remaining, happySeconds);

  // Contact should start the four tosses immediately, with no second approach animation.
  const tick = (frame, ball = null) => step(frame, species, 320, 200, 64, 1, ball, 'idle').frame;
  const ball = { x: 220, y: 4, vx: 0, vy: 0, age: 0 };
  const chasing = tick({ ...start, x: 40, state: 'sleep', remaining: 19 }, ball);
  assert.equal(chasing.state, 'chase', id);
  assert.equal(sprite(chasing, species), species.frames.run, id);
  const contact = { ...ball, x: chasing.x + 32 };
  const overhead = tick(chasing, { ...contact, y: 96 });
  assert.equal(overhead.state, 'chase', id);
  const { caught, frame: withBall } = step(overhead, species, 320, 200, 64, 1, contact, 'idle');
  assert(caught, id);
  assert.equal(withBall.state, 'idleWithBall', id);
  assert.equal(sprite(withBall, species), frames.with_ball, id);
  assert.equal(animationSeconds(frames.with_ball), 0.75, id);
  assert.equal(withBall.remaining, 3, id);
  assert.equal(tick(withBall, ball).state, 'idleWithBall', id);
  let frame = withBall;
  for (let i = 0; i < 29; i++) frame = tick(frame);
  assert.equal(frame.state, 'idleWithBall', id);
  assert.equal(tick(frame).state, 'idle', id);

  // Picking up the pet during the ball interaction cancels it, including after landing.
  const held = core.moveHeldPet(core.pickUp(frame, species), 100, 80, 320, 200, 64);
  assert.equal(sprite(held, species), frames.held, id);
  frame = core.dropPet(held, species, held.heldAt + 200);
  assert.equal(sprite(frame, species), frames.fall, id);
  for (let i = 0; i < 10; i++) frame = tick(frame);
  assert.equal(frame.state, 'idle', id);
}
assert.equal(core.cheer(seed, animal).remaining, 3, 'Legacy animal greeting duration is preserved');
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log(
  'Fixed anime action timings, one-cycle gestures, no repeats and event interruptions passed.'
);

// Saved selections store the original species IDs.
const savedAnimals = {
  chicken: 'brown gray white',
  cockatiel: 'brown gray piedpearl whiteface',
  crab: 'red',
  deno: 'green',
  dog: 'akita black brown red white',
  fox: 'red white',
  horse: 'black brown magical warrior white',
  monkey: 'gray',
  panda: 'black',
  raccoon: 'gray',
  rat: 'brown gray white',
  snail: 'brown',
  snake: 'green',
  turtle: 'green orange'
};
const restored = core.createCatalog((file) => file).byId;
for (const [name, variants] of Object.entries(savedAnimals)) {
  for (const variant of variants.split(' ')) {
    const key = `animals:${name}:${variant}`;
    assert.equal(restored.get(key)?.id, key);
    assert.equal(restored.get(key)?.pack, 'animals');
  }
}
assert.equal(restored.get('anime:akita-inu:default')?.pack, 'animals');
for (const [query, min] of [
  ['cat', 3],
  ['dinosaur', 3],
  ['chicken', 3],
  ['raccoon', 1],
  ['panda', 2]
]) {
  const matches = searchCatalog(catalog, 'animals', query, false).filter(
    (pet) => pet.name.toLowerCase() === query
  );
  assert(matches.length >= min, query);
  assert.equal(new Set(matches.map((pet) => pet.idle)).size, matches.length, query);
}

// Each animal should immediately show the ball, facing the direction it was chasing.
for (const species of catalog.filter((entry) => entry.pack === 'animals' || entry === totoro)) {
  const { id, frames } = species;
  const { states } = species.behavior;
  if (species.name === 'Horse') {
    assert.equal(states.standLeft.sprite, 'idle', id);
    assert.equal(states.standRight.sprite, 'idle', id);
  }
  if (species.name === 'Cat' || species.name === 'Totoro') {
    assert(
      states.walkLeft.next.some((choice) => choice.state === 'climbWallLeft'),
      id
    );
    assert.equal(states.climbWallLeft.sprite, 'wallclimb', id);
    assert.equal(states.wallHangLeft.sprite, 'wallgrab', id);
    assert.equal(states.jumpDownLeft.sprite, 'fall_from_grab', id);
    assert.equal(states.land.sprite, 'land', id);
  }
  const start = {
    ...initialFrame({ id: 'animal-ball', species: id }, species, 1000, 64, () => 0.5),
    x: 100
  };
  const result = step(
    start,
    species,
    1000,
    200,
    64,
    1,
    { x: 132, y: 4, vx: 0, vy: 0, age: 0 },
    'idle',
    0.1
  );
  assert(result.caught, id);
  assert(frames.with_ball, id);
  const play = result.frame;
  assert.equal(play.state, 'idleWithBall', id);
  assert.equal(sprite(play, species), frames.with_ball, id);
  assert.equal(play.direction, 1, id);
  assert.equal(play.remaining, 3, id);
  const rest = step(
    { ...play, remaining: 0 },
    species,
    1000,
    200,
    64,
    1,
    null,
    'idle',
    0.1,
    () => 0
  ).frame;
  assert.notEqual(rest.state, 'idleWithBall', id);
  if (id === 'anime:akita-inu:default') assert.equal(rest.state, 'idle');
  if (id === 'animals:dog:akita') assert.equal(rest.state, 'walkRight');

  const held = core.moveHeldPet(core.pickUp(play, species), 100, 80, 320, 200, 64);
  assert(species.frames.held && species.frames.fall, `${id}: dedicated airborne sprites`);
  assert.equal(sprite(held, species), species.frames.held, id);
  const dropped = core.dropPet(held, species, held.heldAt + 200);
  assert.equal(sprite(dropped, species), species.frames.fall, id);
}

// Without dedicated airborne sprites, the pet uses idle while suspended and falling.
{
  let frame = core.pickUp(
    initialFrame({ id: 'pickup', species: limited.id }, limited, 320, 32),
    limited
  );
  frame = core.moveHeldPet(frame, 120, 80, 320, 200, 32);
  assert.equal(sprite(frame, limited), limited.frames.idle);
  assert.deepEqual(
    step(frame, limited, 320, 200, 32, 1, { x: 120, y: 0 }, 'working', 0.1).frame,
    frame
  );
  assert.deepEqual(reactToActivity(frame, limited, 'error', false), frame);
  assert.deepEqual(core.cheer(frame, limited), frame);
  frame = core.dropPet(frame, limited, frame.heldAt + 200);
  assert.equal(sprite(frame, limited), limited.frames.idle);
  const startY = frame.y;
  frame = step(frame, limited, 320, 200, 32, 1, null, 'idle', 0.1).frame;
  assert(frame.y < startY && frame.y > 0);
  const firstDrop = startY - frame.y;
  const second = step(frame, limited, 320, 200, 32, 1, null, 'idle', 0.1).frame;
  assert(frame.y - second.y > firstDrop, 'Falling accelerates');
  assert.equal(limited.behavior.states.held.bodyMotion, 'none');
  assert.equal(limited.behavior.states.dropped.bodyMotion, 'none');
  for (let i = 0; i < 30 && frame.y > 0; i++)
    frame = step(frame, limited, 320, 200, 32, 1, null, 'idle', 0.1).frame;
  assert.equal(frame.y, 0);
  assert.equal(sprite(frame, limited), limited.frames.idle);
  for (let i = 0; i < 12; i++)
    frame = step(frame, limited, 320, 200, 32, 1, null, 'idle', 0.1).frame;
  assert.notEqual(frame.state, 'dropped');
  const held = core.pickUp(frame, limited);
  const clamped = core.moveHeldPet(held, -100, 500, 320, 200, 32);
  assert.equal(clamped.x, 0);
  assert.equal(clamped.y, 168);
  assert.equal(core.dropPet(core.moveHeldPet(held, 100, 0, 320, 200, 32), limited).state, 'idle');
}

// Should pick up, suspend and drop every pet without requiring new animation assets.
for (const species of catalog) {
  assert.equal(core.canPickUp(species), true, species.id);
  const start = initialFrame(
    { id: 'pickup-all', species: species.id },
    species,
    320,
    32,
    () => 0.5
  );
  const held = core.pickUp(start, species);
  assert.equal(held.state, 'held', species.id);
  assert.equal(held.y, start.y);
  assert.equal(sprite(held, species), species.frames.held ?? species.idle);
  assert.equal(species.behavior.states.held.bodyMotion, 'none');
  assert.deepEqual(
    step(held, species, 320, 200, 32, 1, { x: held.x + 16, y: 0 }, 'working', 0.1).frame,
    held
  );
  assert.deepEqual(reactToActivity(held, species, 'error', false), held);
  const lifted = core.moveHeldPet(held, 100, 80, 320, 200, 32);
  let dropped = core.dropPet(lifted, species, lifted.heldAt + 200);
  assert.equal(dropped.state, 'dropped');
  assert.equal(sprite(dropped, species), species.frames.fall ?? species.idle);
  dropped = step(dropped, species, 320, 200, 32, 1, null, 'idle', 0.1).frame;
  assert(dropped.y < lifted.y && dropped.y > 0);
  const caughtAgain = core.pickUp(dropped, species);
  assert.equal(caughtAgain.y, dropped.y);
  assert.equal(caughtAgain.fallSpeed, 0);
  for (let i = 0; i < 30 && dropped.y > 0; i++)
    dropped = step(dropped, species, 320, 200, 32, 1, null, 'idle', 0.1).frame;
  assert.equal(dropped.y, 0);
  assert.equal(dropped.state, species.behavior.initial);
  assert.equal(core.dropPet(held, species).state, species.behavior.initial);
}
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log(
  `Pickup, idle sprite fallback, suspension, re-grabbing and landing passed for all ${catalog.length} pets.`
);

// Repeated greetings keep the current animation's progress until it finishes.
for (const species of catalog) {
  const start = initialFrame({ id: 'repeat-greeting', species: species.id }, species, 320, 32);
  const cheering = core.cheer(start, species);
  const progressed = { ...cheering, remaining: cheering.remaining / 2 };
  assert.equal(core.cheer(progressed, species), progressed, species.id);
  const finished = { ...progressed, remaining: 0 };
  assert(core.cheer(finished, species).remaining > 0, species.id);
}

// Throw momentum, stale releases, wall/ceiling collisions and landing use the shared engine.
{
  const species = catalog.find((s) => s.id === 'anime:naruto:default');
  const start = initialFrame({ id: 'fling', species: species.id }, species, 320, 32);
  const held = core.pickUp({ ...start, x: 100, y: 40 }, species, 1000);
  const moved = core.moveHeldPet(held, 120, 55, 320, 200, 32, 1050);
  const thrown = core.dropPet(moved, species, 1060);
  assert.equal(thrown.throwSpeed, 400);
  assert.equal(thrown.fallSpeed, -300);
  const tick = (frame) => step(frame, species, 320, 200, 32, 1, null, 'idle', 0.05, () => 0).frame;
  const flying = tick(thrown);
  assert(flying.x > thrown.x && flying.y > thrown.y, 'Throw travels sideways and upward');
  const stale = core.dropPet(moved, species, 1300);
  assert.equal(stale.throwSpeed, 0);
  assert.equal(stale.fallSpeed, 0);
  const wall = tick({ ...thrown, x: 295, throwSpeed: 400 });
  assert.equal(wall.x, 294, 'Visible sprite reaches the actual right wall');
  assert(wall.throwSpeed < 0, 'Wall leaves a small recoil');
  const leftWall = tick({ ...thrown, x: -7, throwSpeed: -400 });
  assert.equal(leftWall.x, -6, 'Visible sprite reaches the actual left wall');
  assert(leftWall.throwSpeed > 0);
  assert(Math.abs(wall.throwSpeed) <= 32, 'Wall absorbs at least 92% of horizontal speed');
  const ceiling = tick({ ...thrown, y: 167 });
  assert(
    ceiling.y <= 168 && ceiling.fallSpeed === 0,
    'Ceiling stops upward motion without a bounce'
  );
  let landing = thrown;
  for (let i = 0; i < 100 && landing.state === 'dropped'; i++) landing = tick(landing);
  assert.equal(landing.y, 0);
  assert.equal(landing.throwSpeed, 0);
  assert.equal(landing.fallSpeed, 0);
  for (const x of [-6, 294]) {
    const landed = tick({ ...thrown, x, y: 0.1, throwSpeed: 0, fallSpeed: 100 });
    assert.equal(landed.y, 0);
    assert.equal(landed.x, x);
    let resting = landed;
    for (let i = 0; i < 10; i++) {
      resting = tick(resting);
      assert.equal(resting.x, x, 'Landing outside the walking inset does not teleport');
    }
  }
  const grabbed = core.pickUp(flying, species, 1100);
  assert.equal(grabbed.throwSpeed, 0);
  assert.equal(grabbed.fallSpeed, 0);
  const launch = core.dropPet({ ...moved, y: 0 }, species, 1060);
  assert.equal(launch.state, 'dropped', 'An upward throw can launch from ground level');
}

// Should count ground travel, sleep and successful catches separately for each instance.
{
  const joined = 1_798_000_000_000;
  const day = 86_400_000;
  const first = { id: `${joined}-0`, species: naruto.id };
  const sibling = { id: 'same-species', species: naruto.id };
  const tracker = new core.PetProgress();
  tracker.sync([first, sibling], joined + day);
  assert.equal(tracker.get(first.id).joinedAt, joined);
  assert.equal(tracker.get(sibling.id).joinedAt, joined + day);
  const tick = (before, ball = null, seconds = 0.1) => {
    const next = step(before, naruto, 1000, 200, 64, 1, ball, 'idle', seconds);
    tracker.record(before, next, naruto, 64, seconds);
    return next.frame;
  };
  const start = { ...animeSeed, ...first, speed: 64 };
  let walking = start;
  for (let i = 0; i < 4; i++) walking = tick(walking);
  assert.equal(tracker.get(first.id).steps, 1);
  tick({ ...walking, state: 'sleep' }, null, 30);
  assert.equal(tracker.get(first.id).sleepMs, 100);
  assert.equal(tracker.get(first.id).activeMs, 400);
  tick({ ...walking, state: 'dropped', y: 30, throwSpeed: 80 });
  tick({ ...walking, state: 'held' });
  assert.equal(tracker.get(first.id).steps, 1);
  const ball = { x: walking.x + 32, y: 8, vx: 0, vy: 0, age: 0 };
  const caught = tick(walking, ball);
  assert.equal(caught.state, 'idleWithBall');
  tick(caught, ball);
  assert.equal(tracker.get(first.id).balls, 1);
  assert.equal(tracker.get(sibling.id).balls, 0);
  assert.equal(tracker.get(sibling.id).activeMs, 0);

  // Should merge an asynchronous restore exactly once, ignore corrupt entries and prune removals.
  const snapshot = tracker.snapshot();
  const resumed = new core.PetProgress();
  resumed.sync([sibling, first], joined + 2 * day);
  resumed.record(start, { frame: walking, caught: false }, naruto, 64, 0.05);
  resumed.restore([
    null,
    { ...snapshot[1], steps: -1 },
    { ...snapshot[1], balls: 0.5 },
    { ...snapshot[1], species: 'old', steps: 99 },
    snapshot[0],
    ...snapshot
  ]);
  resumed.restore(snapshot);
  assert.deepEqual(resumed.get(first.id), {
    ...snapshot[0],
    steps: 2,
    activeMs: snapshot[0].activeMs + 50
  });
  assert.deepEqual(resumed.get(sibling.id), snapshot[1]);
  snapshot[0].balls = 9999;
  assert.equal(resumed.get(first.id).balls, 1);
  // Should pick up newer per-counter totals from another panel without double counting.
  const remote = { ...snapshot[0], balls: 3, steps: 1, joinedAt: joined + day };
  resumed.merge([remote]);
  resumed.merge([remote]);
  assert.equal(resumed.get(first.id).balls, 3);
  assert.equal(resumed.get(first.id).steps, 2);
  assert.equal(resumed.get(first.id).joinedAt, joined);
  resumed.sync([first]);
  assert.equal(resumed.get(sibling.id), undefined);
  resumed.sync([{ ...first, species: 'changed' }], joined + 3 * day);
  assert.equal(resumed.get(first.id).balls, 0);

  // Should unlock only reached milestones.
  const record = { ...tracker.get(first.id), steps: 999.99, balls: 72 };
  const summary = core.progressSummary(record, joined + 7 * day - 1);
  assert.equal(summary.togetherMs, 7 * day - 1);
  assert.equal(summary.days, 6);
  assert.deepEqual(
    summary.achievements.map((a) => [a.id, a.value, a.goal, a.unlocked]),
    [
      ['firstBall', 1, 1, true],
      ['steps', 999, 1000, false],
      ['week', 6, 7, false],
      ['balls', 72, 100, false]
    ]
  );
  const complete = core.progressSummary({ ...record, steps: 1000, balls: 100 }, joined + 7 * day);
  assert.equal(complete.achievements.length, 4);
  assert(complete.achievements.every((a) => a.unlocked));

  // Keep whole metres below 1 km and round displayed kilometres to the nearest tenth.
  for (const [steps, expected] of [
    [0, '0 m'],
    [0.99, '0 m'],
    [1, '1 m'],
    [999.999, '999 m'],
    [1000, '1 km'],
    [1001.99, '1 km'],
    [1050, '1.1 km'],
    [1950, '2 km'],
    [7149.99, '7.1 km'],
    [7150, '7.2 km'],
    [7249, '7.2 km'],
    [7250, '7.3 km']
  ]) {
    assert.equal(core.formatPetDistance(steps), expected);
  }
  assert.equal(core.formatPetDistance(1234, 'ru'), '1,2 км');
  assert.equal(core.formatPetDistance(800, 'zh'), '800米');
  const distance = summary.achievements.find((goal) => goal.id === 'steps');
  assert.equal(core.formatGoalProgress(distance), '999 m / 1 km');
  assert.equal(core.formatGoalProgress(distance, 'ru'), '999 м / 1 км');
  assert.equal(core.formatGoalProgress(summary.achievements[3]), '72 / 100');
  assert.equal(core.petMilestones.steps.hint(distance), 'Let your pets walk 1 m more');
  assert.equal(core.petMilestones.steps.hint({ ...distance, value: 0 }), 'Let your pets walk 1 km');
  assert.equal(core.petMilestones.steps.completed, 'Walked 1 km together');

  // The previews rank unfinished goals by fraction complete. One pet must satisfy
  // all three All-rounder requirements, even after its profile is archived.
  const totals = { steps: 24_600, balls: 92, joinedAt: joined };
  const perPet = {
    ...core.emptyAchievementRecords(),
    activeMs: 452 * 60_000,
    work: { projects: 1, sessions: 8, actions: 64 }
  };
  const board = core.sharedAchievements(totals, perPet, 'paseo', joined + 14 * day);
  assert.deepEqual(
    board.closest.map((goal) => goal.name),
    ['Trailblazers', 'Day shift', 'Fetch champion']
  );
  assert.deepEqual(board.closest, board.all.slice(0, 3));
  assert.equal(board.all.length, 24);
  assert.equal(new Set(board.all.map((goal) => goal.badge)).size, 24);
  assert.equal(board.all.find((goal) => goal.name === 'Mission control').progress, '64 / 100');
  assert.equal(board.all.find((goal) => goal.name === 'Day shift').progress, '7h 32m / 8h');
  for (const { badge, value, goal } of board.all) {
    const { svg } = core.badgeArtwork(badge);
    assert.match(svg, /<path /);
    assert.doesNotMatch(svg, /undefined|NaN/);
    const locked = core.badgeArtwork(badge, false);
    assert.notEqual(locked.svg, svg);
    for (const { fill } of locked.layers) assert.match(fill, /^#([0-9a-f]{2})\1\1$/i);
    assert.equal(core.badgeArtwork(badge, true).svg, svg);
    assert.ok(value >= 0 && value <= goal);
  }
  const nearly = core.sharedAchievements({ ...totals, steps: 24_999 }, perPet, 'vscode', joined);
  assert.equal(nearly.closest[0].progress, '1 m left');
  assert.equal(nearly.all.find((g) => g.name === 'Four digits').progress, '64 / 1,000');
  const details = (collection, badge) =>
    core.achievementDetails(collection.all.find((item) => item.badge === badge));
  assert.deepEqual(details(board, 'mountain'), {
    condition: 'Walk 25 km together',
    percent: '98%',
    remaining: '400 m left'
  });
  assert.deepEqual(details(board, 'trophy'), {
    condition: 'Catch 100 balls together',
    percent: '92%',
    remaining: '8 more balls'
  });
  assert.deepEqual(details(board, 'boot'), {
    condition: 'Walk 1 km together',
    percent: '100%',
    remaining: undefined
  });
  assert.equal(details(board, 'sun').remaining, '28 min left');
  const partialMinute = core.sharedAchievements(
    totals,
    { ...perPet, activeMs: 201 * 60_000 + 35_000 },
    'paseo',
    joined
  );
  assert.equal(details(partialMinute, 'sun').remaining, '4h 39m left');
  const leaders = [
    { pet: { id: 'a', activeMs: 2000 } },
    { pet: { id: 'b', activeMs: perPet.activeMs } }
  ];
  const personal = board.all.find((item) => item.badge === 'sun');
  assert.equal(core.achievementCompanion(personal, leaders), leaders[1]);
  assert.equal(core.achievementCompanion(personal, leaders.slice(0, 1)), undefined);
  assert.equal(core.achievementCompanion(board.closest[0], leaders), undefined);
  assert.equal(details(board, 'star').remaining, '36 more requests');
  assert.equal(details(nearly, 'star').remaining, '936 more lines');
  assert.equal(details(nearly, 'mountain').percent, '99%');
  assert.equal(details(nearly, 'mountain').remaining, '1 m left');
  const pending = core.sharedAchievements(
    totals,
    { ...core.emptyAchievementRecords(), homeMs: 3_599_999, places: ['a', 'b'] },
    'paseo',
    joined
  );
  assert.deepEqual(details(pending, 'star'), {
    condition: 'Complete 100 requests with one pet',
    percent: '—',
    remaining: undefined
  });
  assert.equal(details(pending, 'map').remaining, '1 more location');
  assert.equal(details(pending, 'tent').remaining, '<1 min left');
  assert.equal(details(pending, 'tent').percent, '99%');
  const allScenes = Object.fromEntries(core.sceneDefinitions.map(({ id }) => [id, 3_600_000]));
  const champion = core.petAchievementRecords(
    { ...record, steps: 100_000, balls: 100, activeMs: 8 * 3_600_000, sleepMs: 3_600_000 },
    { pats: 100, scenes: allScenes },
    { projects: 3, sessions: 10, actions: 1000 }
  );
  assert.equal(champion.places.length, 13);
  assert.equal(champion.allRounder, 3);
  const allDone = { ...champion, friends: 3, catchers: 3 };
  for (const host of ['paseo', 'vscode', 'orca']) {
    const collection = core.sharedAchievements(
      { steps: 100_000, balls: 100, joinedAt: joined },
      allDone,
      host,
      joined + 30 * day
    );
    assert.equal(collection.unlocked, host === 'orca' ? 20 : 24);
    assert.equal(collection.all.length, collection.unlocked);
    assert.equal(collection.closest.length, 3);
    assert.ok(collection.all.every((item) => item.value === item.goal));
  }
  const lastGoal = core.sharedAchievements(
    { steps: 100_000, balls: 100, joinedAt: joined },
    { ...allDone, catchers: 2 },
    'vscode',
    joined + 30 * day
  );
  assert.deepEqual(
    lastGoal.closest.map((item) => item.name),
    ['Team play']
  );

  // Show at most two complete units, with a special label for the first partial minute.
  const minute = 60_000;
  const hour = 60 * minute;
  const year = 365 * day;
  for (const [ms, expected] of [
    [0, '0m'],
    [1, '<1m'],
    [minute - 1, '<1m'],
    [minute, '1m'],
    [hour - 1, '59m'],
    [hour, '1h'],
    [hour + 3 * minute - 1, '1h 2m'],
    [day - 1, '23h 59m'],
    [day, '1d'],
    [day + 2 * hour, '1d 2h'],
    [year - 1, '364d 23h'],
    [year, '1y'],
    [year + 2 * day, '1y 2d']
  ]) {
    assert.equal(core.formatPetTime(ms), expected, `Duration of ${ms} ms`);
  }
  assert.equal(core.formatPetTime(minute - 1, 'ru'), '<1 мин');
  assert.equal(core.formatPetTime(hour + 2 * minute, 'ru'), '1 ч 2 мин');
  assert.equal(core.formatPetTime(day + 2 * hour, 'ru'), '1 дн 2 ч');
  assert.equal(core.formatPetTime(year + 2 * day, 'ru'), '1 г 2 дн');
  assert.equal(core.formatPetTime(hour, 'zh'), '1小时');
  assert.equal(core.formatPetTime(day + 2 * hour, 'zh'), '1天 2小时');
  assert.equal(core.formatPetTime(year + 2 * day, 'zh'), '1年 2天');
  assert.equal(core.formatTimeTogether(minute - 1), 'Together for less than a minute');
  assert.equal(core.formatTimeTogether(minute), 'Together for 1 minute');
  assert.equal(core.formatTimeTogether(hour - 1), 'Together for 59 minutes');
  assert.equal(core.formatTimeTogether(hour), 'Together for 1 hour');
  assert.equal(core.formatTimeTogether(128 * day), 'Together for 128 days');
  assert.equal(core.formatTimeTogether(year), 'Together for 1 year');
  assert.equal(core.formatTimeTogether(2 * hour, 'ru'), '2 часа вместе');
  assert.equal(core.formatTimeTogether(5 * year, 'ru'), '5 лет вместе');
  assert.equal(core.formatTimeTogether(day, 'zh'), '相伴 1天');
  // eslint-disable-next-line no-console -- Report build or validation results to the terminal.
  console.log('Pet progress, history and achievement checks passed.');
}
