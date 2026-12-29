# Overworld

A small 3D planet where each region is a different design style. Spin the globe, pick a region, and play its game. Works with one thumb on a phone, or with a mouse or keyboard on a computer.

| Region | Style | Game |
|---|---|---|
| **Crimson Keep** | Crimson retro pixel art | Tap to leap between the walls and climb from the metro to the moon |
| **AquaOS 7** | Frutiger Aero | Steer the goldfish, pop bubbles to clear the water, dodge the pop-ups |
| Under the clouds | Not yet | Unlocks when a new world is added |

## Run it

There is nothing to build. Serve the folder and open it:

```
npx http-server .
```

## Add a world

1. Put its page in a new folder. Load `shared/world.js` for the globe button, sound and best scores.
2. In `worlds.js`, give one of the locked regions an `id`, `name`, `line`, `page` and `save` key.
3. In `globe/globe.js`, add what stands on that region to `looks`. In `globe/styles.css`, dress the card and sky for that `id`, and add its `sky-` layer to `index.html`.

## Credits

The Frutiger Aero photos come from the [Frutiger Aero Archive](https://frutigeraeroarchive.org/) and are used as reference material, not for commercial use. [three.js](https://threejs.org) (MIT) draws the globe. The Crimson Keep art is all drawn in code.
