import type { BadgeId } from '@siberia-pets/core';

import { badgeArtwork } from '@siberia-pets/core';

const icons = {
  steps:
    'M6 3c-3 1-3 6-2 9h5c1-4 0-10-3-9ZM5 15h4v2a2 2 0 0 1-4 0ZM17 6c3 0 4 5 3 9h-5c-1-4-1-9 2-9ZM15 18h4v1a2 2 0 0 1-4 0Z',
  active: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  balls: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12a9 9 0 0 0 9-9m0 18a9 9 0 0 1 9-9',
  heart: 'M12 20 4 12a5 5 0 0 1 7-7l1 1 1-1a5 5 0 0 1 7 7Z',
  location: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  folder: 'M2 7a2 2 0 0 1 2-2h6l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2ZM2 10h20',
  session: 'M3 4h18v13H3zM12 17v3m-4 0h8M7 8l2 2-2 2m5 0h4',
  code: 'm7 6-5 6 5 6m10-12 5 6-5 6m-3-15-4 18',
  lines: 'M4 5h16M4 11h8M4 17h5m5 0h7m-3.5-3.5v7',
  previous: 'm15 6-6 6 6 6',
  next: 'm9 6 6 6-6 6',
  check: 'm5 12 4 4L19 6',
  close: 'M6 6l12 12M6 18 18 6',
  lock: 'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM7 10V7a5 5 0 1 1 10 0v3m-5 4v3',
  add: 'M12 5v14M5 12h14',
  down: 'M12 4v16m-6-6 6 6 6-6',
  up: 'm6 15 6-6 6 6',
  expand: 'm6 9 6 6 6-6',
  trophy: 'M6 4h12v5a6 6 0 0 1-12 0zM6 6H2v1c0 3 2 5 5 5m11-6h4v1c0 3-2 5-5 5m-5 3v5m-4 0h8'
};
export const Icon = ({ name }: { name: keyof typeof icons }) => (
  <svg
    aria-hidden='true'
    fill='none'
    height='18'
    stroke='currentColor'
    strokeLinecap='round'
    strokeLinejoin='round'
    strokeWidth='1.7'
    viewBox='0 0 24 24'
    width='18'
  >
    <path d={icons[name]} />
  </svg>
);

export const AchievementBadge = ({ badge, unlocked }: { badge: BadgeId; unlocked: boolean }) => (
  <svg
    aria-hidden='true'
    className='badge'
    height={25}
    shapeRendering='crispEdges'
    viewBox='0 0 16 16'
    width={25}
  >
    {badgeArtwork(badge, unlocked).layers.map(({ fill, d }) => (
      <path key={fill} d={d} fill={fill} />
    ))}
  </svg>
);
