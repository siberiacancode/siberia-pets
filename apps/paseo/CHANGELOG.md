# Changelog

## 0.8.0

- Updated dog sprites and animations in the shared pet catalog.
- Added falling and held animations for Akita.

## 0.7.0

- New Winter Valley scene in place of Winter Forest, and a sharp full-size Sakura Forest. Your chosen scene stays selected.
- Scene images are about 34% lighter with no visible difference, so the plugin bundle drops from about 13.9 MB to 11.6 MB.
- With reduced motion turned on in your system, pets stroll slowly and agent activity no longer makes them run.
- Long-press no longer removes a pet; tapping a pet throws the ball there instead.
- Clearer description in the plugin catalog and release notes taken from this changelog.
- The source now lives in the Siberia Pets monorepo, and releases are tagged `paseo-v<version>`. The plugin id stays `paseo-pets`, so it updates in place.

## 0.6.0

- Floor strips for all 13 scenes, drawn in front of the pets, so they stand on grass, snow, sand or paving instead of floating. Pets also cast a soft shadow.
- Crisp sprites: no smoothing, sizes rounded to whole screen pixels.
- Scenes open on the middle of their panorama and are never taller than a third of their width.
- New Golden Cavern scene.
- New wide panoramas for 11 scenes, stored as WebP. The bundle shrinks from about 19 MB to 12 MB.
- Scene height setting: compact, normal or tall. Pets and the ball scale with the scene.
- The Pokémon tab comes first in the catalog.
- Square logo with rounded corners and transparent edges.
- Position setting: show the scene at the top or bottom of the sidebar.
- "Show title and buttons" setting to show only the scene.
- Toolbar buttons and tooltips match Paseo's own icon buttons.
- Catalog popover opens next to the toolbar, with tighter spacing and Paseo's hover style.
- Fixed thin lines between repeated scene tiles.
- Listing images and media entries in the manifest.

## 0.5.3

- Cropped empty space above scenes; floor line follows the foreground layer.
- Settings screen shows the running version. `pnpm build` writes `dist/BUILD-INFO.json`.

## 0.5.2

- Searchable catalog popover with National Pokédex order and a shiny filter.
- 12 layered scenes in light and dark versions.
