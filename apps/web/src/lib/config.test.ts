/* eslint test/no-import-node-test: off -- The workspace core uses the Node test runner. */
import LZString from 'lz-string';
import assert from 'node:assert/strict';
import { it } from 'node:test';

import { configSchema, decodeConfig, defaultConfig, encodeConfig } from './config';

const raw = (value: unknown) => LZString.compressToEncodedURIComponent(JSON.stringify(value));
it('Should preserve configuration through a URL round trip', () => {
  assert.deepEqual(decodeConfig(`#${encodeConfig(defaultConfig)}`), defaultConfig);
});
it('Should accept an empty scene', () => {
  const config = { ...defaultConfig, pets: [] };
  assert.deepEqual(decodeConfig(encodeConfig(config)), config);
});
it('Should keep the other pets and original size when a saved pet was removed', () => {
  const panda = { id: 'panda', species: 'animals:panda:black' };
  const legacy = {
    ...defaultConfig,
    size: undefined,
    pets: [{ id: 'brown', species: 'animals:panda:brown', size: 'small' }, panda]
  };
  assert.deepEqual(decodeConfig(raw(legacy)), { ...defaultConfig, size: 'small', pets: [panda] });
  assert.throws(() => encodeConfig({ ...defaultConfig, pets: legacy.pets }));
});
it('Should reject invalid fragments and unsupported configuration', () => {
  for (const hash of [
    '',
    '#broken',
    '#%',
    LZString.compressToEncodedURIComponent('{broken-json'),
    raw('x'.repeat(20001)),
    raw({ ...defaultConfig, pets: [{ ...defaultConfig.pets[0], id: '"invalid' }] }),
    'a'.repeat(4097),
    raw({ ...defaultConfig, version: 2 }),
    raw({ ...defaultConfig, scene: 'missing' }),
    raw({ ...defaultConfig, pets: [{ id: 'one', species: 'missing', size: 'large' }] }),
    raw({ ...defaultConfig, pets: [defaultConfig.pets[0], defaultConfig.pets[0]] }),
    raw({
      ...defaultConfig,
      pets: Array.from({ length: 21 }, (_, i) => ({ ...defaultConfig.pets[0], id: String(i) }))
    })
  ])
    assert.throws(() => decodeConfig(hash));
});
it('Should strip unknown configuration fields', () => {
  assert.deepEqual(configSchema.parse({ ...defaultConfig, script: 'untrusted' }), defaultConfig);
});

it('Should strip unknown scene and pet fields from shared widget links', () => {
  const scene = {
    ...defaultConfig,
    extra: true,
    pets: defaultConfig.pets.map((pet) => ({ ...pet, extra: 'ignored' }))
  };
  assert.equal(encodeConfig(scene), encodeConfig(defaultConfig));
  assert.deepEqual(decodeConfig(raw(scene)), defaultConfig);
});

it('Should preserve twenty pets and non-default scene settings', () => {
  const config = {
    ...defaultConfig,
    pets: Array.from({ length: 20 }, (_, i) => ({
      ...defaultConfig.pets[0],
      id: String(i)
    })),
    scene: 'winter-forest',
    theme: 'light' as const,
    speed: 'fast' as const,
    size: 'nano' as const
  };
  assert.deepEqual(decodeConfig(encodeConfig(config)), config);
});

it('Should accept old links and discard the legacy scene height', () => {
  assert.deepEqual(decodeConfig(raw({ ...defaultConfig, height: 600 })), defaultConfig);
});

it('Should migrate per-pet sizes to a shared size for old links', () => {
  const legacy = { ...defaultConfig, size: undefined };
  const config = { ...legacy, pets: [{ ...defaultConfig.pets[0], size: 'small' }] };
  assert.deepEqual(decodeConfig(raw(config)), {
    ...defaultConfig,
    pets: [{ ...defaultConfig.pets[0] }],
    size: 'small'
  });
});
it('Should reject an unsupported shared size', () => {
  assert.throws(() => decodeConfig(raw({ ...defaultConfig, size: 'giant' })));
});

it('Should enable interactions when opening a link created before interaction settings', () => {
  const legacy = {
    ...defaultConfig,
    throwBall: undefined,
    throwPets: undefined,
    petOnClick: undefined
  };
  assert.deepEqual(decodeConfig(raw(legacy)), defaultConfig);
});

it('Should preserve independent interaction settings in widget links', () => {
  for (const throwBall of [false, true])
    for (const throwPets of [false, true])
      for (const petOnClick of [false, true]) {
        const config = { ...defaultConfig, throwBall, throwPets, petOnClick };
        assert.deepEqual(decodeConfig(encodeConfig(config)), config);
      }
});

it('Should reject non-boolean interaction settings', () => {
  for (const key of ['throwBall', 'throwPets', 'petOnClick'])
    assert.throws(() => decodeConfig(raw({ ...defaultConfig, [key]: 'false' })));
});
