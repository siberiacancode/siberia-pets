import type { PluginClientContext, PluginSidebarItemProps } from '@getpaseo/plugin/client';

import { useSettings } from '@getpaseo/plugin/client';

import type { Settings } from './shared/preferences';

import { Pets } from './client/pets';
import { SettingsScreen } from './screens/settings';
import { preferences } from './shared/preferences';

const contribute = (client: PluginClientContext) => {
  // Both slots are registered; each renders only when it is the chosen placement.
  // Until settings load, only the default slot renders, so nothing jumps on first paint.
  const slot = (placement: Settings['placement']) => (props: PluginSidebarItemProps) => {
    const doc = useSettings(preferences);
    const chosen = doc.status === 'ready' ? doc.values.placement : 'header';
    if (chosen !== placement) return null;
    return (
      <Pets {...props} openSettings={() => client.openSettings('settings')} placement={placement} />
    );
  };
  const cleanups = [
    client.addSidebarHeaderItem({ id: 'pets', title: 'Paseo Pets', Component: slot('header') }),
    client.addSidebarFooterItem({
      id: 'pets-footer',
      title: 'Paseo Pets',
      Component: slot('footer')
    }),
    client.addSettingsScreen({
      id: 'settings',
      title: 'Pets',
      icon: 'PawPrint',
      Component: SettingsScreen
    })
  ];
  return () => {
    for (const cleanup of cleanups) void cleanup();
  };
};

export default contribute;
