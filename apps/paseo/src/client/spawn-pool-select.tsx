import type { PluginTheme } from '@getpaseo/plugin';
import type { ComponentRef } from 'react';

import { Icon, SettingsRow } from '@getpaseo/plugin/client/ui';
import { useRef, useState } from 'react';
import { Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';

import type { Settings } from '../shared/preferences';

import { spawnPacks } from '../shared/preferences';
import { hoverFill, popoverFill, RADIUS } from './ui';

const labels = { animals: 'Animals', pokemon: 'Pokémon', anime: 'Anime' };

interface SpawnPoolSelectProps {
  disabled: boolean;
  theme: PluginTheme;
  value: Settings['randomSpawnPool'];
  onValueChange: (value: Settings['randomSpawnPool']) => void;
}

export const SpawnPoolSelect = ({
  theme,
  value,
  disabled,
  onValueChange
}: SpawnPoolSelectProps) => {
  const triggerRef = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number; height: number } | null>(null);
  const window = useWindowDimensions();
  const colors = theme.colors;
  const summary =
    spawnPacks
      .filter((pack) => value.includes(pack))
      .map((pack) => labels[pack])
      .join(', ') || 'None';
  const width = Math.min(256, window.width - 32);
  const close = () => setAnchor(null);

  return (
    <SettingsRow label='Random spawn pool'>
      <Pressable
        ref={triggerRef}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          maxWidth: 240,
          minHeight: 32,
          paddingHorizontal: 10,
          borderRadius: RADIUS,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: pressed ? hoverFill(colors) : colors.surface2,
          opacity: disabled ? 0.5 : 1
        })}
        accessibilityLabel={`Random spawn pool: ${summary}`}
        accessibilityRole='button'
        accessibilityState={{ disabled, expanded: anchor !== null }}
        disabled={disabled}
        onPress={() =>
          triggerRef.current?.measureInWindow((x, y, _width, height) => setAnchor({ x, y, height }))
        }
      >
        <Text numberOfLines={1} style={{ color: colors.foreground, fontSize: 13, flexShrink: 1 }}>
          {summary}
        </Text>
        <Icon color={colors.foregroundMuted} name='ChevronDown' size={14} />
      </Pressable>
      <Modal transparent animationType='none' visible={anchor !== null} onRequestClose={close}>
        <View style={{ flex: 1 }}>
          <Pressable
            accessibilityLabel='Close random spawn pool'
            accessibilityRole='button'
            style={{ position: 'absolute', inset: 0 }}
            onPress={close}
          />
          {anchor && (
            <View
              accessibilityViewIsModal
              style={{
                position: 'absolute',
                left: Math.max(16, Math.min(anchor.x, window.width - width - 16)),
                top:
                  anchor.y + anchor.height + 160 < window.height
                    ? anchor.y + anchor.height + 4
                    : Math.max(16, anchor.y - 156),
                width,
                padding: 4,
                gap: 2,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: popoverFill(colors),
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
              }}
              onAccessibilityEscape={close}
            >
              {spawnPacks.map((pack) => {
                const checked = value.includes(pack);
                return (
                  <Pressable
                    key={pack}
                    style={({ pressed, ...state }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      minHeight: 36,
                      paddingHorizontal: 8,
                      borderRadius: RADIUS,
                      backgroundColor:
                        pressed || ('hovered' in state && state.hovered)
                          ? hoverFill(colors)
                          : 'transparent'
                    })}
                    accessibilityLabel={labels[pack]}
                    accessibilityRole='checkbox'
                    accessibilityState={{ checked, disabled }}
                    disabled={disabled}
                    onPress={() =>
                      onValueChange(
                        checked ? value.filter((item) => item !== pack) : [...value, pack]
                      )
                    }
                  >
                    <View
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 3,
                        borderWidth: 1,
                        borderColor: checked ? colors.foreground : colors.foregroundMuted,
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {checked && <Icon color={colors.foreground} name='Check' size={12} />}
                    </View>
                    <Text style={{ color: colors.foreground, fontSize: 13 }}>{labels[pack]}</Text>
                  </Pressable>
                );
              })}
              <Text
                style={{
                  color: colors.foregroundMuted,
                  fontSize: 11,
                  paddingHorizontal: 8,
                  paddingVertical: 6
                }}
              >
                Select one or more categories
              </Text>
            </View>
          )}
        </View>
      </Modal>
    </SettingsRow>
  );
};
