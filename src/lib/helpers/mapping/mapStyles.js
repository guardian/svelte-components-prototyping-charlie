// Named basemap styles for MapLibre maps.
//
//   "graphics": a plain basemap for putting data on top of. Flat grey land,
//               no hillshade, no park, woodland or residential shading.
//   "topo":     the full basemap, with hillshade and more land detail.
//
// Both are built from the same style file, so they share fonts, roads, labels
// and water and stay in step when that file changes.
import baseStyle from '$lib/mapstyles/graphics.json';

/** @typedef {'graphics' | 'topo'} MapStyleName */

export const MAP_STYLE_NAMES = /** @type {const} */ (['graphics', 'topo']);
export const DEFAULT_MAP_STYLE = 'graphics';

// Land colour for the "graphics" style
const GRAPHICS_BACKGROUND_COLOUR = '#f3f3f3';
// Land-cover layers hidden in the "graphics" style
const GRAPHICS_HIDDEN_LAYERS = [
  'landuse_residential',
  'landcover_grass',
  'landuse_grass',
  'landuse_wood',
];

/**
 * @param {import('maplibre-gl').StyleSpecification} style
 * @returns {import('maplibre-gl').StyleSpecification}
 */
function simplifyStyle(style) {
  const layers = style.layers
    .filter(
      (layer) =>
        layer.type !== 'hillshade' && GRAPHICS_HIDDEN_LAYERS.indexOf(layer.id) === -1,
    )
    .map((layer) =>
      layer.type === 'background'
        ? {
            ...layer,
            paint: { ...layer.paint, 'background-color': GRAPHICS_BACKGROUND_COLOUR },
          }
        : layer,
    );

  // Drop the elevation tiles too: only the hillshade uses them
  /** @type {import('maplibre-gl').StyleSpecification['sources']} */
  const sources = {};
  for (const id in style.sources) {
    if (style.sources[id].type !== 'raster-dem') sources[id] = style.sources[id];
  }

  return { ...style, layers, sources };
}

/**
 * Returns the MapLibre style for a style name. Unknown names fall back to
 * "graphics" with a console warning.
 * @param {string | undefined} name
 * @returns {import('maplibre-gl').StyleSpecification}
 */
export function getMapStyle(name) {
  const style = /** @type {import('maplibre-gl').StyleSpecification} */ (
    /** @type {unknown} */ (baseStyle)
  );

  if (name === 'topo') return style;
  if (name !== undefined && name !== 'graphics') {
    console.warn(
      `Unknown map style "${name}", using "${DEFAULT_MAP_STYLE}". Use one of: ${MAP_STYLE_NAMES.join(', ')}`,
    );
  }
  return simplifyStyle(style);
}
