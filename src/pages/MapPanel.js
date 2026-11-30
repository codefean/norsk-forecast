// MapPanel.js: the map's side panel: search, layers with their legend, and 3D view controls.
// Desktop: a panel on the left that can be closed. Phones: a sheet that slides up from the bottom.
import React from "react";
import SearchBar from "./search";
import PlacesSection from "./PlacesSection";
import { TRANSPORT_LAYERS } from "./transport";
import { HAZARD_ZONES, EVENTS } from "./landslide";
import { GLACIER_COLOR } from "./glaciers";
import { LAKE_COLOR, GLOF_COLOR } from "./lakes";
import "./MapPanel.css";

const Switch = ({ checked, onChange, label }) => (
  <button type="button" role="switch" aria-checked={checked} aria-label={label} className="layer-switch" onClick={onChange}>
    <span className="layer-switch-thumb" />
  </button>
);

const LayerRow = ({ title, checked, onToggle, swatch, children, defaultOpen = false }) => (
  <details className={`layer-row ${checked ? "" : "is-off"}`} open={defaultOpen || undefined}>
    <summary>
      <span className="layer-row-swatch">{swatch}</span>
      <span className="layer-row-title">{title}</span>
      <svg className="layer-row-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>
      <span
        className="layer-row-switch"
        onClick={(e) => e.preventDefault()}
        onKeyDown={(e) => e.stopPropagation()}
        role="presentation"
      >
        <Switch checked={checked} onChange={onToggle} label={`Vis ${title.toLowerCase()}`} />
      </span>
    </summary>
    <div className="layer-row-body">{children}</div>
  </details>
);

const Dot = ({ color, square }) => (
  <span className={`legend-mark ${square ? "is-square" : ""}`} style={{ background: color }} aria-hidden="true" />
);

const MapPanel = ({ mapRef, open, onOpenChange, layers, onToggleLayer, pitch, onPitchChange, onResetView, places }) => (
  <>
    {!open && (
      <button type="button" className="map-panel-open" onClick={() => onOpenChange(true)} aria-expanded="false">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 3l9 5-9 5-9-5 9-5z" />
          <path d="M3 13l9 5 9-5" />
        </svg>
        Lag og søk
      </button>
    )}

    <aside className={`map-panel ${open ? "is-open" : ""}`} aria-label="Kartlag og søk" aria-hidden={!open}>
      <header className="map-panel-head">
        <div>
          <span className="map-panel-eyebrow">Møre og Romsdal</span>
          <h2 className="map-panel-title">Skred- og brekart</h2>
        </div>
        <button type="button" className="map-panel-close" onClick={() => onOpenChange(false)} aria-label="Lukk panelet">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>

      <div className="map-panel-scroll">
        <SearchBar mapRef={mapRef} />

        <PlacesSection places={places} />

        <section className="map-panel-section" aria-labelledby="layers-heading">
          <h3 id="layers-heading" className="map-panel-heading">Kartlag</h3>

          <LayerRow
            title="Faresoner"
            checked={layers.zones}
            onToggle={() => onToggleLayer("zones")}
            defaultOpen
            swatch={
              <span className="legend-stack">
                {HAZARD_ZONES.map((z) => (
                  <Dot key={z.key} color={z.color} square />
                ))}
              </span>
            }
          >
            <p>NVEs faresonekart for skred i bratt terreng, etter hvor ofte et skred kan ventes.</p>
            <ul className="legend-list">
              {HAZARD_ZONES.map((z) => (
                <li key={z.key}>
                  <Dot color={z.color} square />
                  <div>
                    <strong>{z.label}</strong>
                    <span>{z.description}</span>
                  </div>
                </li>
              ))}
            </ul>
          </LayerRow>

          <LayerRow
            title="Skredhendelser"
            checked={layers.events}
            onToggle={() => onToggleLayer("events")}
            swatch={<Dot color={EVENTS.color} />}
          >
            <p>{EVENTS.description} Snøskred er ikke med.</p>
          </LayerRow>

          {TRANSPORT_LAYERS.map((t) => (
            <LayerRow
              key={t.id}
              title={t.label}
              checked={!!layers[t.id]}
              onToggle={() => onToggleLayer(t.id)}
              swatch={<span className="legend-line" style={{ background: t.color }} aria-hidden="true" />}
            >
              <p>
                {t.id === "roads-nvdb"
                  ? "Europaveger, riksveger, fylkesveger og bilferjestrekninger fra Nasjonal vegdatabank (NVDB), via Kartverket. Vises fra regionnivå og innover."
                  : "Jernbanelinjer og stasjoner fra Bane NOR. Vises fra regionnivå og innover."}
              </p>
            </LayerRow>
          ))}

          <LayerRow
            title="Isbreer"
            checked={layers.glaciers}
            onToggle={() => onToggleLayer("glaciers")}
            swatch={<Dot color={GLACIER_COLOR} square />}
          >
            <p>Breomriss fra Randolph Glacier Inventory (RGI 7.0). Hold musen over en isbre for navn og størrelse.</p>
          </LayerRow>

          <LayerRow
            title="Bresjøer"
            checked={layers.lakes}
            onToggle={() => onToggleLayer("lakes")}
            swatch={<Dot color={GLOF_COLOR} />}
          >
            <p>Bredemte sjøer og sjøer ved brekanten (Andreassen et al. 2022).</p>
            <ul className="legend-list">
              <li>
                <Dot color={GLOF_COLOR} />
                <div>
                  <strong>Med registrerte jøkulhlaup</strong>
                  <span>Sjøen har tømt seg i en flom. Hold musen over for årstall.</span>
                </div>
              </li>
              <li>
                <Dot color={LAKE_COLOR} />
                <div>
                  <strong>Andre bresjøer</strong>
                  <span>Klikk på en sjø for å zoome inn.</span>
                </div>
              </li>
            </ul>
          </LayerRow>
        </section>

        <section className="map-panel-section" aria-labelledby="view-heading">
          <h3 id="view-heading" className="map-panel-heading">Visning</h3>
          <label className="pitch-control" htmlFor="pitch-slider">
            <span className="pitch-control-label">
              3D-vinkel <strong>{pitch}°</strong>
            </span>
            <input
              id="pitch-slider"
              type="range"
              min="0"
              max="75"
              step="1"
              value={pitch}
              onChange={(e) => onPitchChange(Number(e.target.value))}
            />
          </label>
          <button type="button" className="btn btn-ghost map-panel-reset" onClick={onResetView}>
            Tilbakestill kartet <kbd>R</kbd>
          </button>
        </section>
      </div>
    </aside>
  </>
);

export default MapPanel;
