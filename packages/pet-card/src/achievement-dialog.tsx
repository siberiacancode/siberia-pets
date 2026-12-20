import type { PetRankingEntry, SharedAchievement } from '@siberia-pets/core';
import type { ReactNode } from 'react';

import { achievementDetails } from '@siberia-pets/core';
import { useLayoutEffect, useRef } from 'react';

import { AchievementBadge, Icon } from './statistics-icons';

interface AchievementDialogProps {
  children: ReactNode;
  companion?: PetRankingEntry;
  item: SharedAchievement;
  onDismiss: () => void;
}

export const AchievementDialog = ({
  children,
  companion,
  item,
  onDismiss
}: AchievementDialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const { condition, percent, remaining } = achievementDetails(item);
  const note = remaining === item.progress ? undefined : remaining;

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-describedby='achievement-condition'
      aria-labelledby='achievement-title'
      className='achievement-dialog'
      closedby='any'
      data-unlocked={item.unlocked}
      onCancel={(event) => event.stopPropagation()}
      onClose={(event) => {
        if (!event.currentTarget.open) onDismiss();
      }}
    >
      <div className='achievement-art'>
        {children}
        <AchievementBadge unlocked badge={item.badge} />
        <button aria-label='Close achievement' type='button' onClick={() => ref.current?.close()}>
          <Icon name='close' />
        </button>
      </div>
      <div className='achievement-body'>
        <div className='status'>
          <Icon name={item.unlocked ? 'check' : 'lock'} />
          {item.unlocked ? 'Unlocked' : 'In progress'}
        </div>
        <h2 id='achievement-title'>{item.name}</h2>
        <p id='achievement-condition'>{condition}</p>
        <div className='achievement-numbers'>
          {percent === '—' ? (
            <span>Progress unavailable</span>
          ) : (
            <>
              <span>{item.progress}</span>
              <span>{percent}</span>
            </>
          )}
        </div>
        <progress
          aria-label={item.name}
          aria-valuetext={item.progress}
          max={item.goal}
          value={item.value}
        />
        {(companion || note || item.unlocked) && (
          <div className='achievement-note'>
            {companion ? (
              <img alt='' height='28' src={companion.species.idle} width='28' />
            ) : (
              <Icon name='trophy' />
            )}
            {[companion?.name, note].filter(Boolean).join(' · ') || 'Shared achievement'}
          </div>
        )}
      </div>
    </dialog>
  );
};
