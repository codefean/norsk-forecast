// glaciers.js: glacier outlines for mainland Norway and Svalbard (RGI 7.0, Mapbox tilesets),
// with a hover highlight and name card. Visibility is controlled from the map page.
import { useEffect } from "react";
import mapboxgl from "mapbox-gl";
import { placeMode } from "./placeMode";
import { ZONE_LAYER_IDS, EVENT_LAYER_IDS } from "./landslide";

export const GLACIER_SOURCES = [
  { url: "mapbox://mapfean.bmdn0gwv", sourceLayer: "scandi_glaciers2", sourceId: "glaciers_scandi", fillId: "glacier-fill-scandi", highlightId: "glacier-hover-scandi" },
  { url: "mapbox://mapfean.38aaq5bo", sourceLayer: "svallbard_glaciers2", sourceId: "glaciers_svalbard", fillId: "glacier-fill-svalbard", highlightId: "glacier-hover-svalbard" },
];

export const GLACIER_COLOR = "#2ba0ff";

const FILL_IDS = GLACIER_SOURCES.map((s) => s.fillId);
const ALL_IDS = GLACIER_SOURCES.flatMap((s) => [s.fillId, s.highlightId]);
const NO_MATCH = ["==", ["get", "glims_id"], ""];

export const glacierName = (props = {}) => {
  const name = (props.glac_name || props.GLAC_NAME || "").trim();
  if (name) return name;
  if (props.glims_id) return `Isbre ${String(props.glims_id).trim()}`;
  return "Navnløs isbre";
};

const glacierCard = (props = {}) => {
  const area = Number(props.area_km2);
  const slope = Number(props.slope_deg);
  const zmax = Number(props.zmax_m);
  const stats = [
    Number.isFinite(area) && `<div class="popup-stat"><span>Areal</span><strong>${area.toFixed(2).replace(".", ",")} km²</strong></div>`,
    Number.isFinite(slope) && `<div class="popup-stat"><span>Helning</span><strong>${slope.toFixed(1).replace(".", ",")}°</strong></div>`,
    Number.isFinite(zmax) && `<div class="popup-stat"><span>Høyeste punkt</span><strong>${Math.round(zmax)} moh.</strong></div>`,
  ]
    .filter(Boolean)
    .join("");
  return `
    <div class="map-popup-body" style="--accent:${GLACIER_COLOR}">
      <span class="popup-eyebrow">Isbre</span>
      <h4>${glacierName(props).replace(/</g, "&lt;")}</h4>
      ${stats ? `<div class="popup-stats popup-stats-3">${stats}</div>` : ""}
    </div>`;
};

export function useGlacierLayer({ mapRef, readyMap, show = true }) {
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map) return undefined;

    GLACIER_SOURCES.forEach(({ url, sourceId, sourceLayer, fillId, highlightId }) => {
      if (!map.getSource(sourceId)) map.addSource(sourceId, { type: "vector", url });
      if (!map.getLayer(fillId)) {
        map.addLayer({
          id: fillId,
          type: "fill",
          source: sourceId,
          "source-layer": sourceLayer,
          paint: { "fill-color": GLACIER_COLOR, "fill-opacity": 0.35 },
        });
      }
      if (!map.getLayer(highlightId)) {
        map.addLayer({
          id: highlightId,
          type: "line",
          source: sourceId,
          "source-layer": sourceLayer,
          filter: NO_MATCH,
          paint: { "line-color": "#ffffff", "line-width": 2 },
        });
      }
    });

    const hoverPopup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 12, className: "map-popup map-popup-hover" });
    let clickPopup = null;

    const glacierAt = (point) => {
      if (map.getLayoutProperty(FILL_IDS[0], "visibility") === "none") return null;
      // a hazard zone or landslide event at this spot takes priority (it has its own popup)
      const hazardLayers = [...EVENT_LAYER_IDS, ...ZONE_LAYER_IDS].filter(
        (id) => map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none",
      );
      if (hazardLayers.length && map.queryRenderedFeatures(point, { layers: hazardLayers }).length) return null;
      return map.queryRenderedFeatures(point, { layers: FILL_IDS })[0] || null;
    };

    const setHighlight = (id) => {
      GLACIER_SOURCES.forEach(({ highlightId }) =>
        map.setFilter(highlightId, id ? ["==", ["get", "glims_id"], id] : NO_MATCH),
      );
    };

    const onMove = (e) => {
      if (placeMode.active) return;
      // over a pin or another popup rather than the map itself
      const feature = e.originalEvent?.target === map.getCanvas() ? glacierAt(e.point) : null;
      if (!feature) {
        setHighlight(null);
        hoverPopup.remove();
        return;
      }
      setHighlight(feature.properties?.glims_id || null);
      hoverPopup.setLngLat(e.lngLat).setHTML(glacierCard(feature.properties)).addTo(map);
    };

    const onClick = (e) => {
      // ignore clicks on pins and popups, and while a place is being marked
      if (placeMode.active || e.originalEvent?.target !== map.getCanvas()) return;
      const feature = glacierAt(e.point);
      if (!feature) return;
      hoverPopup.remove();
      if (clickPopup) clickPopup.remove();
      clickPopup = new mapboxgl.Popup({ closeButton: true, closeOnClick: true, offset: 12, className: "map-popup" })
        .setLngLat(e.lngLat)
        .setHTML(glacierCard(feature.properties))
        .addTo(map);
    };

    const onLeave = () => {
      setHighlight(null);
      hoverPopup.remove();
    };

    const hasHover = window.matchMedia("(hover: hover)").matches;
    if (hasHover) map.on("mousemove", onMove);
    map.on("click", onClick);
    // keep the canvas: on leaving the page the map is removed before this cleanup runs
    const canvas = map.getCanvas();
    canvas.addEventListener("mouseleave", onLeave);

    return () => {
      map.off("mousemove", onMove);
      map.off("click", onClick);
      canvas.removeEventListener("mouseleave", onLeave);
      hoverPopup.remove();
      if (clickPopup) clickPopup.remove();
    };
  }, [mapRef, readyMap]);

  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map) return;
    ALL_IDS.forEach((id) => map.getLayer(id) && map.setLayoutProperty(id, "visibility", show ? "visible" : "none"));
  }, [mapRef, readyMap, show]);
}
