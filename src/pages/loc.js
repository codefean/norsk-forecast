// loc.js: latitude, longitude and ground elevation under the cursor (bottom right of the map).
// Desktop only; phones have no cursor.
import React, { useEffect, useState } from "react";
import "./loc.css";

const formatNumber = (n, digits) => n.toFixed(digits).replace(".", ",");

const Loc = ({ mapRef, readyMap }) => {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    const map = mapRef?.current;
    if (!map || readyMap !== map) return undefined;

    let frame = null;
    const onMove = (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        let elev = null;
        try {
          elev = map.queryTerrainElevation(e.lngLat, { exaggerated: false });
        } catch {
          // terrain still loading
        }
        setInfo({ lat: e.lngLat.lat, lng: e.lngLat.lng, elev: typeof elev === "number" ? elev : null });
      });
    };
    const onLeave = () => setInfo(null);

    map.on("mousemove", onMove);
    // keep the canvas: on leaving the page the map is removed before this cleanup runs
    const canvas = map.getCanvas();
    canvas.addEventListener("mouseleave", onLeave);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      map.off("mousemove", onMove);
      canvas.removeEventListener("mouseleave", onLeave);
    };
  }, [mapRef, readyMap]);

  return (
    <div className="cursor-readout" aria-hidden="true">
      {info ? (
        <>
          <div>
            <strong>Bredde</strong> {formatNumber(info.lat, 5)}° &nbsp; <strong>Lengde</strong> {formatNumber(info.lng, 5)}°
          </div>
          <div>
            <strong>Høyde</strong> {info.elev === null ? "–" : `${Math.round(info.elev)} moh.`}
          </div>
        </>
      ) : (
        <div>Beveg musen over kartet for koordinater</div>
      )}
    </div>
  );
};

export default Loc;
