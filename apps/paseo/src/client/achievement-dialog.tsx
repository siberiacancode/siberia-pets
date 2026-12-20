import type { PluginTheme } from '@getpaseo/plugin';
import type { PetRankingEntry, SceneLayers, SharedAchievement } from '@siberia-pets/core';

import { Icon } from '@getpaseo/plugin/client/ui';
import { achievementDetails, sceneThumbnail } from '@siberia-pets/core';
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { AchievementBadge } from './achievement-badge';
import { SceneLayer } from './scene-layer';
import { AchievementProgress, typography } from './statistics-board';

interface AchievementDialogProps {
  companion?: PetRankingEntry;
  item: SharedAchievement;
  layers: SceneLayers | null;
  theme: PluginTheme;
  onClose: () => void;
}

const heroHeight = 142;

export const AchievementDialog = ({
  companion,
  item,
  layers,
  theme,
  onClose
}: AchievementDialogProps) => {
  const [width, setWidth] = useState(0);
  const { colors } = theme;
  const { small, body, title } = typography(theme);
  const { condition, percent, remaining } = achievementDetails(item);
  const tint = item.unlocked ? colors.statusSuccess : colors.foregroundMuted;
  const note = remaining === item.progress ? undefined : remaining;
  const row = { flexDirection: 'row', alignItems: 'center', gap: 6 } as const;
  return (
    <Modal transparent onRequestClose={onClose}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 }}>
        <Pressable
          accessibilityLabel='Dismiss achievement'
          accessibilityRole='button'
          style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)' }}
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          style={{
            width: '100%',
            maxWidth: 375,
            maxHeight: '100%',
            backgroundColor: colors.surface1,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 14,
            overflow: 'hidden'
          }}
          onAccessibilityEscape={onClose}
        >
          <ScrollView style={{ flexGrow: 0 }}>
            <View
              aria-hidden
              style={{ height: heroHeight }}
              onLayout={({ nativeEvent: { layout } }) => setWidth(layout.width)}
            >
              {layers &&
                width > 0 &&
                sceneThumbnail(layers, width, heroHeight).map((layer) => (
                  <SceneLayer key={layer.uri} {...layer} />
                ))}
              <View
                style={{
                  position: 'absolute',
                  inset: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'rgba(0,0,0,0.35)'
                }}
              >
                <AchievementBadge unlocked badge={item.badge} size={80} />
              </View>
            </View>
            <View style={{ padding: 18, gap: 6 }}>
              <View style={row}>
                <Icon color={tint} name={item.unlocked ? 'Check' : 'Lock'} size={14} />
                <Text style={[small, { color: tint }]}>
                  {item.unlocked ? 'Unlocked' : 'In progress'}
                </Text>
              </View>
              <Text accessibilityRole='header' style={title}>
                {item.name}
              </Text>
              <Text style={body}>{condition}</Text>
              <View style={[row, { justifyContent: 'space-between', marginTop: 10 }]}>
                {percent === '—' ? (
                  <Text style={small}>Progress unavailable</Text>
                ) : (
                  <>
                    <Text style={body}>{item.progress}</Text>
                    <Text style={small}>{percent}</Text>
                  </>
                )}
              </View>
              <AchievementProgress colors={colors} item={item} />
              {(companion || note || item.unlocked) && (
                <View style={[row, { marginTop: 6 }]}>
                  {companion ? (
                    <Image
                      source={{ uri: companion.species.idle }}
                      style={{ width: 28, height: 28 }}
                    />
                  ) : (
                    <Icon color={colors.foregroundMuted} name='Trophy' size={15} />
                  )}
                  <Text style={[small, { flex: 1 }]}>
                    {[companion?.name, note].filter(Boolean).join(' · ') || 'Shared achievement'}
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>
          <Pressable
            style={({ pressed }) => ({
              position: 'absolute',
              top: 9,
              right: 9,
              backgroundColor: 'rgba(0,0,0,0.65)',
              padding: 8,
              borderRadius: 6,
              opacity: pressed ? 0.7 : 1
            })}
            accessibilityLabel='Close achievement'
            accessibilityRole='button'
            onPress={onClose}
          >
            <Icon color='#fff' name='X' size={16} />
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};
