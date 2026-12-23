"""Shared pieces for the store screenshots (tooling/screenshots.py), and the Paseo slides.

Scenes, sprites, the dark "Follow-up" stage and an outline icon set, drawn as HTML for Playwright.
"""
import json
import math
import subprocess
import re
from pathlib import Path
from functools import lru_cache
from urllib.parse import unquote, urlparse
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent.parent   # repository root
A = ROOT / 'packages' / 'assets'
W, H = 1600, 1000
ACCENT = '#ff9a4d'


def url(p):
    return (A / p).as_uri()


def poke(name, variant='default', state='idle'):
    hit = next(A.glob(f'pokemon/gen*/{name}/{variant}/{state}.gif'))
    return hit.as_uri()


def anime(name, state='idle'):
    return url(f'anime/{name}/default/{state}.gif')


def animal(kind, color, state='idle'):
    return url(f'animals/{kind}/{color}/{state}.gif')


# ---------- shared pieces ----------

CSS = f"""
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{ width: {W}px; height: {H}px; overflow: hidden; font-family: Inter, 'Inter Display', sans-serif;
  color: #f4eef1; background: #120b10; -webkit-font-smoothing: antialiased; }}
.stage {{ position: relative; width: {W}px; height: {H}px; overflow: hidden;
  background:
    radial-gradient(900px 520px at 50% -8%, rgba(255,138,61,.16), transparent 70%),
    radial-gradient(700px 500px at 50% 115%, rgba(150,70,120,.18), transparent 70%),
    #120b10; }}
.grid {{ position: absolute; inset: 0; opacity: .5;
  background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(ellipse at 50% 30%, #000 30%, transparent 75%); }}
.brand {{ position: absolute; top: 58px; left: 0; right: 0; display: flex; justify-content: center;
  align-items: center; gap: 12px; font-size: 22px; font-weight: 500; color: #d9cdd3; }}
.brand img {{ width: 34px; height: 34px; border-radius: 8px; }}
h1 {{ position: absolute; top: 118px; left: 0; right: 0; text-align: center; font-family: 'Inter Display', Inter;
  font-size: 76px; font-weight: 600; letter-spacing: -2.2px; line-height: 1.05; }}
h1 em {{ font-style: normal; color: {ACCENT}; }}
.sub {{ position: absolute; top: 218px; left: 0; right: 0; text-align: center; font-size: 25px;
  color: #a8979f; letter-spacing: -.2px; }}
.px {{ image-rendering: pixelated; }}
.win {{ position: absolute; background: #171716; border: 1px solid #2c2a2b; border-radius: 18px;
  box-shadow: 0 40px 120px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.02) inset; overflow: hidden; }}
.ui {{ font-family: Inter; color: #ececec; }}
.muted {{ color: #8f8f8f; }}
"""


def page(body, app='paseo', brand='Paseo Pets'):
    icon_uri = (ROOT / 'apps' / app / 'images' / 'icon.png').as_uri()
    return f"<!doctype html><html><head><meta charset='utf-8'><style>{CSS}</style></head><body><div class='stage'><div class='grid'></div>" \
           f"<div class='brand'><img src='{icon_uri}'>{brand}</div>{body}</div></body></html>"


def scene_meta():
    """Scene sizes, ground rows and floor strips (dark mode), read from packages/core/src/scenes.ts with TypeScript."""
    script = (
        "const ts=require('typescript'),fs=require('fs');"
        "const src=fs.readFileSync('packages/core/src/scenes.ts','utf8');"
        "const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;"
        "const m={exports:{}};new Function('module','exports','require',js)(m,m.exports,require);"
        "console.log(JSON.stringify(m.exports.sceneDefinitions))"
    )
    data = json.loads(subprocess.run(['node', '-e', script], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    out = {}
    for scene in data:
        dark = scene.get('dark')
        if not dark:
            continue
        floor = dark.get('floor')
        out[scene['id']] = {'width': dark['width'], 'height': dark['height'], 'groundY': dark['groundY'], 'mirror': dark['mirror'],
                            'floor': floor and {'width': floor['width'], 'height': floor['height'], 'groundY': floor['groundY']}}
    return out


SCENES = scene_meta()


def scene(name, mode, width, height, pets, radius=8):
    """A scene box drawn like the plugin: centred panorama copies (every other one mirrored when needed),
    pets on the ground, the floor strip (or the panorama's own floor) over their feet, and shadows."""
    m = SCENES[name]

    def layout(w_img, h_img):
        tile = w_img * height / h_img
        centre = (width - tile) / 2
        start = -math.ceil(centre / tile)
        count = max(1, math.ceil((width - (centre + start * tile)) / tile))
        return tile, centre, start, count

    def layer(file, w_img, h_img, mirror, top=0):
        tile, centre, start, count = layout(w_img, h_img)
        imgs = ''
        for k in range(start, start + count):
            left = math.floor(centre + k * tile)
            flip = 'transform:scaleX(-1);' if mirror and k % 2 else ''
            imgs += (f"<img class='px' src='{url(f'scenes/{name}/{file}')}' style='position:absolute;top:{-top}px;left:{left}px;"
                     f"width:{math.ceil(centre + k * tile + tile) - left + 1}px;height:{height}px;{flip}'>")
        return f"<div style='position:absolute;left:0;right:0;top:{top}px;bottom:0;overflow:hidden'>{imgs}</div>"

    floor = m['floor']
    if floor:
        ground = (floor['height'] - floor['groundY']) * height / floor['height']
        sink = 0
        front = layer(f'{mode}-floor.webp', floor['width'], floor['height'], True)
    else:
        ground = (m['height'] - m['groundY']) * height / m['height']
        sink = max(2, round(3 * height / 104))
        front = layer(f'{mode}.webp', m['width'], m['height'], m['mirror'], round(height - ground))
    sprites = ''.join(sprite(src, size * 1.25, f'position:absolute;left:{x * width:.0f}px;bottom:{ground - sink:.0f}px;', flip)
                      for src, x, size, flip in pets)
    shadows = ''.join(
        f"<div style='position:absolute;left:{x * width - size * 0.45:.0f}px;bottom:{ground - max(3, size * 0.14) / 2:.0f}px;"
        f"width:{size * 0.9:.0f}px;height:{max(3, size * 0.14):.0f}px;border-radius:50%;background:rgba(0,0,0,.22)'></div>"
        for src, x, size, flip in pets)
    return (f"<div style='position:relative;width:{width}px;height:{height}px;overflow:hidden;border-radius:{radius}px'>"
            f"{layer(f'{mode}.webp', m['width'], m['height'], m['mirror'])}{sprites}{front}{shadows}</div>")


@lru_cache(None)
def bbox(src):
    im = Image.open(unquote(urlparse(src).path)).convert('RGBA')
    return im.size, im.getbbox()


def sprite(src, visible, place='', flip=False, anchor='center'):
    """Draw a GIF so its painted pixels are `visible` px tall, feet on the anchor point."""
    (cw, ch), (l, t, r, b) = bbox(src)
    k = visible / (b - t)
    w, h = cw * k, ch * k
    dx = -(l + r) / 2 * k if anchor == 'center' else -l * k
    flip_css = 'scaleX(-1)' if flip else ''
    return (f"<div style='{place}width:0;height:0'><img class='px' src='{src}' style='position:absolute;left:{dx:.1f}px;"
            f"bottom:{-(ch - b) * k:.1f}px;width:{w:.1f}px;height:{h:.1f}px;transform-origin:{-dx:.1f}px 50%;transform:{flip_css}'></div>")


ICONS = {
    'plus': "<path d='M12 5v14M5 12h14'/>",
    'shuffle': "<path d='M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.8-1.1 2-1.7 3.3-1.7H22'/><path d='m18 2 4 4-4 4'/><path d='M2 6h1.9c1.5 0 2.9.9 3.6 2.2'/><path d='M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8'/><path d='m18 14 4 4-4 4'/>",
    'trash': "<path d='M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6'/>",
    'gear': "<path d='M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.8l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.8v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z'/><circle cx='12' cy='12' r='3'/>",
    'search': "<circle cx='11' cy='11' r='8'/><path d='m21 21-4.3-4.3'/>",
    'sparkles': "<path d='M9.9 15.5A2 2 0 0 0 8.5 14l-6.1-1.6a.5.5 0 0 1 0-1L8.5 9.9A2 2 0 0 0 9.9 8.5l1.6-6.1a.5.5 0 0 1 1 0L14 8.5A2 2 0 0 0 15.5 9.9l6.1 1.6a.5.5 0 0 1 0 1L15.5 14a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0z'/>",
    'chev': "<path d='m6 9 6 6 6-6'/>",
    'sliders': "<path d='M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4'/>",
    'clock': "<circle cx='12' cy='12' r='10'/><path d='M12 6v6l4 2'/>",
    'cal': "<rect x='3' y='4' width='18' height='18' rx='2'/><path d='M16 2v4M8 2v4M3 10h18'/>",
}


def icon(name, size=16, color='#8f8f8f'):
    return (f"<svg width='{size}' height='{size}' viewBox='0 0 24 24' fill='none' stroke='{color}' stroke-width='1.6' "
            f"stroke-linecap='round' stroke-linejoin='round'>{ICONS[name]}</svg>")


def pets_toolbar(hover=None):
    btns = ''
    for n in ['plus', 'shuffle', 'trash', 'gear']:
        bg = 'background:rgba(255,255,255,.08);' if n == hover else ''
        btns += f"<div style='width:28px;height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;{bg}'>{icon(n, 15, '#ececec' if n == hover else '#8f8f8f')}</div>"
    return (f"<div class='ui' style='display:flex;align-items:center;justify-content:space-between;height:30px'>"
            f"<span class='muted' style='font-size:12.5px'>Pets</span><div style='display:flex;gap:4px'>{btns}</div></div>")


def nav_row(ic, label):
    return (f"<div class='ui' style='display:flex;align-items:center;gap:10px;height:34px;padding:0 4px;font-size:14px;color:#cfcfcf'>"
            f"{icon(ic, 16)}{label}</div>")


# ---------- slides ----------

def hero():
    pets = [
        (anime('naruto'), .14, 46, False),
        (animal('dog', 'samoyed'), .36, 24, True),
        (poke('pikachu'), .58, 26, False),
        (poke('charizard'), .82, 52, True),
    ]
    rows = ''.join(nav_row(i, l) for i, l in [('plus', 'New workspace'), ('clock', 'History'), ('search', 'Search'), ('cal', 'Schedules')])
    ws = ''.join(
        f"<div class='ui' style='display:flex;align-items:center;gap:10px;height:34px;padding:0 4px;font-size:14px;color:#cfcfcf'>"
        f"<div style='width:18px;height:18px;border-radius:5px;background:{c};font-size:10px;display:flex;align-items:center;justify-content:center;color:#fff'>{l[0].upper()}</div>{l}</div>"
        for l, c in [('reactuse', '#3a3a3a'), ('design-system', '#6b5bb5'), ('blog-bot', '#b0587e'), ('mock-config', '#4a6fb5')])
    sidebar = (f"<div style='position:absolute;left:0;top:0;bottom:0;width:540px;border-right:1px solid #262626;padding:18px 16px'>"
               f"{rows}<div style='height:10px'></div>{pets_toolbar()}<div style='height:6px'></div>"
               f"{scene('sakura-forest', 'dark', 508, 216, pets)}"
               f"<div style='height:1px;background:#262626;margin:18px -16px 12px'></div>"
               f"<div class='ui muted' style='display:flex;justify-content:space-between;align-items:center;font-size:12.5px;height:30px;padding:0 4px'>Workspaces{icon('sliders', 15)}</div>{ws}</div>")
    bubble = lambda w, right: (f"<div style='display:flex;justify-content:{'flex-end' if right else 'flex-start'};margin-bottom:18px'>"
                               f"<div style='width:{w}px;padding:14px 16px;border-radius:12px;background:{'#262626' if right else 'transparent'}'>"
                               + ''.join(f"<div style='height:10px;border-radius:5px;background:#2c2c2c;width:{x}%;margin:6px 0'></div>" for x in ([90, 60] if right else [100, 92, 70]))
                               + "</div></div>")
    main = f"<div style='position:absolute;left:540px;top:0;right:0;bottom:0;padding:48px 40px'>{bubble(300, True)}{bubble(420, False)}{bubble(240, True)}{bubble(420, False)}</div>"
    body = (f"<h1>A tiny world in <em>your sidebar</em></h1>"
            f"<div class='sub'>Little pets wander next to your agents while you work.</div>"
            f"<div class='win' style='left:260px;top:320px;width:1080px;height:740px'>{sidebar}{main}</div>")
    return page(body)


def setting_row(label, control, hint=None, last=False):
    border = '' if last else 'border-bottom:1px solid #2a2a2a;'
    h = f"<div class='muted' style='font-size:12.5px;margin-top:3px'>{hint}</div>" if hint else ''
    return (f"<div class='ui' style='display:flex;align-items:center;justify-content:space-between;padding:0 22px;height:{70 if hint else 60}px;{border}'>"
            f"<div><div style='font-size:15px'>{label}</div>{h}</div>{control}</div>")


def select(v):
    return (f"<div class='ui' style='display:flex;align-items:center;gap:10px;height:34px;padding:0 14px;border:1px solid #333;border-radius:18px;font-size:14px'>"
            f"{v}{icon('chev', 13)}</div>")


def toggle(on):
    bg = '#2f8f5b' if on else '#3a3a3a'
    pos = 'right:3px' if on else 'left:3px'
    return f"<div style='position:relative;width:38px;height:22px;border-radius:11px;background:{bg}'><div style='position:absolute;top:3px;{pos};width:16px;height:16px;border-radius:50%;background:#fff'></div></div>"


def card(title, rows):
    return (f"<div class='ui muted' style='font-size:13px;margin:0 4px 10px'>{title}</div>"
            f"<div style='border:1px solid #2a2a2a;border-radius:12px;background:#1d1d1c;margin-bottom:26px'>{rows}</div>")


def settings():
    appearance = (setting_row('Position', select('Top of sidebar'), 'Where the scene sits in the sidebar')
                  + setting_row('Show title and buttons', toggle(True), 'Turn off to show only the scene')
                  + setting_row('Scene', select('Winter Valley'))
                  + setting_row('Scene theme', select('Paseo theme'))
                  + setting_row('Scene height', select('Normal'))
                  + setting_row('Creature size', select('Medium'), last=True))
    behavior = (setting_row('Movement speed', select('Normal'))
                + setting_row('Play with ball', toggle(True))
                + setting_row('React to agent activity', toggle(True), last=True))
    pets = [(anime('luffy'), .16, 42, False), (poke('eevee'), .4, 24, True), (anime('makima'), .62, 44, False), (poke('charizard'), .85, 46, True)]
    pets2 = [(anime('naruto'), .22, 42, True), (animal('dog', 'samoyed'), .5, 22, False), (poke('pikachu'), .78, 24, False)]
    label = lambda t: f"<div class='ui muted' style='font-size:13px;margin:0 2px 10px'>{t}</div>"
    preview = (f"<div style='position:absolute;left:56px;top:56px;width:404px'>{label('With title and buttons')}{pets_toolbar('gear')}<div style='height:6px'></div>"
               f"{scene('winter-forest', 'dark', 404, 172, pets)}<div style='height:44px'></div>"
               f"{label('Scene only')}{scene('japanese-village', 'light', 404, 172, pets2)}</div>")
    panel = (f"<div style='position:absolute;left:520px;top:44px;right:56px'>"
             f"<div class='ui' style='display:flex;align-items:center;gap:14px;margin-bottom:26px'><img src='{(ROOT / 'apps' / 'paseo' / 'images' / 'icon.png').as_uri()}' style='width:44px;height:44px;border-radius:10px'>"
             f"<div><div style='font-size:19px;font-weight:500'>Paseo Pets</div><div class='muted' style='font-size:13px'>paseo-pets</div></div>"
             f"<div style='margin-left:auto'>{toggle(True)}</div></div>"
             f"{card('Appearance', appearance)}{card('Behavior', behavior)}</div>")
    body = (f"<h1>Make it <em>yours</em></h1>"
            f"<div class='sub'>Position, scene, height, size, speed, ball games and reactions to your agents.</div>"
            f"<div class='win' style='left:110px;top:320px;width:1380px;height:760px'>{preview}{panel}</div>")
    return page(body)


def catalog():
    rows_data = [(anime('gojo'), 'Gojo', None), (anime('luffy'), 'Luffy', None), (anime('makima'), 'Makima', None),
                 (anime('naruto'), 'Naruto', None)]
    rows = ''
    for i, (src, name, variant) in enumerate(rows_data):
        bg = 'background:rgba(255,255,255,.08);' if i == 2 else ''
        sub = f"<div class='muted' style='font-size:12.5px;margin-top:1px'>{variant}</div>" if variant else ''
        rows += (f"<div class='ui' style='display:flex;align-items:center;gap:14px;height:52px;padding:0 12px;border-radius:8px;{bg}'>"
                 f"<div style='position:relative;width:40px;height:44px'>{sprite(src, 36 if variant is None else 28, 'position:absolute;left:20px;bottom:5px;')}</div>"
                 f"<div><div style='font-size:16px'>{name}</div>{sub}</div></div>")
    tabs = ''.join(f"<div class='ui' style='flex:1;height:32px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:14px;"
                   f"{'background:#333;color:#f4eef1' if on else 'color:#9a9a9a'}'>{label}</div>"
                   for label, on in [('Anime', True), ('Animals', False),
                                     (f"<img class='px' src='{poke('pikachu')}' style='width:26px;height:26px;image-rendering:pixelated'>", False)])
    pop = (f"<div style='position:absolute;left:520px;top:58px;width:440px;padding:8px;background:#212121;border:1px solid #333;border-radius:14px;"
           f"box-shadow:0 24px 60px rgba(0,0,0,.5)'>"
           f"<div class='ui' style='display:flex;align-items:center;gap:10px;height:40px;padding:0 12px;border:1px solid #333;border-radius:8px;background:#2a2a2a;margin-bottom:8px'>"
           f"{icon('search', 17)}<span class='muted' style='font-size:15px'>Search by name or #ID</span></div>"
           f"<div style='display:flex;gap:4px;margin-bottom:8px'>{tabs}</div>{rows}</div>")
    strip = ''.join(
        f"<div style='position:relative;width:76px;height:76px'>{sprite(s, 46, 'position:absolute;left:38px;bottom:8px;', flip)}</div>"
        for s, flip in [(animal('dog', 'samoyed'), False), (animal('dog', 'labrador'), True), (poke('pikachu', 'shiny'), False), (poke('charizard', 'shiny'), True)])
    side_pets = [(anime('gojo'), .2, 44, False), (animal('dog', 'samoyed'), .45, 22, True), (poke('gengar'), .72, 32, True)]
    side = (f"<div style='position:absolute;left:44px;top:58px;width:420px'>{pets_toolbar('plus')}<div style='height:6px'></div>"
            f"{scene('magic-forest', 'dark', 420, 170, side_pets)}"
            f"<div class='ui muted' style='font-size:13px;margin:34px 4px 10px'>Characters, colours and shiny variants</div>"
            f"<div style='display:grid;grid-template-columns:repeat(4,76px);gap:10px 8px'>{strip}</div></div>")
    body = (f"<h1>Pick <em>any pet</em></h1>"
            f"<div class='sub'>Dogs, foxes and hundreds more, with shiny and colour variants.</div>"
            f"<div class='win' style='left:300px;top:320px;width:1000px;height:760px'>{side}{pop}</div>")
    return page(body)


def scenes():
    picks = [('winter-forest', 'Winter Valley', 'dark'), ('tropical-beach', 'Tropical Beach', 'light'), ('cyberpunk-city', 'Cyberpunk City', 'dark'),
             ('golden-cavern', 'Golden Cavern', 'light'), ('space', 'Space', 'dark'), ('japanese-village', 'Japanese Village', 'light'),
             ('crystal-cave', 'Crystal Cave', 'dark'), ('desert', 'Desert', 'light'), ('new-york-city', 'New York City', 'dark'),
             ('sakura-forest', 'Sakura Forest', 'light'), ('ancient-ruins', 'Ancient Ruins', 'dark'), ('magic-forest', 'Magic Forest', 'light')]
    tiles = ''
    for i, (sid, name, mode) in enumerate(picks):
        tiles += (f"<div>{scene(sid, mode, 390, 118, [], radius=10)}"
                  f"<div class='ui' style='display:flex;justify-content:space-between;margin-top:8px;font-size:14px'>"
                  f"<span>{name}</span><span class='muted'>{mode.capitalize()}</span></div></div>")
    body = (f"<h1>A scene for <em>every theme</em></h1>"
            f"<div class='sub'>13 pixel-art scenes, each drawn in light and dark to follow your Paseo theme.</div>"
            f"<div style='position:absolute;left:187px;top:300px;display:grid;grid-template-columns:repeat(3,390px);gap:22px 30px'>{tiles}</div>")
    return page(body)
