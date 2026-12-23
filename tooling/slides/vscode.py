"""Pixel Pets for VS Code slides for tooling/screenshots.py: a drawn VS Code window, like the Paseo slides.

The Pets section is drawn as the extension shows it: the scene edge to edge under its title bar buttons.
"""
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location('slides_base', Path(__file__).with_name('base.py'))
li = importlib.util.module_from_spec(spec)
spec.loader.exec_module(li)

# VS Code's Dark Modern colours.
C = {'editor': '#1f1f1f', 'side': '#181818', 'line': '#2b2b2b', 'fg': '#cccccc', 'muted': '#9d9d9d', 'accent': '#0078d4',
     'widget': '#202020', 'input': '#313131', 'select': '#04395e'}
li.ICONS.update({
    'files': "<path d='M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z'/><path d='M14 2v5h6'/>",
    'branch': "<circle cx='6' cy='6' r='3'/><circle cx='6' cy='18' r='3'/><circle cx='18' cy='8' r='3'/><path d='M6 9v6M18 11c0 4-6 3-9 6'/>",
    'run': "<path d='m6 3 14 9-14 9z'/>",
    'blocks': "<rect x='3' y='3' width='7' height='7' rx='1'/><rect x='14' y='3' width='7' height='7' rx='1'/><rect x='3' y='14' width='7' height='7' rx='1'/><rect x='14' y='14' width='7' height='7' rx='1'/>",
    'chevr': "<path d='m9 6 6 6-6 6'/>",
    'chevl': "<path d='m15 6-6 6 6 6'/>",
})
ROSTER = [(li.anime('luffy'), .16, 48, False), (li.animal('dog', 'samoyed'), .38, 24, True), (li.poke('pikachu'), .6, 28, False), (li.anime('gojo'), .84, 48, True)]
SIDE = 380


def ui(text, size=13, color=None, weight=400, extra=''):
    return f"<span class='ui' style='font-size:{size}px;color:{color or C['fg']};font-weight:{weight};{extra}'>{text}</span>"


def bar(width, color='#3a3a3a', height=8):
    return f"<div style='height:{height}px;width:{width}px;border-radius:4px;background:{color}'></div>"


def section(title, open_=False, buttons=False):
    icons = ''.join(f"<div style='width:24px;height:22px;display:flex;align-items:center;justify-content:center'>{li.icon(n, 15, C['fg'])}</div>"
                    for n in ['plus', 'shuffle', 'trash', 'gear']) if buttons else ''
    return (f"<div style='display:flex;align-items:center;justify-content:space-between;height:24px;padding:0 8px 0 4px;border-top:1px solid {C['line']}'>"
            f"<div style='display:flex;align-items:center;gap:2px'>{li.icon('chev' if open_ else 'chevr', 14, C['fg'])}{ui(title, 11, weight=500, extra='letter-spacing:.04em')}</div>"
            f"<div style='display:flex'>{icons}</div></div>")


def pets_section(scene='sakura-forest', mode='dark', height=230, pets=ROSTER, width=SIDE):
    return section('PETS', True, True) + li.scene(scene, mode, width, height, pets, radius=0)


def tree():
    rows = [(0, 'chev', 'workspace', 90), (1, 'chev', 'src', 30), (2, None, 'index.ts', 70), (2, None, 'pets.ts', 60), (1, None, 'README.md', 84), (1, None, 'package.json', 96)]
    out = ''
    for i, (depth, chev, _, w) in enumerate(rows):
        bg = f"background:{C['select']};" if i == 2 else ''
        mark = li.icon(chev, 13, C['fg']) if chev else "<div style='width:13px'></div>"
        out += (f"<div style='display:flex;align-items:center;gap:6px;height:24px;padding-left:{8 + depth * 14}px;{bg}'>{mark}"
                f"{bar(w, '#5a5a5a' if i == 2 else '#3d3d3d')}</div>")
    return out


def code():
    lines = [[(70, '#569cd6'), (110, '#4ec9b0'), (160, '#ce9178')], [], [(60, '#569cd6'), (90, '#9cdcfe'), (140, '#ce9178')],
             [(24, None), (180, '#ce9178')], [(24, None), (150, '#ce9178')], [(20, '#d4d4d4')], [],
             [(90, '#c586c0'), (120, '#dcdcaa'), (140, '#4ec9b0')], [(24, None), (70, '#c586c0'), (260, '#ce9178')], [(16, '#d4d4d4')], [],
             [(110, '#9cdcfe'), (200, '#dcdcaa')]]
    out = ''
    for n, parts in enumerate(lines, 1):
        segs = ''.join(f"<div style='width:{w}px;height:8px;border-radius:4px;background:{c or 'transparent'}'></div>" for w, c in parts)
        out += (f"<div style='display:flex;align-items:center;gap:8px;height:22px'>"
                f"<div style='width:34px;text-align:right;padding-right:14px'>{ui(n, 12, '#6e7681')}</div>{segs}</div>")
    return out


def window(editor, side_body, left=260, top=320, width=1080, height=740, overlay=''):
    acts = ''.join(f"<div style='height:48px;display:flex;align-items:center;justify-content:center;"
                   f"{'box-shadow:inset 2px 0 0 #fff;' if a else ''}'>{li.icon(n, 22, '#d7d7d7' if a else '#868686')}</div>"
                   for n, a in [('files', 1), ('search', 0), ('branch', 0), ('run', 0), ('blocks', 0)])
    title = (f"<div style='height:36px;display:flex;align-items:center;justify-content:center;border-bottom:1px solid {C['line']};background:{C['side']}'>"
             f"<div style='width:420px;height:24px;border-radius:6px;background:#2a2a2a;border:1px solid #3c3c3c;display:flex;align-items:center;justify-content:center'>{ui('workspace', 12, C['muted'])}</div></div>")
    return (f"<div class='win' style='left:{left}px;top:{top}px;width:{width}px;height:{height}px;background:{C['editor']};border-radius:14px'>{title}"
            f"<div style='display:flex;height:{height - 36}px'>"
            f"<div style='width:48px;background:{C['side']};border-right:1px solid {C['line']}'>{acts}</div>"
            f"<div style='width:{SIDE}px;background:{C['side']};border-right:1px solid {C['line']};display:flex;flex-direction:column'>{side_body}</div>"
            f"<div style='flex:1;position:relative'>{editor}</div></div>{overlay}</div>")


def editor_body():
    tab = (f"<div style='height:35px;display:flex;background:{C['side']};border-bottom:1px solid {C['line']}'>"
           f"<div style='display:flex;align-items:center;gap:8px;padding:0 14px;background:{C['editor']};border-top:1px solid {C['accent']}'>"
           f"{ui('TS', 10, '#3178c6', 600)}{ui('index.ts')}</div></div>")
    return f"{tab}<div style='padding:10px 0'>{code()}</div>"


def explorer(pets_height=230, pets=ROSTER):
    head = f"<div style='height:35px;display:flex;align-items:center;padding:0 20px'>{ui('EXPLORER', 11, C['muted'], extra='letter-spacing:.04em')}</div>"
    return (f"{head}<div>{tree()}</div><div style='flex:1'></div>{section('OUTLINE')}{section('TIMELINE')}"
            f"{pets_section(height=pets_height, pets=pets)}<div style='height:{740 - 680 + 4}px;background:{C['side']}'></div>")


def hero():
    return window(editor_body(), explorer())


def catalog():
    """The native two-step picker, on its second step: the Anime category."""
    rows = [('gojo', 'Gojo'), ('luffy', 'Luffy'), ('makima', 'Makima'), ('naruto', 'Naruto')]
    items = ''.join(
        f"<div style='display:flex;align-items:center;gap:10px;height:34px;padding:0 10px;border-radius:4px;{'background:' + C['select'] + ';' if i == 2 else ''}'>"
        f"<img class='px' src='{li.anime(k)}' style='width:28px;height:28px'>{ui(n, 14)}</div>"
        for i, (k, n) in enumerate(rows))
    picker = (f"<div style='position:absolute;left:300px;top:42px;width:580px;background:{C['widget']};border:1px solid #3c3c3c;border-radius:8px;"
              f"box-shadow:0 12px 40px rgba(0,0,0,.5);padding:6px 8px 8px'>"
              f"<div style='position:relative;height:26px;display:flex;align-items:center;justify-content:center'>"
              f"<div style='position:absolute;left:4px;top:5px'>{li.icon('chevl', 15, C['fg'])}</div>{ui('Add pet · Anime', 13, C['muted'])}"
              f"<div style='position:absolute;right:6px;top:4px'>{ui('2/2', 12, C['muted'])}</div></div>"
              f"<div style='height:30px;margin:4px 0 6px;border:1px solid {C['accent']};border-radius:4px;background:{C['input']};display:flex;align-items:center;padding:0 10px'>"
              f"{ui('Choose a character · Search by name or #ID', 14, C['muted'])}</div>{items}</div>")
    return window(editor_body(), explorer(), overlay=picker)


def settings():
    def row(name, desc, control):
        return (f"<div style='padding:14px 0 16px'><div>{ui('Pixel Pets: ', 14, C['fg'])}{ui(name, 14, C['fg'], 600)}</div>"
                f"<div style='margin:4px 0 8px'>{ui(desc, 13, C['muted'])}</div>{control}</div>")
    def dropdown(value):
        return (f"<div style='width:300px;height:26px;border:1px solid #3c3c3c;border-radius:2px;background:{C['input']};display:flex;align-items:center;"
                f"justify-content:space-between;padding:0 8px'>{ui(value, 13)}{li.icon('chev', 13, C['fg'])}</div>")
    def check(desc):
        return (f"<div style='display:flex;align-items:center;gap:8px'><div style='width:16px;height:16px;border-radius:3px;background:{C['accent']};"
                f"display:flex;align-items:center;justify-content:center'><svg width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='#fff' stroke-width='3'><path d='M5 12l5 5L20 7'/></svg></div>{ui(desc, 13, C['fg'])}</div>")
    rows = (row('Scene', 'Scene behind the pets.', dropdown('Winter Valley'))
            + row('Scene Theme', 'Day or night version of the scene.', dropdown('VS Code theme'))
            + row('Pet Size', 'Size of the pets.', dropdown('Medium'))
            + row('Movement Speed', 'How fast pets move.', dropdown('Normal'))
            + row('Throw Ball', '', check('Click the scene to throw a ball, or drag to fling it.')))
    search = (f"<div style='height:30px;border:1px solid {C['accent']};border-radius:2px;background:{C['input']};display:flex;align-items:center;padding:0 10px'>"
              f"{ui('@ext:siberiacancode.vscode-pixel-pets', 13)}<div style='margin-left:auto'>{ui('8 Settings Found', 11, C['muted'])}</div></div>")
    nav = (f"<div style='width:170px;padding-top:12px'>{ui('Extensions (8)', 13, C['fg'], extra='display:block;padding:4px 0')}"
           f"{ui('Pixel Pets (8)', 13, C['fg'], extra='display:block;padding:4px 0 4px 16px')}</div>")
    editor = (f"<div style='height:35px;display:flex;background:{C['side']};border-bottom:1px solid {C['line']}'>"
              f"<div style='display:flex;align-items:center;gap:8px;padding:0 14px;background:{C['editor']};border-top:1px solid {C['accent']}'>"
              f"{li.icon('sliders', 14, C['fg'])}{ui('Settings')}</div></div>"
              f"<div style='padding:18px 28px'>{search}<div style='display:flex;gap:24px;margin-top:10px'>{nav}<div style='flex:1'>{rows}</div></div></div>")
    side = (f"<div style='height:35px;display:flex;align-items:center;padding:0 20px'>{ui('EXPLORER', 11, C['muted'], extra='letter-spacing:.04em')}</div>"
            f"<div>{tree()}</div><div style='flex:1'></div>{section('OUTLINE')}{section('TIMELINE')}"
            f"{section('PETS', True, True)}{li.scene('winter-forest', 'dark', SIDE, 230, [(li.anime('makima'), .22, 48, True), (li.animal('dog', 'samoyed'), .5, 24, False), (li.poke('eevee'), .78, 26, False)], radius=0)}"
            f"<div style='height:64px'></div>")
    return window(editor, side, left=160, width=1280)
