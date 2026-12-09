import { build } from 'esbuild';
import assert from 'node:assert/strict';
import process from 'node:process';
import { compileFunction } from 'node:vm';

const result = await build({
  entryPoints: ['src/webview/scene-timer.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false
});
const document = new EventTarget();
document.hidden = false;
const window = new EventTarget();
let now = 0;
let counter = 0;
const timers = new Map();
const module = { exports: {} };
compileFunction(result.outputFiles[0].text, [
  'module',
  'exports',
  'document',
  'window',
  'performance',
  'setInterval',
  'clearInterval'
])(
  module,
  module.exports,
  document,
  window,
  { now: () => now },
  (callback) => {
    timers.set(++counter, callback);
    return counter;
  },
  (id) => timers.delete(id)
);
const ticks = [];
let resumes = 0;
const stop = module.exports.startSceneTimer(
  (seconds) => ticks.push(seconds),
  () => resumes++
);
const advance = (milliseconds) => {
  now += milliseconds;
  for (const tick of timers.values()) tick();
};
advance(30);
assert.deepEqual(ticks, [0.03]);
document.hidden = true;
document.dispatchEvent(new Event('visibilitychange'));
advance(60_000);
assert.deepEqual(ticks, [0.03], 'Hidden scene stays paused');
document.hidden = false;
document.dispatchEvent(new Event('visibilitychange'));
advance(30);
assert.deepEqual(ticks, [0.03, 0.03], 'Returning does not simulate the hidden minute');
for (const type of ['focus', 'pageshow', 'message']) {
  now += 60_000;
  const event = new Event(type);
  if (type === 'message') event.data = { type: 'resume' };
  const before = resumes;
  window.dispatchEvent(event);
  assert.equal(resumes, before + 1, `${type} restores the scene`);
  const count = ticks.length;
  advance(30);
  assert.equal(ticks.length, count + 1, 'Repeated recovery keeps one simulation loop');
  assert.equal(ticks.at(-1), 0.03);
}
advance(60_000);
assert.equal(ticks.at(-1), 0.1, 'Suspension without lifecycle events cannot cause a large jump');
stop();
const count = ticks.length;
const before = resumes;
window.dispatchEvent(new Event('focus'));
document.dispatchEvent(new Event('visibilitychange'));
advance(30);
assert.equal(ticks.length, count, 'Disposed scene no longer updates');
assert.equal(resumes, before, 'Disposed scene no longer resumes');
process.stdout.write(
  'Scene timer passed: suspension, visibility, window focus, host recovery and cleanup.\n'
);
