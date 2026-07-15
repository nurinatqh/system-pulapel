// Small GeoJSON helpers — no turf dependency needed for what this map uses.

// Walks any Polygon/MultiPolygon coordinate tree and returns a Leaflet-style
// bounds array [[south, west], [north, east]]. Uses a running min/max loop
// instead of Math.min(...bigArray) since some Pahang district polygons have
// several thousand vertices (spreading that many args is unnecessary risk).
export function boundsOfGeometry(geometry) {
  let minLat = Infinity, minLng = Infinity, maxLat = -Infinity, maxLng = -Infinity;

  function walk(node) {
    if (typeof node[0] === "number") {
      const [lng, lat] = node;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      return;
    }
    for (const child of node) walk(child);
  }

  walk(geometry.coordinates);
  return [[minLat, minLng], [maxLat, maxLng]];
}

// Bounds covering every feature in a FeatureCollection (i.e. all of Pahang).
export function boundsOfFeatureCollection(fc) {
  let minLat = Infinity, minLng = Infinity, maxLat = -Infinity, maxLng = -Infinity;
  for (const feature of fc.features) {
    const [[s, w], [n, e]] = boundsOfGeometry(feature.geometry);
    if (s < minLat) minLat = s;
    if (n > maxLat) maxLat = n;
    if (w < minLng) minLng = w;
    if (e > maxLng) maxLng = e;
  }
  return [[minLat, minLng], [maxLat, maxLng]];
}

export function findDistrictFeature(fc, daerah) {
  if (!fc || !daerah) return null;
  return fc.features.find((f) => f.properties.DISTRICT === daerah) || null;
}
