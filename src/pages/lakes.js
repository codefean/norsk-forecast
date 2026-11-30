// lakes.js: glacier-dammed and ice-marginal lakes (Andreassen et al. 2022). Lake outlines come
// from a Mapbox tileset; one dot per lake comes from public/GLO_2019_WGS84.csv. Lakes with recorded
// outburst floods (jøkulhlaup) stand out and show the flood years on hover.
import { useEffect } from "react";
import mapboxgl from "mapbox-gl";
import { placeMode } from "./placeMode";
import Papa from "papaparse";

export const LAKE_CSV_URL = `${process.env.PUBLIC_URL}/GLO_2019_WGS84.csv`;
export const LAKE_COLOR = "#6fd3e8";
export const GLOF_COLOR = "#b44dff";

const OUTLINE = { url: "mapbox://mapfean.64gel3ni", sourceLayer: "GLO_2019_WGS84", sourceId: "GLO_2019_WGS84", layerId: "lake-outline" };
const POINTS_SOURCE = "lake-points";
const POINTS_LAYER = "lake-points";
const LAYER_IDS = [OUTLINE.layerId, POINTS_LAYER];

const parseYears = (value) =>
  String(value || "")
    .replace(/[[\]]/g, "")
    .split(",")
    .map((y) => y.trim())
    .filter(Boolean);

const loadLakes = async () => {
  const text = await (await fetch(LAKE_CSV_URL)).text();
  const { data } = Papa.parse(text, { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim() });
  return {
    type: "FeatureCollection",
    features: data
      .map((row) => {
        const lon = parseFloat(row.centroid_lon);
        const lat = parseFloat(row.centroid_lat);
        if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
        const years = parseYears(row.glof_years);
        return {
          type: "Feature",
          geometry: { type: "Point", coordinates: [lon, lat] },
          properties: {
            id: row.bresjoID,
            areaKm2: parseFloat(row.areal_km2),
            glof: String(row.GLOF).toLowerCase() === "true",
            years: years.join(", "),
          },
        };
      })
      .filter(Boolean),
  };
};

const lakeCard = (p) => {
  const area = Number(p.areaKm2);
  return `
    <div class="map-popup-body" style="--accent:${p.glof ? GLOF_COLOR : LAKE_COLOR}">
      <span class="popup-eyebrow">${p.glof ? "Bresjø med jøkulhlaup" : "Bresjø"}</span>
      <h4>Bresjø ${p.id}</h4>
      <div class="popup-stats">
        ${Number.isFinite(area) ? `<div class="popup-stat"><span>Areal</span><strong>${area.toFixed(3).replace(".", ",")} km²</strong></div>` : ""}
        ${p.glof ? `<div class="popup-stat popup-stat-wide"><span>Registrerte jøkulhlaup</span><strong>${p.years || "År ukjent"}</strong></div>` : ""}
      </div>
      <p class="popup-source">Klikk for å zoome inn</p>
    </div>`;
};

export function useLakeLayer({ mapRef, readyMap, show = false }) {
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map) return undefined;
    let cancelled = false;
    const hoverPopup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 12, className: "map-popup map-popup-hover" });

    if (!map.getSource(OUTLINE.sourceId)) map.addSource(OUTLINE.sourceId, { type: "vector", url: OUTLINE.url });
    if (!map.getLayer(OUTLINE.layerId)) {
      map.addLayer({
        id: OUTLINE.layerId,
        type: "line",
        source: OUTLINE.sourceId,
        "source-layer": OUTLINE.sourceLayer,
        layout: { visibility: show ? "visible" : "none" },
        paint: { "line-color": LAKE_COLOR, "line-width": 1.5 },
      });
    }

    loadLakes()
      .then((geojson) => {
        if (cancelled || map.getSource(POINTS_SOURCE)) return;
        map.addSource(POINTS_SOURCE, { type: "geojson", data: geojson });
        map.addLayer({
          id: POINTS_LAYER,
          type: "circle",
          source: POINTS_SOURCE,
          layout: { visibility: show ? "visible" : "none", "circle-sort-key": ["case", ["get", "glof"], 1, 0] },
          paint: {
            "circle-color": ["case", ["get", "glof"], GLOF_COLOR, LAKE_COLOR],
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 6, ["case", ["get", "glof"], 5, 3], 12, ["case", ["get", "glof"], 8, 5]],
            "circle-opacity": ["case", ["get", "glof"], 1, 0.75],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": ["case", ["get", "glof"], 1.5, 0.75],
          },
        });
      })
      .catch((err) => console.error("Kunne ikke laste bresjøer:", err));

    const onEnter = (e) => {
      if (placeMode.active || e.originalEvent?.target !== map.getCanvas()) return;
      map.getCanvas().style.cursor = "pointer";
      const f = e.features?.[0];
      if (f) hoverPopup.setLngLat(f.geometry.coordinates).setHTML(lakeCard(f.properties)).addTo(map);
    };
    const onLeave = () => {
      map.getCanvas().style.cursor = "";
      hoverPopup.remove();
    };
    const onClick = (e) => {
      if (placeMode.active || e.originalEvent?.target !== map.getCanvas()) return;
      const f = e.features?.[0];
      if (f) map.flyTo({ center: f.geometry.coordinates, zoom: 14.5, speed: 1.6 });
    };

    map.on("mouseenter", POINTS_LAYER, onEnter);
    map.on("mouseleave", POINTS_LAYER, onLeave);
    map.on("click", POINTS_LAYER, onClick);

    return () => {
      cancelled = true;
      map.off("mouseenter", POINTS_LAYER, onEnter);
      map.off("mouseleave", POINTS_LAYER, onLeave);
      map.off("click", POINTS_LAYER, onClick);
      hoverPopup.remove();
    };
    // `show` is applied by the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapRef, readyMap]);

  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map) return undefined;
    const apply = () =>
      LAYER_IDS.forEach((id) => map.getLayer(id) && map.setLayoutProperty(id, "visibility", show ? "visible" : "none"));
    apply();
    // the dots arrive a moment after the CSV loads
    map.on("sourcedata", apply);
    return () => map.off("sourcedata", apply);
  }, [mapRef, readyMap, show]);
}
