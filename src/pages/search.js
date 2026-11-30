// search.js: find a glacier (by name or GLIMS ID) or a place (Mapbox geocoding, Norway and Sweden)
import React, { useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";
import { GLACIER_SOURCES, glacierName } from "./glaciers";
import "./search-bar.css";

const GEOCODE_DELAY_MS = 250;

const geocode = async (text, limit) => {
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(text)}.json?country=no,se&language=nb&limit=${limit}&access_token=${mapboxgl.accessToken}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).features || [];
};

const SearchBar = ({ mapRef }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [message, setMessage] = useState("");
  const geocodeTimer = useRef(null);
  const requestId = useRef(0);

  useEffect(() => () => clearTimeout(geocodeTimer.current), []);


  const labelFor = (props = {}) => glacierName(props);

  const normalizeKey = (props = {}) =>
    (props.glims_id || props.glac_name || props.GLAC_NAME || props.name || "")
      .toString()
      .trim()
      .toLowerCase();

  // Ranking: prioritize exact ID > exact name > partial name > partial ID
  const rankMatches = (props, q) => {
    const gid = props.glims_id?.toLowerCase();
    const gname =
      props.glac_name?.toLowerCase() ||
      props.GLAC_NAME?.toLowerCase() ||
      props.name?.toLowerCase();

    if (gid === q) return 0;
    if (gname === q) return 1;
    if (gname?.startsWith(q)) return 2;
    if (gname?.includes(q)) return 3;
    if (gid?.startsWith(q)) return 4;
    if (gid?.includes(q)) return 5;
    return 6;
  };

  const getFeatureBounds = (feature) => {
    try {
      const { geometry } = feature || {};
      const bounds = new mapboxgl.LngLatBounds();

      const extend = (coord) => {
        if (Array.isArray(coord) && coord.length >= 2) bounds.extend([coord[0], coord[1]]);
      };
      const walkRing = (ring) => ring.forEach(extend);
      const walkPoly = (poly) => poly.forEach(walkRing);

      if (!geometry) return null;

      if (geometry.type === "Polygon") {
        walkPoly(geometry.coordinates || []);
      } else if (geometry.type === "MultiPolygon") {
        (geometry.coordinates || []).forEach(walkPoly);
      } else if (geometry.type === "Point") {
        extend(geometry.coordinates);
      } else if (geometry.type === "MultiPoint") {
        (geometry.coordinates || []).forEach(extend);
      }

      return bounds.isEmpty() ? null : bounds;
    } catch {
      return null;
    }
  };

  const queryAllGlacierFeatures = (map) => {
    let feats = [];
    for (const { sourceId, sourceLayer } of GLACIER_SOURCES) {
      try {
        const part = map.querySourceFeatures(sourceId, { sourceLayer });
        if (Array.isArray(part)) feats = feats.concat(part);
      } catch {
        // Source might not be loaded yet — skip
      }
    }
    return feats;
  };

  const dedupeGlaciers = (features) => {
    const byKey = new Map();
    for (const f of features) {
      const key = normalizeKey(f.properties);
      if (!key) continue;
      if (!byKey.has(key)) byKey.set(key, f);
    }
    return Array.from(byKey.values());
  };


  const handleSearch = async () => {
    const map = mapRef.current;
    if (!map) return;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    setMessage("");

    // Glacier name/ID first
    const all = dedupeGlaciers(queryAllGlacierFeatures(map));
    const glacier = all
      .filter((f) => rankMatches(f.properties || {}, q) < 6)
      .sort((a, b) => rankMatches(a.properties, q) - rankMatches(b.properties, q))[0];

    if (glacier) {
      const bounds = getFeatureBounds(glacier);
      if (bounds) {
        map.fitBounds(bounds, { padding: 60, maxZoom: 12 });
        setSuggestions([]);
        return;
      }
    }

    // Otherwise look up the place (Norway/Sweden)
    try {
      const [place] = await geocode(searchQuery, 1);
      if (place) {
        map.flyTo({ center: place.center, zoom: 13.3, speed: 2 });
        setSuggestions([]);
        return;
      }
    } catch (err) {
      console.error("Stedssøk feilet:", err);
    }

    setMessage("Ingen treff. Prøv et annet navn.");
  };

  const updateSuggestions = async (value) => {
    setSearchQuery(value);
    const q = value.trim().toLowerCase();
    if (!q) {
      clearTimeout(geocodeTimer.current);
      requestId.current += 1;
      setSuggestions([]);
      return;
    }

    const map = mapRef.current;
    if (!map) return;

    // Glacier suggestions
    const uniqueGlaciers = dedupeGlaciers(queryAllGlacierFeatures(map));
    const glacierMatches = uniqueGlaciers
      .map((f) => ({
        feature: f,
        score: rankMatches(f.properties || {}, q),
      }))
      .filter((m) => m.score < 6)
      .sort((a, b) => a.score - b.score)
      .slice(0, 5)
      .map((m) => {
        const key = normalizeKey(m.feature.properties);
        const bounds = getFeatureBounds(m.feature);
        let center = null;
        if (bounds && !bounds.isEmpty()) {
          const sw = bounds.getSouthWest();
          const ne = bounds.getNorthEast();
          center = [(sw.lng + ne.lng) / 2, (sw.lat + ne.lat) / 2];
        }
        return {
          type: "glacier",
          key: `g:${key}`,
          label: labelFor(m.feature.properties),
          bounds,
          center,
        };
      });

    setSuggestions(glacierMatches);
    setActiveIndex(-1);

    // Place suggestions, once typing pauses
    clearTimeout(geocodeTimer.current);
    const id = ++requestId.current;
    geocodeTimer.current = setTimeout(async () => {
      try {
        const places = await geocode(value, 3);
        if (id !== requestId.current) return; // a newer search has started
        setSuggestions([
          ...glacierMatches,
          ...places.map((f) => ({ type: "address", key: `a:${f.id}`, label: f.place_name, coords: f.center })),
        ]);
      } catch (err) {
        console.error("Stedsforslag feilet:", err);
      }
    }, GEOCODE_DELAY_MS);
  };

  const choose = (s) => {
    setSearchQuery(s.label);
    setSuggestions([]);
    setActiveIndex(-1);
    const map = mapRef.current;
    if (!map) return;
    if (s.type === "glacier") {
      if (s.bounds && !s.bounds.isEmpty()) map.fitBounds(s.bounds, { padding: 60, maxZoom: 12 });
      else if (s.center) map.flyTo({ center: s.center, zoom: 11, speed: 2 });
      else handleSearch();
    } else if (s.coords) {
      map.flyTo({ center: s.coords, zoom: 12, speed: 2 });
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" && suggestions.length) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && suggestions.length) {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && suggestions[activeIndex]) choose(suggestions[activeIndex]);
      else handleSearch();
    } else if (e.key === "Escape") {
      setSuggestions([]);
    }
  };

  return (
    <div className="map-search" role="search">
      <form
        className="map-search-row"
        onSubmit={(e) => {
          e.preventDefault();
          handleSearch();
        }}
      >
        <svg className="map-search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={searchQuery}
          placeholder="Søk etter isbre eller sted…"
          aria-label="Søk etter isbre eller sted"
          aria-autocomplete="list"
          aria-controls="map-search-results"
          onChange={(e) => {
            setMessage("");
            updateSuggestions(e.target.value);
          }}
          onKeyDown={onKeyDown}
        />
        <button type="submit" className="map-search-button">Søk</button>
      </form>

      {suggestions.length > 0 && (
        <ul className="map-search-results" id="map-search-results" role="listbox">
          {suggestions.map((s, i) => (
            <li key={s.key} role="option" aria-selected={i === activeIndex}>
              <button
                type="button"
                className={`map-search-result ${i === activeIndex ? "is-active" : ""}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
              >
                <span className={`map-search-kind ${s.type === "glacier" ? "is-glacier" : ""}`}>
                  {s.type === "glacier" ? "Isbre" : "Sted"}
                </span>
                <span className="map-search-label">{s.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {message && <p className="map-search-message">{message}</p>}
    </div>
  );
};

export default SearchBar;
