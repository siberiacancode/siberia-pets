import type { PluginTheme } from '@getpaseo/plugin';
import type { PetStats } from '@siberia-pets/core';

import { Icon } from '@getpaseo/plugin/client/ui';
import { formatPetDistance, formatPetTime } from '@siberia-pets/core';
import { Text, View } from 'react-native';

import { usePetWork } from './ai-stats';
import { integer, typography } from './statistics-board';

interface MetricsProps {
  detail?: string;
  rows: [string, string, number | string | undefined][];
  theme: PluginTheme;
  title: string;
}

const Metrics = ({ theme, title, detail, rows }: MetricsProps) => {
  const { colors } = theme;
  const { small, body, heading } = typography(theme);
  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 6,
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 9
        }}
      >
        <Text accessibilityRole='header' style={heading}>
          {title}
        </Text>
        {detail && <Text style={small}>{detail}</Text>}
      </View>
      {rows.map(([icon, label, value]) => (
        <View
          key={label}
          style={{
            flexDirection: 'row',
            gap: 10,
            alignItems: 'center',
            paddingHorizontal: 8,
            paddingVertical: 10,
            borderTopWidth: 1,
            borderColor: colors.border
          }}
        >
          <Icon color={colors.foregroundMuted} name={icon} size={16} />
          <Text style={[body, { flex: 1 }]}>{label}</Text>
          <Text
            style={[
              body,
              {
                maxWidth: '55%',
                textAlign: 'right',
                fontWeight: '600',
                fontVariant: ['tabular-nums']
              }
            ]}
          >
            {typeof value === 'number' ? integer(value) : (value ?? '—')}
          </Text>
        </View>
      ))}
    </View>
  );
};

export const PetCard = ({
  theme,
  pet,
  life
}: {
  theme: PluginTheme;
  pet: PetStats;
  life: { pats: number; favoriteScene?: string };
}) => {
  const { status, work } = usePetWork(pet.id);
  return (
    <>
      <Metrics
        rows={[
          ['Clock', 'Active time', formatPetTime(pet.activeMs)],
          ['Footprints', 'Distance', formatPetDistance(pet.steps)],
          ['CircleDot', 'Balls caught', pet.balls],
          ['Heart', 'Times petted', life.pats],
          ['MapPin', 'Favorite location', life.favoriteScene]
        ]}
        detail='All time'
        theme={theme}
        title='Activity'
      />
      <Metrics
        rows={[
          ['Folder', 'Projects', work?.projects],
          ['Terminal', 'Work sessions', work?.sessions],
          ['CircleCheck', 'Completed requests', work?.completed],
          ['Cpu', 'Favorite model', work?.favoriteModel]
        ]}
        detail={status === 'error' || status === 'closed' ? 'Unavailable' : undefined}
        theme={theme}
        title='Working together'
      />
    </>
  );
};
