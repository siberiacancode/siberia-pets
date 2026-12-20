import type { PluginScreenProps } from '@getpaseo/plugin/client';
import type { BadgeId, PetRankingSort } from '@siberia-pets/core';
import type { ComponentRef } from 'react';

import { useSettings } from '@getpaseo/plugin/client';
import { Icon } from '@getpaseo/plugin/client/ui';
import {
  achievementCompanion,
  formatTimeTogether,
  rankPets,
  rosterEntries,
  sharedAchievements,
  STATS_REFRESH_MS
} from '@siberia-pets/core';
import { useInterval } from '@siberiacancode/reactuse';
import { useMemo, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';

import type { SavedProgress } from '../shared/pet-progress';
import type { Settings } from '../shared/preferences';

import { AchievementDialog } from '../client/achievement-dialog';
import { useWorkRecords } from '../client/ai-stats';
import { backgrounds, useSceneMode } from '../client/backgrounds';
import { byId } from '../client/catalog';
import { CatalogPopover } from '../client/catalog-popover';
import { liveProgress } from '../client/live-progress';
import { PetCard } from '../client/pet-card';
import { sameRoster, savedStatistics } from '../client/progress-session';
import { StatisticsBanner } from '../client/statistics-banner';
import { Achievements, Leaderboard, typography } from '../client/statistics-board';
import { IconButton, MenuRow, popoverFill } from '../client/ui';
import { petProgressSettings } from '../shared/pet-progress';
import { preferences } from '../shared/preferences';

const EmptyBoard = (props: PluginScreenProps) => {
  const [adding, setAdding] = useState(false);
  const close = () => setAdding(false);
  const { colors } = props.theme;
  const { body, title } = typography(props.theme);
  return (
    <View style={{ alignItems: 'center', gap: 12, padding: 18 }}>
      <Image
        source={{ uri: byId.get('animals:cat:ginger')?.idle }}
        style={{ width: 90, height: 90 }}
      />
      <Text accessibilityRole='header' style={title}>
        Pet leaderboard
      </Text>
      <Text style={[body, { color: colors.foregroundMuted, textAlign: 'center' }]}>
        Add a pet to start tracking distance, active time and balls caught.
      </Text>
      <Pressable
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingVertical: 9,
          paddingHorizontal: 14,
          borderRadius: 6,
          backgroundColor: colors.accent,
          opacity: pressed ? 0.8 : 1
        })}
        accessibilityRole='button'
        onPress={() => setAdding(true)}
      >
        <Icon color={colors.accentForeground} name='Plus' size={16} />
        <Text style={[body, { color: colors.accentForeground }]}>Add pet</Text>
      </Pressable>
      {adding && (
        <Modal transparent onRequestClose={close}>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12 }}>
            <Pressable
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: colors.surface0,
                opacity: 0.7
              }}
              accessibilityLabel='Close catalog'
              accessibilityRole='button'
              onPress={close}
            />
            <View
              accessibilityViewIsModal
              style={{
                width: 304,
                maxWidth: '100%',
                padding: 6,
                borderRadius: 10,
                borderColor: colors.border,
                borderWidth: 1,
                backgroundColor: popoverFill(colors)
              }}
              onAccessibilityEscape={close}
            >
              <CatalogPopover {...props} close={close} />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

function useStatistics(hostId: string, roster?: Settings['pets'], saved?: SavedProgress) {
  const read = () => {
    if (!roster || !saved) return;
    const live = liveProgress.get(hostId)?.statistics();
    // The sidebar may still be applying a just-added or removed pet.
    const { stats, totals, life, records } =
      live && sameRoster(roster, live.stats) ? live : savedStatistics(roster, saved);
    const now = Date.now();
    return { now, roster, life, entries: rosterEntries(stats, byId), totals, records };
  };
  const [snapshot, setSnapshot] = useState(read);
  useInterval(() => setSnapshot(read()), STATS_REFRESH_MS);

  // Keep the entire batch stable across layout changes, navigation and host checkpoints.
  if (roster && saved && (!snapshot || !sameRoster(roster, snapshot.roster))) {
    const next = read();
    setSnapshot(next);
    return next;
  }
  return snapshot;
}

const Statistics = (props: PluginScreenProps) => {
  const { host, theme, layout } = props;
  const { colors } = theme;
  const { small, body, title } = typography(theme);
  const preferencesDoc = useSettings(preferences);
  const progressDoc = useSettings(petProgressSettings);
  const scheme = useSceneMode(colors.surface0);
  const [sort, setSort] = useState<PetRankingSort>('steps');
  const [selectedId, setSelectedId] = useState<string>();
  const [selectedBadge, setSelectedBadge] = useState<BadgeId>();
  const [expanded, setExpanded] = useState(false);
  const work = useWorkRecords();
  const [width, setWidth] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const achievementsYRef = useRef(0);
  const scrollAfterToggleRef = useRef(false);
  const jumpToAchievements = () => scrollRef.current?.scrollTo({ y: achievementsYRef.current });
  const snapshot = useStatistics(
    host.id,
    preferencesDoc.status === 'ready' ? preferencesDoc.values.pets : undefined,
    progressDoc.status === 'ready' ? progressDoc.values : undefined
  );
  const entries = useMemo(() => rankPets(snapshot?.entries ?? [], sort), [snapshot, sort]);

  const achievements = useMemo(
    () =>
      snapshot &&
      sharedAchievements(snapshot.totals, { ...snapshot.records, work }, 'paseo', snapshot.now),
    [snapshot, work]
  );

  if (
    !snapshot ||
    !achievements ||
    preferencesDoc.status !== 'ready' ||
    progressDoc.status !== 'ready'
  ) {
    const loading = preferencesDoc.status === 'loading' || progressDoc.status === 'loading';
    return (
      <Text style={[body, { padding: 20 }]}>
        {loading ? 'Loading statistics…' : 'Pet statistics unavailable'}
      </Text>
    );
  }

  const settings = preferencesDoc.values;
  const scene = backgrounds.find((item) => item.id === settings.scene) ?? backgrounds[0];
  const layers = scene[settings.sceneTheme === 'auto' ? scheme : settings.sceneTheme];
  const { now, life } = snapshot;
  const selected = entries.find((entry) => entry.pet.id === selectedId);
  const achievement = achievements.all.find(({ badge }) => badge === selectedBadge);
  const index = selected ? entries.indexOf(selected) : -1;
  const move = (offset: number) =>
    setSelectedId(entries[(index + offset + entries.length) % entries.length].pet.id);
  const compact = layout.compact || width < 650;
  const border = {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: 'hidden'
  } as const;

  return (
    <ScrollView
      key={selected ? 'profile' : 'board'}
      ref={scrollRef}
      contentContainerStyle={{
        width: '100%',
        maxWidth: 940,
        alignSelf: 'center',
        padding: compact ? 14 : 32,
        gap: 22
      }}
      style={{ flex: 1, backgroundColor: colors.surface0 }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {selected ? (
        <>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              zIndex: 1
            }}
          >
            <MenuRow colors={colors} height={34} onPress={() => setSelectedId(undefined)}>
              <Icon color={colors.foreground} name='ChevronLeft' size={16} />
              <Text style={body}>Leaderboard</Text>
            </MenuRow>
            {entries.length > 1 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <IconButton
                  colors={colors}
                  icon='ChevronLeft'
                  label='Previous pet'
                  onPress={() => move(-1)}
                />
                <Text style={small}>
                  {index + 1} / {entries.length}
                </Text>
                <IconButton
                  colors={colors}
                  icon='ChevronRight'
                  label='Next pet'
                  tooltipAlign='end'
                  onPress={() => move(1)}
                />
              </View>
            )}
          </View>
          <View style={border}>
            <StatisticsBanner
              colors={colors}
              compact={compact}
              entries={[selected]}
              layers={layers}
            >
              <Text style={small}>{selected.label}</Text>
              <Text accessibilityLiveRegion='polite' accessibilityRole='header' style={title}>
                {selected.name}
              </Text>
              <Text style={body}>{formatTimeTogether(now - selected.pet.joinedAt)}</Text>
              <Text style={small}>
                Joined{' '}
                {new Date(selected.pet.joinedAt).toLocaleDateString('en-US', {
                  dateStyle: 'medium'
                })}
              </Text>
            </StatisticsBanner>
          </View>
          <PetCard
            key={selected.pet.id}
            life={life[selected.pet.id]}
            pet={selected.pet}
            theme={theme}
          />
        </>
      ) : (
        <>
          {entries.length ? (
            <View style={border}>
              <StatisticsBanner
                colors={colors}
                compact={compact}
                entries={entries.slice(0, 3)}
                layers={layers}
              >
                <Text accessibilityRole='header' style={title}>
                  Pet leaderboard
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    columnGap: 6
                  }}
                >
                  <Text style={body}>
                    {entries.length} {entries.length === 1 ? 'pet' : 'pets'}
                  </Text>
                  <MenuRow
                    accessibilityLabel='Jump to shared achievements'
                    colors={colors}
                    height={32}
                    onPress={jumpToAchievements}
                  >
                    <Icon color={colors.foreground} name='Trophy' size={15} />
                    <Text style={small}>
                      {achievements.unlocked}/{achievements.all.length} unlocked
                    </Text>
                  </MenuRow>
                </View>
              </StatisticsBanner>
              <Leaderboard
                compact={compact}
                entries={entries}
                sort={sort}
                theme={theme}
                onSelect={setSelectedId}
                onSort={setSort}
              />
            </View>
          ) : (
            <EmptyBoard {...props} />
          )}
          <View
            onLayout={(event) => {
              achievementsYRef.current = event.nativeEvent.layout.y;
              if (scrollAfterToggleRef.current) {
                scrollAfterToggleRef.current = false;
                jumpToAchievements();
              }
            }}
          >
            <Achievements
              achievements={achievements}
              expanded={expanded}
              theme={theme}
              onSelect={setSelectedBadge}
              onToggle={() => {
                scrollAfterToggleRef.current = true;
                setExpanded(!expanded);
              }}
            />
          </View>
          {achievement && (
            <AchievementDialog
              companion={achievementCompanion(achievement, snapshot.entries, life)}
              item={achievement}
              layers={layers}
              theme={theme}
              onClose={() => setSelectedBadge(undefined)}
            />
          )}
        </>
      )}
    </ScrollView>
  );
};

// Switching the host must discard the previous host's subscription and selected pet.
export const StatisticsScreen = (props: PluginScreenProps) => (
  <Statistics key={props.host.id} {...props} />
);
