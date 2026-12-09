import { createCatalog } from '@siberia-pets/core';
import { randomBytes } from 'node:crypto';
import * as vscode from 'vscode';

import type { Pet, Settings, ToView } from './protocol';

import { showPetPicker } from './picker';
import { normalizeSpawnPool } from './spawn-pool';

const SECTION = 'pixelPets';
const VIEW = `${SECTION}.view`;
const PETS_KEY = 'pets';
const EXTENSION_ID = 'siberiacancode.vscode-pixel-pets';

let counter = 0;
const newPet = (species: string): Pet => ({ id: `${Date.now()}-${counter++}`, species });

function readSettings(): Settings {
  const c = vscode.workspace.getConfiguration(SECTION);
  const randomSpawnPool = normalizeSpawnPool(c.get('randomSpawnPool'));
  return {
    scene: c.get('scene', 'sakura-forest'),
    sceneTheme: c.get('sceneTheme', 'auto'),
    petSize: c.get('petSize', 'medium'),
    movementSpeed: c.get('movementSpeed', 'normal'),
    throwBall: c.get('throwBall', true),
    throwPets: c.get('throwPets', true),
    petOnClick: c.get('petOnClick', true),
    randomSpawnPool,
    maxPets: c.get('maxPets', 20),
    shinyProbability: c.get('shinyProbability', 1 / 8192)
  };
}

class PetsView implements vscode.WebviewViewProvider {
  private view: vscode.WebviewView | undefined;
  private readonly dist: vscode.Uri;
  constructor(private readonly context: vscode.ExtensionContext) {
    this.dist = vscode.Uri.joinPath(context.extensionUri, 'dist');
  }

  get pets(): Pet[] {
    return this.context.globalState.get<Pet[]>(PETS_KEY, []);
  }

  async setPets(pets: Pet[]) {
    await this.context.globalState.update(PETS_KEY, pets);
    this.sync();
  }

  post(message: ToView) {
    void this.view?.webview.postMessage(message);
  }

  sync() {
    const webview = this.view?.webview;
    if (!webview) return;
    const assets = `${webview.asWebviewUri(vscode.Uri.joinPath(this.dist, 'assets')).toString()}/`;
    this.post({ type: 'state', settings: readSettings(), pets: this.pets, assets });
  }

  resolveWebviewView(view: vscode.WebviewView) {
    this.view = view;
    const webview = view.webview;
    webview.options = { enableScripts: true, localResourceRoots: [this.dist] };
    const nonce = randomBytes(16).toString('hex');
    const file = (name: string) =>
      webview.asWebviewUri(vscode.Uri.joinPath(this.dist, name)).toString();
    webview.html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data: blob:; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${file('webview.css')}">
</head>
<body>
<div id="root"></div>
<script nonce="${nonce}" src="${file('webview.js')}"></script>
</body>
</html>`;
    webview.onDidReceiveMessage(() => this.sync());
    const visibility = view.onDidChangeVisibility(() => {
      if (view.visible) {
        this.sync();
        this.post({ type: 'resume' });
      }
    });
    const focus = vscode.window.onDidChangeWindowState((state) => {
      if (state.focused && view.visible) this.post({ type: 'resume' });
    });
    view.onDidDispose(() => {
      visibility.dispose();
      focus.dispose();
      if (this.view === view) this.view = undefined;
    });
  }
}

export function activate(context: vscode.ExtensionContext) {
  context.globalState.setKeysForSync([PETS_KEY]);
  const view = new PetsView(context);
  const icons = vscode.Uri.joinPath(context.extensionUri, 'dist', 'assets');
  const { catalog, byId } = createCatalog((path) => vscode.Uri.joinPath(icons, path).toString());

  const full = () => view.pets.length >= readSettings().maxPets;
  const add = async (species: string) => {
    if (!byId.has(species)) return false;
    if (full()) {
      void vscode.window.showInformationMessage(
        'Pet limit reached. Remove some pets or raise the limit in settings.'
      );
      return false;
    }
    await view.setPets([...view.pets, newPet(species)]);
    return true;
  };

  const pick = () => showPetPicker(catalog, add);

  const remove = async () => {
    const pets = view.pets;
    if (pets.length === 0) {
      void vscode.window.showInformationMessage('No pets in the scene.');
      return;
    }
    const items: (vscode.QuickPickItem & { petId?: string })[] = [
      { label: '$(trash) Remove all pets', alwaysShow: true },
      { label: 'In the scene', kind: vscode.QuickPickItemKind.Separator },
      ...pets.map((pet) => {
        const species = byId.get(pet.species);
        return {
          petId: pet.id,
          label: species?.name ?? pet.species,
          description: species && species.variant !== 'default' ? species.variant : undefined,
          iconPath: species ? vscode.Uri.parse(species.idle) : undefined
        };
      })
    ];
    const chosen = await vscode.window.showQuickPick(items, {
      title: 'Remove pets',
      placeHolder: 'Choose a pet to remove, or remove all pets',
      matchOnDescription: true
    });
    if (!chosen) return;
    try {
      await view.setPets(chosen.petId ? view.pets.filter((pet) => pet.id !== chosen.petId) : []);
    } catch {
      void vscode.window.showErrorMessage('Could not remove pets. Please try again.');
    }
  };

  const random = () => {
    const settings = readSettings();
    const pool = catalog.filter(
      (s) => settings.randomSpawnPool.includes(s.pack) && s.variant !== 'shiny'
    );
    if (pool.length === 0) {
      void vscode.window.showInformationMessage(
        'Select categories in Settings → Pixel Pets → Random Spawn Pool.'
      );
      return;
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    const shiny =
      chosen.pack === 'pokemon' && Math.random() < settings.shinyProbability
        ? byId.get(chosen.id.replace(/:[^:]+$/, ':shiny'))
        : undefined;
    void add((shiny ?? chosen).id);
  };

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(VIEW, view),
    vscode.commands.registerCommand(`${SECTION}.add`, pick),
    vscode.commands.registerCommand(`${SECTION}.random`, random),
    vscode.commands.registerCommand(`${SECTION}.remove`, remove),
    vscode.commands.registerCommand(`${SECTION}.removeAll`, () => view.setPets([])),
    vscode.commands.registerCommand(`${SECTION}.throwBall`, () => view.post({ type: 'throwBall' })),
    vscode.commands.registerCommand(`${SECTION}.openSettings`, () =>
      vscode.commands.executeCommand('workbench.action.openSettings', `@ext:${EXTENSION_ID}`)
    ),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(SECTION)) view.sync();
    })
  );
}

export function deactivate() {}
