import { esc, icon, failed } from './states.js';
import { place } from '../state.js';

function mapView(c) {
  return `<div class="map" role="region" aria-label="Map of ${esc(c.name)}">
    <div class="map-tiles"></div>
    <div class="map-zoom">
      <button data-action="zoom-in" aria-label="Zoom in">+</button>
      <button data-action="zoom-out" aria-label="Zoom out">−</button>
    </div>
    <span class="marker">${icon('MapPin', 32)}</span>
    <a class="credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>
  </div>
  <a class="text-btn" target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/?mlat=${c.lat}&amp;mlon=${c.lon}#map=12/${c.lat}/${c.lon}">Open in OpenStreetMap ${icon('ExternalLink', 15)}</a>`;
}

// A map is a grid of 256px images. Draw only the squares visible around the city.
// The slippy-map projection converts longitude and latitude to fractional tile positions.
function drawMap(map, zoom = 12) {
  if (!map || !map.clientWidth) return;
  const c = place();
  map.dataset.zoom = zoom;
  map.querySelector('[data-action="zoom-in"]').disabled = zoom >= 16;
  map.querySelector('[data-action="zoom-out"]').disabled = zoom <= 4;
  const layer = map.querySelector('.map-tiles');
  const size = 2 ** zoom;
  const lat = (Math.min(85, Math.max(-85, c.lat)) * Math.PI) / 180;
  const x = ((c.lon + 180) / 360) * size;
  const y = ((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2) * size;
  const left = Math.round(x * 256 - map.clientWidth / 2);
  const top = Math.round(y * 256 - map.clientHeight / 2);
  layer.replaceChildren();
  if (location.protocol === 'file:') {
    layer.textContent = 'Use the map link below or run TripWise on localhost to see the map here.';
    return;
  }
  for (let col = Math.floor(left / 256); col * 256 < left + map.clientWidth; col++) {
    for (let row = Math.floor(top / 256); row * 256 < top + map.clientHeight; row++) {
      if (row < 0 || row >= size) continue;
      const tile = document.createElement('img');
      tile.alt = '';
      tile.loading = 'lazy';
      tile.width = tile.height = 256;
      tile.style.left = col * 256 - left + 'px';
      tile.style.top = row * 256 - top + 'px';
      tile.addEventListener('error', () => {
        if (layer.contains(tile)) layer.innerHTML = failed('Map unavailable.', 'map-retry');
      });
      tile.src = `https://tile.openstreetmap.org/${zoom}/${(col + size) % size}/${row}.png`;
      layer.append(tile);
    }
  }
}
window.addEventListener('resize', () => {
  document.querySelectorAll('.map').forEach((map) => drawMap(map, Number(map.dataset.zoom) || 12));
});

export { drawMap, mapView };
