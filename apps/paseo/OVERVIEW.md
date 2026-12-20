# Paseo Pets

A small animated scene in the Paseo sidebar where pets walk, run, sit and play while you work
with your agents.

## How it works

Add pets from a searchable catalog, or spawn a random one. They move around the scene on their
own and stand on the ground of each scene. Click an empty spot to throw a ball and they chase it.
With reduced motion on in your system, pets move slowly and calmly.

Open **Pet stats** with the bar chart next to Settings or choose **Open pet statistics** in the
Command Center. Sort the leaderboard by distance, active time or balls caught. Select a pet
to see its profile, including times petted and favorite location. The arrows
switch profiles in ranking order.

Activity updates every five seconds while the screen is open. Each full step counts as one metre,
including steps from earlier versions. A combined distance of 1 km unlocks **On the move**.

The three closest achievements appear below the leaderboard. **Show all 24 achievements**
expands the full list in place. **Show less** returns to the preview. Select any achievement
to see its unlock condition and remaining progress. A location counts after
one pet spends a minute there. Removing a pet clears its profile and keeps the totals and
personal bests needed for shared achievements on that host.

The catalog has dogs, foxes and other animals in several colours, and Pokémon from generations
I–V with shiny forms. There are 13 pixel-art scenes, from Winter Valley to Cyberpunk City, each in
a light and a dark version that follows your Paseo theme.

## Settings

Open Settings → Plugins → Paseo Pets.

- Position: top or bottom of the sidebar. The order inside the bottom section is set in Paseo's
  appearance settings.
- Show title and buttons: turn off to show only the scene.
- Scene, scene theme, scene height and creature size.
- Movement speed, ball play, and reactions to agent activity.
- Random spawn pool, maximum number of pets and shiny probability.

## Data access

Paseo stores the roster, preferences and each pet's progress in the selected host's plugin
settings. **React to agent activity** controls movement only.

**Working together** credits a completed foreground request to each pet in the roster
from start to finish, even if the sidebar is closed. A gap of 30 minutes or more
between completions starts a new work session. Projects count once across workspaces.
The favorite model is the one with the most completed requests for that pet.
The plugin reads project and model information from workspace and agent snapshots
when available. Old host totals cannot be attributed to individual pets and stay separate.

The daemon saves per-pet counters, model names, the last completion time and hashed
identifiers for pets, projects, agents and requests in `$PASEO_HOME/paseo-pets/pet-work.json`
(normally `~/.paseo/paseo-pets/pet-work.json`). A profile receives only the selected pet's
summary. The leaderboard receives the best individual counts of projects, sessions and
completed requests. These three counters remain after a pet leaves. The plugin does not store prompts, replies, tool inputs, permission details
or workspace paths. It sends no messages to agents or external services.
All images ship with the plugin.

## Requirements

Paseo 0.17.6 or later.
