import type { PluginServerContext } from '@getpaseo/plugin/server';

import { registerAiStats } from './server/ai-stats';
import { petProgressSettings } from './shared/pet-progress';
import { preferences } from './shared/preferences';

export default function contribute(server: PluginServerContext) {
  const roster = server.registerSettings(preferences);
  server.registerSettings(petProgressSettings);
  const stop = registerAiStats(server, roster);
  // eslint-disable-next-line no-console -- Report plugin initialization.
  console.log('Paseo Pets loaded');
  return stop;
}
