import type { Behavior, BehaviorState, Transition } from './behavior';

import { sequences } from './engine/sequences';

const speeds: Record<string, number> = {
  bunny: 5,
  cat: 3,
  chicken: 3,
  deno: 2,
  dog: 3,
  finley: 3,
  fox: 4,
  frog: 3,
  crab: 2,
  clippy: 2,
  mod: 3,
  totoro: 3,
  snail: 1,
  snake: 1,
  squirrel: 5,
  rubberduck: 4,
  zappy: 5,
  rocky: 0,
  cockatiel: 3,
  monkey: 3,
  rat: 3,
  turtle: 1,
  horse: 3,
  panda: 2,
  morph: 3,
  skeleton: 3,
  raccoon: 3
};

const sizeSpeed = [
  { max: 20, multiplier: 0.5 },
  { max: 32, multiplier: 0.75 },
  { max: 63, multiplier: 1 },
  { max: Infinity, multiplier: 1.25 }
];

const animationStates: Record<string, string> = {
  sitIdle: 'idle',
  walkLeft: 'walk',
  walkRight: 'walk',
  runLeft: 'walk_fast',
  runRight: 'walk_fast',
  lie: 'lie',
  standLeft: 'stand',
  standRight: 'stand',
  climbWallLeft: 'wallclimb',
  wallHangLeft: 'wallgrab',
  wallDigLeft: 'walldig',
  wallNap: 'wallnap',
  jumpDownLeft: 'fall_from_grab',
  land: 'land',
  swipe: 'swipe',
  idleWithBall: 'with_ball',
  chase: 'run'
};
// The new animal sheets use one running cycle for both roaming and fetching.
const animalSheetStates = {
  ...animationStates,
  runLeft: 'run',
  runRight: 'run',
  lie: 'sleep',
  swipe: 'happy'
};
const simpleTransitions = {
  sitIdle: ['walkLeft', 'walkRight'],
  walkLeft: ['sitIdle', 'walkRight'],
  walkRight: ['sitIdle', 'walkLeft']
};
const holds: Partial<Record<string, number>> = {
  wallDigLeft: 6,
  land: 1,
  swipe: 1.5,
  idleWithBall: 3,
  standLeft: 6,
  standRight: 6
};
const weights = (states: readonly string[]): Transition[] => {
  const counts = new Map<string, number>();
  for (const state of states) counts.set(state, (counts.get(state) ?? 0) + 1);
  return [...counts].map(([state, weight]) => ({ state, weight }));
};

/** Pickup is available to every pack; dedicated sprites are optional. */
function createPickupStates(
  frames: Partial<Record<string, string>>,
  initial: string
): Partial<Record<string, BehaviorState>> {
  return {
    held: {
      sprite: frames.held ? 'held' : 'idle',
      bodyMotion: 'none',
      motion: 'still',
      speed: 0,
      elevated: true,
      duration: [Infinity, Infinity],
      next: []
    },
    dropped: {
      sprite: frames.fall ? 'fall' : 'idle',
      bodyMotion: 'none',
      motion: 'fall',
      speed: 0,
      elevated: true,
      duration: [Infinity, Infinity],
      next: [{ state: initial, weight: 1 }]
    }
  };
}

/** Import the animal transition tables into the common graph once, when loading the catalog. */
export function createAnimalBehavior(
  name: string,
  frames: Partial<Record<string, string>>,
  pokemon = false
): Behavior {
  const key = name.toLowerCase().replace(/[-_ ]/g, '');
  const sheet = !pokemon && Boolean(frames.sleep && frames.happy);
  const transitions: Partial<Record<string, readonly string[]>> = pokemon
    ? simpleTransitions
    : (sequences[key] ?? (sheet ? sequences.dog : simpleTransitions));
  const states: Partial<Record<string, BehaviorState>> = {};
  for (const [state, action] of Object.entries(sheet ? animalSheetStates : animationStates)) {
    // Horses and skeletons pause facing the direction they were walking.
    const animation = sheet && action === 'stand' && transitions[state] ? 'idle' : action;
    const walking = /^(?:walk|run)/.test(state);
    if (!frames[animation] && !walking && !['chase', 'idleWithBall', 'sitIdle'].includes(state))
      continue;
    const motion =
      state === 'chase'
        ? 'chase'
        : walking
          ? 'walk'
          : state === 'climbWallLeft'
            ? 'climb'
            : state === 'jumpDownLeft'
              ? 'fall'
              : 'still';
    const duration = walking
      ? speeds[key] === 0
        ? state.startsWith('run')
          ? 13
          : 6
        : Infinity
      : (holds[state] ?? 5);
    states[state] = {
      bodyMotion:
        motion === 'chase' || state.startsWith('run')
          ? 'run'
          : walking
            ? 'walk'
            : animation === 'idle'
              ? 'breathe'
              : animation === 'lie' || animation === 'sleep'
                ? 'sleep'
                : 'none',
      sprite: frames[animation] ? animation : walking || motion === 'chase' ? 'walk' : 'idle',
      leftSprite:
        pokemon && (walking || motion === 'chase') && frames.walk_left ? 'walk_left' : undefined,
      direction:
        state === 'jumpDownLeft' ||
        ['lie', 'standRight', 'wallNap'].includes(state) ||
        state.endsWith('Right')
          ? 1
          : state.endsWith('Left') ||
              (!sheet && ['land', 'sitIdle'].includes(state)) ||
              (!frames.with_ball && state === 'idleWithBall')
            ? -1
            : undefined,
      motion,
      speed:
        motion === 'climb'
          ? key === 'squirrel'
            ? 70
            : 10
          : motion === 'fall'
            ? key === 'squirrel'
              ? 150
              : 50
            : state.startsWith('run')
              ? 1.6
              : 1,
      duration: [duration, duration],
      ...(animation === 'happy' ? { reactionDuration: 0.68 } : {}),
      next: weights(transitions[state] ?? transitions.sitIdle ?? simpleTransitions.sitIdle),
      atWall: motion === 'climb',
      elevated: /climb|wall|jump/i.test(state),
      maxHeight: motion === 'climb' ? 100 : undefined,
      interruptRate: pokemon && walking ? -Math.log(0.99) * 10 : undefined
    };
  }
  for (const state of Object.values(states)) {
    if (state) state.next = state.next.filter((choice) => states[choice.state]);
  }
  Object.assign(states, createPickupStates(frames, 'sitIdle'));
  // A stationary legacy rock had no fetch animation. Its new sprite can roll after a ball.
  const speed = pokemon ? 3 : Math.max(sheet ? 1 : 0, speeds[key] ?? 3);
  return {
    initial: 'sitIdle',
    initialHold: 5,
    speed: speed * 10 * (!pokemon && key === 'dog' ? 0.9 : 1),
    speedVariation: [0.7, 1.3],
    states,
    chase: 'chase',
    caught: 'idleWithBall',
    cheer: ['swipe', 'sitIdle'],
    reactions: {
      working: ['runRight', 'runLeft'],
      error: ['lie', 'sitIdle'],
      permission: ['standRight', 'sitIdle'],
      completed: ['swipe', 'sitIdle']
    },
    sizeSpeed: pokemon ? sizeSpeed : undefined
  };
}

export interface WeightedBehavior {
  happyDuration: number;
  speed: number;
  weights: Readonly<Record<string, number>>;
}

const eventFrames = new Set(['held', 'fall', 'with_ball']);
const tossDuration = 0.75;

/** Weighted anime choices are edges in the same graph as animal sequences. */
export function createWeightedBehavior(
  source: WeightedBehavior,
  frames: Partial<Record<string, string>>
): Behavior {
  const next = Object.entries(source.weights)
    .filter(([state, weight]) => weight > 0 && frames[state] && !eventFrames.has(state))
    .map(([state, weight]) => ({ state, weight }));
  const durations: Record<string, number> = {
    idle: 5,
    walk: 10,
    run: 4,
    sleep: 20,
    happy: source.happyDuration
  };
  const rest: Transition[] = [{ state: 'idle', weight: 1 }];
  const states: Partial<Record<string, BehaviorState>> = {};
  for (const state of Object.keys(frames)) {
    if (eventFrames.has(state)) continue;
    const seconds = durations[state] ?? 5;
    states[state] = {
      bodyMotion:
        state === 'idle'
          ? 'breathe'
          : state === 'walk' || state === 'run' || state === 'sleep'
            ? state
            : 'none',
      sprite: state,
      motion: state === 'walk' || state === 'run' ? 'walk' : 'still',
      speed: state === 'run' ? 1.6 : 1,
      duration: [seconds, seconds],
      reactionDuration: seconds,
      next: state === 'happy' ? rest : next.filter((choice) => choice.state !== state),
      turnAtEdge: true,
      reverseChance: 0.35
    };
  }
  Object.assign(states, createPickupStates(frames, 'idle'));
  states.chase = {
    bodyMotion: 'run',
    sprite: frames.run ? 'run' : 'walk',
    motion: 'chase',
    speed: 1.6,
    duration: [Infinity, Infinity],
    next
  };
  const ballHold = frames.with_ball ? 4 * tossDuration : frames.happy ? source.happyDuration : 5;
  states.idleWithBall = {
    sprite: frames.with_ball ? 'with_ball' : frames.happy ? 'happy' : 'idle',
    motion: 'still',
    speed: 0,
    duration: [ballHold, ballHold],
    next: rest
  };
  return {
    initial: 'idle',
    initialHold: 5,
    speed: source.speed * 0.675,
    sizeSpeed,
    speedVariation: [1, 1],
    states,
    chase: 'chase',
    caught: 'idleWithBall',
    cheer: ['happy', 'idle'],
    reactions: {
      working: ['run', 'walk', 'idle'],
      error: ['sleep', 'idle'],
      permission: ['happy', 'idle'],
      completed: ['happy', 'idle']
    }
  };
}
