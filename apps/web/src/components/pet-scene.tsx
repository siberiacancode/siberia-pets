'use client';

import type { PetProgress, SceneLayers } from '@siberia-pets/core';

import {
  BALL_RADII,
  ballGeometry,
  canPickUp,
  crispSize,
  footOffset,
  PET_SIZES,
  petShadowGeometry,
  SCENE_HEIGHTS,
  sceneLayout,
  sceneShadowColor
} from '@siberia-pets/core';
import { useEffect, useRef, useState } from 'react';

import type { WidgetConfig } from '../lib/config';

import { usePetScene } from '../hooks/use-pet-scene';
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

export const PetScene = ({
  config,
  progress
}: {
  config: WidgetConfig;
  progress?: PetProgress;
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 960, height: 240, ratio: 1 });
  const { width, height, ratio } = viewport;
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

  const radius = Math.max(2, Math.round(BALL_RADII[config.size] * scale));
  const scene = usePetScene({
    config,
    progress,
    rootRef,
    width,
    height,
    ground,
    scale,
    ratio,
    radius
  });

  return (
    <div ref={rootRef} aria-label='Сцена с питомцами' className='pet-scene' style={{ height: 240 }}>
      {layers && <Scenery height={height} layers={layers} width={width} />}
      {config.throwBall && (
        <button
          {...scene.functions.ballHandlers}
          aria-label='Бросить мяч'
          className='scene-throw'
          type='button'
        />
      )}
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
          <button
            key={pet.id}
            {...scene.functions.petHandlers(pet.id)}
            aria-label={config.petOnClick ? `Погладить ${species.name}` : species.name}
            className='scene-pet'
            data-draggable={config.throwPets && canPickUp(species)}
            data-pet={pet.id}
            disabled={!config.petOnClick && !config.throwPets}
            style={{ bottom: ground - sink, width: size, height: size }}
            type='button'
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
          </button>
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
      <div
        ref={scene.refs.ball}
        aria-hidden='true'
        className='scene-ball'
        style={{ bottom: ground, width: radius * 2, height: radius * 2, display: 'none' }}
      >
        {ballGeometry(radius * 2).map((pixel) => (
          <span key={`${pixel.left}:${pixel.top}`} style={{ position: 'absolute', ...pixel }} />
        ))}
      </div>
    </div>
  );
};
