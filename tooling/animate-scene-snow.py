"""Bake a subtle looping snowfall into a scene WebP without changing its static artwork.

Usage: python3 tooling/animate-scene-snow.py STATIC.webp ANIMATED.webp [--ground-y 253] [--fps 24]
Requires Pillow with animated WebP support. Keep the static input for reduced motion.
"""
import argparse
import math
from pathlib import Path

from PIL import Image, ImageDraw


def animate(source, destination, ground_y=None, fps=24):
    if not 1 <= fps <= 60:
        raise ValueError('fps must be between 1 and 60')
    with Image.open(source) as image:
        if getattr(image, 'n_frames', 1) != 1:
            raise ValueError('Input must be the static scene, not an already animated background')
        base = image.convert('RGBA')
    width, height = base.size
    ground = height if ground_y is None else ground_y
    if not 0 < ground <= height:
        raise ValueError('ground-y must be inside the image')
    if Path(source).resolve() == Path(destination).resolve():
        raise ValueError('Keep the static input; output must be a different file')

    count = max(6, round(width / 29))
    frames = []
    # Preserve the 12-second travel time independently of playback frame rate.
    frame_count = 12 * fps
    durations = [round((i + 1) * 1000 / fps) - round(i * 1000 / fps)
                 for i in range(frame_count)]
    for frame in range(frame_count):
        time = frame / frame_count
        overlay = Image.new('RGBA', base.size)
        draw = ImageDraw.Draw(overlay)
        for i in range(count):
            phase = ((i * 37 + 11) % 101) / 101
            laps = 2 if i % 5 == 0 else 1
            y = (phase * height + time * height * laps) % height
            x = (((i * 73 + 19) % 101) / 101 * width
                 + math.sin(math.tau * (time + phase)) * (6 + i % 8)) % width
            fade = min(1, y / 8, max(0, (ground - y) / 18))
            alpha = round((0.75 + i % 4 * 0.06) * fade * 255)
            if alpha == 0:
                continue
            # Scenes commonly render at half or less of the asset size. One-pixel
            # source flakes disappear during sampling; keep them readable in sidebars.
            size = 7 if i % 6 == 0 else 5 + i % 2
            # Draw both wrapped fragments of any flake crossing a horizontal edge.
            for offset in (-width, 0, width):
                left, top = round(x) + offset, round(y)
                # Small cross-shaped pixel flakes avoid large opaque square confetti.
                center = size // 2
                draw.rectangle((left + center, top, left + center, top + size - 1),
                               fill=(245, 250, 255, alpha))
                draw.rectangle((left, top + center, left + size - 1, top + center),
                               fill=(245, 250, 255, alpha))
                draw.rectangle((left + 1, top + 1, left + size - 2, top + size - 2),
                               fill=(245, 250, 255, alpha))
        frames.append(Image.alpha_composite(base, overlay))

    frames[0].save(destination, save_all=True, append_images=frames[1:],
                   duration=durations, loop=0, lossless=True,
                   method=4, minimize_size=True)
    with Image.open(destination) as result:
        if result.n_frames != frame_count or result.size != base.size or result.info.get('loop') != 0:
            raise ValueError('Animated WebP verification failed')
    print(f'{destination}: {frame_count} frames, {fps} fps, 12000 ms, '
          f'{Path(destination).stat().st_size} bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source')
    parser.add_argument('destination')
    parser.add_argument('--ground-y', type=int)
    parser.add_argument('--fps', type=int, default=24)
    args = parser.parse_args()
    animate(args.source, args.destination, args.ground_y, args.fps)
