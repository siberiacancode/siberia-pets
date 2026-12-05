import type { Activity } from '../behavior';
import type { Species } from '../catalog';
import type { Frame } from './step';

import { enterState } from './step';

export function reactToActivity(
  frame: Frame,
  species: Species,
  activity: Activity,
  reduced: boolean
): Frame {
  if (
    frame.state === 'held' ||
    activity === 'idle' ||
    frame.y !== 0 ||
    frame.state === species.behavior.chase
  )
    return frame;
  const behavior = species.behavior;
  const choices =
    activity === 'working' && reduced
      ? [behavior.initial]
      : (behavior.reactions[activity] ?? [behavior.initial]);
  const state =
    choices.find((name) => {
      const definition = behavior.states[name];
      return (
        definition &&
        (definition.direction == null ||
          definition.direction === frame.direction ||
          activity !== 'working')
      );
    }) ?? behavior.initial;
  return {
    ...enterState(frame, species, state),
    remaining: species.behavior.states[state]?.reactionDuration ?? 3
  };
}
