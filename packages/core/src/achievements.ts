import type { AchievementRecords } from './achievement-records';
import type { BadgeId } from './badges';
import type { PetTotals } from './progress';

import { petMilestones } from './pet-ranking';
import { formatGoalProgress, formatPetDistance, formatPetTime, progressSummary } from './progress';

type AchievementUnit =
  | 'ball'
  | 'day'
  | 'distance'
  | 'edit'
  | 'goal'
  | 'line'
  | 'location'
  | 'pat'
  | 'pet'
  | 'project'
  | 'request'
  | 'session'
  | 'time';

export interface SharedAchievement {
  badge: BadgeId;
  condition?: string;
  description: string;
  goal: number;
  name: string;
  progress: string;
  unit: AchievementUnit;
  unlocked: boolean;
  value: number;
}

const hour = 3_600_000;
const unavailable = '—';
const originalBadges = {
  firstBall: { badge: 'ball', condition: 'Catch your first ball', unit: 'ball' },
  steps: { badge: 'boot', condition: 'Walk 1 km together', unit: 'distance' },
  week: { badge: 'calendar', condition: 'Spend a week together', unit: 'day' },
  balls: { badge: 'trophy', condition: 'Catch 100 balls together', unit: 'ball' }
} as const;

function formatRemaining({ unit, goal, value }: SharedAchievement) {
  const left = goal - value;
  if (unit === 'distance') return `${formatPetDistance(left)} left`;
  if (unit === 'time') {
    if (left < 60_000) return '<1 min left';
    // The elapsed counter rounds down to the last full minute.
    const minutes = Math.ceil(left / 60_000);
    if (minutes >= 60) return `${formatPetTime(minutes * 60_000)} left`;
    return `${minutes} min left`;
  }
  const count = left.toLocaleString('en-US');
  const noun = left === 1 ? unit : `${unit}s`;
  return value ? `${count} more ${noun}` : `${count} ${noun} left`;
}

/** Details keep the full goal even when the list hint changes as a pet progresses. */
export function achievementDetails(item: SharedAchievement) {
  const condition = item.condition ?? item.description;
  if (item.progress === unavailable)
    return { condition, percent: unavailable, remaining: undefined };
  if (item.unlocked) return { condition, percent: '100%', remaining: undefined };
  const percent = Math.floor((100 * item.value) / item.goal);
  return { condition, percent: `${percent}%`, remaining: formatRemaining(item) };
}

function achievement(
  badge: BadgeId,
  name: string,
  description: string,
  current: number | undefined,
  goal: number,
  unit: AchievementUnit
): SharedAchievement {
  const value = Math.min(current ?? 0, goal);
  const unlocked = value >= goal;
  const format = (n: number) =>
    unit === 'distance'
      ? formatPetDistance(n)
      : unit === 'time'
        ? formatPetTime(n)
        : n.toLocaleString('en-US');
  const display = format(value);
  const target = format(goal);
  // A rounded distance such as 24.99 km must not look complete at 25 km.
  const progress =
    current === undefined
      ? unavailable
      : unit === 'distance' && !unlocked && display === target
        ? `${formatPetDistance(goal - value)} left`
        : `${display} / ${target}`;
  return { badge, name, description, value, goal, unit, progress, unlocked };
}

/** A single flat list for the leaderboard. The four original milestones keep their targets. */
export function sharedAchievements(
  totals: PetTotals,
  records: AchievementRecords,
  host: 'orca' | 'paseo' | 'vscode',
  now = Date.now()
) {
  const summary = progressSummary(totals, now);
  const items = summary.achievements.map((milestone): SharedAchievement => {
    const { id, goal, value, unlocked } = milestone;
    const { name, hint, completed } = petMilestones[id];
    return {
      ...originalBadges[id],
      name,
      description: unlocked ? completed : hint(milestone),
      progress: formatGoalProgress(milestone),
      unlocked,
      value,
      goal
    };
  });

  const distance = Math.floor(totals.steps);
  items.push(
    achievement('heart', 'Say hello', 'Pet a companion for the first time', records.pats, 1, 'pat'),
    achievement(
      'target',
      'Team play',
      'Have 3 different pets catch a ball',
      records.catchers,
      3,
      'pet'
    ),
    achievement('sign', 'Trail buddy', 'Walk 5 km with one pet', records.walk, 5000, 'distance'),
    achievement(
      'map',
      'New horizons',
      'Spend a minute in each of 3 locations',
      records.places.length,
      3,
      'location'
    ),
    achievement(
      'doubleheart',
      'Share the love',
      'Pet 3 different companions',
      records.friends,
      3,
      'pet'
    ),
    achievement(
      'tent',
      'Home base',
      'Spend an hour in one location with the same pet',
      records.homeMs,
      hour,
      'time'
    ),
    achievement(
      'moon',
      'Sweet dreams',
      'Let one pet sleep for an hour in total',
      records.sleepMs,
      hour,
      'time'
    ),
    achievement('mountain', 'Trailblazers', 'Walk 25 km together', distance, 25_000, 'distance'),
    achievement(
      'ribbon',
      'All-rounder',
      'Walk 5 km, catch 20 balls and give 20 pats with the same pet',
      records.allRounder,
      3,
      'goal'
    ),
    achievement(
      'sun',
      'Day shift',
      'Reach 8 hours of active time with one pet',
      records.activeMs,
      8 * hour,
      'time'
    ),
    achievement(
      'compass',
      'Explorer',
      'Visit 7 locations with one pet for a minute each',
      records.explorer,
      7,
      'location'
    ),
    achievement('gift', 'Best friends', 'Give one pet 100 pats', records.pats, 100, 'pat'),
    achievement(
      'crown',
      'Golden paws',
      'Catch 100 balls with one pet',
      records.catches,
      100,
      'ball'
    ),
    achievement('flag', 'The long way', 'Walk 100 km together', distance, 100_000, 'distance'),
    achievement(
      'globe',
      'World tour',
      'Spend a minute in each of the 13 locations',
      records.places.length,
      13,
      'location'
    ),
    achievement('cake', 'Thirty days', 'Spend 30 days together', summary.days, 30, 'day')
  );

  if (host !== 'orca') {
    const { work } = records;
    const editor = host === 'vscode';
    items.push(
      editor
        ? achievement(
            'keyboard',
            'First edit',
            'Make your first edit with a pet',
            work?.sessions,
            1,
            'edit'
          )
        : achievement(
            'keyboard',
            'First request',
            'Complete a request with a pet',
            work?.actions,
            1,
            'request'
          ),
      achievement(
        'folder',
        'Project hopper',
        'Work on 3 projects with one pet',
        work?.projects,
        3,
        'project'
      ),
      achievement(
        'coffee',
        'Desk buddy',
        'Share 10 work sessions with one pet',
        work?.sessions,
        10,
        'session'
      ),
      editor
        ? achievement(
            'star',
            'Four digits',
            'Add 1,000 lines of code with one pet',
            work?.actions,
            1000,
            'line'
          )
        : achievement(
            'star',
            'Mission control',
            'Complete 100 requests with one pet',
            work?.actions,
            100,
            'request'
          )
    );
  }
  const pending = items.filter((item) => !item.unlocked);
  const earned = items.filter((item) => item.unlocked);
  // Keep the relative order stable for ties and compare the unrounded counters.
  pending.sort((a, b) => b.value / b.goal - a.value / a.goal);
  return {
    all: [...pending, ...earned],
    closest: (pending.length ? pending : earned).slice(0, 3),
    unlocked: earned.length
  };
}

export type SharedAchievements = ReturnType<typeof sharedAchievements>;
