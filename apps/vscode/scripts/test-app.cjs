// VS Code-specific checks; the engine, scenes and catalog are tested in packages/core.
const assert = require('node:assert/strict');
const fs = require('node:fs');

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
assert.equal(pkg.name, 'vscode-pixel-pets', 'The extension id must not change');
assert.equal(pkg.publisher, 'siberiacancode');
const props = pkg.contributes.configuration.properties;

// The scene picker in Settings lists exactly the shared scenes.
const scenes = [
  ...fs
    .readFileSync('../../packages/core/src/scenes.ts', 'utf8')
    .matchAll(/\{\s*id:\s*'([\w-]+)',\s*name:\s*'([^']+)'/g)
];
assert.deepEqual(
  props['pixelPets.scene'].enum,
  scenes.map((m) => m[1])
);
assert.deepEqual(
  props['pixelPets.scene'].enumItemLabels,
  scenes.map((m) => m[2])
);

// Every setting is in the Settings type the extension sends, and the other way round.
const type = fs
  .readFileSync('src/protocol.ts', 'utf8')
  .match(/export interface Settings \{([^}]*)\}/)[1];
const keys = [...type.matchAll(/^\s*(\w+):/gm)].map((m) => m[1]).sort();
assert.deepEqual(
  [...new Set(Object.keys(props).map((k) => k.replace('pixelPets.', '').split('.')[0]))].sort(),
  keys
);
for (const [key, p] of Object.entries(props))
  if (p.enum) {
    assert(p.enum.includes(p.default), `${key}: default not in enum`);
    assert.equal(p.enumItemLabels.length, p.enum.length, `${key}: one label per value`);
  }

assert.equal(props['pixelPets.randomSpawnPool'].type, 'object');
assert.equal(props['pixelPets.randomSpawnPool'].additionalProperties, false);
for (const pack of ['Animals', 'Pokémon', 'Anime']) {
  const setting = props['pixelPets.randomSpawnPool'].properties[pack];
  assert.equal(setting.type, 'boolean');
  assert.equal(setting.default, true);
}

// Every command exists, and the view's title bar includes the scene picker.
const commands = pkg.contributes.commands.map((c) => c.command);
const source = fs.readFileSync('src/extension.ts', 'utf8');
const sidebar = fs.readFileSync('src/webview/main.tsx', 'utf8');
assert.match(sidebar, /setInterval\(report, STATS_REFRESH_MS\)/);
for (const c of commands)
  assert(source.includes(`\${SECTION}.${c.split('.')[1]}\``), `Command not registered: ${c}`);
assert.deepEqual(
  pkg.contributes.menus['view/title'].map((m) => m.command),
  [
    'pixelPets.add',
    'pixelPets.random',
    'pixelPets.remove',
    'pixelPets.chooseScene',
    'pixelPets.showStats',
    'pixelPets.openSettings'
  ]
);
assert.match(props['pixelPets.scene'].markdownDescription, /command:pixelPets\.chooseScene/);
const sceneIcon = pkg.contributes.commands.find((c) => c.command === 'pixelPets.chooseScene').icon;
for (const file of [
  pkg.icon,
  sceneIcon.light,
  sceneIcon.dark,
  'media/paw.svg',
  'media/anime-face-light.svg',
  'media/anime-face-dark.svg',
  'media/dog-face-light.svg',
  'media/dog-face-dark.svg',
  'media/pokeball-light.svg',
  'media/pokeball-dark.svg',
  'media/shuffle-light.svg',
  'media/shuffle-dark.svg',
  'images/01-sidebar.webp'
])
  assert(fs.existsSync(file), `Missing ${file}`);
// Marketplace README images must be https.
assert(
  !/!\[[^\]]*\]\((?!https:)/.test(fs.readFileSync('README.md', 'utf8')),
  'README images must use https URLs'
);
// eslint-disable-next-line no-console -- Report build or validation results to the terminal.
console.log('VS Code app checks passed.');
