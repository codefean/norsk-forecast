// landslide.js: NVE hazard zones and historical landslide events (Mapbox vector tilesets),
// with hover and click popups. Visibility is controlled from the map page.
import { useEffect } from "react";
import mapboxgl from "mapbox-gl";
import { placeMode } from "./placeMode";

// NVE Skredfaresoner (the pre-2026 version, since replaced by "Faresonekart for skred i bratt terreng"),
// by return period. The zones are nested: 1/5000 contains 1/1000, which contains 1/100.
export const HAZARD_ZONES = [
  {
    key: "100",
    label: "Høy fare (1/100)",
    short: "1/100 år",
    color: "#d73027",
    description:
      "Hyppige skred. Årlig sannsynlighet omtrent 1 % (sikkerhetsklasse S1). Ny bebyggelse og kritisk infrastruktur bør unngås.",
    tilesets: [{ url: "mapbox://mapfean.93jc9gj8", sourceLayer: "hazard_zone_100", sourceId: "landslide_hazard_100", opacity: 0.5 }],
  },
  {
    key: "1000",
    label: "Middels fare (1/1000)",
    short: "1/1000 år",
    color: "#fc8d59",
    description:
      "Skred forekommer av og til. Årlig sannsynlighet omtrent 0,1 % (S2). Krever vurdering ved varige bygg og infrastruktur.",
    tilesets: [{ url: "mapbox://mapfean.cvo7tf77", sourceLayer: "hazard_zone_1000", sourceId: "landslide_hazard_1000", opacity: 0.5 }],
  },
  {
    key: "5000",
    label: "Lav fare (1/5000)",
    short: "1/5000 år",
    color: "#fee090",
    description: "Svært sjeldne, ekstreme skred. Årlig sannsynlighet omtrent 0,02 % (S3).",
    tilesets: [{ url: "mapbox://mapfean.08wlzd44", sourceLayer: "hazard_zone_5000", sourceId: "landslide_hazard_5000", opacity: 0.4 }],
  },
];

export const EVENTS = {
  label: "Skredhendelser",
  color: "#f781bf",
  description: "Registrerte steinsprang, jordskred, flomskred og andre skred fra NVEs skredhendelsesdatabase.",
  tilesets: [{ url: "mapbox://mapfean.7ofhn7xh", sourceLayer: "historical_events", sourceId: "avalanche_events" }],
};

// Highest hazard zone at a map point (used when marking places)
export const hazardZoneAt = (map, point) => {
  const ids = ZONE_LAYER_IDS.filter((id) => map.getLayer(id));
  if (!ids.length) return null;
  const hits = new Set(map.queryRenderedFeatures(point, { layers: ids }).map((f) => f.layer.id));
  return HAZARD_ZONES.find((z) => z.tilesets.some((t) => hits.has(t.sourceId))) || null;
};

export const ZONE_LAYER_IDS = HAZARD_ZONES.flatMap((z) => z.tilesets.map((t) => t.sourceId));
export const EVENT_LAYER_IDS = EVENTS.tilesets.map((t) => t.sourceId);

// Only landslide, rockfall and slope-failure events are shown (no snow avalanches)
const SHOWN_EVENT_TYPES = [111, 112, 113, 121, 122, 123, 124, 125, 126, 127, 140, 141, 142, 143, 144];

// NVE skredType codes
const SKRED_TYPES = {
  110: "Steinskred, uspesifisert",
  111: "Steinsprang",
  112: "Steinskred",
  113: "Fjellskred",
  120: "Undervannsskred",
  121: "Jordskred",
  122: "Flomskred",
  123: "Leirskred",
  124: "Kvikkleireskred",
  125: "Utglidning i fylling",
  126: "Erosjon / elveskjæring",
  127: "Overvannsskred",
  130: "Snøskred, uspesifisert",
  133: "Sørpeskred",
  134: "Løssnøskred, uspesifisert",
  135: "Vått løssnøskred",
  136: "Tørt løssnøskred",
  137: "Flakskred, uspesifisert",
  138: "Vått flakskred",
  139: "Tørt flakskred",
  140: "Løsmasseskred, uspesifisert",
  141: "Leirskred",
  142: "Flomskred",
  143: "Kvikkleireskred",
  144: "Jordskred",
  150: "Isnedfall",
  151: "Is-/snøras fra tak",
  160: "Utglidning av veg",
  171: "Bygningskollaps / teknisk konstruksjon",
  190: "Ikke angitt",
  199: "Annen / ny skredtype",
  300: "Ukjent skredtype",
  310: "Kombinert skredtype",
  320: "Annen massetransport",
};

// NVE text sometimes already contains HTML entities (e.g. "&lt;10m^3"): decode them first,
// then escape once, so they show as the characters they stand for
const decodeEntities = (text) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");

const escapeHtml = (value) =>
  decodeEntities(String(value ?? "")).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

// Leave out empty or unknown values
const isKnown = (value) => {
  if (value === null || value === undefined) return false;
  const text = String(value).trim().toLowerCase();
  return text !== "" && text !== "-" && !["ukjent", "unknown", "not specified", "null", "ikke angitt"].some((w) => text.includes(w));
};

const stat = (label, value) =>
  isKnown(value) ? `<div class="popup-stat"><span>${label}</span><strong>${escapeHtml(value)}</strong></div>` : "";

const zoneFor = (sourceId) => HAZARD_ZONES.find((z) => z.tilesets.some((t) => t.sourceId === sourceId));

const formatDate = (value) => {
  const m = String(value || "").match(/^(\d{4})(\d{2})(\d{2})/);
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return date.toLocaleDateString("nb-NO", { day: "numeric", month: "long", year: "numeric" });
};

const popupHtml = (feature) => {
  const props = feature.properties || {};
  const zone = zoneFor(feature.layer.id);

  if (zone) {
    return {
      color: zone.color,
      html: `
        <span class="popup-eyebrow">NVE faresone</span>
        <h4>${zone.label}</h4>
        <p>${zone.description}</p>
        <p class="popup-source">Kilde: NVE Skredfaresoner (versjon før 2026). Ikke for planformål.</p>`,
    };
  }

  const name = (props.skredNavn || "").trim() || props.stedsnavn || "Skredhendelse";
  const date = formatDate(props.skredTidspunkt);
  const type = SKRED_TYPES[props.skredType] || props.skredType;
  const fatalities = Number(props.totAntPersOmkommet);
  const description = decodeEntities(String(props.beskrivelse || "")).trim();

  return {
    color: EVENTS.color,
    html: `
      <span class="popup-eyebrow">Skredhendelse${date ? ` · ${date}` : ""}</span>
      <h4>${escapeHtml(name)}</h4>
      <div class="popup-stats">
        ${stat("Type", type)}
        ${stat("Kommune", props.kommune)}
        ${stat("Personer berørt", props.personBerort)}
        ${stat("Bygg skadet", props.bygningSkadet)}
        ${stat("Vei skadet", props.vegSkadet)}
        ${Number.isFinite(fatalities) && fatalities > 0 ? stat("Omkomne", fatalities) : ""}
        ${stat("Evakuering", props.evakuering)}
      </div>
      ${description ? `<p>${escapeHtml(description.length > 240 ? `${description.slice(0, 240)}…` : description)}</p>` : ""}
      <p class="popup-source">Kilde: ${escapeHtml(props.kilde || "NVE")}, NVE skredhendelser</p>`,
  };
};

export function useLandslideLayer({ mapRef, readyMap, showZones = true, showEvents = true }) {
  // Add the layers and popups once the map is ready
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map) return undefined;

    // Low hazard first, so the high-hazard zones draw on top and win on hover
    [...HAZARD_ZONES].reverse().forEach((zone) => {
      zone.tilesets.forEach(({ url, sourceId, sourceLayer, opacity }) => {
        if (!map.getSource(sourceId)) map.addSource(sourceId, { type: "vector", url });
        if (!map.getLayer(sourceId)) {
          map.addLayer({
            id: sourceId,
            type: "fill",
            source: sourceId,
            "source-layer": sourceLayer,
            paint: { "fill-color": zone.color, "fill-opacity": opacity, "fill-outline-color": "rgba(0,0,0,0.35)" },
          });
        }
      });
    });

    EVENTS.tilesets.forEach(({ url, sourceId, sourceLayer }) => {
      if (!map.getSource(sourceId)) map.addSource(sourceId, { type: "vector", url });
      if (!map.getLayer(sourceId)) {
        map.addLayer({
          id: sourceId,
          type: "circle",
          source: sourceId,
          "source-layer": sourceLayer,
          filter: ["in", ["get", "skredType"], ["literal", SHOWN_EVENT_TYPES]],
          paint: {
            "circle-color": EVENTS.color,
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 3.5, 14, 6],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1,
          },
        });
      }
    });

    const layers = [...EVENT_LAYER_IDS, ...ZONE_LAYER_IDS];
    let clickPopup = null;
    const hoverPopup = new mapboxgl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12,
      maxWidth: "320px",
      className: "map-popup map-popup-hover",
    });

    const featureAt = (point) => {
      const visible = layers.filter((id) => map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none");
      if (!visible.length) return null;
      // events sit on top of zones, so they win
      return map.queryRenderedFeatures(point, { layers: visible })[0] || null;
    };

    const show = (popup, e, feature) => {
      const { html, color } = popupHtml(feature);
      popup.setLngLat(e.lngLat).setHTML(`<div class="map-popup-body" style="--accent:${color}">${html}</div>`).addTo(map);
    };

    const onMove = (e) => {
      if (placeMode.active) return;
      // over a pin or another popup rather than the map itself
      const feature = e.originalEvent?.target === map.getCanvas() ? featureAt(e.point) : null;
      map.getCanvas().style.cursor = feature ? "pointer" : "";
      if (!feature) {
        hoverPopup.remove();
        return;
      }
      show(hoverPopup, e, feature);
    };

    const onClick = (e) => {
      // ignore clicks on pins and popups, and while a place is being marked
      if (placeMode.active || e.originalEvent?.target !== map.getCanvas()) return;
      const feature = featureAt(e.point);
      if (!feature) return;
      hoverPopup.remove();
      if (clickPopup) clickPopup.remove();
      clickPopup = new mapboxgl.Popup({ closeButton: true, closeOnClick: true, offset: 12, maxWidth: "340px", className: "map-popup" });
      show(clickPopup, e, feature);
    };

    const onLeave = () => {
      hoverPopup.remove();
      map.getCanvas().style.cursor = "";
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

  // Show or hide
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map) return;
    const set = (ids, on) =>
      ids.forEach((id) => map.getLayer(id) && map.setLayoutProperty(id, "visibility", on ? "visible" : "none"));
    set(ZONE_LAYER_IDS, showZones);
    set(EVENT_LAYER_IDS, showEvents);
  }, [mapRef, readyMap, showZones, showEvents]);
}
