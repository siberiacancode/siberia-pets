import type { PetStats } from '@siberia-pets/core';

import { createCatalog, isPetStats, sceneDefinitions, STATS_REFRESH_MS } from '@siberia-pets/core';
import { randomBytes } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import * as vscode from 'vscode';

import type {
  FromScenes,
  FromStatistics,
  FromView,
  Pet,
  SceneReport,
  Settings,
  ToScenes,
  ToStatistics,
  ToView
} from './protocol';

import { editorActivity } from './editor-activity';
import { showPetPicker } from './picker';
import { ProgressHistory } from './progress-history';
import { normalizeSpawnPool } from './spawn-pool';

const SECTION = 'pixelPets';
const VIEW = `${SECTION}.view`;
const PETS_KEY = 'pets';
const STATS_KEY = 'petStats';
const EXTENSION_ID = 'siberiacancode.vscode-pixel-pets';

let counter = 0;
const newPet = (species: string): Pet => ({ id: `${Date.now()}-${counter++}`, species });

function matchesRoster(stats: unknown, pets: Pet[]): stats is PetStats[] {
  return (
    Array.isArray(stats) &&
    stats.length === pets.length &&
    stats.every((s, i) => isPetStats(s) && s.id === pets[i].id && s.species === pets[i].species)
  );
}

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
  private scenes?: vscode.WebviewPanel;
  private statistics?: vscode.WebviewPanel;
  private lastStatistics?: ToStatistics;
  private readonly history: ProgressHistory;
  private nextRequest = 0;
  private readonly snapshots = new Map<number, (report: SceneReport) => void>();
  private pendingSave?: ReturnType<typeof setTimeout>;
  private unsaved = false;
  private ready = false;
  constructor(private readonly context: vscode.ExtensionContext) {
    this.dist = vscode.Uri.joinPath(context.extensionUri, 'dist');
    this.history = new ProgressHistory(this.pets, context.globalState.get(STATS_KEY));
  }

  get pets(): Pet[] {
    return this.context.globalState.get<Pet[]>(PETS_KEY, []);
  }

  async setPets(pets: Pet[]) {
    await this.context.globalState.update(PETS_KEY, pets);
    this.sync();
    await this.saveHistory();
  }

  async removePets(id?: string) {
    const pets = this.pets;
    const removed = new Set(pets.filter((p) => id === undefined || p.id === id).map((p) => p.id));
    if (!removed.size) return;
    if (this.ready && this.view?.visible) {
      // Capture movement since the last checkpoint. A suspended sidebar must not block removal.
      const request = ++this.nextRequest;
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 250);
        this.snapshots.set(request, (report) => {
          clearTimeout(timer);
          if (matchesRoster(report.stats, pets)) this.history.record(report);
          resolve();
        });
        this.post({ type: 'snapshotStats', request });
      });
      this.snapshots.delete(request);
    }
    // Keep pets added while the sidebar was replying.
    await this.setPets(this.pets.filter((p) => !removed.has(p.id)));
  }

  onEdit(event: vscode.TextDocumentChangeEvent) {
    if (!this.ready || !this.view?.visible || !this.pets.length) return;
    const edit = editorActivity(event);
    if (!edit) return;
    this.history.edit(edit);
    this.scheduleSave();
  }

  // Batch typing and repeated pats instead of writing to disk for each interaction.
  private scheduleSave() {
    this.pendingSave ??= setTimeout(() => void this.flush(), STATS_REFRESH_MS);
  }

  flush() {
    if (!this.pendingSave && !this.unsaved) return;
    this.history.sync(this.pets, this.context.globalState.get(STATS_KEY));
    return this.saveHistory();
  }

  private async saveHistory() {
    clearTimeout(this.pendingSave);
    this.pendingSave = undefined;
    this.unsaved = false;
    try {
      const snapshot = this.history.snapshot();
      if (!isDeepStrictEqual(snapshot, this.context.globalState.get(STATS_KEY)))
        await this.context.globalState.update(STATS_KEY, structuredClone(snapshot));
    } catch {
      // The next checkpoint or roster change will retry with the in-memory counters.
      this.unsaved = true;
    }
  }

  post(message: ToView) {
    void this.view?.webview.postMessage(message);
  }

  private html(webview: vscode.Webview, entry: 'scenes' | 'statistics' | 'webview') {
    const nonce = randomBytes(16).toString('hex');
    const file = (name: string) =>
      webview.asWebviewUri(vscode.Uri.joinPath(this.dist, name)).toString();
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} data: blob:; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${file(`${entry}.css`)}">
</head>
<body>
<div id="root"></div>
<script nonce="${nonce}" src="${file(`${entry}.js`)}"></script>
</body>
</html>`;
  }

  private assets(webview: vscode.Webview) {
    return `${webview.asWebviewUri(vscode.Uri.joinPath(this.dist, 'assets')).toString()}/`;
  }

  private createPanel(entry: 'scenes' | 'statistics', title: string) {
    const panel = vscode.window.createWebviewPanel(
      `${SECTION}.${entry}`,
      title,
      vscode.ViewColumn.Active,
      { enableScripts: true, localResourceRoots: [this.dist] }
    );
    panel.iconPath = vscode.Uri.joinPath(this.context.extensionUri, 'images', 'icon.png');
    return panel;
  }

  chooseScene() {
    if (this.scenes) {
      this.scenes.reveal(this.scenes.viewColumn);
      return;
    }
    const panel = this.createPanel('scenes', 'Choose scene');
    this.scenes = panel;
    panel.onDidDispose(() => {
      this.scenes = undefined;
    });
    panel.onDidChangeViewState(() => this.updateScenes());
    panel.webview.onDidReceiveMessage((message: FromScenes) => {
      if (message.type === 'ready') this.updateScenes();
      if (
        message.type === 'selectScene' &&
        sceneDefinitions.some((scene) => scene.id === message.scene)
      ) {
        return this.saveSceneSetting('scene', message.scene);
      }
      if (
        message.type === 'selectTheme' &&
        ['auto', 'dark', 'light'].includes(message.sceneTheme)
      ) {
        return this.saveSceneSetting('sceneTheme', message.sceneTheme);
      }
    });
    panel.webview.html = this.html(panel.webview, 'scenes');
  }

  private async saveSceneSetting(key: 'scene' | 'sceneTheme', value: string) {
    const config = vscode.workspace.getConfiguration(SECTION);
    const scope =
      config.inspect(key)?.workspaceValue === undefined
        ? vscode.ConfigurationTarget.Global
        : vscode.ConfigurationTarget.Workspace;
    try {
      await config.update(key, value, scope);
    } catch {
      void vscode.window.showErrorMessage('Could not save the scene setting. Please try again.');
    }
  }

  private updateScenes() {
    if (!this.scenes?.visible) return;
    const settings = readSettings();
    const message: ToScenes = {
      type: 'scenes',
      assets: this.assets(this.scenes.webview),
      scene: settings.scene,
      sceneTheme: settings.sceneTheme
    };
    void this.scenes.webview.postMessage(message);
  }

  showStatistics() {
    if (this.statistics) {
      this.statistics.reveal(this.statistics.viewColumn);
      return;
    }
    const panel = this.createPanel('statistics', 'Pet statistics');
    this.statistics = panel;
    panel.onDidDispose(() => {
      this.statistics = undefined;
      this.lastStatistics = undefined;
      this.post({ type: 'watchStats', enabled: false });
    });
    panel.onDidChangeViewState(() => {
      this.post({ type: 'watchStats', enabled: panel.visible });
      if (panel.visible) this.updateStatistics();
    });
    panel.webview.onDidReceiveMessage((message: FromStatistics) => {
      if (message.type === 'ready') {
        this.lastStatistics = undefined;
        this.history.sync(this.pets, this.context.globalState.get(STATS_KEY));
        this.updateStatistics();
        if (panel.visible) this.post({ type: 'watchStats', enabled: true });
      }
      if (message.type === 'addPet') void vscode.commands.executeCommand(`${SECTION}.add`);
    });
    panel.webview.html = this.html(panel.webview, 'statistics');
  }

  private updateStatistics() {
    if (!this.statistics?.visible) return;
    const webview = this.statistics.webview;
    const { scene, sceneTheme } = readSettings();
    const message: ToStatistics = {
      type: 'stats',
      assets: this.assets(webview),
      ...this.history.statistics(),
      scene,
      sceneTheme
    };
    if (isDeepStrictEqual(message, this.lastStatistics)) return;
    this.lastStatistics = message;
    void webview.postMessage(message);
  }

  sync() {
    const pets = this.pets;
    this.history.sync(pets, this.context.globalState.get(STATS_KEY));
    this.updateStatistics();
    this.updateScenes();
    const webview = this.view?.webview;
    if (!webview) return;
    this.post({
      type: 'state',
      settings: readSettings(),
      pets,
      stats: this.history.current.snapshot(),
      assets: this.assets(webview)
    });
  }

  resolveWebviewView(view: vscode.WebviewView) {
    this.view = view;
    this.ready = false;
    const webview = view.webview;
    webview.options = { enableScripts: true, localResourceRoots: [this.dist] };
    webview.html = this.html(webview, 'webview');
    webview.onDidReceiveMessage(async (message: FromView) => {
      if (message.type === 'ready') {
        this.ready = true;
        this.sync();
        if (this.statistics?.visible) this.post({ type: 'watchStats', enabled: true });
      }
      if (message.type === 'snapshotStats') this.snapshots.get(message.request)?.(message);
      if (message.type === 'pat' && this.ready && view.visible && this.history.pat(message.id)) {
        this.scheduleSave();
      }
      if (message.type === 'saveStats' || message.type === 'liveStats') {
        // A webview that missed a roster change must not overwrite the new pets' progress.
        const pets = this.pets;
        const { stats } = message;
        if (!matchesRoster(stats, pets)) return;
        if (message.type === 'saveStats')
          this.history.sync(pets, this.context.globalState.get(STATS_KEY));
        this.history.record(message);
        // The visible scene batches movement, edits and pats on its live clock. Storage
        // checkpoints are independent, including a final one when the sidebar is hidden.
        if (message.type === 'liveStats' || !view.visible) this.updateStatistics();
        if (message.type === 'saveStats') await this.saveHistory();
        else this.unsaved = true;
      }
    });
    const visibility = view.onDidChangeVisibility(() => {
      // The sidebar may have retained the page or discarded it. Both signal ready on return.
      if (view.visible) this.post({ type: 'resume' });
      else {
        this.ready = false;
        this.updateStatistics();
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

let activeView: PetsView | undefined;

export function activate(context: vscode.ExtensionContext) {
  context.globalState.setKeysForSync([PETS_KEY]);
  const view = new PetsView(context);
  activeView = view;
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
      await view.removePets(chosen.petId);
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
    vscode.workspace.onDidChangeTextDocument((event) => view.onEdit(event)),
    vscode.commands.registerCommand(`${SECTION}.add`, pick),
    vscode.commands.registerCommand(`${SECTION}.random`, random),
    vscode.commands.registerCommand(`${SECTION}.remove`, remove),
    vscode.commands.registerCommand(`${SECTION}.removeAll`, () => view.removePets()),
    vscode.commands.registerCommand(`${SECTION}.throwBall`, () => view.post({ type: 'throwBall' })),
    vscode.commands.registerCommand(`${SECTION}.chooseScene`, () => view.chooseScene()),
    vscode.commands.registerCommand(`${SECTION}.showStats`, () => view.showStatistics()),
    vscode.commands.registerCommand(`${SECTION}.openSettings`, () =>
      vscode.commands.executeCommand('workbench.action.openSettings', `@ext:${EXTENSION_ID}`)
    ),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(SECTION)) view.sync();
    })
  );
}

export function deactivate() {
  return activeView?.flush();
}
