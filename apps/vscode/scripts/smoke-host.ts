import assert from 'node:assert/strict';
import process from 'node:process';
import * as vscode from 'vscode';

const statisticsTabs = () =>
  vscode.window.tabGroups.all
    .flatMap((group) => group.tabs)
    .filter((tab) => tab.input instanceof vscode.TabInputWebview && tab.label === 'Pet statistics');

async function showStatistics() {
  await vscode.commands.executeCommand('pixelPets.showStats');
  // The host may acknowledge the command before the editor reports its new active tab.
  if (!statisticsTabs().some((tab) => tab.isActive)) {
    await new Promise<void>((resolve, reject) => {
      let timeout: ReturnType<typeof setTimeout>;
      const listener = vscode.window.tabGroups.onDidChangeTabs(() => {
        if (!statisticsTabs().some((tab) => tab.isActive)) return;
        listener.dispose();
        clearTimeout(timeout);
        resolve();
      });
      timeout = setTimeout(() => {
        listener.dispose();
        reject(new Error('Pet statistics did not open in an editor tab'));
      }, 5000);
    });
  }
  const tabs = statisticsTabs();
  assert.equal(tabs.length, 1, 'Show statistics must reuse the existing editor');
  return tabs[0];
}

export async function run() {
  const extension = vscode.extensions.getExtension('siberiacancode.vscode-pixel-pets');
  assert(extension, 'Pixel Pets must be discovered in the real Extension Host');
  await extension.activate();
  assert(extension.isActive, 'Pixel Pets must activate');
  const commands = await vscode.commands.getCommands(true);
  for (const command of [
    'pixelPets.add',
    'pixelPets.random',
    'pixelPets.removeAll',
    'pixelPets.throwBall',
    'pixelPets.chooseScene',
    'pixelPets.showStats',
    'pixelPets.openSettings'
  ])
    assert(commands.includes(command), `Missing command: ${command}`);
  // Start with the empty test profile before explicitly revealing the Pets sidebar.
  await showStatistics();
  const readme = vscode.Uri.joinPath(extension.extensionUri, 'README.md');
  await vscode.window.showTextDocument(readme, { preview: false });
  const revealed = await showStatistics();
  assert(await vscode.window.tabGroups.close(revealed), 'The statistics tab should close');
  const configuration = vscode.workspace.getConfiguration('pixelPets');
  for (const pool of ['animals', 'pokemon', 'anime']) {
    await configuration.update(
      'randomSpawnPool',
      { Animals: pool === 'animals', Pokémon: pool === 'pokemon', Anime: pool === 'anime' },
      vscode.ConfigurationTarget.Global
    );
    await vscode.commands.executeCommand('pixelPets.random');
  }
  await vscode.commands.executeCommand('pixelPets.view.focus');
  await vscode.commands.executeCommand('pixelPets.chooseScene');
  await showStatistics();
  await vscode.commands.executeCommand('pixelPets.add');
  await vscode.commands.executeCommand('pixelPets.throwBall');
  await vscode.commands.executeCommand('pixelPets.removeAll');
  process.stdout.write('PIXEL_PETS_NATIVE_SMOKE_PASSED\n');
}
