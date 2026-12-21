<div align="center">
  <img alt="Pixel Pets logo" src="https://raw.githubusercontent.com/siberiacancode/siberia-pets/main/apps/vscode/images/icon.png" height="128">
  <h1>Pixel Pets</h1>
</div>

Pixel pets that walk and play in a tiny world in your VS Code sidebar 🐾

Pick from hundreds of pets, drop them into one of 13 pixel-art scenes with light and dark versions, and let them play while you work.

![Pixel Pets in the Explorer](https://raw.githubusercontent.com/siberiacancode/siberia-pets/main/apps/vscode/images/01-sidebar.webp)

## Getting Started

Open the **Pets** section in the Explorer. Add pets with **+** in its title bar, or try the shuffle button for a random one. Click the scene to throw a ball.

Use **Choose scene** in the title bar to open the gallery in an editor tab. Click a preview to apply it immediately. **Auto** follows the VS Code theme. **Light** and **Dark** change the lighting in both the gallery and the Pets sidebar.

The graph button opens **Pet statistics** in an editor tab.

- Statistics refresh every five seconds. Each full step counts as one metre. At 1,000 metres the display switches to kilometres.
- Rank the pets in your scene by distance, active time or balls caught. Select a column heading to change the ranking, or use the dropdown in a narrow editor.
- Select a pet to see active time, distance, catches, pats and your work together. Its favorite location is the background where it has spent the most time. Use **Leaderboard** or Escape to return to the list.
- The leaderboard previews the three closest goals. **Show all 24 achievements** expands the list in place. **Show less** collapses it.
- Select any achievement to see its badge, unlock condition, progress and how much is left.
- All pets contribute to **Shared achievements**. Distance and catches count even after a pet leaves the scene. The first pet’s arrival starts the clock for **A week together**.

### Working together

While the Pets view is visible, edits in the focused editor count for each pet in the scene. A session starts with the first edit and restarts after 30 minutes without edits. Each workspace folder you edit files in counts as one project. The most frequently edited language becomes the pet’s favorite.

**Lines added** counts increases in line count in edited ranges, including pastes. Undo and redo are skipped. Formatting can also contribute.

Progress stays local to this VS Code installation. The extension stores counters, dates, language IDs and hashed project identifiers. It does not store file contents or project paths. Existing pets keep their lifetime totals.

## Features

- Anime characters, animals and hundreds more in one catalog with colour and shiny variants: search by name or #ID
- 13 scenes, each in light and dark, following your VS Code theme
- Four pet sizes, three speeds, ball play
- Drag the section to any sidebar or the bottom panel; the scene fits its size
- Respects reduced motion
- Options in Settings → Extensions → Pixel Pets; your pets sync with Settings Sync

![Catalog](https://raw.githubusercontent.com/siberiacancode/siberia-pets/main/apps/vscode/images/02-catalog.webp)

![Settings](https://raw.githubusercontent.com/siberiacancode/siberia-pets/main/apps/vscode/images/03-settings.webp)

![Scenes](https://raw.githubusercontent.com/siberiacancode/siberia-pets/main/apps/vscode/images/04-scenes.webp)

## Commands

- **Pixel Pets: Add pet**, **Random pet**, **Remove pets**, **Remove all pets**, **Throw ball**, **Choose scene**, **Pet statistics**, **Settings**

## Credits

Pokémon sprites are © The Pokémon Company, Nintendo and Game Freak. Anime characters belong to their creators and publishers. Pixel Pets is a fan project and is not affiliated with or endorsed by them, or by Microsoft.

The Animals collection includes original sprites made for Siberia Pets. Credits and license notices ship with the extension in `licenses/`. Source and other plugins: [Siberia Pets](https://github.com/siberiacancode/siberia-pets).

## Other plugins

- [Paseo Pets](https://github.com/siberiacancode/siberia-pets/blob/main/apps/paseo/README.md)
- [Pets for Orca](https://github.com/siberiacancode/siberia-pets/blob/main/apps/orca/README.md)
- [Siberia Pets Web](https://github.com/siberiacancode/siberia-pets/blob/main/apps/web/README.md)
- [All of Siberia Pets](https://github.com/siberiacancode/siberia-pets/blob/main/README.md)
