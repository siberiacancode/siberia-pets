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
const { catalog } = core.createCatalog((file) => file);

// Reference shadows remain centered, use three pixel rows, and shrink in the air.
assert.equal(core.sceneShadowColor('winter-forest', 'light'), 'rgba(70,100,170,0.28)');
assert.equal(core.sceneShadowColor('winter-forest', 'dark'), 'rgba(5,10,40,0.38)');
assert.equal(core.sceneShadowColor('none', 'dark'), core.SHADOW_COLOR);
const { shadowBounds } = load('src/shadow-bounds.ts');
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
assert.equal(
  initialFrame(
    { id: '2', species: 'rocky' },
    { ...animal, name: 'rocky', behavior: core.createAnimalBehavior('rocky', animal.frames) },
    200,
    30
  ).speed,
  0
);
for (let i = 0; i < 1000; i++) {
  next = step(next, animal, 200, 100, 30, 1, null, 'idle').frame;
  assert(next.x >= 0 && next.x <= 160 && next.y >= 0 && next.y <= 70);
  assert.notEqual(next.state, 'chaseFriend');
}

assert.equal(backgrounds.length, 14);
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
assert(searchCatalog(catalog, 'animals', 'dog', false).every((p) => p.pack === 'animals'));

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
  ['megumi-fushiguro', 'Megumi Fushiguro']
]) {
  const [species] = searchCatalog(catalog, 'anime', name, false);
  assert.equal(species?.id, `anime:${id}:default`);
}
assert(anime.every((s) => s.geometry.footY <= s.geometry.height));
const naruto = anime.find((s) => s.name === 'Naruto');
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

// Should reproduce running lift and squash, walking bounce, and slower resting breath.
assert.equal(core.bodyPose('run', 0.1, 100).offsetY, -3);
assert.equal(core.bodyPose('run', 0.1, 100).scaleY, 1.015);
assert.equal(core.bodyPose('walk', 0.125, 100).offsetY, -1.5);
assert.equal(core.bodyPose('breathe', 1.5, 100).scaleY, 0.985);
assert.equal(core.bodyPose('sleep', 2, 100).scaleY, 0.985);
assert.deepEqual(core.bodyPose('run', 0.11, 64), core.bodyPose('run', 0.51, 64));
// Should disable every extra pose for reduced motion and leave climbing artwork still.
for (const kind of ['breathe', 'none', 'run', 'sleep', 'walk'])
  assert.deepEqual(core.bodyPose(kind, 0.1, 64, true), { offsetY: 0, scaleY: 1 });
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
const interactionActions = ['held', 'fall', 'catch', 'with_ball'];
for (const species of anime) {
  const [, id] = species.id.split(':');
  const { frames } = species;
  for (const action of [...basicActions, ...interactionActions])
    assert.equal(frames[action], `anime/${id}/${action}.gif`);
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

  // A ball wakes the pet. Catch once, then toss four times before returning to idle.
  const tick = (frame, ball = null) => step(frame, species, 320, 200, 64, 1, ball, 'idle').frame;
  const ball = { x: 220, y: 4, vx: 0, vy: 0, age: 0 };
  const chasing = tick({ ...start, x: 40, state: 'sleep', remaining: 19 }, ball);
  assert.equal(chasing.state, 'chase', id);
  assert.equal(sprite(chasing, species), species.frames.run, id);
  const contact = { ...ball, x: chasing.x + 32 };
  const { caught, frame: catching } = step(chasing, species, 320, 200, 64, 1, contact, 'idle');
  assert(caught, id);
  assert.equal(catching.state, 'catch', id);
  assert.equal(sprite(catching, species), frames.catch, id);
  assert.equal(animationSeconds(frames.catch), 0.64, id);
  assert.equal(catching.remaining, 0.64, id);
  let frame = catching;
  for (let i = 0; i < 6; i++) frame = tick(frame, ball);
  assert.equal(frame.state, 'catch', id);
  const withBall = tick(frame, ball);
  assert.equal(withBall.state, 'idleWithBall', id);
  assert.equal(sprite(withBall, species), frames.with_ball, id);
  assert.equal(animationSeconds(frames.with_ball), 0.75, id);
  assert.equal(withBall.remaining, 3, id);
  assert.equal(tick(withBall, ball).state, 'idleWithBall', id);
  assert.equal(tick({ ...withBall, remaining: 0 }).state, 'idle', id);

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

// Should show each dog's ball animation after catching, then resume its normal behavior.
for (const [id, nextState] of [
  ['anime:akita-inu:default', 'idle'],
  ['animals:dog:akita', 'walkRight']
]) {
  const species = catalog.find((entry) => entry.id === id);
  const start = {
    ...initialFrame({ id: 'dog-ball', species: id }, species, 1000, 64, () => 0.5),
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
  assert.equal(sprite(result.frame, species), species.frames.with_ball, id);
  assert.equal(result.frame.remaining, 3, id);
  const rest = step(
    { ...result.frame, remaining: 0 },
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
  assert.equal(rest.state, nextState, id);
  assert.equal(sprite(rest, species), nextState === 'idle' ? species.idle : species.walk, id);

  const held = core.moveHeldPet(core.pickUp(start, species), 100, 80, 320, 200, 64);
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
