import type { PluginTheme } from '@getpaseo/plugin';
import type { SceneLayers } from '@siberia-pets/core';
import type { ComponentRef } from 'react';

import { Icon, SettingsRow } from '@getpaseo/plugin/client/ui';
import { sceneThumbnail } from '@siberia-pets/core';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import type { Settings } from '../shared/preferences';

import { backgrounds, useSceneMode } from './backgrounds';
import { SceneLayer } from './scene-layer';
import { hoverFill, popoverFill, RADIUS, selectedFill } from './ui';

interface SceneSelectProps {
  disabled: boolean;
  sceneTheme: Settings['sceneTheme'];
  theme: PluginTheme;
  value: string;
  onValueChange: (scene: string) => void;
}

const ROW_HEIGHT = 48;

const Thumbnail = ({ layers, small }: { layers: SceneLayers | null; small?: boolean }) => {
  const width = small ? 44 : 80;
  const height = small ? 20 : 36;
  return (
    <View
      aria-hidden
      style={{
        width,
        height,
        overflow: 'hidden',
        borderRadius: 4,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(128,128,128,0.12)'
      }}
    >
      {layers ? (
        sceneThumbnail(layers, width, height).map((layer) => (
          <SceneLayer key={layer.uri} {...layer} />
        ))
      ) : (
        <Icon color='#888888' name='Ban' size={small ? 12 : 16} />
      )}
    </View>
  );
};

export const SceneSelect = ({
  disabled,
  sceneTheme,
  theme,
  value,
  onValueChange
}: SceneSelectProps) => {
  const [open, setOpen] = useState(false);
  const listRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const colors = theme.colors;
  const scheme = useSceneMode(colors.surface0);
  const mode = sceneTheme === 'auto' ? scheme : sceneTheme;
  const selected = Math.max(
    0,
    backgrounds.findIndex((scene) => scene.id === value)
  );
  const current = backgrounds[selected];
  const height = Math.min(ROW_HEIGHT * 8, useWindowDimensions().height - 100);
  const close = () => setOpen(false);

  return (
    <SettingsRow label='Scene'>
      <Pressable
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          maxWidth: 240,
          minHeight: 32,
          paddingHorizontal: 8,
          borderRadius: RADIUS,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: pressed ? hoverFill(colors) : colors.surface2,
          opacity: disabled ? 0.5 : 1
        })}
        accessibilityLabel={`Scene: ${current.name}`}
        accessibilityRole='button'
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        onPress={() => setOpen(true)}
      >
        <Thumbnail small layers={current[mode]} />
        <Text numberOfLines={1} style={{ color: colors.foreground, fontSize: 13, flexShrink: 1 }}>
          {current.name}
        </Text>
        <Icon color={colors.foregroundMuted} name='ChevronDown' size={14} />
      </Pressable>
      <Modal transparent animationType='none' visible={open} onRequestClose={close}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <Pressable
            accessibilityLabel='Close scene picker'
            accessibilityRole='button'
            style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.28)' }}
            onPress={close}
          />
          {open && (
            <View
              accessibilityViewIsModal
              style={{
                width: '100%',
                maxWidth: 320,
                padding: 6,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: popoverFill(colors)
              }}
              onAccessibilityEscape={close}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 8 }}>
                <Text style={{ flex: 1, color: colors.foreground, fontWeight: '600' }}>
                  Choose scene
                </Text>
                <Pressable
                  accessibilityLabel='Close'
                  accessibilityRole='button'
                  style={{ padding: 10 }}
                  onPress={close}
                >
                  <Icon color={colors.foregroundMuted} name='X' size={16} />
                </Pressable>
              </View>
              <ScrollView
                ref={listRef}
                style={{ height }}
                onContentSizeChange={() =>
                  listRef.current?.scrollTo({
                    y: Math.max(0, (selected + 0.5) * ROW_HEIGHT - height / 2),
                    animated: false
                  })
                }
              >
                {backgrounds.map((scene) => {
                  const active = scene.id === current.id;
                  return (
                    <Pressable
                      key={scene.id}
                      style={({ pressed, ...state }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        height: ROW_HEIGHT,
                        paddingHorizontal: 8,
                        gap: 10,
                        borderRadius: RADIUS,
                        backgroundColor: active
                          ? selectedFill(colors)
                          : pressed || ('hovered' in state && state.hovered)
                            ? hoverFill(colors)
                            : 'transparent'
                      })}
                      accessibilityLabel={scene.name}
                      accessibilityRole='radio'
                      accessibilityState={{ checked: active, disabled }}
                      disabled={disabled}
                      onPress={() => {
                        if (!active) onValueChange(scene.id);
                        close();
                      }}
                    >
                      <Thumbnail layers={scene[mode]} />
                      <Text style={{ flex: 1, color: colors.foreground, fontSize: 13 }}>
                        {scene.name}
                      </Text>
                      {active && <Icon color={colors.foreground} name='Check' size={16} />}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>
    </SettingsRow>
  );
};
