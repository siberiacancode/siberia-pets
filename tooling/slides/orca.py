"""Pets for Orca slides for tooling/screenshots.py: the real built panel (apps/orca/dist) in an Orca-like window."""
import base64
import importlib.util
import sys
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent


def load(name, file, argv):
    saved = sys.argv
    sys.argv = argv
    spec = importlib.util.spec_from_file_location(name, HERE / file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    sys.argv = saved
    return module


li = load('slides_base', 'base.py', ['x'])
op = load('orca_panel', '../orca-panel.py', ['x'])
W, H = li.W, li.H
DARK = {'bg': '#0a0a0a', 'side': '#171717', 'line': 'rgba(255,255,255,.07)', 'fg': '#f0f0f0', 'muted': '#acacac'}
ROSTER = ['anime:gojo:default', 'animals:dog:white', 'pokemon:pikachu:default', 'anime:naruto:default']


def page(body):
    return li.page(body, 'orca', 'Pets for Orca')


def panel_shot(browser, base, width=320, height=820, theme='dark', pets=ROSTER, settings=None, activity=None, act=None, clip=None):
    """PNG data URI of the real panel at 2x, as Orca would draw it."""
    pg = browser.new_page(device_scale_factor=2)
    settings = {'petSize': 'large', 'sceneHeight': 'tall', **(settings or {})}
    op.shoot(pg, base, '/tmp/orca-panel-shot.png', theme, width, height, pets, settings, None, wait=400)
    if act:
        act(pg)
    if activity:
        pg.evaluate("s => window.__emit('agent.status.changed', {paneKey: 'pane-1', terminalId: 't1', state: s, receivedAt: Date.now()})", activity)
    pg.wait_for_timeout(2200)
    png = pg.screenshot(clip=clip) if clip else pg.screenshot()
    pg.close()
    return 'data:image/png;base64,' + base64.b64encode(png).decode()


def collapse_catalog(pg):
    pg.get_by_role('button', name='Add pets').click()


def open_tab(name):
    def act(pg):
        pg.get_by_role('tab', name=name).click()
    return act


def window(panel, width=1240, height=760, panel_w=440):
    """An Orca-like window: workspaces on the left, an agent terminal, and the Pets panel on the right."""
    d = DARK
    ws = ''.join(
        f"<div class='ui' style='display:flex;align-items:center;gap:10px;height:34px;padding:0 10px;border-radius:8px;font-size:13px;"
        f"color:{d['fg'] if i == 0 else '#bdbdbd'};background:{'#262626' if i == 0 else 'transparent'}'>"
        f"<div style='width:8px;height:8px;border-radius:50%;background:{c}'></div>{n}</div>"
        for i, (n, c) in enumerate([('rate-limits', '#3fb950'), ('fix-login', '#d29922'), ('docs-refresh', '#555'), ('perf-cache', '#555')]))
    term = ''.join(f"<div style='height:9px;border-radius:5px;background:{c};width:{w}%;margin:11px 0'></div>"
                   for w, c in [(46, '#2f6f3a'), (82, '#2a2a2a'), (64, '#2a2a2a'), (71, '#2a2a2a'), (38, '#5a4a1d'), (88, '#2a2a2a'), (55, '#2a2a2a'), (30, '#2f6f3a'), (76, '#2a2a2a')])
    icons = ''.join(f"<div style='width:30px;height:30px;border-radius:7px;margin:6px auto;display:flex;align-items:center;justify-content:center;"
                    f"background:{'#262626' if a else 'transparent'}'>{li.icon(n, 17, d['fg'] if a else '#7a7a7a')}</div>"
                    for n, a in [('search', False), ('sliders', False), ('paw', True), ('clock', False)])
    return (f"<div class='win' style='left:{(W - width) // 2}px;top:300px;width:{width}px;height:{height}px;background:{d['bg']};display:flex'>"
            f"<div style='width:200px;background:{d['side']};border-right:1px solid {d['line']};padding:18px 12px'>"
            f"<div class='ui' style='font-size:11px;font-weight:600;letter-spacing:.05em;color:{d['muted']};padding:0 10px 10px'>WORKSPACES</div>{ws}</div>"
            f"<div style='flex:1;padding:26px 30px;font-family:monospace'>{term}</div>"
            f"<div style='width:{panel_w}px;background:{d['side']};border-left:1px solid {d['line']};overflow:hidden'><img src='{panel}' style='width:{panel_w}px;display:block'></div>"
            f"<div style='width:46px;background:{d['side']};border-left:1px solid {d['line']};padding-top:10px'>{icons}</div></div>")


li.ICONS['paw'] = ("<path d='M11.5 14.5c-2.5 0-5 2.2-5 4.3 0 1.4 1.1 2.2 2.6 2.2 1 0 1.6-.5 2.4-.5s1.4.5 2.4.5c1.5 0 2.6-.8 2.6-2.2 0-2.1-2.5-4.3-5-4.3z'/>"
                   "<ellipse cx='6.5' cy='10.5' rx='2' ry='2.5'/><ellipse cx='10' cy='5.5' rx='2' ry='2.5'/><ellipse cx='15' cy='5.5' rx='2' ry='2.5'/><ellipse cx='18.5' cy='10.5' rx='2' ry='2.5'/>")


def hero(b, base):
    panel = panel_shot(b, base, width=340, height=600, act=collapse_catalog)
    return page(f"<h1>A tiny world <em>in your sidebar</em></h1>"
                f"<div class='sub'>Pixel pets walk and play in a panel of your Orca sidebar.</div>{window(panel)}")


def catalog(b, base):
    panel = panel_shot(b, base, width=340, height=600, act=open_tab('Anime'), settings={'scene': 'autumn-forest'})
    return page(f"<h1>Pick <em>any pet</em></h1>"
                f"<div class='sub'>Dogs, foxes and hundreds more, with shiny and colour variants.</div>{window(panel)}")


def settings(b, base):
    rows = [('Scene', 'Sakura Forest', None), ('Scene theme', 'Orca theme', 'Day or night scene.'), ('Scene height', 'Tall', None),
            ('Pet size', 'Medium', None), ('Movement speed', 'Normal', None), ('Play with ball', True, 'Click the scene to throw a ball, or drag to fling it.')]
    def control(v):
        if v is True:
            return "<div style='width:34px;height:20px;border-radius:10px;background:#e5e5e5;position:relative'><div style='position:absolute;right:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#171717'></div></div>"
        return (f"<div class='ui' style='display:flex;align-items:center;gap:8px;height:28px;padding:0 10px;border:1px solid rgba(255,255,255,.15);border-radius:8px;font-size:13px'>"
                f"{v}{li.icon('chev', 13)}</div>")
    body = ''.join(
        f"<div class='ui' style='display:flex;align-items:center;justify-content:space-between;padding:0 20px;min-height:{62 if h else 48}px;"
        f"{'' if i == len(rows) - 1 else 'border-bottom:1px solid rgba(255,255,255,.07);'}'><div><div style='font-size:14px'>{l}</div>"
        f"{f'<div class=muted style=font-size:12.5px;margin-top:3px>{h}</div>' if h else ''}</div>{control(v)}</div>"
        for i, (l, v, h) in enumerate(rows))
    nav = ''.join(f"<div class='ui' style='height:32px;display:flex;align-items:center;padding:0 12px;border-radius:8px;font-size:13px;"
                  f"color:{'#f0f0f0' if a else '#9a9a9a'};background:{'#262626' if a else 'transparent'}'>{n}</div>"
                  for n, a in [('General', False), ('Appearance', False), ('Agents', False), ('Plugins', True), ('Shortcuts', False)])
    inner = (f"<div style='display:flex;height:100%'><div style='width:230px;background:#171717;border-right:1px solid rgba(255,255,255,.07);padding:22px 12px'>{nav}</div>"
             f"<div style='flex:1;padding:40px 60px'><div class='ui' style='display:flex;align-items:center;gap:12px;margin-bottom:24px'>"
             f"<img src='{(li.ROOT / "apps/orca/images/icon.png").as_uri()}' style='width:36px;height:36px;border-radius:8px'><div><div style='font-size:15px;font-weight:600'>Pets for Orca</div>"
             f"<div class='muted' style='font-size:12.5px'>Panel · Storage · Settings</div></div></div>"
             f"<div style='border:1px solid rgba(255,255,255,.07);border-radius:12px;background:#171717'>{body}</div></div></div>")
    return page(f"<h1>Set it up in <em>Orca's settings</em></h1>"
                f"<div class='sub'>Scene, theme, size, speed and ball play.</div>"
                f"<div class='win' style='left:180px;top:300px;width:1240px;height:760px;background:#0a0a0a'>{inner}</div>")


def scenes(b, base):
    names = [k for k in li.SCENES][:12]
    tiles = ''.join(f"<div>{li.scene(n, 'dark' if i % 2 else 'light', 390, 130, [], radius=10)}"
                    f"<div class='ui muted' style='font-size:14px;margin-top:8px'>{n.replace('-', ' ').title()}</div></div>" for i, n in enumerate(names))
    return page(f"<h1>13 <em>pixel-art scenes</em></h1>"
                f"<div class='sub'>Each in light and dark, following your Orca theme.</div>"
                f"<div style='position:absolute;left:187px;top:300px;display:grid;grid-template-columns:repeat(3,390px);gap:22px 30px'>{tiles}</div>")


def cover(b, base):
    pets = [(li.anime('luffy'), .28, 96, False), (li.animal('dog', 'samoyed'), .44, 48, True), (li.poke('pikachu'), .58, 52, False),
            (li.poke('charizard'), .74, 112, True)]
    return page(f"<h1>Pixel pets <em>for Orca</em></h1>"
                f"<div class='sub'>They walk, play and chase the ball while you work.</div>"
                f"<div style='position:absolute;left:180px;top:330px;border-radius:18px;box-shadow:0 40px 120px rgba(0,0,0,.55)'>"
                f"{li.scene('ancient-ruins', 'dark', 1240, 420, pets, radius=18)}</div>")
