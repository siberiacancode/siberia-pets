import type { Ball, Frame, PetProgress } from '@siberia-pets/core';
import type { MouseEvent, PointerEvent, RefObject } from 'react';

import {
  advanceBall,
  bodyPose,
  canPickUp,
  cheer,
  crispSize,
  dropPet,
  facing,
  initialFrame,
  moveHeldPet,
  MOVEMENT_SPEEDS,
  PET_SIZES,
  petShadowGeometry,
  pickUp,
  sprite,
  step
} from '@siberia-pets/core';
import { useCallback, useEffect, useRef } from 'react';

import type { WidgetConfig } from '../lib/config';

import { byId } from '../lib/assets';

interface UsePetSceneParams {
  config: WidgetConfig;
  ground: number;
  height: number;
  progress?: PetProgress;
  radius: number;
  ratio: number;
  rootRef: RefObject<HTMLDivElement | null>;
  scale: number;
  width: number;
}

export const usePetScene = ({
  config,
  progress,
  rootRef,
  width,
  height,
  ground,
  scale,
  ratio,
  radius
}: UsePetSceneParams) => {
  const framesRef = useRef(new Map<string, Frame>());
  const ballRef = useRef<Ball | null>(null);
  const ballNodeRef = useRef<HTMLDivElement>(null);
  const petDragRef = useRef<{
    id: string;
    pointer: number;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const ballDragRef = useRef<{
    pointer: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    time: number;
  } | null>(null);
  const suppressClickRef = useRef<string | null>(null);
  const size = crispSize(PET_SIZES[config.size] * scale, ratio);

  const showBall = useCallback(
    (ball: Ball | null) => {
      ballRef.current = ball;
      const node = ballNodeRef.current;
      if (!node) return;
      node.style.display = ball ? 'block' : 'none';
      if (ball) node.style.transform = `translate(${ball.x - radius}px, ${-ball.y + radius}px)`;
    },
    [radius]
  );
  const placeBall = (x: number, y: number, vx: number, vy: number) => {
    if (!config.throwBall) return;
    showBall({
      x: Math.max(radius, Math.min(Math.max(radius, width - radius), x)),
      y: Math.max(
        radius,
        Math.min(Math.max(radius, height - ground - radius), height - ground - y)
      ),
      vx,
      vy,
      age: 0
    });
  };
  const local = (event: PointerEvent) => {
    const rect = rootRef.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const greet = (id: string) => {
    if (!config.petOnClick) return;
    const frame = framesRef.current.get(id);
    const species = frame && byId.get(frame.species);
    if (frame && species) framesRef.current.set(id, cheer(frame, species));
  };
  const releasePet = (event: PointerEvent, cancelled = false) => {
    const drag = petDragRef.current;
    if (!drag || drag.pointer !== event.pointerId) return;
    const frame = framesRef.current.get(drag.id);
    const species = frame && byId.get(frame.species);
    if (frame && species)
      framesRef.current.set(drag.id, dropPet(frame, species, Date.now() + (cancelled ? 101 : 0)));
    suppressClickRef.current = drag.moved || cancelled ? drag.id : null;
    petDragRef.current = null;
  };

  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const frames = framesRef.current;
    frames.clear();
    petDragRef.current = null;
    ballDragRef.current = null;
    showBall(null);
    const nodes = config.pets.map((pet) => {
      const species = byId.get(pet.species)!;
      const size = crispSize(PET_SIZES[config.size] * scale, ratio);
      frames.set(pet.id, initialFrame(pet, species, width, size));
      return {
        pet,
        species,
        size,
        shadow: element.querySelector<HTMLElement>(`[data-shadow="${pet.id}"]`),
        node: element.querySelector<HTMLElement>(`[data-pet="${pet.id}"]`),
        time: 0,
        state: ''
      };
    });
    let previous = performance.now();
    let ballTime = 0;
    let request = 0;
    const animate = (now: number) => {
      const seconds = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (!document.hidden) {
        ballTime += seconds;
        while (ballTime >= 1 / 24) {
          ballTime -= 1 / 24;
          if (ballRef.current && !ballDragRef.current) {
            const ball = advanceBall(ballRef.current, width, height - ground, radius);
            showBall(ball.age > 24 * 20 ? null : ball);
          }
        }
        for (const entry of nodes) {
          if (!entry.node) continue;
          const before = frames.get(entry.pet.id)!;
          const next = step(
            before,
            entry.species,
            width,
            height - ground,
            entry.size,
            MOVEMENT_SPEEDS[config.speed],
            ballDragRef.current ? null : ballRef.current,
            'idle',
            seconds
          );
          progress?.record(before, next, entry.species, entry.size, seconds);
          const frame = next.frame;
          frames.set(entry.pet.id, frame);
          if (next.caught) showBall(null);
          entry.time = entry.state === frame.state ? entry.time + seconds : 0;
          entry.state = frame.state;
          const pose = bodyPose(
            entry.species.behavior.states[frame.state]?.bodyMotion ?? 'none',
            entry.time,
            entry.size * (entry.species.renderScale ?? 1),
            false
          );
          if (entry.shadow) {
            const shadow = petShadowGeometry(entry.species, entry.size, frame.y);
            entry.shadow.style.transform = `translateX(${frame.x}px)`;
            entry.shadow.style.width = `${shadow.width}px`;
            entry.shadow.style.left = `${shadow.left}px`;
            entry.shadow.style.opacity = String(shadow.opacity);
          }
          entry.node.style.transform = `translate(${frame.x}px, ${-frame.y}px)`;
          const image = entry.node.querySelector('img')!;
          const uri = sprite(frame, entry.species);
          if (image.getAttribute('src') !== uri) image.src = uri;
          const scale = entry.species.renderScale ?? 1;
          image.style.transform = `translateY(${pose.offsetY}px) scale(${facing(frame, entry.species) * scale}, ${pose.scaleY * scale})`;
        }
      }
      request = requestAnimationFrame(animate);
    };
    request = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(request);
  }, [config, progress, width, height, ground, scale, ratio, radius, rootRef, showBall]);

  return {
    refs: { ball: ballNodeRef },
    functions: {
      ballHandlers: {
        onClick: (event: MouseEvent) => {
          if (event.detail === 0) placeBall(width / 2, height / 3, 4, 5);
        },
        onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
          if (!config.throwBall || event.button !== 0 || ballDragRef.current || petDragRef.current)
            return;
          event.currentTarget.setPointerCapture(event.pointerId);
          const { x, y } = local(event);
          ballDragRef.current = {
            pointer: event.pointerId,
            x,
            y,
            vx: 0,
            vy: 0,
            time: event.timeStamp
          };
          placeBall(x, y, 0, 0);
        },
        onPointerMove: (event: PointerEvent) => {
          const drag = ballDragRef.current;
          if (!drag || drag.pointer !== event.pointerId) return;
          const { x, y } = local(event);
          const elapsed = Math.max(8, event.timeStamp - drag.time);
          drag.vx = Math.max(-20, Math.min(20, ((x - drag.x) * (1000 / 24)) / elapsed));
          drag.vy = Math.max(-20, Math.min(20, ((drag.y - y) * (1000 / 24)) / elapsed));
          drag.x = x;
          drag.y = y;
          drag.time = event.timeStamp;
          placeBall(x, y, 0, 0);
        },
        onPointerUp: (event: PointerEvent) => {
          const drag = ballDragRef.current;
          if (!drag || drag.pointer !== event.pointerId) return;
          ballDragRef.current = null;
          const recent = event.timeStamp - drag.time <= 100;
          const moving = recent && Math.abs(drag.vx) + Math.abs(drag.vy) >= 1;
          placeBall(
            drag.x,
            drag.y,
            moving ? drag.vx : drag.x < width / 2 ? 4 : -4,
            moving ? drag.vy : 5
          );
        },
        onPointerCancel: (event: PointerEvent) => {
          if (ballDragRef.current?.pointer !== event.pointerId) return;
          ballDragRef.current = null;
          showBall(null);
        },
        onLostPointerCapture: (event: PointerEvent) => {
          if (ballDragRef.current?.pointer !== event.pointerId) return;
          ballDragRef.current = null;
          showBall(null);
        }
      },
      petHandlers: (id: string) => ({
        onClick: (event: MouseEvent) => {
          if (event.detail !== 0 && suppressClickRef.current === id) {
            suppressClickRef.current = null;
            return;
          }
          greet(id);
        },
        onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
          if (!config.throwPets || event.button !== 0 || petDragRef.current || ballDragRef.current)
            return;
          suppressClickRef.current = null;
          const frame = framesRef.current.get(id);
          const species = frame && byId.get(frame.species);
          if (!frame || !species || !canPickUp(species)) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          const point = local(event);
          petDragRef.current = {
            id,
            pointer: event.pointerId,
            x: point.x - frame.x,
            y: point.y + frame.y,
            startX: point.x,
            startY: point.y,
            moved: false
          };
        },
        onPointerMove: (event: PointerEvent) => {
          const drag = petDragRef.current;
          if (!drag || drag.id !== id || drag.pointer !== event.pointerId) return;
          const point = local(event);
          drag.moved ||= Math.hypot(point.x - drag.startX, point.y - drag.startY) > 3;
          if (!drag.moved) return;
          const frame = framesRef.current.get(id);
          if (!frame) return;
          framesRef.current.set(
            id,
            moveHeldPet(
              frame.state === 'held' ? frame : pickUp(frame, byId.get(frame.species)!),
              point.x - drag.x,
              drag.y - point.y,
              width,
              height - ground,
              size
            )
          );
        },
        onPointerUp: (event: PointerEvent) => releasePet(event),
        onPointerCancel: (event: PointerEvent) => releasePet(event, true),
        onLostPointerCapture: (event: PointerEvent) => releasePet(event, true)
      })
    }
  };
};
