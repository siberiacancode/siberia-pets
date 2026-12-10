// Exercise the real native picker with only the VS Code UI boundary replaced.
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import process from 'node:process';
import { compileFunction } from 'node:vm';

const backButton = { tooltip: 'Back' };
let current;
const createQuickPick = () => {
  const handlers = {};
  const listen = (name, callback) => {
    handlers[name] = callback;
    return { dispose() {} };
  };
  const picker = {
    value: '',
    enabled: true,
    busy: false,
    items: [],
    selectedItems: [],
    onDidChangeValue: (callback) => listen('change', callback),
    onDidTriggerButton: (callback) => listen('button', callback),
    onDidAccept: (callback) => listen('accept', callback),
    onDidHide: (callback) => listen('hide', callback),
    show() {
      this.visible = true;
    },
    hide() {
      this.visible = false;
      handlers.hide();
    },
    dispose() {
      this.disposed = true;
    },
    change(value) {
      this.value = value;
      handlers.change(value);
    },
    async category(pack) {
      this.selectedItems = [this.items.find((item) => item.pack === pack)];
      await handlers.accept();
    },
    back() {
      handlers.button(backButton);
    },
    shiny() {
      handlers.button(this.buttons.find((button) => button !== backButton));
    },
    async choose(id) {
      this.selectedItems = [this.items.find((item) => item.id === id)];
      await handlers.accept();
    }
  };
  current = picker;
  return picker;
};
const vscode = {
  window: { createQuickPick, showErrorMessage() {} },
  QuickInputButtons: { Back: backButton },
  Uri: { parse: (value) => value, joinPath: (base, ...parts) => [base, ...parts].join('/') },
  ThemeIcon: class {
    constructor(id) {
      this.id = id;
    }
  }
};
const result = await build({
  stdin: {
    contents:
      "export { showPetPicker } from './src/picker'; export { createCatalog } from '@siberia-pets/core';",
    resolveDir: process.cwd(),
    loader: 'ts'
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  external: ['vscode'],
  write: false
});
const module = { exports: {} };
const require = createRequire(import.meta.url);
compileFunction(result.outputFiles[0].text, ['require', 'module', 'exports'])(
  (name) => (name === 'vscode' ? vscode : require(name)),
  module,
  module.exports
);
const { showPetPicker, createCatalog } = module.exports;
const { catalog, byId } = createCatalog((path) => path);
const added = [];
showPetPicker(catalog, async (id) => {
  added.push(id);
  return true;
});
assert(current.visible);
assert.equal(current.step, 1);
assert.equal(current.totalSteps, 2);
assert.deepEqual(
  current.items.map((item) => item.label),
  ['Anime', 'Animals', 'Pokémon']
);
assert.equal(current.buttons.length, 0);
assert(
  current.items.every((item) => item.iconPath === undefined),
  'Categories contain text only'
);
current.change('anim');
assert.equal(current.items.length, 2);
await current.category('anime');
assert.equal(current.step, 2);
assert(current.items.every((item) => byId.get(item.id)?.pack === 'anime'));
assert(!current.items.some((item) => item.id === 'anime:akita-inu:default'));
assert.deepEqual(added, [], 'Category selection never creates a pet');
current.back();
assert.equal(current.step, 1);
assert.equal(current.value, '');
await current.category('animals');
assert.equal(current.step, 2);
assert(current.items.every((item) => byId.get(item.id)?.pack === 'animals'));
assert(
  current.items.some((item) => item.id === 'anime:akita-inu:default'),
  'Akita Inu belongs to Animals while keeping its saved ID'
);
current.change('dog brown');
assert(current.items.some((item) => item.id === 'animals:dog:brown'));
current.back();
await current.category('pokemon');
assert.equal(current.value, '');
assert.equal(current.buttons.length, 2);
assert(current.items.every((item) => item.id.endsWith(':default')));
current.change('#025');
assert(current.items.some((item) => item.id === 'pokemon:pikachu:default'));
current.shiny();
assert(current.items.some((item) => item.id === 'pokemon:pikachu:shiny'));
assert(current.title.includes('Shiny'));
await current.choose('pokemon:pikachu:shiny');
assert.deepEqual(added, ['pokemon:pikachu:shiny']);
assert(current.disposed && !current.visible);
showPetPicker(catalog, async () => false);
await current.category('anime');
await current.choose('anime:naruto:default');
assert(
  current.visible && current.enabled && !current.busy,
  'Rejected addition keeps the picker usable'
);
current.hide();
assert.deepEqual(added, ['pokemon:pikachu:shiny'], 'Cancellation does not add a pet');
process.stdout.write(
  'Native wizard passed: category step, back, all categories, search, shiny, selection, rejection and cancellation.\n'
);
