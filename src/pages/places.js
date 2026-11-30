// places.js: "Merk viktige steder", participatory mapping of the places people depend on.
// Pins are stored only in this browser (localStorage). They can be downloaded as GeoJSON and loaded
// back in, so pins from several people (for example at a workshop) can be combined on one map.
import { useCallback, useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import { placeMode } from "./placeMode";
import { hazardZoneAt, ZONE_LAYER_IDS } from "./landslide";

const STORAGE_KEY = "norsk-landslide-places-v1";
const NOTE_MAX = 200;

export const CATEGORIES = [
  { id: "health", label: "Legekontor / helse", color: "#e41a1c" },
  { id: "school", label: "Skole / barnehage", color: "#377eb8" },
  { id: "ferry", label: "Ferjekai", color: "#00a6a6" },
  { id: "route", label: "Alternativ vei", color: "#4daf4a" },
  { id: "supplies", label: "Butikk / forsyninger", color: "#ff7f00" },
  { id: "other", label: "Annet viktig sted", color: "#984ea3" },
];

export const categoryById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

const loadStored = () => {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const store = (places) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(places));
  } catch {
    // storage unavailable (private browsing): pins last for this visit only
  }
};

const newId = () => `${Date.now()}-${Math.round(Math.random() * 1e6)}`;

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Which hazard zone a point is in. Only possible while the zones are shown on the map.
const checkHazard = (map, point) => {
  const zonesShown = ZONE_LAYER_IDS.some((id) => map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none");
  if (!zonesShown) return { hazard: null, hazardChecked: false };
  const zone = hazardZoneAt(map, point);
  return { hazard: zone ? zone.label : null, hazardChecked: true };
};

export const hazardText = (place) => {
  if (!place.hazardChecked) return "Faresone ikke sjekket.";
  return place.hazard ? `Innenfor NVE-faresonen ${place.hazard.toLowerCase()}.` : "Utenfor kartlagte NVE-faresoner.";
};

const toGeoJSON = (places) => ({
  type: "FeatureCollection",
  features: places.map((p) => ({
    type: "Feature",
    geometry: { type: "Point", coordinates: [p.lng, p.lat] },
    properties: {
      kategori: categoryById(p.category).label,
      kategori_id: p.category,
      notat: p.note || "",
      nve_faresone: p.hazardChecked ? p.hazard || "ingen" : "ikke sjekket",
      opprettet: p.created,
    },
  })),
});

// Read a GeoJSON file made by "Last ned" (or any file of points)
const fromGeoJSON = (json) => {
  const features = Array.isArray(json?.features) ? json.features : [];
  return features
    .filter((f) => f?.geometry?.type === "Point" && Array.isArray(f.geometry.coordinates))
    .map((f) => {
      const [lng, lat] = f.geometry.coordinates.map(Number);
      const props = f.properties || {};
      const byId = CATEGORIES.find((c) => c.id === props.kategori_id || c.id === props.category);
      const byLabel = CATEGORIES.find((c) => c.label === props.kategori);
      const hazardValue = props.nve_faresone ?? props.nve_hazard;
      const hazardChecked = hazardValue !== undefined && hazardValue !== "ikke sjekket";
      return {
        id: newId(),
        lng,
        lat,
        category: (byId || byLabel || categoryById("other")).id,
        note: String(props.notat ?? props.note ?? "").slice(0, NOTE_MAX),
        hazard: hazardChecked && hazardValue !== "ingen" && hazardValue !== "none" ? String(hazardValue) : null,
        hazardChecked,
        created: props.opprettet || props.created || new Date().toISOString(),
      };
    })
    .filter((p) => Number.isFinite(p.lng) && Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180);
};

export function usePlaces({ mapRef, readyMap }) {
  const [places, setPlaces] = useState(loadStored);
  const [placing, setPlacing] = useState(false);
  const [pending, setPending] = useState(null);
  const markersRef = useRef([]);

  useEffect(() => store(places), [places]);

  const removePlace = useCallback((id) => setPlaces((prev) => prev.filter((p) => p.id !== id)), []);

  // Draw the pins
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map) return undefined;

    markersRef.current = places.map((place) => {
      const cat = categoryById(place.category);
      const el = document.createElement("button");
      el.type = "button";
      el.className = "place-pin";
      el.style.setProperty("--pin", cat.color);
      el.setAttribute("aria-label", `${cat.label}${place.note ? `: ${place.note}` : ""}`);

      const body = document.createElement("div");
      body.className = "map-popup-body";
      body.style.setProperty("--accent", cat.color);
      body.innerHTML = `
        <span class="popup-eyebrow">Merket sted</span>
        <h4>${escapeHtml(place.note || cat.label)}</h4>
        ${place.note ? `<p>${escapeHtml(cat.label)}</p>` : ""}
        <p class="popup-source">${escapeHtml(hazardText(place))}</p>`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "place-remove";
      remove.textContent = "Fjern stedet";
      remove.onclick = () => removePlace(place.id);
      body.appendChild(remove);

      return new mapboxgl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([place.lng, place.lat])
        .setPopup(new mapboxgl.Popup({ offset: 30, className: "map-popup", maxWidth: "300px" }).setDOMContent(body))
        .addTo(map);
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, [places, mapRef, readyMap, removePlace]);

  // While placing, the next map click picks the spot (other popups are paused)
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map || !placing) return undefined;

    placeMode.active = true;
    const canvas = map.getCanvas();
    canvas.classList.add("is-placing");

    const onClick = (e) => {
      if (e.originalEvent?.target !== map.getCanvas()) {
        map.once("click", onClick); // a click on an existing pin: keep waiting for the map
        return;
      }
      setPending({ lng: e.lngLat.lng, lat: e.lngLat.lat, ...checkHazard(map, e.point) });
      setPlacing(false);
    };
    const onKey = (e) => e.key === "Escape" && setPlacing(false);

    map.once("click", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      map.off("click", onClick);
      window.removeEventListener("keydown", onKey);
      canvas.classList.remove("is-placing");
      // let the click that placed the pin finish before other popups react again
      setTimeout(() => {
        placeMode.active = false;
      }, 0);
    };
  }, [placing, mapRef, readyMap]);

  const startPlacing = () => {
    setPending(null);
    setPlacing(true);
  };

  const cancel = () => {
    setPlacing(false);
    setPending(null);
  };

  const save = ({ category, note }) => {
    if (!pending) return;
    setPlaces((prev) => [
      ...prev,
      { id: newId(), ...pending, category, note: note.trim().slice(0, NOTE_MAX), created: new Date().toISOString() },
    ]);
    setPending(null);
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(toGeoJSON(places), null, 2)], { type: "application/geo+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `viktige-steder-${new Date().toISOString().slice(0, 10)}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Adds the pins in a file to the ones already here; returns how many were added
  const importFile = async (file) => {
    const added = fromGeoJSON(JSON.parse(await file.text()));
    if (added.length) setPlaces((prev) => [...prev, ...added]);
    return added.length;
  };

  const clearAll = () => setPlaces([]);

  const zoomTo = () => {
    const map = mapRef?.current;
    if (!map || !places.length) return;
    const bounds = new mapboxgl.LngLatBounds();
    places.forEach((p) => bounds.extend([p.lng, p.lat]));
    map.fitBounds(bounds, { padding: 80, maxZoom: 13 });
  };

  return { places, placing, pending, startPlacing, cancel, save, download, importFile, clearAll, zoomTo, NOTE_MAX };
}
