import type { PluginServerContext } from '@getpaseo/plugin/server';

import { preferences } from './shared/preferences';

export default function contribute(server: PluginServerContext) {
  server.registerSettings(preferences);
  // eslint-disable-next-line no-console -- Report plugin initialization.
  console.log('Paseo Pets loaded');
  return () => {};
}
