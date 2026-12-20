import type { Activity, BehaviorState } from '../behavior';
import type { Species } from '../catalog';
import type { Ball } from './ball';

import { shadowBounds, wallBounds } from '../shadow-bounds';

export type { Activity } from '../behavior';

export interface Frame {
  direction: -1 | 1;
  fallSpeed?: number;
  heldAt?: number;
  id: string;
  remaining: number;
  species: string;
  /** Individual movement speed in scene pixels per second. */
  speed: number;
  state: string;
  throwSpeed?: number;
  x: number;
  y: number;
}

const flightBounds = (species: Species, width: number, size: number) => {
  const [visibleWidth, canvasWidth] = shadowBounds[species.id] ?? [1, 1];
  const bodyWidth = (size * (species.renderScale ?? 1) * visibleWidth) / canvasWidth;
  const inset = (size - bodyWidth) / 2;
  const minX = Math.max(-size / 2, -inset);
  return { minX, maxX: Math.max(minX, width - size + inset) };
};

const duration = (state: BehaviorState, random: () => number) => {
  const [min, max] = state.duration;
  return min === max ? min : min + random() * (max - min);
};

export function enterState(
  frame: Frame,
  species: Species,
  state: string,
  random = Math.random
): Frame {
  const definition = species.behavior.states[state];
  if (!definition) return frame;
  const direction = definition.direction ?? frame.direction;
  return {
    ...frame,
    state,
    direction,
    remaining: duration(definition, random),
    y: definition.elevated ? frame.y : 0
  };
}

export function initialFrame(
  pet: { id: string; species: string },
  species: Species,
  width: number,
  size: number,
  random = Math.random
): Frame {
  const behavior = species.behavior;
  const [min, max] = behavior.speedVariation;
  return {
    ...pet,
    x: random() * Math.max(0, Math.floor(width * 0.95) - size),
    y: 0,
    direction: 1,
    state: behavior.initial,
    remaining: behavior.initialHold,
    speed: behavior.speed * (min + random() * (max - min))
  };
}

export function sprite(frame: Frame, species: Species): string {
  const state = species.behavior.states[frame.state];
  const animation = frame.direction === -1 && state?.leftSprite ? state.leftSprite : state?.sprite;
  return (animation && species.frames[animation]) || species.idle;
}

export function facing(frame: Frame, species: Species): -1 | 1 {
  const state = species.behavior.states[frame.state];
  return frame.direction === -1 && state?.leftSprite && species.frames[state.leftSprite]
    ? 1
    : frame.direction;
}

/** One elapsed-time state-graph interpreter for every pet pack. */
export function step(
  frame: Frame,
  species: Species,
  width: number,
  height: number,
  size: number,
  speed: number,
  ball: Ball | null,
  activity: Activity,
  seconds = 0.1,
  random = Math.random
): { frame: Frame; caught: boolean } {
  const dt = Math.min(0.1, Math.max(0, Number.isFinite(seconds) ? seconds : 0));
  if (dt === 0) return { frame, caught: false };
  if (frame.state === 'held') return { frame, caught: false };
  if (frame.state === 'dropped') {
    const gravity = size * 18;
    const { minX, maxX } = flightBounds(species, width, size);
    const top = Math.max(0, height - size);
    let vx = frame.throwSpeed ?? 0;
    let vy = frame.fallSpeed ?? 0;
    let x = frame.x + vx * dt;
    let y = frame.y - vy * dt - (gravity * dt * dt) / 2;
    vy += gravity * dt;
    if (x < minX || x > maxX) {
      x = Math.max(minX, Math.min(maxX, x));
      vx *= -0.08;
    }
    if (y > top) {
      y = top;
      vy = 0;
    }
    const next = {
      ...frame,
      x,
      y: Math.max(0, y),
      throwSpeed: y > 0 ? vx * Math.exp(-0.6 * dt) : 0,
      fallSpeed: y > 0 ? vy : 0
    };
    return {
      frame: y > 0 ? next : enterState(next, species, species.behavior.initial, random),
      caught: false
    };
  }
  const behavior = species.behavior;
  let next = { ...frame, remaining: frame.remaining - dt };
  let state = behavior.states[next.state];
  if (!state) {
    next = enterState(next, species, behavior.initial, random);
    state = behavior.states[next.state]!;
  }
  const wall = wallBounds[species.id];
  const pixel = (size * (species.renderScale ?? 1)) / (species.geometry?.width ?? size);
  const min = wall ? Math.min(0, wall.approach * pixel - size / 2) : 0;
  const max = Math.max(0, Math.floor(width * 0.95) - size);
  const top = Math.max(0, height - size);
  const sizeScale = behavior.sizeSpeed?.find((entry) => size <= entry.max)?.multiplier ?? 1;
  const velocity = next.speed * speed * sizeScale * dt;
  let caught = false;
  let complete = next.remaining <= 0;

  const hasBall = next.state === behavior.caught;
  if (ball && next.y === 0 && velocity > 0 && !hasBall) {
    if (next.state !== behavior.chase) next = enterState(next, species, behavior.chase, random);
    const chase = behavior.states[behavior.chase]!;
    next.direction = ball.x >= next.x + size / 2 ? 1 : -1;
    next.x +=
      next.direction * Math.min(velocity * chase.speed, Math.abs(ball.x - next.x - size / 2));
    complete = false;
    if (ball.y <= size && Math.abs(ball.x - next.x - size / 2) < Math.max(8, size / 3)) {
      next = enterState(next, species, behavior.caught, random);
      caught = true;
    }
  } else if (state.motion === 'chase') {
    next = enterState(next, species, behavior.initial, random);
    complete = false;
  } else if (state.motion === 'walk') {
    next.direction = state.direction ?? next.direction;
    next.x += next.direction * velocity * state.speed * (activity === 'working' ? 1.5 : 1);
    const edge = next.direction < 0 ? next.x <= min : next.x >= max;
    if (state.turnAtEdge && edge) next.direction = next.direction === 1 ? -1 : 1;
    else if (edge && velocity > 0) complete = true;
    if (state.interruptRate && random() < 1 - Math.exp(-state.interruptRate * dt)) complete = true;
  } else if (state.motion === 'climb') {
    next.x = min;
    next.direction = state.direction ?? next.direction;
    next.y += state.speed * dt;
    complete = next.y >= Math.min(state.maxHeight ?? top, top);
  } else if (state.motion === 'fall') {
    next.direction = state.direction ?? next.direction;
    next.y -= state.speed * dt;
    complete = next.y <= 0;
    // Move away from the wall during the descent, reaching the normal inset at landing.
    if (wall && frame.y > 0) next.x = complete ? 0 : next.x * (next.y / frame.y);
  } else {
    next.direction = state.direction ?? next.direction;
  }

  // A throw can land beyond the walking inset. Keep that landing position and
  // allow movement back inside, rather than snapping to the walking boundary.
  const { minX, maxX } = flightBounds(species, width, size);
  const landedAtEdge = frame.x >= minX && frame.x <= maxX;
  next.x = landedAtEdge
    ? Math.max(Math.min(min, frame.x), Math.min(Math.max(max, frame.x), next.x))
    : Math.max(min, Math.min(max, next.x));
  next.y = Math.max(0, Math.min(top, next.y));
  if (complete) {
    const choices = state.next.filter((choice) => {
      const target = behavior.states[choice.state];
      return (
        choice.weight > 0 &&
        target &&
        target.motion !== 'chase' &&
        (!target.atWall || (next.x < min + 2 && top > 0))
      );
    });
    let roll = random() * choices.reduce((sum, choice) => sum + choice.weight, 0);
    const selected =
      choices.find((choice) => (roll -= choice.weight) < 0)?.state ?? behavior.initial;
    next = enterState(next, species, selected, random);
    const chance = behavior.states[selected]?.reverseChance;
    if (chance && random() < chance) next.direction = next.direction === 1 ? -1 : 1;
  }
  // Pin the visible paws, including the first frame after a state or size change.
  if (wall && behavior.states[next.state]?.atWall) next.x = wall.grip * pixel - size / 2;
  return { frame: next, caught };
}

export function cheer(frame: Frame, species: Species): Frame {
  if (frame.y > 0 || frame.state === 'held') return frame;
  const state =
    species.behavior.cheer.find((name) => species.behavior.states[name]) ??
    species.behavior.initial;
  if (frame.state === state && frame.remaining > 0) return frame;
  return {
    ...enterState(frame, species, state),
    remaining: species.behavior.states[state]?.reactionDuration ?? 3
  };
}

/** Shared by all packs, including pets without dedicated pickup sprites. */
export function canPickUp(species: Species): boolean {
  return Boolean(species.behavior.states.held && species.behavior.states.dropped);
}

export function pickUp(frame: Frame, species: Species, now = Date.now()): Frame {
  return canPickUp(species)
    ? { ...enterState(frame, species, 'held'), fallSpeed: 0, throwSpeed: 0, heldAt: now }
    : frame;
}

export function dropPet(frame: Frame, species: Species, now = Date.now()): Frame {
  if (frame.state !== 'held') return frame;
  // Pausing before release means a plain drop, rather than a stale fling.
  const recent = frame.heldAt !== undefined && now - frame.heldAt <= 100;
  const vx = recent ? (frame.throwSpeed ?? 0) : 0;
  const vy = recent ? (frame.fallSpeed ?? 0) : 0;
  return {
    ...enterState(frame, species, frame.y > 0 || vy < 0 ? 'dropped' : species.behavior.initial),
    throwSpeed: vx,
    fallSpeed: vy,
    heldAt: undefined
  };
}

export function moveHeldPet(
  frame: Frame,
  x: number,
  y: number,
  width: number,
  height: number,
  size: number,
  now = Date.now()
): Frame {
  const elapsed = frame.heldAt === undefined ? 0 : (now - frame.heldAt) / 1000;
  const maxSpeed = size * 14;
  const velocity = (delta: number) =>
    elapsed > 0 && elapsed <= 0.15
      ? Math.max(-maxSpeed, Math.min(maxSpeed, delta / Math.max(0.008, elapsed)))
      : 0;
  const next = {
    ...frame,
    x: Math.max(0, Math.min(Math.max(0, Math.floor(width * 0.95) - size), x)),
    y: Math.max(0, Math.min(Math.max(0, height - size), y))
  };
  return {
    ...next,
    throwSpeed: velocity(next.x - frame.x),
    fallSpeed: velocity(frame.y - next.y),
    heldAt: now
  };
}
