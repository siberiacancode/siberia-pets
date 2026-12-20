import type { BadgeId } from '@siberia-pets/core';

import { Icon } from '@getpaseo/plugin/client/ui';
import { badgeArtwork } from '@siberia-pets/core';

export const AchievementBadge = ({
  badge,
  unlocked,
  size = 25
}: {
  badge: BadgeId;
  unlocked: boolean;
  size?: number;
}) => <Icon icon={{ svg: badgeArtwork(badge, unlocked).svg }} size={size} />;
