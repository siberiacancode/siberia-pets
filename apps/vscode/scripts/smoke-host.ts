import assert from 'node:assert/strict';
import process from 'node:process';
import * as vscode from 'vscode';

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
    'pixelPets.openSettings'
  ])
    assert(commands.includes(command), `Missing command: ${command}`);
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
  await vscode.commands.executeCommand('pixelPets.add');
  await vscode.commands.executeCommand('pixelPets.throwBall');
  await vscode.commands.executeCommand('pixelPets.removeAll');
  process.stdout.write('PIXEL_PETS_NATIVE_SMOKE_PASSED\n');
}
