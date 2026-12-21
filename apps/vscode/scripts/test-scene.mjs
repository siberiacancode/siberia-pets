import { build } from 'esbuild';
// Render real scenes: depth layers, ground, shadows and pets retain the supplied depth order.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const result = await build({
  stdin: {
    contents: `export { Scene as VscodeScene } from './src/webview/scene';
      export { ScenePicker } from './src/webview/scene-picker';
      export { Scene as OrcaScene } from '../orca/src/scene';
      export { scenes as orcaScenes } from '../orca/src/assets';
      export { createCatalog, createScenes, PetProgress } from '@siberia-pets/core';`,
    resolveDir: app,
    loader: 'tsx'
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime'],
  write: false,
  plugins: [
    {
      name: 'scene-assets',
      setup(builder) {
        // Replace Orca's asynchronous blob loader with the same catalog and scene definitions.
        builder.onLoad({ filter: /apps\/orca\/src\/assets\.ts$/ }, () => ({
          contents: `import { createCatalog, createScenes } from '@siberia-pets/core';
          export const { catalog, byId } = createCatalog(path => path);
          export const scenes = createScenes(path => path);`,
          resolveDir: resolve(app, '../orca/src'),
          loader: 'ts'
        }));
      }
    }
  ]
});
const module = { exports: {} };
compileFunction(result.outputFiles[0].text, ['require', 'module', 'exports'])(
  createRequire(import.meta.url),
  module,
  module.exports
);
const {
  VscodeScene,
  OrcaScene,
  ScenePicker,
  createCatalog,
  createScenes,
  orcaScenes,
  PetProgress
} = module.exports;
const assets = { ...createCatalog((path) => path), scenes: createScenes((path) => path) };
// Every choice has its own day or night preview, and exactly one carries the active marker.
for (const [theme, mode] of [
  ['auto', 'light'],
  ['auto', 'dark'],
  ['dark', 'light'],
  ['light', 'dark']
]) {
  const html = renderToStaticMarkup(
    createElement(ScenePicker, {
      mode,
      theme,
      scenes: assets.scenes,
      value: 'sakura-forest',
      onThemeChange() {}
    })
  );
  assert.match(html, /<h1>Choose scene<\/h1>/);
  assert.doesNotMatch(html, /<dialog/);
  const radios = [...html.matchAll(/<input\b[^>]+type="radio"[^>]*>/g)].map(([tag]) => tag);
  assert.equal(radios.length, 3);
  assert.deepEqual(
    radios.filter((tag) => tag.includes('checked')).map((tag) => tag.match(/value="([^"]+)"/)[1]),
    [theme]
  );
  const choices = [
    ...html.matchAll(/<button[^>]*aria-pressed="(true|false)"[^>]*>(.*?)<\/button>/g)
  ];
  assert.equal(choices.length, assets.scenes.length);
  for (const [i, scene] of assets.scenes.entries()) {
    const [, pressed, content] = choices[i];
    assert.equal(pressed, String(scene.id === 'sakura-forest'));
    assert(content.includes(scene.name));
    const layers = scene[theme === 'auto' ? mode : theme];
    const images = [...content.matchAll(/<img\b[^>]+src="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(
      [...new Set(images)],
      [
        layers?.background,
        layers?.midground?.uri,
        layers?.landmark?.uri,
        layers?.floor?.uri
      ].filter(Boolean)
    );
  }
}
const pets = ['anime:izede:default', 'animals:panda:black', 'pokemon:pikachu:default'].map(
  (species, i) => ({ id: String(i), species })
);
const settings = {
  petSize: 'medium',
  movementSpeed: 'normal',
  sceneHeight: 'normal',
  throwBall: true
};
const voidTags = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr'
]);
const previousWindow = globalThis.window;
globalThis.window = { devicePixelRatio: 1 };
try {
  const layered = assets.scenes.find((s) => s.dark?.floor);
  assert(layered, 'Cover a scene with a foreground strip');
  const ownFloor = {
    ...layered,
    id: 'test-own-floor',
    dark: { ...layered.dark, floor: undefined }
  };
  assets.scenes.push(ownFloor);
  orcaScenes.push(ownFloor);
  const scenes = [ownFloor, ...assets.scenes.filter((scene) => scene.dark)];
  for (const Component of [VscodeScene, OrcaScene]) {
    for (const scene of scenes) {
      const html = renderToStaticMarkup(
        createElement(Component, {
          assets,
          pets,
          progress: new PetProgress(),
          settings: { ...settings, scene: scene.id },
          mode: 'dark',
          reduced: false,
          available: 200,
          throws: 0
        })
      );
      const stack = [];
      const order = [];
      for (const [, closing, content] of html.matchAll(/<(\/)?([a-z][^>]*)>/g)) {
        const tag = content.split(/\s/, 1)[0].replace(/\/$/, '');
        const attributes = content.slice(tag.length);
        if (closing) {
          stack.pop();
          continue;
        }
        const className = attributes.match(/\bclass="([^"]*)"/)?.[1];
        if (['layer', 'pet', 'shadow'].includes(className)) {
          assert.equal(stack.at(-1), 'scene', `${className} must be a direct child of the scene`);
          order.push(className);
        }
        if (!voidTags.has(tag)) stack.push(className);
      }
      assert(html.includes('class="ball"'), 'Ball uses the positioned, non-interactive CSS class');
      assert(
        !html.includes('class="ballRef"'),
        'Internal ref names must not replace the ball CSS class'
      );
      assert(html.includes('aria-label="Throw ball"'), 'Throw control keeps its user-facing label');
      assert.deepEqual(order, [
        'layer',
        ...(scene.dark.midground ? ['layer'] : []),
        ...(scene.dark.landmark ? ['layer'] : []),
        ...(scene.dark.floor?.behindPets ? ['layer'] : []),
        ...pets.map(() => 'shadow'),
        ...pets.map(() => 'pet'),
        ...(!scene.dark.floor?.behindPets ? ['layer'] : [])
      ]);
      if (scene.dark.midground) {
        assert(
          html.includes(`src="${scene.dark.midground.uri}"`),
          'Render the middle-distance layer'
        );
        assert(html.indexOf(scene.dark.midground.uri) < html.indexOf('class="shadow"'));
      }
      if (scene.dark.floor?.behindPets) {
        assert(
          html.indexOf(scene.dark.floor.uri) < html.indexOf('class="shadow"'),
          'Supplied ground stays behind pets'
        );
      }
      if (scene.dark.landmark) {
        const shrineImages = [...html.matchAll(/<img\b[^>]*>/g)].filter(([tag]) =>
          tag.includes(`src="${scene.dark.landmark.uri}"`)
        );
        assert.equal(shrineImages.length, 1, 'Render exactly one unique landmark image');
        assert(!shrineImages[0][0].includes('scaleX'), 'Do not mirror the unique landmark');
        assert(html.indexOf(scene.dark.landmark.uri) < html.indexOf('class="shadow"'));
      }
      const background = scene.dark.animatedBackground ?? scene.dark.background;
      assert(html.includes(`src="${background}"`), 'Scene displays its supplied background asset');
      if (scene.dark.animatedBackground) {
        const reducedHtml = renderToStaticMarkup(
          createElement(Component, {
            assets,
            pets,
            settings: { ...settings, scene: scene.id },
            mode: 'dark',
            reduced: true,
            available: 200,
            throws: 0
          })
        );
        assert(reducedHtml.includes(`src="${scene.dark.background}"`));
        assert(
          !reducedHtml.includes(`src="${scene.dark.animatedBackground}"`),
          'Reduced motion uses the static asset instead of the animated one'
        );
      }
    }
  }
} finally {
  if (previousWindow === undefined) delete globalThis.window;
  else globalThis.window = previousWindow;
}
process.stdout.write(
  'Scene rendering passed: one shadow and pet per character, middle layers and ground at the correct depth.\n'
);
