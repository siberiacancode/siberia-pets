import type { PluginPopoverProps } from '@getpaseo/plugin/client';

import { Icon } from '@getpaseo/plugin/client/ui';
import { useState } from 'react';
import { FlatList, Image, Text, View } from 'react-native';

import { themeStore } from '../stores/theme.store';
import { byId } from './catalog';
import { MenuRow, PET_MENU } from './ui';
import { useSurface } from './use-surface';

const ROW = PET_MENU.rowHeight;
const MAX_VISIBLE_ROWS = 3.5;

export const RemovePopover = ({ theme: hostTheme, close, layout }: PluginPopoverProps) => {
  const { doc, update, ready } = useSurface(hostTheme);
  const theme = themeStore.use((s) => s.theme) ?? hostTheme;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const colors = theme.colors;
  const pets = doc.status === 'ready' ? doc.values.pets : [];
  const disabled = !ready || pending || pets.length === 0;

  async function remove(id?: string) {
    if (disabled) return;
    setPending(true);
    setError(false);
    try {
      const result = await update({ pets: id ? pets.filter((pet) => pet.id !== id) : [] });
      if (result === false) setError(true);
      else close();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <View
      style={{
        width: layout.compact ? undefined : PET_MENU.width,
        margin: PET_MENU.margin,
        gap: PET_MENU.gap
      }}
    >
      <View
        style={{
          height: Math.min(MAX_VISIBLE_ROWS * ROW, Math.max(ROW, pets.length * ROW)),
          overflow: 'hidden'
        }}
      >
        <FlatList
          showsVerticalScrollIndicator
          ListEmptyComponent={
            <Text style={{ padding: 8, color: colors.foregroundMuted, fontSize: 12 }}>
              {doc.status === 'loading'
                ? 'Loading pets…'
                : doc.status === 'ready'
                  ? 'No pets in the scene'
                  : 'Settings unavailable'}
            </Text>
          }
          renderItem={({ item, index }) => {
            const species = byId.get(item.species);
            const name = species?.name ?? item.species;
            return (
              <MenuRow
                accessibilityLabel={`Remove ${name}, pet ${index + 1}`}
                colors={colors}
                disabled={disabled}
                height={ROW}
                onPress={() => void remove(item.id)}
              >
                {species && (
                  <Image
                    resizeMode='contain'
                    source={{ uri: species.idle }}
                    style={{ width: PET_MENU.spriteSize, height: PET_MENU.spriteSize }}
                  />
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    numberOfLines={1}
                    style={{ color: colors.foreground, fontSize: 13, textTransform: 'capitalize' }}
                  >
                    {name}
                  </Text>
                  {species && species.variant !== 'default' && (
                    <Text numberOfLines={1} style={{ color: colors.foregroundMuted, fontSize: 11 }}>
                      {species.variant}
                    </Text>
                  )}
                </View>
                <Icon color={colors.foregroundMuted} name='X' size={14} />
              </MenuRow>
            );
          }}
          data={pets}
          extraData={disabled}
          getItemLayout={(_, index) => ({ length: ROW, offset: index * ROW, index })}
          initialNumToRender={Math.ceil(MAX_VISIBLE_ROWS)}
          keyboardShouldPersistTaps='handled'
          keyExtractor={(pet) => pet.id}
          style={{ flex: 1 }}
        />
      </View>
      <View style={{ height: 1, backgroundColor: colors.border }} />
      <MenuRow colors={colors} disabled={disabled} height={28} onPress={() => void remove()}>
        <View
          style={{
            width: PET_MENU.spriteSize,
            height: PET_MENU.spriteSize,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Icon color={colors.statusDanger} name='Trash2' size={14} />
        </View>
        <Text style={{ color: colors.statusDanger, fontSize: 13 }}>Remove all pets</Text>
      </MenuRow>
      {error && (
        <Text style={{ paddingHorizontal: 8, color: colors.statusDanger, fontSize: 12 }}>
          Could not save. Try again.
        </Text>
      )}
    </View>
  );
};
