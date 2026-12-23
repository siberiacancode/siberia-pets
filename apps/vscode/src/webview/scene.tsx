import type { Ball, Frame, PetProgress, Species } from '@siberia-pets/core';

import {
  advanceBall,
  BALL_RADII,
  ballGeometry,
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
  REDUCED_SPEED,
  SCENE_HEIGHTS,
  sceneLayout,
  sceneShadowColor,
  snapPixel,
  sprite,
  spriteBox,
  spritePosition,
  step
} from '@siberia-pets/core';
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';

import type { Pet, Settings } from '../protocol';
import type { Assets } from './main';

import { startSceneTimer } from './scene-timer';

type Geometry = ReturnType<typeof sceneLayout>;
const MAX_SCALE = 2;

/** One image across the scene; with `clipTop`, only the part below that row (a panorama's own floor). */
const Layer = memo(
  ({
    src,
    geometry,
    mirror,
    clipTop = 0
  }: {
    src: string;
    geometry: Geometry;
    mirror: boolean;
    clipTop?: number;
  }) => (
    <div className='layer' style={{ top: clipTop }}>
      {geometry.drawTiles.map((tile) => (
        <img
          key={tile.left}
          style={{
            left: tile.left,
            top: -clipTop,
            width: tile.width,
            height: geometry.tileHeight,
            transform: mirror && tile.odd ? 'scaleX(-1)' : undefined
          }}
          alt=''
          className='pixelated'
          draggable={false}
          src={src}
        />
      ))}
    </div>
  )
);

interface Props {
  assets: Assets;
  available: number;
  mode: 'dark' | 'light';
  pets: Pet[];
  progress: PetProgress;
  reduced: boolean;
  settings: Settings;
  throws: number;
  onPat: (id: string) => void;
}

interface Nodes {
  bodyState: string;
  bodyTime: number;
  img: HTMLImageElement | null;
  root: HTMLDivElement | null;
  shadow: HTMLDivElement | null;
  uri: string;
}

export const Scene = ({
  settings,
  assets,
  available,
  throws,
  pets,
  progress,
  mode,
  onPat,
  reduced
}: Props) => {
  const { byId, scenes } = assets;
  const boxRef = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(() => window.devicePixelRatio || 1);
  useLayoutEffect(() => {
    const screen = window.matchMedia(`(resolution: ${ratio}dppx)`);
    const update = () => setRatio(window.devicePixelRatio || 1);
    screen.addEventListener('change', update);
    return () => screen.removeEventListener('change', update);
  }, [ratio]);
  const [width, setWidth] = useState(240);
  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth > 0) setWidth(el.clientWidth);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // The scene fills the whole section, whatever its size. Pets and the ballRef grow with its height, up to
  // twice their normal size, so a tall section doesn't make them huge.
  const height = Math.max(available, 40);
  const scale = Math.min(height / SCENE_HEIGHTS.normal, MAX_SCALE);
  const size = crispSize(PET_SIZES[settings.petSize] * scale, ratio);
  const radius = Math.max(2, Math.round(BALL_RADII[settings.petSize] * scale));
  const scene = scenes.find((s) => s.id === settings.scene) ?? scenes[0];
  const layers = scene[mode];
  const background =
    (!reduced ? layers?.animatedBackground : undefined) ?? layers?.background ?? '';
  const geometry = layers ? sceneLayout(layers, width, height) : null;
  const floorGeometry = layers?.floor ? sceneLayout(layers.floor, width, height) : null;
  const landmarkGeometry = layers?.landmark
    ? sceneLayout({ ...layers.landmark, groundY: layers.landmark.height }, width, height, false)
    : null;
  const ground = floorGeometry?.ground ?? geometry?.ground ?? 0;
  // A floor strip is drawn over the pets' feet. Scenes without one cut their own floor from the
  // panorama, and pets sink a little into it.
  const ownFloor = Boolean(layers && !layers.floor);
  const sink = ownFloor ? Math.max(2, Math.round(3 * scale)) : 0;

  const petDragRef = useRef<{
    id: string;
    pointer: number;
    x: number;
    y: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef<string | null>(null);
  const framesRef = useRef(new Map<string, Frame>());
  const nodesRef = useRef(new Map<string, Nodes>());
  const ballRef = useRef<Ball | null>(null);
  const ballNodeRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    x: number;
    y: number;
    lastX: number;
    lastY: number;
    vx: number;
    vy: number;
  } | null>(null);

  // Values the timers read without restarting.
  const liveRef = useRef({
    width,
    height,
    ground,
    size,
    radius,
    ratio,
    settings,
    reduced
  });
  liveRef.current = { width, height, ground, size, radius, ratio, settings, reduced };

  const visible = pets.filter((p) => byId.has(p.species));
  for (const p of visible) {
    if (!framesRef.current.has(p.id))
      framesRef.current.set(p.id, initialFrame(p, byId.get(p.species)!, width, size));
  }
  for (const id of framesRef.current.keys())
    if (!visible.some((p) => p.id === id)) {
      framesRef.current.delete(id);
      nodesRef.current.delete(id);
      if (petDragRef.current?.id === id) petDragRef.current = null;
    }

  const showBall = (b: Ball | null) => {
    ballRef.current = b;
    const el = ballNodeRef.current;
    if (!el) return;
    el.style.display = b ? 'block' : 'none';
    if (b)
      el.style.transform = `translate(${b.x - liveRef.current.radius}px, ${-b.y + liveRef.current.radius}px)`;
  };
  const placeBall = (x: number, y: number, vx: number, vy: number) => {
    const { width: w, height: h, ground: g, radius: r, settings: s } = liveRef.current;
    if (!s.throwBall) return;
    showBall({
      x: Math.max(r, Math.min(w - r, x)),
      y: Math.max(r, Math.min(h - g - r, h - g - y)),
      vx,
      vy,
      age: 0
    });
  };
  const throwBall = (x: number, y: number) =>
    placeBall(x, y, x < liveRef.current.width / 2 ? 4 : -4, 5);

  useEffect(() => {
    if (!settings.throwBall) showBall(null);
  }, [settings.throwBall]);

  const throwCommandRef = useRef(throwBall);
  throwCommandRef.current = throwBall;

  // The Throw ball command.
  useEffect(() => {
    if (throws > 0) throwCommandRef.current(liveRef.current.width / 2, liveRef.current.height / 3);
  }, [throws]);

  // Ball physics at 24 fps.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.hidden || !ballRef.current || dragRef.current) return;
      const { width: w, height: h, ground: g, radius: r } = liveRef.current;
      const b = advanceBall(ballRef.current, w, h - g, r);
      showBall(b.age > 24 * 20 ? null : b);
    }, 1000 / 24);
    return () => clearInterval(timer);
  }, []);

  const paint = (n: Nodes, f: Frame, species: Species, seconds = 0) => {
    n.bodyTime = n.bodyState === f.state ? n.bodyTime + Math.min(0.1, Math.max(0, seconds)) : 0;
    n.bodyState = f.state;
    const live = liveRef.current;
    const position = spritePosition(f, species, live.size, live.ratio, n.bodyTime, live.reduced);
    if (n.root) n.root.style.transform = `translate(${position.x}px, ${position.y}px)`;
    if (n.shadow) {
      const shadow = petShadowGeometry(species, liveRef.current.size, f.y);
      n.shadow.style.transform = `translateX(${position.x}px)`;
      n.shadow.style.width = `${shadow.width}px`;
      n.shadow.style.left = `${shadow.left}px`;
      n.shadow.style.opacity = String(shadow.opacity);
    }
    const uri = sprite(f, species);
    if (n.img) {
      if (uri !== n.uri) {
        n.uri = uri;
        n.img.src = uri;
      }
      n.img.style.transform = `scaleX(${facing(f, species)})`;
    }
  };

  // Pets step using elapsed time; positions and sprites are written to the DOM directly.
  useEffect(() => {
    const resume = () => {
      // Pointer-up may be lost when switching windows while dragging.
      petDragRef.current = null;
      dragRef.current = null;
      suppressClickRef.current = null;
      for (const [id, frame] of framesRef.current) {
        const species = byId.get(frame.species);
        if (!species) continue;
        const next = dropPet(frame, species);
        framesRef.current.set(id, next);
        const node = nodesRef.current.get(id);
        if (node) {
          // Restart the displayed GIF as well as the behavior clock.
          node.img?.removeAttribute('src');
          node.uri = '';
          paint(node, next, species);
        }
      }
    };
    return startSceneTimer((seconds) => {
      const {
        width: w,
        height: h,
        ground: g,
        size: sz,
        settings: s,
        reduced: calm
      } = liveRef.current;
      const speed = calm ? REDUCED_SPEED : MOVEMENT_SPEEDS[s.movementSpeed];
      for (const [id, f] of framesRef.current) {
        const species = byId.get(f.species);
        if (!species) continue;
        const next = step(
          f,
          species,
          w,
          h - g,
          sz,
          speed,
          dragRef.current ? null : ballRef.current,
          'idle',
          seconds
        );
        progress.record(f, next, species, sz, seconds);
        framesRef.current.set(id, next.frame);
        const n = nodesRef.current.get(id);
        if (n) paint(n, next.frame, species, seconds);
        if (next.caught) showBall(null);
      }
    }, resume);
  }, [byId, progress]);

  const bind = (id: string, part: 'img' | 'root' | 'shadow') => (el: HTMLElement | null) => {
    const n = nodesRef.current.get(id) ?? {
      root: null,
      img: null,
      shadow: null,
      uri: '',
      bodyState: '',
      bodyTime: 0
    };
    (n as unknown as Record<string, HTMLElement | null>)[part] = el;
    nodesRef.current.set(id, n);
    const f = framesRef.current.get(id);
    const species = f && byId.get(f.species);
    if (el && f && species) paint(n, f, species);
  };

  const local = (e: React.PointerEvent) => {
    const rect = boxRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const greet = (id: string) => {
    if (!settings.petOnClick) return;
    const frame = framesRef.current.get(id);
    const species = frame && byId.get(frame.species);
    if (!frame || !species || frame.y > 0 || frame.state === 'held') return;
    onPat(id);
    const next = cheer(frame, species);
    framesRef.current.set(id, next);
    const node = nodesRef.current.get(id);
    if (node) paint(node, next, species);
  };
  const releasePet = (event: React.PointerEvent) => {
    const d = petDragRef.current;
    if (!d || d.pointer !== event.pointerId) return;
    const frame = framesRef.current.get(d.id);
    const species = frame && byId.get(frame.species);
    if (frame && species) framesRef.current.set(d.id, dropPet(frame, species));
    suppressClickRef.current = d.moved ? d.id : null;
    petDragRef.current = null;
  };
  const shadowColor = sceneShadowColor(settings.scene, mode);

  return (
    <div ref={boxRef} className='scene' style={{ height }}>
      {layers && geometry && <Layer geometry={geometry} mirror={layers.mirror} src={background} />}
      {layers?.midground && (
        <Layer
          geometry={sceneLayout(
            { ...layers.midground, groundY: layers.midground.height },
            width,
            height
          )}
          mirror={false}
          src={layers.midground.uri}
        />
      )}
      {layers?.landmark && landmarkGeometry && (
        <Layer geometry={landmarkGeometry} mirror={false} src={layers.landmark.uri} />
      )}
      {layers?.floor?.behindPets && floorGeometry && (
        <Layer
          geometry={floorGeometry}
          mirror={layers.floor.mirror ?? true}
          src={layers.floor.uri}
        />
      )}
      {settings.throwBall && (
        <div
          aria-label='Throw ball'
          className='throw'
          role='button'
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              throwBall(width / 2, height / 3);
            }
          }}
          onPointerCancel={() => {
            dragRef.current = null;
            showBall(null);
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const { x, y } = local(e);
            dragRef.current = { x, y, lastX: x, lastY: y, vx: 0, vy: 0 };
            placeBall(x, y, 0, 0);
          }}
          onPointerMove={(e) => {
            const d = dragRef.current;
            if (!d) return;
            const { x, y } = local(e);
            d.vx = x - d.lastX;
            d.vy = d.lastY - y;
            d.lastX = x;
            d.lastY = y;
            placeBall(x, y, 0, 0);
          }}
          onPointerUp={() => {
            const d = dragRef.current;
            if (!d) return;
            dragRef.current = null;
            if (Math.abs(d.vx) + Math.abs(d.vy) < 1) throwBall(d.lastX, d.lastY);
            else
              placeBall(
                d.lastX,
                d.lastY,
                Math.max(-20, Math.min(20, d.vx)),
                Math.max(-20, Math.min(20, d.vy))
              );
          }}
        />
      )}
      {/* Ground shadows and pets share the foreground occlusion. */}
      {visible.map((p) => {
        const shadow = petShadowGeometry(byId.get(p.species)!, size);
        return (
          <div
            key={p.id}
            ref={bind(p.id, 'shadow')}
            style={{
              left: shadow.left,
              bottom: ground - shadow.pixel * 2,
              width: shadow.width,
              height: shadow.height,
              opacity: shadow.opacity
            }}
            aria-hidden='true'
            className='shadow'
          >
            {[0, 1, 2].map((row) => (
              <span
                key={row}
                style={{
                  backgroundColor: shadowColor,
                  top: row * shadow.pixel,
                  height: shadow.pixel,
                  left: row === 1 ? 0 : shadow.inset,
                  right: row === 1 ? 0 : shadow.inset
                }}
              />
            ))}
          </div>
        );
      })}
      {visible.map((p) => (
        <div
          key={p.id}
          ref={bind(p.id, 'root')}
          style={{
            bottom: snapPixel(ground - sink, ratio),
            width: size,
            height: size,
            touchAction: 'none',
            userSelect: 'none',
            cursor:
              settings.throwPets && canPickUp(byId.get(p.species)!)
                ? 'grab'
                : settings.petOnClick
                  ? 'pointer'
                  : 'default'
          }}
          aria-label={`Greet ${byId.get(p.species)!.name}`}
          className='pet'
          role='button'
          tabIndex={0}
          onClick={() => {
            if (suppressClickRef.current === p.id) {
              suppressClickRef.current = null;
              return;
            }
            greet(p.id);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              greet(p.id);
            }
          }}
          onLostPointerCapture={releasePet}
          onPointerCancel={releasePet}
          onPointerDown={(e) => {
            if (e.button !== 0 || petDragRef.current) return;
            const f = framesRef.current.get(p.id)!;
            const species = byId.get(p.species)!;
            if (!settings.throwPets || !canPickUp(species)) return;
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            const point = local(e);
            petDragRef.current = {
              id: p.id,
              pointer: e.pointerId,
              x: point.x - f.x,
              y: point.y + f.y,
              startX: point.x,
              startY: point.y,
              moved: false
            };
            suppressClickRef.current = null;
          }}
          onPointerMove={(e) => {
            const d = petDragRef.current;
            if (!d || d.id !== p.id || d.pointer !== e.pointerId) return;
            const point = local(e);
            d.moved ||= Math.hypot(point.x - d.startX, point.y - d.startY) > 3;
            if (!d.moved) return;
            const f = framesRef.current.get(p.id);
            if (f)
              framesRef.current.set(
                p.id,
                moveHeldPet(
                  f.state === 'held' ? f : pickUp(f, byId.get(f.species)!),
                  point.x - d.x,
                  d.y - point.y,
                  width,
                  height - ground,
                  size
                )
              );
          }}
          onPointerUp={releasePet}
        >
          <img
            ref={bind(p.id, 'img')}
            style={{
              position: 'absolute',
              ...spriteBox(byId.get(p.species)!, size, ratio)
            }}
            alt={byId.get(p.species)!.name}
            className='pixelated'
            draggable={false}
          />
        </div>
      ))}
      {layers?.floor && !layers.floor.behindPets && floorGeometry && (
        <Layer
          geometry={floorGeometry}
          mirror={layers.floor.mirror ?? true}
          src={layers.floor.uri}
        />
      )}
      {ownFloor && layers && geometry && (
        <Layer
          clipTop={Math.round(height - ground)}
          geometry={geometry}
          mirror={layers.mirror}
          src={background}
        />
      )}
      <div
        ref={ballNodeRef}
        style={{
          bottom: ground,
          width: radius * 2,
          height: radius * 2,
          display: 'none'
        }}
        aria-hidden='true'
        className='ball'
      >
        {ballGeometry(radius * 2).map((pixel) => (
          <span key={`${pixel.left}:${pixel.top}`} style={{ position: 'absolute', ...pixel }} />
        ))}
      </div>
    </div>
  );
};
