import type { PluginPopoverProps } from '@getpaseo/plugin/client';

import { Icon, TextInput } from '@getpaseo/plugin/client/ui';
import { searchCatalog } from '@siberia-pets/core';
import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, Text, View } from 'react-native';

import { themeStore } from '../stores/theme.store';
import { catalog } from './catalog';
import { hoverFill, MenuRow, PET_MENU, RADIUS, selectedFill } from './ui';
import { useSurface } from './use-surface';

let counter = 0;
export const newPet = (species: string) => ({ id: `${Date.now()}-${counter++}`, species });

const ROW = PET_MENU.rowHeight;
const SPRITE = PET_MENU.spriteSize;
const MAX_ROWS = 9;

interface HoverState {
  hovered?: boolean;
  pressed: boolean;
}

export const CatalogPopover = ({ theme: hostTheme, close, layout }: PluginPopoverProps) => {
  const { doc, update, ready } = useSurface(hostTheme);
  const theme = themeStore.use((s) => s.theme) ?? hostTheme;
  const [pack, setPack] = useState<'animals' | 'anime' | 'pokemon'>('pokemon');
  const [query, setQuery] = useState('');
  const [shiny, setShiny] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const colors = theme.colors;
  const items = useMemo(() => searchCatalog(catalog, pack, query, shiny), [pack, query, shiny]);
  const full = doc.status === 'ready' && doc.values.pets.length >= doc.values.maxPets;

  async function spawn(species: string) {
    if (!ready || pending || full || doc.status !== 'ready') return;
    setPending(true);
    setError(false);
    try {
      const result = await update({ pets: [...doc.values.pets, newPet(species)] });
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
        padding: PET_MENU.padding,
        gap: PET_MENU.gap
      }}
    >
      <View
        style={{
          height: 28,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 8,
          borderRadius: RADIUS,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface2
        }}
      >
        <Icon color={colors.foregroundMuted} name='Search' size={14} />
        <TextInput
          autoFocus
          style={{
            flex: 1,
            minWidth: 0,
            color: colors.foreground,
            paddingVertical: 0,
            fontSize: 12
          }}
          accessibilityLabel='Search creatures'
          placeholder='Search by name or #ID'
          placeholderTextColor={colors.foregroundMuted}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      <View style={{ flexDirection: 'row', gap: 4 }}>
        {(['pokemon', 'animals', 'anime'] as const).map((value) => {
          const selected = pack === value;
          return (
            <Pressable
              key={value}
              style={(s: HoverState) => ({
                flex: 1,
                height: 26,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: RADIUS,
                backgroundColor: selected
                  ? selectedFill(colors)
                  : s.hovered || s.pressed
                    ? hoverFill(colors)
                    : 'transparent'
              })}
              accessibilityRole='tab'
              accessibilityState={{ selected }}
              onPress={() => {
                setPack(value);
                setQuery('');
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  color: selected ? colors.foreground : colors.foregroundMuted
                }}
              >
                {value === 'animals' ? 'Animals' : value === 'anime' ? 'Anime' : 'Pokémon'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {pack === 'pokemon' && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingLeft: 8
          }}
        >
          <Text style={{ color: colors.foregroundMuted, fontSize: 12 }}>National Pokédex</Text>
          <Pressable
            style={(s: HoverState) => ({
              height: 24,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 8,
              borderRadius: RADIUS,
              backgroundColor: shiny
                ? selectedFill(colors)
                : s.hovered || s.pressed
                  ? hoverFill(colors)
                  : 'transparent'
            })}
            accessibilityRole='checkbox'
            accessibilityState={{ checked: shiny }}
            onPress={() => setShiny((v) => !v)}
          >
            <Icon
              color={shiny ? colors.foreground : colors.foregroundMuted}
              name='Sparkles'
              size={12}
            />
            <Text
              style={{ color: shiny ? colors.foreground : colors.foregroundMuted, fontSize: 12 }}
            >
              Shiny
            </Text>
          </Pressable>
        </View>
      )}

      <View style={{ height: Math.min(ROW * MAX_ROWS, Math.max(ROW, items.length * ROW)) }}>
        <FlatList
          showsVerticalScrollIndicator
          ListEmptyComponent={
            <Text
              style={{
                paddingHorizontal: 8,
                paddingVertical: 8,
                fontSize: 12,
                color: colors.foregroundMuted
              }}
            >
              No creatures found
            </Text>
          }
          renderItem={({ item }) => (
            <MenuRow
              accessibilityLabel={`Add ${item.name}${item.variant === 'default' ? '' : ` · ${item.variant}`}`}
              colors={colors}
              disabled={!ready || pending || full}
              height={ROW}
              onPress={() => void spawn(item.id)}
            >
              <Image
                resizeMode='contain'
                source={{ uri: item.idle }}
                style={{ width: SPRITE, height: SPRITE }}
              />
              {item.dexId != null && (
                <Text
                  style={{
                    width: 32,
                    fontSize: 11,
                    color: colors.foregroundMuted,
                    fontVariant: ['tabular-nums']
                  }}
                >
                  #{String(item.dexId).padStart(3, '0')}
                </Text>
              )}
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 13, color: colors.foreground, textTransform: 'capitalize' }}
                >
                  {item.name}
                </Text>
                {item.pack === 'animals' && (
                  <Text numberOfLines={1} style={{ fontSize: 11, color: colors.foregroundMuted }}>
                    {item.variant}
                  </Text>
                )}
              </View>
            </MenuRow>
          )}

          data={items}
          getItemLayout={(_, index) => ({ length: ROW, offset: index * ROW, index })}
          initialNumToRender={MAX_ROWS}
          keyboardShouldPersistTaps='handled'
          keyExtractor={(p) => p.id}
          maxToRenderPerBatch={12}
          windowSize={5}
        />
      </View>

      {(full || error) && (
        <Text style={{ paddingHorizontal: 8, fontSize: 12, color: colors.statusDanger }}>
          {full ? 'Creature limit reached' : 'Could not save. Try again.'}
        </Text>
      )}
    </View>
  );
};
