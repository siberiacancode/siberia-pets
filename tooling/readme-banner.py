"""Render the Siberia Pets banner for the root README (1600x640) from the shared sprites and scenes.

    python3 tooling/readme-banner.py packages/assets/branding/banner.png
"""
import importlib.util
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1]).resolve()
spec = importlib.util.spec_from_file_location('slides_base', Path(__file__).parent / 'slides' / 'base.py')
li = importlib.util.module_from_spec(spec)
spec.loader.exec_module(li)

W, H = 1600, 640


def banner():
    pets = [
        (li.anime('makima'), .3, 108, False),
        (li.animal('dog', 'samoyed'), .5, 54, True),
        (li.poke('charizard'), .7, 124, True),
    ]
    logo = (li.ROOT / 'packages/assets/branding/icon.png').as_uri()
    css = li.CSS.replace(f'height: {li.H}px', f'height: {H}px')
    body = (f"<div class='brand'><img src='{logo}'>Siberia Pets</div>"
            f"<h1>Pixel pets for <em>your coding tools</em></h1>"
            f"<div class='sub'>They walk, play and keep you company while you work.</div>"
            f"<div style='position:absolute;left:180px;top:300px;border-radius:18px;box-shadow:0 40px 120px rgba(0,0,0,.55)'>"
            f"{li.scene('ancient-ruins', 'dark', 1240, 280, pets, radius=18)}</div>")
    return (f"<!doctype html><html><head><meta charset='utf-8'><style>{css}</style></head><body><div class='stage'><div class='grid'></div>"
            f"{body}</div></body></html>")


if __name__ == '__main__':
    OUT.parent.mkdir(parents=True, exist_ok=True)
    html = OUT.with_suffix('.html')
    html.write_text(banner())
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--allow-file-access-from-files'])
        pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
        pg.goto(html.as_uri())
        pg.wait_for_load_state('networkidle')
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT))
        b.close()
    html.unlink()
    print('rendered', OUT)
