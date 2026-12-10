# Paseo Pets

A small animated scene in the Paseo sidebar where pets walk, run, sit and play while you work
with your agents.

## How it works

Add pets from a searchable catalog, or spawn a random one. They move around the scene on their
own and stand on the ground of each scene. Click an empty spot to throw a ball and they chase it.
With reduced motion on in your system, pets move slowly and calmly.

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

Settings and your pets are saved in Paseo's settings on the selected host. When "React to agent
activity" is on, the plugin reads the status of agents on that host to change how pets move. It
does not send messages to agents, make network requests or download anything. All images ship
with the plugin.

## Requirements

Paseo 0.17.6 or later.
