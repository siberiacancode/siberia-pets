import type { DashboardProps } from '@siberia-pets/pet-card/dashboard';

import { createCatalog, createScenes } from '@siberia-pets/core';
import { Metric, Dashboard as PetDashboard } from '@siberia-pets/pet-card/dashboard';
import { useMemo } from 'react';

import type { PetLife, ToStatistics } from '../protocol';

export type { DashboardState } from '@siberia-pets/pet-card/dashboard';

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

const EditorStats = ({ life }: { life?: PetLife }) => (
  <section className='summary'>
    <div className='heading'>
      <h2>Working together</h2>
    </div>
    <dl>
      <Metric icon='folder' label='Projects'>
        {number.format(life?.projects ?? 0)}
      </Metric>
      <Metric icon='session' label='Work sessions'>
        {number.format(life?.sessions ?? 0)}
      </Metric>
      <Metric icon='code' label='Favorite language'>
        {life?.favoriteLanguage}
      </Metric>
      <Metric icon='lines' label='Lines added'>
        {number.format(life?.lines ?? 0)}
      </Metric>
    </dl>
  </section>
);

interface Props extends Pick<DashboardProps, 'initialState' | 'onAdd' | 'onNavigate'> {
  data: ToStatistics;
}

export const Dashboard = ({ data, ...props }: Props) => {
  const { assets } = data;
  const { byId, scenes } = useMemo(() => {
    const resolve = (path: string) => assets + path;
    return { byId: createCatalog(resolve).byId, scenes: createScenes(resolve) };
  }, [assets]);
  return (
    <PetDashboard
      {...props}
      byId={byId}
      data={data}
      host='vscode'
      renderWork={(id) => <EditorStats life={data.life?.[id]} />}
      scenes={scenes}
    />
  );
};
