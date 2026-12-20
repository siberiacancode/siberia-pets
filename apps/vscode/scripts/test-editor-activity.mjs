import { build } from 'esbuild';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { compileFunction } from 'node:vm';

const document = { uri: { scheme: 'file' }, languageId: 'typescript' };
const folder = 'file:///local/private-project';
const project = createHash('sha256').update(folder).digest('hex');
const vscode = {
  window: { activeTextEditor: { document }, state: { focused: true } },
  workspace: { getWorkspaceFolder: (uri) => (uri === document.uri ? { uri: folder } : undefined) }
};
const result = await build({
  entryPoints: [fileURLToPath(new URL('../src/editor-activity.ts', import.meta.url))],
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
const { editorActivity, languageName } = module.exports;

const change = (text, removed = 0) => ({
  text,
  rangeLength: removed,
  range: { start: { line: 5 }, end: { line: 5 + removed } }
});
const event = { document, contentChanges: [change('a\r\nb\r\nc', 1), change('d\ne\n')] };
assert.deepEqual(editorActivity(event), { project, language: 'typescript', lines: 3 });
for (const edit of [change('x'), change('a\nb', 1), change('', 3)]) {
  assert.equal(editorActivity({ document, contentChanges: [edit] }).lines, 0);
}
assert.equal(editorActivity({ document, contentChanges: [] }), undefined);
assert.equal(editorActivity({ document, contentChanges: [change('')] }), undefined);
assert.equal(editorActivity({ ...event, document: { ...document } }), undefined);
for (const reason of [1, 2]) assert.equal(editorActivity({ ...event, reason }), undefined);
vscode.window.state.focused = false;
assert.equal(editorActivity(event), undefined);
vscode.window.state.focused = true;
document.uri.scheme = 'git';
assert.equal(editorActivity(event), undefined);
document.uri.scheme = 'vscode-remote';
assert.deepEqual(editorActivity(event), { project, language: 'typescript', lines: 3 });
document.uri.scheme = 'untitled';
assert.deepEqual(editorActivity(event), { language: 'typescript', lines: 3 });
document.uri.scheme = 'file';
vscode.workspace.getWorkspaceFolder = () => undefined;
for (const id of ['plaintext', 'git-commit', 'vscode-output', 'constructor', '__proto__', 'a/b']) {
  document.languageId = id;
  assert.deepEqual(editorActivity(event), { lines: 3 });
}
assert.equal(languageName('typescript'), 'TypeScript');
assert.equal(languageName('typescriptreact'), 'TSX');
assert.equal(languageName('csharp'), 'C#');
assert.equal(languageName('cpp'), 'C++');
assert.equal(languageName('python'), 'Python');
process.stdout.write('Editor activity checks passed.\n');
