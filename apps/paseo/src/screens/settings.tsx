import type { PluginSurfaceProps } from '@getpaseo/plugin/client';

import {
  SettingsAction,
  SettingsCard,
  SettingsSection,
  SettingsSelect,
  SettingsSwitch
} from '@getpaseo/plugin/client/ui';
import { Text, View } from 'react-native';

import type { Settings } from '../shared/preferences';

import { backgrounds } from '../client/backgrounds';
import { useSurface } from '../client/use-surface';
import { defaults } from '../shared/preferences';
import { VERSION } from '../version';

const options = (values: string[]) =>
  values.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));
export const SettingsScreen = ({ theme }: PluginSurfaceProps) => {
  const { doc, update, ready } = useSurface(theme);
  if (doc.status !== 'ready')
    return <Text style={{ color: theme.colors.foreground }}>Settings {doc.status}</Text>;
  const s = doc.values;
  const change = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    void update({ [key]: value });
  };
  return (
    <View style={{ gap: 16 }}>
      <SettingsSection title='Appearance'>
        <SettingsCard>
          <SettingsSelect
            options={[
              { label: 'Top of sidebar', value: 'header' },
              { label: 'Bottom of sidebar', value: 'footer' }
            ]}
            disabled={!ready}
            hint='Where the scene sits in the sidebar'
            label='Position'
            value={s.placement}
            onValueChange={(v) => change('placement', v)}
          />
          <SettingsSwitch
            disabled={!ready}
            hint='Turn off to show only the scene. Settings stay in Paseo settings.'
            label='Show title and buttons'
            value={s.showToolbar}
            onValueChange={(v) => change('showToolbar', v)}
          />
          <SettingsSelect
            disabled={!ready}
            label='Scene'
            options={backgrounds.map((b) => ({ label: b.name, value: b.id }))}
            value={s.scene}
            onValueChange={(v) => change('scene', v)}
          />
          <SettingsSelect
            options={[
              { label: 'Paseo theme', value: 'auto' },
              { label: 'Light', value: 'light' },
              { label: 'Dark', value: 'dark' }
            ]}
            disabled={!ready}
            label='Scene theme'
            value={s.sceneTheme}
            onValueChange={(v) => change('sceneTheme', v)}
          />
          <SettingsSelect
            options={[
              { label: 'Compact', value: 'compact' },
              { label: 'Normal', value: 'normal' },
              { label: 'Tall', value: 'tall' }
            ]}
            disabled={!ready}
            label='Scene height'
            value={s.sceneHeight}
            onValueChange={(v) => change('sceneHeight', v)}
          />
          <SettingsSelect
            disabled={!ready}
            label='Creature size'
            options={options(['nano', 'small', 'medium', 'large'])}
            value={s.petSize}
            onValueChange={(v) => change('petSize', v as Settings['petSize'])}
          />
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title='Behavior'>
        <SettingsCard>
          <SettingsSelect
            disabled={!ready}
            label='Movement speed'
            options={options(['slow', 'normal', 'fast'])}
            value={s.movementSpeed}
            onValueChange={(v) => change('movementSpeed', v as Settings['movementSpeed'])}
          />
          <SettingsSwitch
            disabled={!ready}
            hint='Drag pets to pick them up and throw them.'
            label='Pick up and throw pets'
            value={s.throwPets}
            onValueChange={(v) => change('throwPets', v)}
          />
          <SettingsSwitch
            disabled={!ready}
            hint='Click a pet to play its reaction animation.'
            label='Pet on click'
            value={s.petOnClick}
            onValueChange={(v) => change('petOnClick', v)}
          />
          <SettingsSwitch
            disabled={!ready}
            label='Play with ball'
            value={s.throwBall}
            onValueChange={(v) => change('throwBall', v)}
          />
          <SettingsSwitch
            disabled={!ready}
            label='React to agent activity'
            value={s.reactToAgentActivity}
            onValueChange={(v) => change('reactToAgentActivity', v)}
          />
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title='Spawning'>
        <SettingsCard>
          <SettingsSelect
            disabled={!ready}
            label='Random spawn pool'
            options={options(['all', 'animals', 'pokemon', 'anime'])}
            value={s.randomSpawnPool}
            onValueChange={(v) => change('randomSpawnPool', v as Settings['randomSpawnPool'])}
          />
          <SettingsSelect
            disabled={!ready}
            label='Maximum creatures'
            options={options(['5', '10', '12', '20', '30', '50'])}
            value={String(s.maxPets)}
            onValueChange={(v) => change('maxPets', Number(v))}
          />
          <SettingsSelect
            options={[0, 1 / 8192, 1 / 4096, 1 / 512, 1 / 64, 1].map((v) => ({
              value: String(v),
              label: v === 0 ? 'Never' : v === 1 ? 'Always' : `1 / ${1 / v}`
            }))}
            disabled={!ready}
            label='Shiny probability'
            value={String(s.shinyProbability)}
            onValueChange={(v) => change('shinyProbability', Number(v))}
          />
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title='Reset'>
        <SettingsCard>
          <SettingsAction
            actionLabel='Reset'
            disabled={!ready}
            label='Restore defaults'
            onPress={() => {
              void update({ ...defaults, pets: s.pets });
            }}
          />
        </SettingsCard>
      </SettingsSection>
      {doc.saveError && (
        <Text style={{ color: theme.colors.foreground }}>Save failed. Please retry.</Text>
      )}
      <Text
        accessibilityLabel={`Paseo Pets version ${VERSION}`}
        style={{ color: theme.colors.foregroundMuted, fontSize: 11, paddingVertical: 8 }}
      >
        Paseo Pets v{VERSION}
      </Text>
    </View>
  );
};
