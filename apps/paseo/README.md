<div align="center">
  <a href="https://paseo.sh/plugins">
    <picture>
      <img alt="Paseo Pets logo" src="images/icon.png" height="128">
    </picture>
  </a>
  <h1>Paseo Pets</h1>

<a href="https://paseo.sh"><img alt="Paseo 0.17.6+" src="https://img.shields.io/badge/paseo-0.17.6%2B-ff9a4d.svg?style=for-the-badge&labelColor=000000"></a>
<a href="https://github.com/siberiacancode/siberia-pets/releases"><img alt="Version" src="https://img.shields.io/github/package-json/v/siberiacancode/siberia-pets?filename=apps%2Fpaseo%2Fpackage.json&style=for-the-badge&labelColor=000000&color=ff9a4d&label=version"></a>
<a href="https://paseo.sh/plugins"><img alt="Paseo plugin" src="https://img.shields.io/badge/Paseo%20plugin-blueviolet.svg?style=for-the-badge&labelColor=000000"></a>

</div>

Paseo Pets brings a **tiny animated world** to your Paseo sidebar. Pick from **hundreds of pets**, drop them into one of **13 pixel-art scenes** with light and dark versions, and let them walk, play with a ball and **react to your agents** while you work 🐾

![Paseo Pets in the sidebar](images/01-sidebar.webp)

## Getting Started

Install **Paseo Pets** from the [Paseo plugin registry](https://paseo.sh/plugins), then open **Settings → Plugins → Paseo Pets** to choose a scene and position. Add pets with the **+** button above the scene.

## Features

- Anime characters, animals and hundreds more in one searchable catalog, with colour and shiny variants
- 13 scenes, each in light and dark, following your Paseo theme
- Top or bottom of the sidebar, with or without the title and buttons
- Three scene heights: compact, normal and tall
- Ball play, four creature sizes, three speeds
- Optional reactions to agent activity: pets run while agents work and stop when they need you
- Pet leaderboard, shared achievements and a personal work history for each pet
- Respects reduced motion: pets slow down when your system asks for less movement

![Catalog](images/02-catalog.webp)

![Settings](images/03-settings.webp)

![Scenes](images/04-scenes.webp)

## Pet stats and privacy

Select the bar chart next to Settings or choose **Open pet statistics** in the Command Center.
Rank pets by distance, active time or balls caught. The leaderboard refreshes every five seconds.
Each full step counts as one metre. Distances switch to kilometres at 1 km.

The three closest achievements appear under the leaderboard. Use **Show all 24 achievements**
to see every goal and **Show less** to collapse the list.
Select any achievement to see its badge, unlock condition, progress and how much is left.

Select a pet in the leaderboard to see when it joined,
how often you’ve petted it and where it has spent the most time. Use the arrows to switch profiles.

**Working together** shows the projects, work sessions, completed requests and favorite
model for that pet. A pet joins in from the first request you start after adding it.
Removing a pet clears its profile and keeps its contribution to shared achievements.

The plugin stores work history locally and never saves conversations.
See [Data access](OVERVIEW.md#data-access) for details.

## Credits

Pokémon sprites are © The Pokémon Company, Nintendo and Game Freak. Anime characters belong to their creators and publishers. Paseo Pets is a fan project and is not affiliated with or endorsed by them.

The Animals collection includes original sprites made for Siberia Pets and Finley © Microsoft (MIT). Credits and license notices are in [`packages/assets/licenses`](../../packages/assets/licenses) and ship with the plugin. Source and other plugins: [Siberia Pets](../../README.md).

## Other plugins

- [Pixel Pets for VS Code](../../apps/vscode/README.md)
- [Pets for Orca](../../apps/orca/README.md)
- [Siberia Pets Web](../web/README.md)
- [All of Siberia Pets](../../README.md)
