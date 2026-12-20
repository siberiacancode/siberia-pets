import type { PetProgress, PetStats, Species } from '@siberia-pets/core';

import {
  formatGoalProgress,
  formatPetDistance,
  formatPetTime,
  formatTimeTogether,
  progressSummary,
  STATS_REFRESH_MS
} from '@siberia-pets/core';
import { useEffect, useRef, useState } from 'react';

export { usePetProgress } from './use-pet-progress';

const labels = {
  en: {
    title: 'Pet statistics',
    close: 'Close',
    previous: 'Previous pet',
    next: 'Next pet',
    steps: 'Distance',
    active: 'Active time',
    sleep: 'Sleep time',
    balls: 'Balls caught',
    achievements: 'Achievements',
    unlocked: 'Unlocked',
    goals: {
      firstBall: 'First catch',
      steps: 'Walk 1 km',
      week: 'A week together',
      balls: '100 balls caught'
    }
  },
  ru: {
    title: 'Статистика питомца',
    close: 'Закрыть',
    previous: 'Предыдущий питомец',
    next: 'Следующий питомец',
    steps: 'Расстояние',
    active: 'Активное время',
    sleep: 'Время сна',
    balls: 'Поймано мячей',
    achievements: 'Достижения',
    unlocked: 'Открыто',
    goals: {
      firstBall: 'Первый пойманный мяч',
      steps: 'Пройти 1 км',
      week: 'Неделя вместе',
      balls: '100 пойманных мячей'
    }
  },
  zh: {
    title: '宠物统计',
    close: '关闭',
    previous: '上一只宠物',
    next: '下一只宠物',
    steps: '距离',
    active: '活动时间',
    sleep: '睡眠时间',
    balls: '接球次数',
    achievements: '成就',
    unlocked: '已解锁',
    goals: {
      firstBall: '首次接球',
      steps: '走1公里',
      week: '相伴一周',
      balls: '接球 100 次'
    }
  }
};

type Locale = keyof typeof labels;

interface PetCardProps {
  byId: ReadonlyMap<string, Species>;
  id?: string;
  locale?: Locale;
  pets: readonly Pick<PetStats, 'id' | 'species'>[];
  progress: PetProgress;
  onClose: () => void;
}

export const PetCard = ({ byId, id, locale = 'en', onClose, pets, progress }: PetCardProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(id);
  const [now, setNow] = useState(Date.now);
  const index = Math.max(
    0,
    pets.findIndex((pet) => pet.id === selected)
  );
  const pet = pets.at(index);
  const species = pet && byId.get(pet.species);
  const stats = pet && progress.get(pet.id);
  const text = labels[locale];
  const move = (offset: number) => {
    setSelected(pets[(index + offset + pets.length) % pets.length].id);
    dialogRef.current?.scrollTo(0, 0);
  };

  useEffect(() => {
    dialogRef.current?.showModal();
    const timer = window.setInterval(() => setNow(Date.now()), STATS_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!pet || !species) onClose();
  }, [pet, species, onClose]);

  const summary = stats && progressSummary(stats, now);
  const count = (value: number) => Math.floor(value).toLocaleString(locale);
  const metrics = stats && [
    [text.steps, formatPetDistance(stats.steps, locale)],
    [text.balls, count(stats.balls)],
    [text.active, formatPetTime(stats.activeMs, locale)],
    [text.sleep, formatPetTime(stats.sleepMs, locale)]
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-label={text.title}
      className='pet-card'
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      onClose={onClose}
    >
      <div className='pet-card-content'>
        <div className='pet-card-bar'>
          <strong>{text.title}</strong>
          {pets.length > 1 && (
            <>
              <button aria-label={text.previous} type='button' onClick={() => move(-1)}>
                ‹
              </button>
              <span>
                {index + 1} / {pets.length}
              </span>
              <button aria-label={text.next} type='button' onClick={() => move(1)}>
                ›
              </button>
            </>
          )}
          <button aria-label={text.close} type='button' onClick={() => dialogRef.current?.close()}>
            ×
          </button>
        </div>
        {species && summary && metrics && (
          <>
            <div aria-live='polite' className='pet-card-identity'>
              <img alt='' height={66} src={species.idle} width={66} />
              <div>
                <h2>
                  {species.name}
                  {species.variant !== 'default' && <small> · {species.variant}</small>}
                </h2>
                <span>{formatTimeTogether(summary.togetherMs, locale)}</span>
              </div>
            </div>
            <dl className='pet-card-metrics'>
              {metrics.map(([title, value]) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className='pet-card-heading'>
              <strong>{text.achievements}</strong>
              <span>
                {summary.achievements.filter((goal) => goal.unlocked).length} /{' '}
                {summary.achievements.length}
              </span>
            </div>
            {summary.achievements.map((goal) => (
              <div key={goal.id} className='pet-card-goal' data-unlocked={goal.unlocked}>
                <div>
                  <span>{text.goals[goal.id]}</span>
                  <span>
                    {goal.unlocked ? `✓ ${text.unlocked}` : formatGoalProgress(goal, locale)}
                  </span>
                </div>
                <progress aria-label={text.goals[goal.id]} max={goal.goal} value={goal.value} />
              </div>
            ))}
          </>
        )}
      </div>
    </dialog>
  );
};
