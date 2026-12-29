# Overworld

A small 3D planet where each region is a different design style. Spin the globe, pick a region, and play its game. Works with one thumb on a phone, or with a mouse or keyboard on a computer.

| Region | Style | Game |
|---|---|---|
| **Crimson Keep** | Crimson retro pixel art | Tap to leap between the walls, up eight rooms that each bring a new danger, to the dragon and the moon |
| **AquaOS 7** | Frutiger Aero | Swim into each pop-up's red ✕ to close it, beat the installers, and rise from the reef to the aurora |
| Under the clouds | Not yet | Unlocks when a new world is added |

## Run it

There is nothing to build. Serve the folder and open it:

```
npx http-server .
```

## Add a world

1. Put its page in a new folder. Load `shared/world.js` for the globe button, sound, music, goals, the daily run and best scores.
2. In `worlds.js`, give one of the locked regions an `id`, `name`, `line`, `page`, `save` key (best score), `goals` key and `of` (how many goals).
3. In `globe/globe.js`, add what stands on that region to `looks`. In `globe/styles.css`, dress the card and sky for that `id`, and add its `sky-` layer to `index.html`.

## Credits

[three.js](https://threejs.org) (MIT) draws the globe. All the art, music and sound is made in code.
