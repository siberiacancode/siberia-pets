import type { PluginTheme } from '@getpaseo/plugin';
import type {
  BadgeId,
  PetRankingEntry,
  PetRankingSort,
  SharedAchievement,
  SharedAchievements
} from '@siberia-pets/core';
import type { PressableStateCallbackType } from 'react-native';

import { Icon } from '@getpaseo/plugin/client/ui';
import { formatPetScore, petRankingColumns } from '@siberia-pets/core';
import { Image, Pressable, Text, View } from 'react-native';

import { AchievementBadge } from './achievement-badge';
import { hoverFill, IconButton, MenuRow, selectedFill } from './ui';

export const integer = (value: number) => Math.floor(value).toLocaleString('en-US');

// Older plugin SDKs expose only colors.
export const typography = (
  theme: PluginTheme & { fontSize?: { sm?: number; base?: number; lg?: number; '2xl'?: number } }
) =>
  ({
    small: { color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 },
    body: { color: theme.colors.foreground, fontSize: theme.fontSize?.base ?? 14 },
    heading: {
      color: theme.colors.foreground,
      fontSize: theme.fontSize?.lg ?? 16,
      fontWeight: '600'
    },
    title: {
      color: theme.colors.foreground,
      fontSize: theme.fontSize?.['2xl'] ?? 25,
      fontWeight: '700',
      letterSpacing: -0.5
    }
  }) as const;

interface BoardProps {
  compact: boolean;
  entries: PetRankingEntry[];
  sort: PetRankingSort;
  theme: PluginTheme;
  onSelect: (petId: string) => void;
  onSort: (key: PetRankingSort) => void;
}

const columnIcons = { steps: 'Footprints', activeMs: 'Clock', balls: 'CircleDot' };

export const Leaderboard = ({ theme, compact, entries, sort, onSelect, onSort }: BoardProps) => {
  const { colors } = theme;
  const { small, body } = typography(theme);
  const score = { width: '19%', textAlign: 'right', fontVariant: ['tabular-nums'] } as const;
  const place = { width: compact ? 28 : 36, textAlign: 'center' } as const;
  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: 10,
          paddingVertical: 5,
          alignItems: 'center'
        }}
      >
        {!compact && (
          <>
            <Text style={[small, place]}>#</Text>
            <Text style={[small, { flex: 1 }]}>Pet</Text>
          </>
        )}
        {petRankingColumns.map(({ key, label }) => (
          <Pressable
            key={key}
            style={({ pressed }) => ({
              ...(compact ? { flex: 1 } : { width: '19%' }),
              minHeight: 34,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: compact ? 'center' : 'flex-end',
              gap: 4,
              borderRadius: 6,
              backgroundColor:
                pressed || (compact && key === sort) ? selectedFill(colors) : undefined
            })}
            accessibilityLabel={`Rank by ${label.toLowerCase()}`}
            accessibilityRole='button'
            accessibilityState={{ selected: key === sort }}
            onPress={() => onSort(key)}
          >
            {(!compact || key === sort) && (
              <Icon
                color={key === sort ? colors.foreground : colors.foregroundMuted}
                name={key === sort ? 'ArrowDown' : columnIcons[key]}
                size={14}
              />
            )}
            <Text
              style={[
                small,
                { flexShrink: 1 },
                key === sort && { color: colors.foreground, fontWeight: '600' }
              ]}
            >
              {label}
            </Text>
          </Pressable>
        ))}
        {!compact && <View style={{ width: 15 }} />}
      </View>
      {entries.map(({ name, pet, species, label }, i) => (
        <MenuRow
          key={pet.id}
          style={{
            borderTopWidth: 1,
            borderColor: colors.border,
            paddingVertical: 8,
            paddingHorizontal: 10,
            borderRadius: 0
          }}
          accessibilityLabel={`View ${name}`}
          colors={colors}
          height={62}
          onPress={() => onSelect(pet.id)}
        >
          <Text style={[small, place, i < 3 && { color: colors.foreground, fontWeight: '700' }]}>
            #{i + 1}
          </Text>
          <View
            style={{ flex: 1, minWidth: 0, flexDirection: 'row', gap: 8, alignItems: 'center' }}
          >
            <Image
              resizeMode='contain'
              source={{ uri: species.idle }}
              style={{ width: 36, height: 36 }}
            />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text numberOfLines={1} style={[body, { fontWeight: '600' }]}>
                {name}
              </Text>
              <Text numberOfLines={1} style={small}>
                {label}
              </Text>
            </View>
          </View>
          {petRankingColumns.map(
            ({ key }) =>
              (!compact || key === sort) && (
                <Text
                  key={key}
                  style={[
                    body,
                    score,
                    key === sort ? { fontWeight: '600' } : { color: colors.foregroundMuted },
                    compact && { width: 'auto', maxWidth: '32%' }
                  ]}
                >
                  {formatPetScore(pet, key)}
                </Text>
              )
          )}
          <Icon color={colors.foregroundMuted} name='ChevronRight' size={15} />
        </MenuRow>
      ))}
    </View>
  );
};

export const AchievementProgress = ({
  item,
  colors
}: {
  item: SharedAchievement;
  colors: PluginTheme['colors'];
}) => (
  <View
    accessibilityLabel={item.name}
    accessibilityRole='progressbar'
    accessibilityValue={{ min: 0, max: item.goal, now: item.value, text: item.progress }}
    style={{ backgroundColor: colors.border, height: 4, borderRadius: 2 }}
  >
    <View
      style={{
        backgroundColor: item.unlocked ? colors.statusSuccess : colors.foregroundMuted,
        height: 4,
        width: `${(100 * item.value) / item.goal}%`,
        borderRadius: 2
      }}
    />
  </View>
);

interface AchievementsProps {
  achievements: SharedAchievements;
  expanded: boolean;
  theme: PluginTheme;
  onSelect: (badge: BadgeId) => void;
  onToggle: () => void;
}

export const Achievements = ({
  theme,
  achievements,
  expanded,
  onSelect,
  onToggle
}: AchievementsProps) => {
  const { colors } = theme;
  const { all, closest, unlocked } = achievements;
  const { small, body, heading } = typography(theme);
  const toggleLabel = expanded ? 'Show less' : `Show all ${all.length} achievements`;
  return (
    <View style={{ gap: 7 }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 4
        }}
      >
        <Text accessibilityRole='header' style={heading}>
          Shared achievements
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Text style={small}>
            {unlocked} of {all.length} unlocked
          </Text>
          {expanded && (
            <IconButton
              colors={colors}
              icon='ChevronUp'
              label='Collapse achievements'
              tooltipAlign='end'
              onPress={onToggle}
            />
          )}
        </View>
      </View>
      {(expanded ? all : closest).map((item) => {
        const { badge, unlocked: done, name, description, progress } = item;
        const tint = done ? colors.statusSuccess : colors.foregroundMuted;
        return (
          <Pressable
            key={badge}
            style={({ pressed, hovered }: PressableStateCallbackType & { hovered?: boolean }) => ({
              flexDirection: 'row',
              gap: 12,
              alignItems: 'center',
              paddingHorizontal: 13,
              paddingVertical: 10,
              backgroundColor: pressed || hovered ? hoverFill(colors) : colors.surface1,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 8
            })}
            accessibilityHint={done ? 'Unlocked' : progress}
            accessibilityLabel={`View achievement: ${name}`}
            accessibilityRole='button'
            onPress={() => onSelect(badge)}
          >
            <AchievementBadge badge={badge} unlocked={done} />
            <View style={{ flex: 1, gap: 4 }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 4,
                  flexWrap: 'wrap'
                }}
              >
                <Text style={[body, { fontWeight: '600' }]}>{name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  {done && <Icon color={tint} name='Check' size={13} />}
                  <Text style={[small, { color: tint }]}>{done ? 'Unlocked' : progress}</Text>
                </View>
              </View>
              <Text style={small}>{description}</Text>
              <AchievementProgress colors={colors} item={item} />
            </View>
          </Pressable>
        );
      })}
      <Pressable
        style={({ pressed }) => ({
          minHeight: 38,
          borderRadius: 6,
          flexDirection: 'row',
          gap: 5,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? selectedFill(colors) : undefined
        })}
        accessibilityLabel={toggleLabel}
        accessibilityRole='button'
        accessibilityState={{ expanded }}
        onPress={onToggle}
      >
        <Text style={[body, { fontWeight: '500' }]}>{toggleLabel}</Text>
        <Icon color={colors.foreground} name={expanded ? 'ChevronUp' : 'ChevronDown'} size={16} />
      </Pressable>
    </View>
  );
};
