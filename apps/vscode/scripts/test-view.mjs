// Exercise the real extension provider with an in-memory VS Code host and webview.
import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mock } from 'node:test';
import { compileFunction } from 'node:vm';

const pet = { id: '1741234567000-0', species: 'animals:panda:black' };
const initial = { ...pet, joinedAt: 1741234567000, steps: 6, activeMs: 1200, sleepMs: 0, balls: 0 };
const store = { pets: [pet], petStats: [initial] };
const commands = {};
const sent = [];
const updates = [];
const panels = [];
const scenePanels = [];
const workspaceSettings = {};
const executed = [];
const writes = [];
const activeColumn = -1;
let provider;
let receive;
let edit;
let visibility;
let configurationChanged;
let snapshot;

function createWebviewPanel(type, title, column, options) {
  const isScenes = type === 'pixelPets.scenes';
  if (!isScenes) assert.equal(type, 'pixelPets.statistics');
  assert.equal(title, isScenes ? 'Choose scene' : 'Pet statistics');
  assert.equal(column, activeColumn);
  assert.equal(options.enableScripts, true);
  const panel = {
    viewColumn: 2,
    visible: true,
    messages: [],
    reveals: [],
    webview: {
      asWebviewUri: (uri) => `${type}:${uri}`,
      onDidReceiveMessage: (listen) => (panel.receive = listen),
      postMessage: (message) => panel.messages.push(message)
    },
    onDidChangeViewState: (listen) => (panel.change = listen),
    onDidDispose: (listen) => (panel.close = listen),
    setVisible(visible) {
      this.visible = visible;
      this.change({ webviewPanel: this });
    },
    reveal(target) {
      this.reveals.push(target);
      this.setVisible(true);
    },
    dispose() {
      this.visible = false;
      this.close();
    }
  };
  if (isScenes) scenePanels.push(panel);
  else panels.push(panel);
  return panel;
}

const document = {
  uri: { scheme: 'file', toString: () => 'file:///private-project/example.ts' },
  languageId: 'typescript'
};
const vscode = {
  Uri: { joinPath: (...parts) => parts.join('/'), parse: (uri) => uri },
  QuickPickItemKind: { Separator: -1 },
  ViewColumn: { Active: activeColumn },
  ConfigurationTarget: { Global: 1, Workspace: 2 },
  commands: {
    registerCommand: (id, command) => (commands[id] = command),
    executeCommand: (id) => executed.push(id)
  },
  window: {
    state: { focused: true },
    activeTextEditor: { document },
    createWebviewPanel,
    showQuickPick: (items) => items.find((item) => item.petId === pet.id),
    registerWebviewViewProvider: (_, view) => (provider = view),
    onDidChangeWindowState() {}
  },
  workspace: {
    getWorkspaceFolder: () => ({ uri: { toString: () => 'file:///private-project' } }),
    onDidChangeTextDocument: (listen) => (edit = listen),
    onDidChangeConfiguration: (listen) => (configurationChanged = listen),
    getConfiguration: () => ({
      get: (key, fallback) => workspaceSettings[key] ?? fallback,
      inspect: (key) => ({ workspaceValue: workspaceSettings[key] }),
      update: (...args) => updates.push(args)
    })
  }
};
const result = await build({
  entryPoints: ['src/extension.ts'],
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
const context = {
  extensionUri: '/extension',
  subscriptions: [],
  globalState: {
    setKeysForSync: (keys) => assert.deepEqual(keys, ['pets']),
    get: (key, fallback) => store[key] ?? fallback,
    update(key, value) {
      writes.push(key);
      store[key] = structuredClone(value);
    }
  }
};
module.exports.activate(context);
const view = {
  visible: true,
  onDidChangeVisibility: (listen) => (visibility = listen),
  onDidDispose() {},
  webview: {
    asWebviewUri: (uri) => uri,
    onDidReceiveMessage: (listen) => (receive = listen),
    postMessage(message) {
      sent.push(message);
      if (message.type === 'snapshotStats' && snapshot) {
        return receive({ ...message, stats: snapshot });
      }
    }
  }
};

function expectStats(panel, stats) {
  const message = panel.messages.at(-1);
  assert.equal(message?.type, 'stats');
  assert.deepEqual(message.stats, stats);
}
function expectTotals(panel, steps, balls, joinedAt) {
  assert.deepEqual(panel.messages.at(-1).totals, { steps, balls, joinedAt });
}
async function restart() {
  module.exports.activate(context);
  await commands['pixelPets.showStats']();
  const statistics = panels.at(-1);
  await statistics.receive({ type: 'ready' });
  return statistics;
}
const lastSubscription = () => sent.findLast((message) => message.type === 'watchStats')?.enabled;

// The editor can display persisted progress before the Explorer has ever opened.
await commands['pixelPets.showStats']();
assert.equal(panels.length, 1);
assert.deepEqual(executed, [], 'Showing statistics must not focus the sidebar');
const [panel] = panels;
await panel.receive({ type: 'ready' });
expectStats(panel, [initial]);
expectTotals(panel, 6, 0, initial.joinedAt);

// The scene gallery can open alongside statistics without focusing or starting the sidebar.
await commands['pixelPets.chooseScene']();
assert.deepEqual(executed, []);
assert.equal(scenePanels.length, 1);
const [scenes] = scenePanels;
await scenes.receive({ type: 'ready' });
assert.deepEqual(scenes.messages.at(-1), {
  type: 'scenes',
  assets: 'pixelPets.scenes:/extension/dist/assets/',
  scene: 'sakura-forest',
  sceneTheme: 'auto'
});
await scenes.receive({ type: 'selectScene', scene: 'invalid' });
await scenes.receive({ type: 'selectTheme', sceneTheme: 'invalid' });
await scenes.receive({ type: 'selectScene', scene: 'desert' });
workspaceSettings.scene = 'desert';
await scenes.receive({ type: 'selectTheme', sceneTheme: 'dark' });

provider.resolveWebviewView(view);
await receive({ type: 'ready' });
assert.equal(lastSubscription(), true, 'A late sidebar picks up an existing statistics viewer');
const startup = sent.filter((message) => message.type !== 'watchStats');
assert.deepEqual(
  startup.map((m) => m.type),
  ['state']
);
assert.deepEqual(startup[0].stats, [initial]);
await receive({ type: 'selectScene', scene: 'winter-forest' });

// Edits in Settings update all visible views and keep each setting's configured scope.
workspaceSettings.sceneTheme = 'light';
configurationChanged({ affectsConfiguration: () => true });
assert.equal(scenes.messages.at(-1).scene, 'desert');
assert.equal(scenes.messages.at(-1).sceneTheme, 'light');
assert.equal(panel.messages.at(-1).scene, 'desert');
assert.equal(sent.findLast((message) => message.type === 'state').settings.sceneTheme, 'light');
await scenes.receive({ type: 'selectScene', scene: 'winter-forest' });
await scenes.receive({ type: 'selectTheme', sceneTheme: 'auto' });
assert.deepEqual(updates, [
  ['scene', 'desert', vscode.ConfigurationTarget.Global],
  ['sceneTheme', 'dark', vscode.ConfigurationTarget.Global],
  ['scene', 'winter-forest', vscode.ConfigurationTarget.Workspace],
  ['sceneTheme', 'auto', vscode.ConfigurationTarget.Workspace]
]);

view.visible = false;
visibility();
scenes.setVisible(false);
workspaceSettings.scene = 'winter-forest';
configurationChanged({ affectsConfiguration: () => true });
assert.equal(scenes.messages.at(-1).scene, 'desert');
await commands['pixelPets.chooseScene']();
assert.equal(scenePanels.length, 1);
assert.equal(scenes.messages.at(-1).scene, 'winter-forest');
assert.deepEqual(scenes.reveals, [scenes.viewColumn]);
assert.deepEqual(executed, []);
scenes.dispose();
await commands['pixelPets.chooseScene']();
assert.equal(scenePanels.length, 2);
await scenePanels[1].receive({ type: 'ready' });
assert.deepEqual(scenePanels[1].messages.at(-1), scenes.messages.at(-1));
scenePanels[1].dispose();
delete workspaceSettings.scene;
delete workspaceSettings.sceneTheme;
view.visible = true;
visibility();
assert.equal(sent.at(-1).type, 'resume');
await receive({ type: 'ready' });
assert.equal(
  sent.some((m) => m.type === 'chooseScene'),
  false
);

const live = { ...initial, balls: 1 };
await receive({ type: 'liveStats', stats: [live] });
expectStats(panel, [live]);
expectTotals(panel, 6, 1, initial.joinedAt);
assert.deepEqual(writes, [], 'Live updates are not persistence checkpoints');
panel.setVisible(false);
assert.equal(lastSubscription(), false);
const hiddenCount = panel.messages.length;
await receive({ type: 'liveStats', stats: [live] });
assert.equal(panel.messages.length, hiddenCount, 'Ignore a late update while the editor is hidden');
await commands['pixelPets.showStats']();
assert.equal(panels.length, 1, 'Revealing the tab must not create another one');
assert.deepEqual(panel.reveals, [panel.viewColumn]);
assert.equal(lastSubscription(), true);
await panel.receive({ type: 'ready' });
await receive({ type: 'liveStats', stats: [live] });
expectStats(panel, [live]);
assert.deepEqual(writes, []);
panel.dispose();
assert.equal(lastSubscription(), false);

const saved = { ...initial, balls: 2 };
await receive({ type: 'saveStats', stats: [saved] });
await receive({ type: 'saveStats', stats: [initial] });
for (const stats of [null, [], [{ ...saved, balls: -1 }], [{ ...saved, id: 'removed' }]]) {
  await receive({ type: 'saveStats', stats });
}
assert.deepEqual(store.petStats.stats, [saved]);
await commands['pixelPets.showStats']();
assert.equal(panels.length, 2);
const reopened = panels[1];
await reopened.receive({ type: 'ready' });
expectStats(reopened, [saved]);
assert.equal(lastSubscription(), true);
snapshot = [saved];
await commands['pixelPets.removeAll']();
expectStats(reopened, []);
expectTotals(reopened, 6, 2, initial.joinedAt);
reopened.dispose();
await commands['pixelPets.showStats']();
assert.equal(panels.length, 3, 'An empty roster still opens the statistics tab');
const empty = panels[2];
await empty.receive({ type: 'ready' });
expectStats(empty, []);
expectTotals(empty, 6, 2, initial.joinedAt);
await empty.receive({ type: 'addPet' });
assert.equal(executed.at(-1), 'pixelPets.add');
empty.dispose();
const afterClear = await restart();
expectStats(afterClear, []);
expectTotals(afterClear, 6, 2, initial.joinedAt);
afterClear.dispose();

// Two instances of the same species share goals. The oldest one is last in the roster.
const sibling = { ...pet, id: '1741334567000-1' };
const other = { ...initial, ...sibling, joinedAt: 1741334567000, steps: 2.75, balls: 8 };
store.pets = [sibling, pet];
store.petStats = [saved, other, null, saved];
const pair = await restart();
expectStats(pair, [other, saved]);
expectTotals(pair, 8, 10, initial.joinedAt);
assert.equal(pair.messages.at(-1).records.catchers, 2);
assert.equal(pair.messages.at(-1).records.catches, 8);
provider.resolveWebviewView(view);
await receive({ type: 'ready' });
const beforeLive = writes.length;
const earlier = { ...saved, steps: 6.5, balls: 3 };
const latest = { ...saved, steps: 6.75, balls: 4 };
await receive({ type: 'liveStats', stats: [other, earlier] });
await receive({ type: 'liveStats', stats: [other, earlier] });
// 2.75 and 6.5 strides make 2 + 6 complete steps, as shown on the leaderboard.
expectTotals(pair, 8, 11, initial.joinedAt);
assert.equal(writes.length, beforeLive);

// Remove before the next checkpoint. Include one more catch since the live report.
snapshot = [other, latest];
await commands['pixelPets.remove']();
expectStats(pair, [other]);
expectTotals(pair, 8, 12, initial.joinedAt);
assert.deepEqual(store.petStats.stats, [other]);
assert.deepEqual(store.petStats.archived, { steps: 6, balls: 4, joinedAt: initial.joinedAt });
await receive({ type: 'saveStats', stats: [other, latest] });
await receive({ type: 'saveStats', stats: [other] });
pair.dispose();
const remaining = await restart();
expectStats(remaining, [other]);
expectTotals(remaining, 8, 12, initial.joinedAt);
provider.resolveWebviewView(view);
await receive({ type: 'ready' });
const advanced = { ...other, steps: 4, balls: 9 };
const beforeCheckpoints = writes.length;
const beforeUpdates = remaining.messages.length;
await receive({ type: 'saveStats', stats: [advanced] });
await receive({ type: 'saveStats', stats: [advanced] });
assert.equal(writes.length, beforeCheckpoints + 1, 'Duplicate checkpoints do not rewrite history');
assert.equal(remaining.messages.length, beforeUpdates, 'Storage does not drive visible refreshes');
await receive({ type: 'liveStats', stats: [advanced] });
await receive({ type: 'liveStats', stats: [advanced] });
assert.equal(remaining.messages.length, beforeUpdates + 1, 'Render one update per changed batch');
expectTotals(remaining, 10, 13, initial.joinedAt);
snapshot = [advanced];
await commands['pixelPets.removeAll']();
await commands['pixelPets.removeAll']();
await receive({ type: 'saveStats', stats: [] });
expectStats(remaining, []);
expectTotals(remaining, 10, 13, initial.joinedAt);
remaining.dispose();
expectTotals(await restart(), 10, 13, initial.joinedAt);

// A later addition starts its own counters while preserving the previous lifetime.
const next = { ...sibling, id: '1741434567000-2' };
store.pets = [next];
const fresh = await restart();
expectTotals(fresh, 10, 13, initial.joinedAt);
provider.resolveWebviewView(view);
await receive({ type: 'ready' });
const recent = { ...initial, ...next, joinedAt: 1741434567000, steps: 1, balls: 1 };
await receive({ type: 'saveStats', stats: [recent] });
await receive({ type: 'liveStats', stats: [recent] });
expectStats(fresh, [recent]);
expectTotals(fresh, 11, 14, initial.joinedAt);
const otherWindow = await restart();
await commands['pixelPets.removeAll']();
expectTotals(otherWindow, 11, 14, initial.joinedAt);
await fresh.receive({ type: 'ready' });
expectStats(fresh, []);
expectTotals(fresh, 11, 14, initial.joinedAt);
assert.equal(fresh.messages.at(-1).records.catchers, 3, 'a concurrent removal is counted once');

// A concurrent addition survives a delayed "remove all", including with statistics closed.
store.pets = [pet];
store.petStats = [saved];
const pending = await restart();
pending.dispose();
provider.resolveWebviewView(view);
await receive({ type: 'ready' });
snapshot = undefined;
const removal = commands['pixelPets.removeAll']();
const request = sent.at(-1);
assert.equal(request.type, 'snapshotStats');
store.pets = [pet, sibling];
await receive({ type: 'ready' });
await receive({ ...request, stats: [latest] });
await removal;
assert.deepEqual(store.pets, [sibling]);
assert.deepEqual(store.petStats.archived, { steps: 6, balls: 4, joinedAt: initial.joinedAt });
await receive({ ...request, stats: [{ ...latest, balls: 50 }] });
view.visible = false;
visibility();
const requests = sent.filter((message) => message.type === 'snapshotStats').length;
await commands['pixelPets.removeAll']();
assert.equal(sent.filter((message) => message.type === 'snapshotStats').length, requests);
expectTotals(await restart(), 6, 4, initial.joinedAt);

// A suspended but still visible sidebar cannot leave the command waiting indefinitely.
store.pets = [pet];
store.petStats = [saved];
view.visible = true;
const suspended = await restart();
provider.resolveWebviewView(view);
await receive({ type: 'ready' });
await receive({ type: 'liveStats', stats: [latest] });
await commands['pixelPets.removeAll']();
expectStats(suspended, []);
expectTotals(suspended, 6, 4, initial.joinedAt);

// A legacy roster can be cleared before its stale snapshot was replaced.
store.petStats = [saved, saved];
expectTotals(await restart(), 6, 2, initial.joinedAt);
delete store.petStats;
expectTotals(await restart(), 0, 0, null);

// A legacy pet keeps its lifetime totals and begins tracking interactions and edits.
store.pets = [pet];
store.petStats = [saved];
const activity = await restart();
provider.resolveWebviewView(view);
const insert = (text) =>
  edit({
    document,
    contentChanges: [{ text, rangeLength: 0, range: { start: { line: 0 }, end: { line: 0 } } }]
  });
await insert('beforeReady\n');
await receive({ type: 'ready' });
await receive({ type: 'pat', id: pet.id });
await receive({ type: 'pat', id: sibling.id });
await insert('const privateSnippet = 0;\n');
await insert('privateSnippet\r\n\r\n');
view.visible = false;
visibility();
await insert('whileHidden\n');
view.visible = true;
visibility();
await receive({ type: 'ready' });
await insert('privateSnippet');
const played = {
  ...saved,
  steps: 19,
  balls: 5,
  activeMs: saved.activeMs + 90_000,
  sleepMs: 30_000
};
const report = { stats: [played], scene: 'desert' };
for (const type of ['liveStats', 'liveStats', 'saveStats', 'saveStats']) {
  await receive({ type, ...report });
}
assert.doesNotMatch(JSON.stringify(store.petStats), /private-project|example\.ts|privateSnippet/);
const resumed = await restart();
const records = {
  walk: 19,
  catches: 5,
  catchers: 1,
  friends: 1,
  pats: 1,
  allRounder: 0,
  activeMs: played.activeMs,
  sleepMs: played.sleepMs,
  explorer: 1,
  homeMs: 120_000,
  places: ['desert'],
  work: { projects: 1, sessions: 1, actions: 3 }
};
for (const current of [activity, resumed]) {
  expectStats(current, [played]);
  expectTotals(current, 19, 5, initial.joinedAt);
  assert.deepEqual(current.messages.at(-1).records, records);
  assert.deepEqual(current.messages.at(-1).life, {
    [pet.id]: {
      pats: 1,
      favoriteScene: 'Desert',
      projects: 1,
      sessions: 1,
      favoriteLanguage: 'TypeScript',
      lines: 3
    }
  });
}
await commands['pixelPets.removeAll']();
expectTotals(resumed, 19, 5, initial.joinedAt);
assert.deepEqual(resumed.messages.at(-1).life, {});
assert.deepEqual(resumed.messages.at(-1).records, records);
assert.deepEqual(store.petStats.records, records);
assert.ok(!JSON.stringify(store.petStats).includes(pet.id));
const afterRemoval = await restart();
assert.deepEqual(afterRemoval.messages.at(-1).life, {});
assert.deepEqual(afterRemoval.messages.at(-1).records, records);

// Edits and pats share one five-second checkpoint. The scene's live tick publishes the batch.
store.pets = [pet];
store.petStats = [saved];
const batched = await restart();
provider.resolveWebviewView(view);
await receive({ type: 'ready' });
const beforeEdits = writes.length;
const beforeBatch = batched.messages.length;
mock.timers.enable({ apis: ['setTimeout'] });
try {
  await insert('one\n');
  await receive({ type: 'pat', id: pet.id });
  mock.timers.tick(4999);
  await insert('two\n');
  assert.equal(writes.length, beforeEdits);
  assert.equal(batched.messages.length, beforeBatch);
  mock.timers.tick(1);
  assert.equal(writes.length, beforeEdits + 1);
  const journal = store.petStats.journal[pet.id];
  assert.equal(journal.lines, 2);
  assert.equal(journal.pats, 1);
  await receive({ type: 'liveStats', stats: [played] });
  assert.equal(batched.messages.length, beforeBatch + 1);
  assert.equal(batched.messages.at(-1).life[pet.id].lines, 2);
  assert.equal(writes.length, beforeEdits + 1);
  await module.exports.deactivate();
  assert.deepEqual(store.petStats.stats, [played], 'Flush the last live report at shutdown');
} finally {
  mock.timers.reset();
}
