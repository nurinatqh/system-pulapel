import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.heat";

// Lightweight canvas heatmap — handles tens of thousands of points smoothly
// since it never creates DOM nodes per point (unlike marker layers).
export default function HeatmapLayer({ points, visible }) {
  const map = useMap();

  useEffect(() => {
    if (!visible || !points || points.length === 0) return undefined;

    const layer = L.heatLayer(points, {
      radius: 18,
      blur: 22,
      maxZoom: 14,
      minOpacity: 0.35,
      gradient: {
        0.2: "#4FB6D6",
        0.4: "#0B5FA5",
        0.65: "#C98A2B",
        1.0: "#C0473E",
      },
    });
    layer.addTo(map);

    return () => {
      map.removeLayer(layer);
    };
  }, [map, points, visible]);

  return null;
}
