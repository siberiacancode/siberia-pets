import type { PluginSidebarItemProps } from '@getpaseo/plugin/client';
import type { Ball, Frame, Species } from '@siberia-pets/core';
import type { GestureResponderEvent } from 'react-native';

import { useSettings } from '@getpaseo/plugin/client';
import { Icon, SidebarRow } from '@getpaseo/plugin/client/ui';
import {
  advanceBall,
  BALL_RADII,
  ballGeometry,
  bodyPose,
  canPickUp,
  cheer,
  crispSize as crispPixels,
  dropPet,
  facing,
  footOffset,
  initialFrame,
  moveHeldPet,
  MOVEMENT_SPEEDS,
  PET_SIZES,
  petShadowGeometry,
  pickUp,
  reactToActivity,
  REDUCED_SPEED,
  SCENE_HEIGHTS,
  sceneHeight,
  sceneLayout,
  sceneShadowColor,
  sprite,
  step
} from '@siberia-pets/core';
import { useInterval } from '@siberiacancode/reactuse';
import { memo, useEffect, useRef, useState } from 'react';
import { Animated, PixelRatio, Pressable, Text, View } from 'react-native';

import { petProgressSettings } from '../shared/pet-progress';
import { petsStore } from '../stores/pets.store';
import { settingsStore } from '../stores/settings.store';
import { themeStore } from '../stores/theme.store';
import { useAgentActivity } from './agent-activity';
import { backgrounds, useSceneMode } from './backgrounds';
import { byId, catalog } from './catalog';
import { CatalogPopover, newPet } from './catalog-popover';
import { liveProgress } from './live-progress';
import { ProgressSession } from './progress-session';
import { useReducedMotion } from './reduced-motion';
import { RemovePopover } from './remove-popover';
import { SceneLayer } from './scene-layer';
import { IconButton } from './ui';
import { useSurface } from './use-surface';

interface Visual {
  bodyScale: Animated.Value;
  bodyState: string;
  bodyTime: number;
  bodyY: Animated.Value;
  flip: Animated.Value;
  shadowOpacity: Animated.Value;
  shadowWidth: Animated.Value;
  shadowX: Animated.Value;
  uri: string;
  x: Animated.Value;
  y: Animated.Value;
  notify?: (uri: string) => void;
}
const PIXELATED = { imageRendering: 'pixelated' } as unknown as object;
const PICKUP_GESTURE = { touchAction: 'none', userSelect: 'none' } as unknown as object;

const Creature = memo(
  ({
    visual,
    size,
    ground,
    onGreet,
    name,
    anchor,
    renderScale,
    pickup
  }: {
    pickup?: {
      start: (event: GestureResponderEvent) => void;
      move: (event: GestureResponderEvent) => void;
      end: () => void;
    };
    name: string;
    anchor: number;
    renderScale: number;
    onGreet: () => void;
    visual: Visual;
    size: number;
    ground: number;
  }) => {
    const [uri, setUri] = useState(visual.uri);
    useEffect(() => {
      visual.notify = setUri;
      // Synchronize when the external animation object is replaced.
      // eslint-disable-next-line react/set-state-in-effect
      setUri(visual.uri);
      return () => {
        visual.notify = undefined;
      };
    }, [visual]);
    return (
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          bottom: ground,
          width: size,
          height: size,
          transform: [{ translateX: visual.x }, { translateY: visual.y }],
          ...(pickup ? PICKUP_GESTURE : {})
        }}
        onResponderGrant={pickup?.start}
        onResponderMove={pickup?.move}
        onResponderRelease={pickup?.end}
        onResponderTerminate={pickup?.end}
        onResponderTerminationRequest={pickup ? () => false : undefined}
        onStartShouldSetResponder={pickup ? () => true : undefined}
      >
        <Pressable
          accessibilityLabel={`Greet ${name}`}
          accessibilityRole='button'
          pointerEvents={pickup ? 'none' : 'auto'}
          onPress={onGreet}
        >
          <Animated.Image
            style={[
              {
                width: size,
                height: size,
                transformOrigin: `50% ${anchor * 100}%`,
                transform: [
                  { translateY: visual.bodyY },
                  { scale: renderScale },
                  { scaleX: visual.flip },
                  { scaleY: visual.bodyScale }
                ]
              },
              PIXELATED
            ]}
            resizeMode='contain'
            source={{ uri }}
          />
        </Pressable>
      </Animated.View>
    );
  }
);
/** Sprites are 32 px pixel art: scale them without smoothing, like VS Code Pokémon does. */
/** Rounds a sprite size to whole screen pixels so pixel edges stay crisp (see crispSize in core). */
const crispSize = (wanted: number, ratio = PixelRatio.get()) => crispPixels(wanted, ratio);
/** Pixel steps keep the contact shadow crisp; it stays on the ground during a jump. */
const Shadow = memo(
  ({
    visual,
    size,
    ground,
    species,
    color
  }: {
    visual: Visual;
    size: number;
    ground: number;
    species: Species;
    color: string;
  }) => {
    const shadow = petShadowGeometry(species, size);
    return (
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          bottom: ground - shadow.pixel * 2,
          width: visual.shadowWidth,
          height: shadow.height,
          opacity: visual.shadowOpacity,
          transform: [{ translateX: visual.shadowX }]
        }}
        pointerEvents='none'
      >
        {[0, 1, 2].map((row) => (
          <View
            key={row}
            style={{
              height: shadow.pixel,
              marginHorizontal: row === 1 ? 0 : shadow.inset,
              backgroundColor: color
            }}
          />
        ))}
      </Animated.View>
    );
  }
);

export const Pets = (
  props: PluginSidebarItemProps & { openSettings: () => void; placement: 'footer' | 'header' }
) => {
  const footer = props.placement === 'footer';
  const { doc, update, ready } = useSurface(props.theme);
  const savedProgress = useSettings(petProgressSettings);
  const [progress] = useState(() => new ProgressSession());
  const pets = doc.status === 'ready' ? doc.values.pets : undefined;
  useEffect(() => {
    progress.update(pets, savedProgress);
  }, [pets, savedProgress, progress]);
  useEffect(() => {
    const host = props.host.id;
    liveProgress.set(host, progress);
    const timer = setInterval(() => void progress.flush(), 12_000);
    return () => {
      if (liveProgress.get(host) === progress) liveProgress.delete(host);
      clearInterval(timer);
      void progress.flush();
    };
  }, [progress, props.host.id]);
  const settings = settingsStore.use();
  const roster = petsStore.use((s) => s.pets);
  const theme = themeStore.use((s) => s.theme) ?? props.theme;
  const petDragRef = useRef<{
    id: string;
    pageX: number;
    pageY: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const framesRef = useRef(new Map<string, Frame>());
  const visualsRef = useRef(new Map<string, Visual>());
  const [visible, setVisible] = useState<string[]>([]);
  const ballRef = useRef<Ball | null>(null);
  const dragRef = useRef<{
    pageX: number;
    pageY: number;
    x: number;
    y: number;
    lastX: number;
    lastY: number;
    vx: number;
    vy: number;
  } | null>(null);
  const ballX = useRef(new Animated.Value(0)).current;
  const ballY = useRef(new Animated.Value(0)).current;
  const [ballVisible, setBallVisible] = useState(false);
  const activity = useAgentActivity(settings.reactToAgentActivity);
  const priorActivityRef = useRef(activity);
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(160);
  const height = sceneHeight(SCENE_HEIGHTS[settings.sceneHeight], width);
  const scale = height / SCENE_HEIGHTS.normal;
  const size = crispSize(PET_SIZES[settings.petSize] * scale);
  const actualMode = useSceneMode(theme.colors.surface0);
  const mode = settings.sceneTheme === 'auto' ? actualMode : settings.sceneTheme;
  const scene = backgrounds.find((b) => b.id === settings.scene) ?? backgrounds[0];
  const layers = scene[mode];
  const background =
    (!reduced ? layers?.animatedBackground : undefined) ?? layers?.background ?? '';
  const geometry = layers ? sceneLayout(layers, width, height) : null;
  const floorGeometry = layers?.floor ? sceneLayout(layers.floor, width, height) : null;
  const landmarkGeometry = layers?.landmark
    ? sceneLayout({ ...layers.landmark, groundY: layers.landmark.height }, width, height, false)
    : null;
  const ground = floorGeometry?.ground ?? geometry?.ground ?? 0;
  // A floor strip is drawn over the pets' feet. Scenes without one cut their own floor from the panorama,
  // and pets sink a little into it.
  const ownFloor = Boolean(layers && !layers.floor);
  const sink = ownFloor ? Math.max(2, Math.round(3 * scale)) : 0;
  const radius = Math.max(2, Math.round(BALL_RADII[settings.petSize] * scale));
  useEffect(() => {
    const ids = roster
      .filter((p) => byId.has(p.species))
      .map((p) => {
        if (!framesRef.current.has(p.id)) {
          const f = initialFrame(p, byId.get(p.species)!, width, size);
          framesRef.current.set(p.id, f);
          const shadow = petShadowGeometry(byId.get(p.species)!, size, f.y);
          visualsRef.current.set(p.id, {
            bodyY: new Animated.Value(0),
            bodyScale: new Animated.Value(1),
            bodyState: f.state,
            bodyTime: 0,
            shadowX: new Animated.Value(Math.round(f.x) + shadow.left),
            shadowWidth: new Animated.Value(shadow.width),
            shadowOpacity: new Animated.Value(shadow.opacity),
            x: new Animated.Value(f.x),
            y: new Animated.Value(-f.y),
            flip: new Animated.Value(facing(f, byId.get(p.species)!)),
            uri: sprite(f, byId.get(p.species)!)
          });
        }
        return p.id;
      });
    for (const id of framesRef.current.keys()) {
      if (!ids.includes(id)) {
        framesRef.current.delete(id);
        visualsRef.current.delete(id);
        if (petDragRef.current?.id === id) petDragRef.current = null;
      }
    }
    // The animation registry is reconciled before publishing its visible IDs.
    // eslint-disable-next-line react/set-state-in-effect
    setVisible(ids);
  }, [roster, width, size]);
  function hideBall() {
    dragRef.current = null;
    ballRef.current = null;
    // Visibility mirrors the imperative animation state.

    setBallVisible(false);
  }
  function placeBall(x: number, y: number, vx: number, vy: number) {
    if (!settings.throwBall) return;
    ballRef.current = {
      x: Math.max(radius, Math.min(width - radius, x)),
      y: Math.max(radius, Math.min(height - ground - radius, height - ground - y)),
      vx,
      vy,
      age: 0
    };
    ballX.setValue(ballRef.current.x - radius);
    ballY.setValue(-ballRef.current.y + radius);
    setBallVisible(true);
  }
  function throwBall(x: number, y: number) {
    placeBall(x, y, x < width / 2 ? 4 : -4, 5);
  }
  useEffect(() => {
    if (!settings.throwBall) hideBall();
  }, [settings.throwBall]);
  useInterval(() => {
    if (!ballRef.current || dragRef.current) return;
    const b = advanceBall(ballRef.current, width, height - ground, radius);
    if (b.age > 24 * 20) {
      hideBall();
      return;
    }
    ballRef.current = b;
    ballX.setValue(b.x - radius);
    ballY.setValue(-b.y + radius);
  }, 1000 / 24);
  const previousStepRef = useRef<number | null>(null);
  useInterval(() => {
    const now = performance.now();
    const seconds = previousStepRef.current == null ? 0.1 : (now - previousStepRef.current) / 1000;
    previousStepRef.current = now;
    const changed = priorActivityRef.current !== activity;
    priorActivityRef.current = activity;
    for (const [id, old] of framesRef.current) {
      const species = byId.get(old.species)!;
      const f = changed ? reactToActivity(old, species, activity, reduced) : old;
      const next = step(
        f,
        species,
        width,
        height - ground,
        size,
        reduced ? REDUCED_SPEED : MOVEMENT_SPEEDS[settings.movementSpeed],
        dragRef.current ? null : ballRef.current,
        reduced ? 'idle' : activity,
        seconds
      );
      if (pets) progress.record(f, next, species, size, seconds, scene.id);
      framesRef.current.set(id, next.frame);
      const v = visualsRef.current.get(id)!;
      v.bodyTime =
        v.bodyState === next.frame.state ? v.bodyTime + Math.min(0.1, Math.max(0, seconds)) : 0;
      v.bodyState = next.frame.state;
      const renderScale = species.renderScale ?? 1;
      const pose = bodyPose(
        species.behavior.states[next.frame.state]?.bodyMotion ?? 'none',
        v.bodyTime,
        size * renderScale,
        reduced
      );
      v.bodyY.setValue(pose.offsetY);
      v.bodyScale.setValue(pose.scaleY);
      const shadow = petShadowGeometry(species, size, next.frame.y);
      v.shadowX.setValue(Math.round(next.frame.x) + shadow.left);
      v.shadowWidth.setValue(shadow.width);
      v.shadowOpacity.setValue(shadow.opacity);
      v.x.setValue(next.frame.x);
      v.y.setValue(-next.frame.y);
      v.flip.setValue(facing(next.frame, species));
      const uri = sprite(next.frame, species);
      if (uri !== v.uri) {
        v.uri = uri;
        v.notify?.(uri);
      }
      if (next.caught) hideBall();
    }
  }, 1000 / 30);
  function random() {
    if (!ready || roster.length >= settings.maxPets) return;
    const pool = catalog.filter(
      (s) => settings.randomSpawnPool.includes(s.pack) && s.variant !== 'shiny'
    );
    if (pool.length === 0) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    const shiny =
      chosen.pack === 'pokemon' && Math.random() < settings.shinyProbability
        ? byId.get(chosen.id.replace(/:[^:]+$/, ':shiny'))
        : undefined;
    void update({ pets: [...roster, newPet((shiny ?? chosen).id)] });
  }
  const openCatalog = () => props.openPopover(CatalogPopover);
  const actions = [
    { name: 'Plus', label: 'Add pet', action: openCatalog },
    {
      name: 'Shuffle',
      label: 'Random pet',
      disabled:
        !ready || settings.randomSpawnPool.length === 0 || roster.length >= settings.maxPets,
      action: random
    },
    {
      name: 'Trash2',
      label: 'Remove pets',
      disabled: !ready || roster.length === 0,
      action: () => props.openPopover(RemovePopover)
    },
    {
      name: 'ChartColumn',
      label: 'Pet stats',
      action: () => props.openScreen({ screenId: 'statistics' })
    },
    { name: 'Settings', label: 'Settings', action: props.openSettings }
  ];
  return (
    <View
      style={{
        paddingHorizontal: footer ? 0 : 12,
        paddingTop: settings.showToolbar ? (footer ? 2 : 6) : footer ? 4 : 6,
        paddingBottom: footer ? 6 : 10,
        gap: 4
      }}
    >
      {/* Paseo anchors an item's popover to its kit SidebarRow; without one it falls back to the whole
     sidebar group. This invisible row, laid over the toolbar, makes the toolbar the anchor:
     the catalog opens beside it (header) or above it (footer). It takes no input. */}
      {settings.showToolbar && (
        <View
          accessibilityElementsHidden
          aria-hidden
          style={{
            position: 'absolute',
            top: footer ? 2 : 6,
            left: footer ? 0 : 12,
            right: footer ? 0 : 12,
            height: 28,
            opacity: 0,
            overflow: 'hidden'
          }}
          importantForAccessibility='no-hide-descendants'
          pointerEvents='none'
        >
          <SidebarRow id='pets-anchor' label=' ' onPress={openCatalog} />
        </View>
      )}
      {settings.showToolbar && (
        <View
          style={{
            minHeight: 28,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            zIndex: 10
          }}
        >
          <Text style={{ fontSize: 12, fontWeight: '400', color: theme.colors.foregroundMuted }}>
            Pets
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {actions.map((a, i) => (
              <IconButton
                key={a.name}
                colors={theme.colors}
                disabled={a.disabled}
                icon={a.name}
                label={a.label}
                tooltipAlign={i === actions.length - 1 ? 'end' : 'center'}
                onPress={a.action}
              />
            ))}
          </View>
        </View>
      )}
      <View
        style={{
          height,
          overflow: 'hidden',
          borderRadius: 6,
          backgroundColor: theme.colors.surface0
        }}
        onLayout={(e) => {
          const next = e.nativeEvent.layout.width;
          if (next > 0) setWidth(next);
        }}
      >
        {layers && geometry && (
          <SceneLayer geometry={geometry} mirror={layers.mirror} uri={background} />
        )}
        {layers?.midground && (
          <SceneLayer
            geometry={sceneLayout(
              { ...layers.midground, groundY: layers.midground.height },
              width,
              height
            )}
            mirror={false}
            uri={layers.midground.uri}
          />
        )}
        {layers?.landmark && landmarkGeometry && (
          <SceneLayer geometry={landmarkGeometry} mirror={false} uri={layers.landmark.uri} />
        )}
        {layers?.floor?.behindPets && floorGeometry && (
          <SceneLayer
            geometry={floorGeometry}
            mirror={layers.floor.mirror ?? true}
            uri={layers.floor.uri}
          />
        )}
        {settings.throwBall && (
          <View
            accessible
            accessibilityActions={[{ name: 'activate', label: 'Throw ball' }]}
            accessibilityLabel='Throw ball'
            style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
            onAccessibilityAction={() => throwBall(width / 2, height / 3)}
            onResponderGrant={(e) => {
              const { pageX, pageY, locationX: x, locationY: y } = e.nativeEvent;
              dragRef.current = { pageX, pageY, x, y, lastX: x, lastY: y, vx: 0, vy: 0 };
              placeBall(x, y, 0, 0);
            }}
            onResponderMove={(e) => {
              const d = dragRef.current;
              if (!d) return;
              const x = d.x + e.nativeEvent.pageX - d.pageX;
              const y = d.y + e.nativeEvent.pageY - d.pageY;
              d.vx = x - d.lastX;
              d.vy = d.lastY - y;
              d.lastX = x;
              d.lastY = y;
              placeBall(x, y, 0, 0);
            }}
            onResponderRelease={() => {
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
            onResponderTerminate={hideBall}
            onStartShouldSetResponder={() => true}
          />
        )}
        {/* Ground shadows and pets share the foreground occlusion. */}
        {doc.status === 'ready' &&
          visible.map((id) => {
            const visual = visualsRef.current.get(id);
            return visual ? (
              <Shadow
                key={id}
                color={sceneShadowColor(settings.scene, mode)}
                ground={ground}
                size={size}
                species={byId.get(framesRef.current.get(id)!.species)!}
                visual={visual}
              />
            ) : null;
          })}
        {doc.status === 'ready' &&
          visible.map((id) => {
            const visual = visualsRef.current.get(id);
            return visual ? (
              <Creature
                key={id}
                anchor={(() => {
                  const geometry = byId.get(framesRef.current.get(id)!.species)!.geometry;
                  return geometry ? geometry.footY / geometry.height : 1;
                })()}
                ground={
                  ground - sink - footOffset(byId.get(framesRef.current.get(id)!.species)!, size)
                }
                pickup={
                  settings.throwPets && canPickUp(byId.get(framesRef.current.get(id)!.species)!)
                    ? {
                        start: (event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          if (petDragRef.current) return;
                          const frame = framesRef.current.get(id)!;
                          petDragRef.current = {
                            id,
                            pageX: event.nativeEvent.pageX,
                            pageY: event.nativeEvent.pageY,
                            x: frame.x,
                            y: frame.y,
                            moved: false
                          };
                        },
                        move: (event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          const d = petDragRef.current;
                          const frame = framesRef.current.get(id);
                          if (!d || d.id !== id || !frame) return;
                          const dx = event.nativeEvent.pageX - d.pageX;
                          const dy = event.nativeEvent.pageY - d.pageY;
                          d.moved ||= Math.hypot(dx, dy) > 3;
                          if (!d.moved) return;
                          framesRef.current.set(
                            id,
                            moveHeldPet(
                              frame.state === 'held'
                                ? frame
                                : pickUp(frame, byId.get(frame.species)!),
                              d.x + dx,
                              d.y - dy,
                              width,
                              height - ground,
                              size
                            )
                          );
                        },
                        end: () => {
                          const d = petDragRef.current;
                          if (!d || d.id !== id) return;
                          petDragRef.current = null;
                          const frame = framesRef.current.get(id);
                          if (!frame) return;
                          const species = byId.get(frame.species)!;
                          const dropped = dropPet(frame, species);
                          if (!d.moved && settings.petOnClick) progress.pat(id);
                          framesRef.current.set(
                            id,
                            d.moved || !settings.petOnClick ? dropped : cheer(dropped, species)
                          );
                        }
                      }
                    : undefined
                }
                name={byId.get(framesRef.current.get(id)!.species)!.name}
                renderScale={byId.get(framesRef.current.get(id)!.species)!.renderScale ?? 1}
                size={size}
                visual={visual}
                onGreet={() => {
                  if (!settings.petOnClick) return;
                  const frame = framesRef.current.get(id)!;
                  progress.pat(id);
                  framesRef.current.set(id, cheer(frame, byId.get(frame.species)!));
                }}
              />
            ) : null;
          })}
        {layers?.floor && !layers.floor.behindPets && floorGeometry && (
          <SceneLayer
            geometry={floorGeometry}
            mirror={layers.floor.mirror ?? true}
            uri={layers.floor.uri}
          />
        )}
        {ownFloor && layers && geometry && (
          <SceneLayer
            clipTop={Math.round(height - ground)}
            geometry={geometry}
            mirror={layers.mirror}
            uri={background}
          />
        )}
        {ballVisible && (
          <Animated.View
            style={{
              position: 'absolute',
              left: 0,
              bottom: ground,
              width: radius * 2,
              height: radius * 2,
              transform: [{ translateX: ballX }, { translateY: ballY }]
            }}
            pointerEvents='none'
          >
            {ballGeometry(radius * 2).map((pixel) => (
              <View key={`${pixel.left}:${pixel.top}`} style={{ position: 'absolute', ...pixel }} />
            ))}
          </Animated.View>
        )}
        {activity !== 'idle' && (
          <View
            accessible
            style={{
              position: 'absolute',
              top: 4,
              right: 4,
              padding: 3,
              borderRadius: 4,
              backgroundColor: theme.colors.surface0
            }}
            accessibilityLabel={`Agent activity: ${activity}`}
            pointerEvents='none'
          >
            <Icon
              color={
                activity === 'error'
                  ? theme.colors.statusDanger
                  : activity === 'completed'
                    ? theme.colors.statusSuccess
                    : activity === 'permission'
                      ? theme.colors.statusWarning
                      : theme.colors.foreground
              }
              name={
                activity === 'working'
                  ? 'Zap'
                  : activity === 'permission'
                    ? 'AlertCircle'
                    : activity === 'completed'
                      ? 'Check'
                      : 'AlertTriangle'
              }
              size={12}
            />
          </View>
        )}
      </View>
      {doc.status !== 'ready' && (
        <Text style={{ color: theme.colors.foreground, fontSize: 11 }}>
          {doc.status === 'loading' ? 'Loading pets…' : 'Settings unavailable'}
        </Text>
      )}
    </View>
  );
};
