// weatherMap.js: the main landslide map (route "/").
import React, { useCallback, useEffect, useRef, useState } from "react";
import mapboxgl from "mapbox-gl";

import { MAPBOX_TOKEN } from "../config";
import { useLandslideLayer } from "./landslide";
import { useGlacierLayer } from "./glaciers";
import { useLakeLayer } from "./lakes";
import { useTransportLayers } from "./transport";
import { usePlaces } from "./places";
import { PlacingHint } from "./PlacesSection";
import MapPanel from "./MapPanel";
import IntroCard from "./IntroCard";
import Loc from "./loc";
import "./weatherMap.css";
import "./mapPopups.css";

mapboxgl.accessToken = MAPBOX_TOKEN;

// Møre og Romsdal
const DEFAULT_VIEW = { center: [7.312, 62.2583], zoom: 9.5, pitch: 20, bearing: 0 };
const MOBILE_MAX_WIDTH = 860;

const LandslideMap = () => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);

  // The map instance once its style has loaded (null until then). Layers are tied to this exact
  // instance, so they never touch a map that is still loading or already removed.
  const [readyMap, setReadyMap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pitch, setPitch] = useState(DEFAULT_VIEW.pitch);
  const [layers, setLayers] = useState({
    zones: true,
    events: true,
    "roads-nvdb": true,
    "rail-banenor": true,
    glaciers: true,
    lakes: false,
  });
  const [panelOpen, setPanelOpen] = useState(() => window.innerWidth > MOBILE_MAX_WIDTH);

  const toggleLayer = useCallback((key) => setLayers((l) => ({ ...l, [key]: !l[key] })), []);

  const resetView = useCallback(() => {
    mapRef.current?.flyTo({ ...DEFAULT_VIEW, speed: 2 });
  }, []);

  const changePitch = useCallback((value) => {
    setPitch(value);
    mapRef.current?.easeTo({ pitch: value, duration: 0 });
  }, []);

  // Create the map
  useEffect(() => {
    if (mapRef.current) return undefined;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/satellite-streets-v12",
      ...DEFAULT_VIEW,
      maxPitch: 75,
      customAttribution: "Faredata: NVE Skredfaresoner (versjon før 2026) og Skredhendelser. Ikke for planformål.",
    });
    mapRef.current = map;

    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(new mapboxgl.ScaleControl({ unit: "metric" }), "bottom-left");

    map.on("load", () => {
      if (!map.getSource("mapbox-dem")) {
        map.addSource("mapbox-dem", {
          type: "raster-dem",
          url: "mapbox://mapbox.mapbox-terrain-dem-v1",
          tileSize: 512,
          maxzoom: 14,
        });
      }
      map.setTerrain({ source: "mapbox-dem", exaggeration: 1 });
      setReadyMap(map);
      map.once("idle", () => setLoading(false));
    });

    const syncPitch = () => setPitch(Math.round(map.getPitch()));
    map.on("pitchend", syncPitch);

    return () => {
      map.remove();
      mapRef.current = null;
      setReadyMap(null);
    };
  }, []);

  // R resets the view (not while typing in the search box)
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === "r") resetView();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [resetView]);

  // Glaciers first, so landslide zones and events draw on top of them
  useGlacierLayer({ mapRef, readyMap, show: layers.glaciers });
  useLakeLayer({ mapRef, readyMap, show: layers.lakes });
  useLandslideLayer({ mapRef, readyMap, showZones: layers.zones, showEvents: layers.events });
  useTransportLayers({ mapRef, readyMap, visible: layers });
  const places = usePlaces({ mapRef, readyMap });

  // On a phone the panel covers the map: hide it while a pin is being placed, bring it back for the form
  const isPhone = () => window.innerWidth <= MOBILE_MAX_WIDTH;
  useEffect(() => {
    if (places.placing && isPhone()) setPanelOpen(false);
  }, [places.placing]);
  useEffect(() => {
    if (places.pending) setPanelOpen(true);
  }, [places.pending]);

  return (
    <div className="landslide-map">
      <div ref={containerRef} className="landslide-map-canvas" />

      <MapPanel
        mapRef={mapRef}
        open={panelOpen}
        onOpenChange={setPanelOpen}
        layers={layers}
        onToggleLayer={toggleLayer}
        pitch={pitch}
        onPitchChange={changePitch}
        onResetView={resetView}
        places={places}
      />

      {places.placing && <PlacingHint onCancel={places.cancel} />}

      {loading && (
        <div className="map-loading" role="status">
          <span className="map-loading-spinner" aria-hidden="true" />
          Laster kartdata…
        </div>
      )}

      <IntroCard />
      <Loc mapRef={mapRef} readyMap={readyMap} />
    </div>
  );
};

export default LandslideMap;
