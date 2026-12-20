import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const result = await build({
  entryPoints: [fileURLToPath(new URL('../src/webview/dashboard.tsx', import.meta.url))],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  jsx: 'automatic',
  external: ['react'],
  write: false
});
const module = { exports: {} };
compileFunction(result.outputFiles[0].text, ['require', 'module', 'exports'])(
  createRequire(import.meta.url),
  module,
  module.exports
);
const { Dashboard } = module.exports;

// Two pets of the same species keep distinct profiles. Totals include a removed pet.
const cat = { species: 'animals:cat:ginger', joinedAt: Date.now(), sleepMs: 0 };
const pets = [
  { ...cat, id: 'a', steps: 219, balls: 3, activeMs: 60_000 },
  { ...cat, id: 'b', steps: 357, balls: 1, activeMs: 120_000 },
  { ...cat, id: 'c', species: 'animals:panda:black', steps: 113, balls: 8, activeMs: 180_000 }
];
function render(
  initialState,
  stats = pets,
  totals = { steps: 841, balls: 27, joinedAt: cat.joinedAt },
  life
) {
  const data = {
    type: 'stats',
    assets: 'assets/',
    scene: 'sakura-forest',
    sceneTheme: 'auto',
    stats,
    totals,
    records: {
      walk: 0,
      catches: 0,
      catchers: 0,
      friends: 0,
      pats: 0,
      allRounder: 0,
      activeMs: 0,
      sleepMs: 0,
      explorer: 0,
      homeMs: 0,
      places: [],
      work: { projects: 0, sessions: 0, actions: 0 }
    },
    life
  };
  return renderToStaticMarkup(
    createElement(Dashboard, { data, initialState, onAdd() {}, onNavigate() {} })
  );
}
const rows = (html) =>
  [...html.matchAll(/<button\b[^>]+data-pet-id="([^"]+)"/g)].map((match) => match[1]);
const board = render();
assert.match(board, /Pet leaderboard/);
assert.deepEqual(rows(board), ['b', 'a', 'c']);
assert.deepEqual(
  [...board.matchAll(/data-place="\d+">(#\d+)</g)].map((match) => match[1]),
  ['#1', '#2', '#3']
);
assert.deepEqual(rows(render({ sort: 'balls' })), ['c', 'a', 'b']);
assert.deepEqual(rows(render({ sort: 'activeMs' })), ['c', 'b', 'a']);
assert.deepEqual(rows(render({ petId: 'removed' })), ['b', 'a', 'c']);

const life = {
  pats: 17,
  favoriteScene: 'Sakura Forest',
  projects: 3,
  sessions: 12,
  favoriteLanguage: 'TypeScript',
  lines: 1546
};
const profile = render({ petId: 'b', sort: 'balls' }, pets, undefined, { b: life });
assert.deepEqual(rows(profile), []);
assert.match(profile, /Leaderboard\s*<\/button>/);
assert.match(profile, />357 m</);
assert.match(profile, />2m</);
assert.doesNotMatch(profile, /Shared achievements|>219 m</);
const details = profile.replaceAll(/<[^>]+>/g, ' ').replaceAll(/\s+/g, ' ');
assert.doesNotMatch(details, /Rankings|Steps per active minute|Share of steps|Share of catches/);
assert.match(details, /Balls caught 1 Times petted 17 Favorite location Sakura Forest/);
assert.match(details, /Activity All time Active time 2m Distance 357 m/);
assert.match(details, /Working together Projects 3 Work sessions 12/);
assert.match(details, /Favorite language TypeScript Lines added 1,546/);
const walkers = [pets[0], { ...pets[1], steps: 1250.6 }];
assert.match(render(undefined, walkers), /Distance <\/span>1\.3 km</);
assert.match(render({ petId: 'b' }, walkers), /Distance<\/dt><dd>1\.3 km</);
const resting = render({ petId: 'b' }, [pets[0], { ...pets[1], sleepMs: 180_000 }]);
for (const html of [profile, resting]) {
  assert.doesNotMatch(
    html,
    /Personal bests|Time together|calendar|Sleep time|Time breakdown|% tracked|data-level=/
  );
  assert.match(html, /Active time<\/dt><dd>2m<\/dd>/);
  assert.equal(html.match(/<dl>/g)?.length, 2);
}

const zero = { steps: 0, balls: 0, joinedAt: cat.joinedAt };
const solo = [{ ...cat, ...zero, id: 'solo', activeMs: 0 }];
const soloBoard = render(undefined, solo, zero);
assert.deepEqual(rows(soloBoard), ['solo']);
const legacy = render({ petId: 'solo' }, solo, zero);
assert.match(legacy, /Favorite location<\/dt><dd>—</);
assert.match(legacy, /Projects<\/dt><dd>0</);
assert.match(legacy, /Active time<\/dt><dd>0m<\/dd>/);
for (const html of [soloBoard, legacy]) {
  assert.doesNotMatch(html, /NaN|Infinity|undefined|Invalid Date/);
}

const empty = render(undefined, []);
assert.match(empty, /Add pet/);
assert.deepEqual(rows(empty), []);
for (const html of [board, empty]) {
  assert.match(html, /Shared achievements/);
  const list = html.match(/<ul\b[^>]*>(.*?)<\/ul>/s)?.[1];
  assert.ok(list, 'Shared achievements must use an unordered list');
  assert.equal(list.match(/<li\b/g)?.length, 3);
  assert.equal(list.match(/aria-haspopup="dialog"/g)?.length, 3);
  assert.match(list, /aria-label="View achievement: On the move"/);
  assert.match(html, /841 m \/ 1 km/);
  assert.match(html, /27 \/ 100/);
  assert.doesNotMatch(html, /Caught your first ball/);
  assert.match(html, /Let your pets walk 159 m more/);
  assert.match(html, /Have your pets catch 73 more balls/);
  assert.match(html, /1 of 24 unlocked/);
  assert.match(html, /aria-expanded="false".*Show all 24 achievements/);
  assert.match(list, /On the move.*Fetch champion.*Trailblazers/);
  assert.equal(list.match(/data-unlocked="false"/g)?.length, 3);
  assert.doesNotMatch(list, /data-unlocked="true"/);
}
const lastStep = render(undefined, pets, { steps: 999, balls: 99, joinedAt: cat.joinedAt });
assert.match(lastStep, /1 m more</);
assert.match(lastStep, /1 more ball</);
const complete = render({ expanded: true }, pets, { steps: 1000, balls: 100, joinedAt: 0 });
assert.equal(complete.match(/data-unlocked="true"/g)?.length, 5);
assert.match(complete, /aria-expanded="true".*Show less/);
assert.match(complete, /First edit/);
assert.match(complete, /Four digits/);
assert.doesNotMatch(complete, /Mission control|First request/);
assert.equal(complete.match(/class="badge"/g)?.length, 24);
assert.equal(complete.match(/aria-haspopup="dialog"/g)?.length, 24);
assert.doesNotMatch(complete, /<dialog\b/);
assert.equal(complete.match(/<ul\b/g)?.length, 1);
assert.deepEqual(rows(complete), rows(board));

function cards(html) {
  return html.match(/<li\b[^>]+data-unlocked="(?:true|false)".*?<\/li>/gs) ?? [];
}
const locked = cards(render({ expanded: true }, solo, zero));
const unlocked = cards(complete);
assert.equal(locked.length, 24);
assert.equal(unlocked.length, 24);
for (const [title, hint, goal, description] of [
  ['First catch', 'Throw a ball for a pet to catch', '0 / 1', 'Caught your first ball'],
  ['On the move', 'Let your pets walk 1 km', '0 m / 1 km', 'Walked 1 km together'],
  ['A week together', 'Spend 7 days together', '0 / 7', 'Spent 7 days together'],
  ['Fetch champion', 'Have your pets catch 100 balls', '0 / 100', 'Caught 100 balls together']
]) {
  const before = locked.find((card) => card.includes(title));
  assert.ok(before?.includes('data-unlocked="false"'), title);
  assert.ok(before.includes(hint), hint);
  assert.ok(before.includes(`${goal}<`), title);
  const after = unlocked.find((card) => card.includes(title));
  assert.ok(after?.includes('data-unlocked="true"'), title);
  assert.ok(after.includes(description), description);
  assert.ok(!after.includes(hint), title);
}
process.stdout.write('Leaderboard, profiles and shared achievements passed.\n');
