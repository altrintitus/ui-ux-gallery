/* Every region on the globe. To open a new world: give a locked region an id, name, style, line and page,
   then add its look under the same id in globe/globe.js and globe/styles.css. */
window.WORLDS = [
  { id: 'crimson-keep', name: 'Crimson Keep', style: 'Crimson pixel art', line: 'Climb from the metro to the moon. One thumb is enough.', page: 'pixel-gothic/index.html', save: 'keep', unit: 'm', lat: 14, lon: -31 },
  { id: 'aqua-os', name: 'AquaOS 7', style: 'Frutiger Aero', line: 'Swim, pop bubbles, and clear the murky water.', page: 'frutiger-aero/index.html', save: 'aqua', unit: ' points', lat: 10, lon: 31 },
  { lat: -12, lon: 92 }, { lat: 16, lon: 152 }, { lat: -12, lon: 212 }, { lat: 10, lon: 270 }
];
