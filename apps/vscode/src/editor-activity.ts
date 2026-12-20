import { createHash } from 'node:crypto';
import * as vscode from 'vscode';

const LANGUAGE_NAMES: Record<string, string> = {
  cpp: 'C++',
  csharp: 'C#',
  css: 'CSS',
  fsharp: 'F#',
  graphql: 'GraphQL',
  html: 'HTML',
  javascript: 'JavaScript',
  javascriptreact: 'JSX',
  json: 'JSON',
  jsonc: 'JSON with Comments',
  'objective-c': 'Objective-C',
  'objective-cpp': 'Objective-C++',
  php: 'PHP',
  powershell: 'PowerShell',
  scss: 'SCSS',
  shellscript: 'Shell',
  sql: 'SQL',
  toml: 'TOML',
  typescript: 'TypeScript',
  typescriptreact: 'TSX',
  xml: 'XML',
  yaml: 'YAML'
};

export function languageName(id: string): string {
  return Object.hasOwn(LANGUAGE_NAMES, id)
    ? LANGUAGE_NAMES[id]
    : id.charAt(0).toUpperCase() + id.slice(1);
}

export interface EditorActivity {
  language?: string;
  lines: number;
  project?: string;
}

export function editorActivity(event: vscode.TextDocumentChangeEvent): EditorActivity | undefined {
  const document = event.document;
  const scheme = document.uri.scheme;
  if (
    !vscode.window.state.focused ||
    vscode.window.activeTextEditor?.document !== document ||
    !['file', 'untitled', 'vscode-remote'].includes(scheme) ||
    event.reason !== undefined ||
    !event.contentChanges.some((change) => change.text.length || change.rangeLength)
  )
    return;

  let lines = 0;
  for (const change of event.contentChanges) {
    const added = change.text.match(/\r\n?|\n/g)?.length ?? 0;
    const removed = change.range.end.line - change.range.start.line;
    lines += Math.max(0, added - removed);
  }

  const folder =
    scheme === 'untitled' ? undefined : vscode.workspace.getWorkspaceFolder(document.uri);
  const id = document.languageId;
  const isLanguage =
    /^[a-z][\w+-]{0,47}$/i.test(id) &&
    !Object.hasOwn(Object.prototype, id) &&
    !/^(?:plaintext|log|output|diff|scminput|search-result|git(?:-.*)?|vscode(?:-.*)?)$/i.test(id);
  return {
    lines,
    ...(folder && { project: createHash('sha256').update(folder.uri.toString()).digest('hex') }),
    ...(isLanguage && { language: id })
  };
}
