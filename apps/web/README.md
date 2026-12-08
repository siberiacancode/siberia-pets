<div align="center">
  <img alt="Siberia Pets logo" src="../../packages/assets/branding/icon.png" height="128">
  <h1>Siberia Pets Web</h1>
</div>

Pixel pets for your stream: build a scene in your browser and add it to OBS as a Browser Source 🐾

Choose pets from the shared Siberia Pets catalog, pick a scene, and copy a link to your widget.

The Open Graph preview uses `SITE_URL` at build time (default: `https://siberiacancode.dev`).
Set it to the public site origin when building for another domain; runtime environment variables do not change the exported HTML.

![Siberia Pets](../../packages/assets/branding/banner.png)

## Getting Started

Open the builder at `/pets/`, add pets, choose a background, and copy the widget link. In OBS, create a **Browser Source** and paste the link. Set its width and height to fit your stream layout. Copy a new link into OBS whenever you change the widget settings.

## Features

- Anime characters, animals, and Pokémon in a searchable catalog; up to 20 pets per widget
- 13 pixel-art scenes in light and dark variants, plus a transparent background
- Four pet sizes and three movement speeds
- Live scene preview and a shareable widget link for OBS or a browser
- Interface available in English, Russian, and Chinese

## Credits

Pokémon sprites are © The Pokémon Company, Nintendo and Game Freak. Anime characters belong to their creators and publishers. Siberia Pets is a fan project and is not affiliated with or endorsed by them.

Animal sprites come from [VS Code Pets](https://github.com/tonybaloney/vscode-pets) (MIT), and Finley is © Microsoft (MIT). Their licenses are in [`packages/assets/licenses`](../../packages/assets/licenses). The code is [MIT](../../LICENSE) licensed.

## Other apps

- [Paseo Pets](../paseo/README.md)
- [Pixel Pets for VS Code](../vscode/README.md)
- [Pets for Orca](../orca/README.md)
