'use client';

import type { Frame, SceneLayers } from '@siberia-pets/core';

import {
  bodyPose,
  crispSize,
  facing,
  footOffset,
  initialFrame,
  MOVEMENT_SPEEDS,
  PET_SIZES,
  petShadowGeometry,
  SCENE_HEIGHTS,
  sceneLayout,
  sceneShadowColor,
  sprite,
  step
} from '@siberia-pets/core';
import { useEffect, useRef, useState } from 'react';

import type { WidgetConfig } from '../lib/config';

import { byId, scenes } from '../lib/assets';

const Layer = ({
  image,
  width,
  height,
  repeat = true,
  clipTop = 0
}: {
  image: { uri: string; width: number; height: number; mirror?: boolean };
  width: number;
  height: number;
  repeat?: boolean;
  clipTop?: number;
}) => {
  const geometry = sceneLayout({ ...image, groundY: image.height }, width, height, repeat);
  return (
    <div
      className='scene-layer'
      style={{ clipPath: clipTop ? `inset(${clipTop}px 0 0)` : undefined }}
    >
      {geometry.drawTiles.map((tile) => (
        <img
          key={tile.left}
          style={{
            left: tile.left,
            width: tile.width,
            height,
            transform: image.mirror && tile.odd ? 'scaleX(-1)' : undefined
          }}
          alt=''
          draggable={false}
          src={image.uri}
        />
      ))}
    </div>
  );
};

const Scenery = ({
  layers,
  width,
  height
}: {
  layers: SceneLayers;
  width: number;
  height: number;
}) => (
  <>
    <Layer
      height={height}
      image={{ ...layers, uri: layers.animatedBackground ?? layers.background }}
      width={width}
    />
    {layers.midground && <Layer height={height} image={layers.midground} width={width} />}
    {layers.floor?.behindPets && <Layer height={height} image={layers.floor} width={width} />}
    {layers.landmark && (
      <Layer height={height} image={layers.landmark} repeat={false} width={width} />
    )}
  </>
);

export const PetScene = ({ config }: { config: WidgetConfig }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [{ width, height, ratio }, setViewport] = useState({ width: 960, height: 240, ratio: 1 });
  // Match VS Code: scale pets with the scene, capped at twice their normal size.
  const scale = Math.min(height / SCENE_HEIGHTS.normal, 2);
  const layers = scenes.find((scene) => scene.id === config.scene)?.[config.theme];
  const ground = layers ? sceneLayout(layers.floor ?? layers, width, height).ground : 0;
  const ownFloor = Boolean(layers && !layers.floor);
  const sink = ownFloor ? Math.max(2, Math.round(3 * scale)) : 0;
  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const measure = () =>
      setViewport((current) => {
        const width = element.clientWidth;
        const height = element.clientHeight;
        const ratio = window.devicePixelRatio || 1;
        return current.width === width && current.height === height && current.ratio === ratio
          ? current
          : { width, height, ratio };
      });
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const frames = new Map<string, Frame>();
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
    let request = 0;
    const animate = (now: number) => {
      const seconds = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (!document.hidden)
        for (const entry of nodes) {
          if (!entry.node) continue;
          const { frame } = step(
            frames.get(entry.pet.id)!,
            entry.species,
            width,
            height - ground,
            entry.size,
            MOVEMENT_SPEEDS[config.speed],
            null,
            'idle',
            seconds
          );
          frames.set(entry.pet.id, frame);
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
      request = requestAnimationFrame(animate);
    };
    request = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(request);
  }, [config, width, height, ground, scale, ratio]);

  return (
    <div ref={rootRef} aria-label='Сцена с питомцами' className='pet-scene' style={{ height: 240 }}>
      {layers && <Scenery height={height} layers={layers} width={width} />}
      {config.pets.map((pet) => {
        const species = byId.get(pet.species)!;
        const size = crispSize(PET_SIZES[config.size] * scale, ratio);
        const shadow = petShadowGeometry(species, size);
        return (
          <div
            key={pet.id}
            style={{
              left: shadow.left,
              bottom: ground - shadow.pixel * 2,
              width: shadow.width,
              height: shadow.height,
              opacity: shadow.opacity
            }}
            aria-hidden='true'
            className='scene-shadow'
            data-shadow={pet.id}
          >
            {[0, 1, 2].map((row) => (
              <span
                key={row}
                style={{
                  position: 'absolute',
                  top: row * shadow.pixel,
                  height: shadow.pixel,
                  left: row === 1 ? 0 : shadow.inset,
                  right: row === 1 ? 0 : shadow.inset,
                  backgroundColor: sceneShadowColor(config.scene, config.theme)
                }}
              />
            ))}
          </div>
        );
      })}
      {config.pets.map((pet) => {
        const species = byId.get(pet.species)!;
        const size = crispSize(PET_SIZES[config.size] * scale, ratio);
        return (
          <div
            key={pet.id}
            className='scene-pet'
            data-pet={pet.id}
            style={{ bottom: ground - sink, width: size, height: size }}
          >
            <img
              style={{
                width: size,
                height: size,
                top: footOffset(species, size),
                transformOrigin: `50% ${species.geometry ? (species.geometry.footY / species.geometry.height) * 100 : 100}%`
              }}
              alt={species.name}
              draggable={false}
              src={species.idle}
            />
          </div>
        );
      })}
      {layers?.floor && !layers.floor.behindPets && (
        <Layer
          height={height}
          image={{ ...layers.floor, mirror: layers.floor.mirror ?? true }}
          width={width}
        />
      )}
      {ownFloor && layers && (
        <Layer
          clipTop={Math.round(height - ground)}
          height={height}
          image={{ ...layers, uri: layers.animatedBackground ?? layers.background }}
          width={width}
        />
      )}
    </div>
  );
};
