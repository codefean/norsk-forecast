// transport.js: main roads and ferry links (NVDB, via Kartverket) and railway lines (Bane NOR),
// drawn from Kartverket's WMS services as raster tiles over the hazard zones.
import { useEffect } from "react";

const wmsTiles = (service, layers) =>
  `https://wms.geonorge.no/skwms1/${service}?service=WMS&request=GetMap&version=1.3.0` +
  `&layers=${layers}&styles=&format=image/png&transparent=true` +
  `&crs=EPSG:3857&width=256&height=256&bbox={bbox-epsg-3857}`;

export const TRANSPORT_LAYERS = [
  {
    id: "roads-nvdb",
    label: "Hovedveger og ferjer",
    source: "NVDB via Kartverket",
    color: "#ffd166",
    tiles: wmsTiles("wms.vegnett2", "europaveg,riksveg,fylkesveg,bilferjestrekning"),
    attribution: "Veger: Kartverket / Statens vegvesen (NVDB)",
  },
  {
    id: "rail-banenor",
    label: "Jernbane",
    source: "Bane NOR",
    color: "#e5e5e5",
    tiles: wmsTiles("wms.banenettverk", "banelenke_medium,stasjonsnode"),
    attribution: "Jernbane: Bane NOR SF (NLOD)",
  },
];

// Above the hazard zones, below the landslide event points
const BEFORE_LAYER = "avalanche_events";

export function useTransportLayers({ mapRef, readyMap, visible }) {
  // Add once the map is ready
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map) return;
    TRANSPORT_LAYERS.forEach((layer) => {
      if (!map.getSource(layer.id)) {
        map.addSource(layer.id, { type: "raster", tiles: [layer.tiles], tileSize: 256, attribution: layer.attribution });
      }
      if (!map.getLayer(layer.id)) {
        map.addLayer(
          {
            id: layer.id,
            type: "raster",
            source: layer.id,
            minzoom: 6,
            layout: { visibility: "none" },
            paint: { "raster-opacity": 0.9 },
          },
          map.getLayer(BEFORE_LAYER) ? BEFORE_LAYER : undefined,
        );
      }
    });
  }, [mapRef, readyMap]);

  // Show or hide
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map) return;
    TRANSPORT_LAYERS.forEach(
      (layer) => map.getLayer(layer.id) && map.setLayoutProperty(layer.id, "visibility", visible[layer.id] ? "visible" : "none"),
    );
  }, [mapRef, readyMap, visible]);
}
