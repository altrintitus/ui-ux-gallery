/* Every region on the globe. To open a new world: give a locked region an id, name, style, line and page,
   then add its look under the same id in globe/globe.js and globe/styles.css. */
window.WORLDS = [
  { id: 'crimson-keep', name: 'Crimson Keep', style: 'Crimson pixel art', line: 'Leap up a haunted tower, room by room, to the wyrm and the moon.', page: 'pixel-gothic/index.html', save: 'keep2', goals: 'keep', of: 9, lat: 14, lon: -31 },
  { id: 'aqua-os', name: 'AquaOS 7', style: 'Frutiger Aero', line: 'Close the pop-ups, free the fish, and rise from the reef to the aurora.', page: 'frutiger-aero/index.html', save: 'aqua2', goals: 'aqua', of: 9, lat: 10, lon: 31 },
  { lat: -12, lon: 92 }, { lat: 16, lon: 152 }, { lat: -12, lon: 212 }, { lat: 10, lon: 270 }
];
