import type { PetStats } from '@siberia-pets/core';
import type { ComponentProps, ReactNode } from 'react';

import { formatPetDistance, formatPetTime } from '@siberia-pets/core';

import { Icon } from './statistics-icons';

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

interface ProfileProps {
  children?: ReactNode;
  life?: { pats: number; favoriteScene?: string };
  pet: PetStats;
}

interface MetricProps {
  children: ReactNode;
  icon: ComponentProps<typeof Icon>['name'];
  label: string;
}

export const Metric = ({ icon, label, children }: MetricProps) => (
  <div>
    <dt>
      <Icon name={icon} />
      {label}
    </dt>
    <dd>{children ?? '—'}</dd>
  </div>
);

export const ProfileStats = ({ pet, life, children }: ProfileProps) => (
  <div className='profile-stats'>
    <section className='summary'>
      <div className='heading'>
        <h2>Activity</h2>
        <span>All time</span>
      </div>
      <dl>
        <Metric icon='active' label='Active time'>
          {formatPetTime(pet.activeMs)}
        </Metric>
        <Metric icon='steps' label='Distance'>
          {formatPetDistance(pet.steps)}
        </Metric>
        <Metric icon='balls' label='Balls caught'>
          {number.format(pet.balls)}
        </Metric>
        <Metric icon='heart' label='Times petted'>
          {number.format(life?.pats ?? 0)}
        </Metric>
        <Metric icon='location' label='Favorite location'>
          {life?.favoriteScene}
        </Metric>
      </dl>
    </section>
    {children}
  </div>
);
