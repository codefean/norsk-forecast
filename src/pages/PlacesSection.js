// PlacesSection.js: the "Merk viktige steder" part of the map panel, plus the hint bar shown on the map
// while a pin is being placed.
import React, { useRef, useState } from "react";
import { CATEGORIES, hazardText } from "./places";
import "./PlacesSection.css";

export const PlacingHint = ({ onCancel }) => (
  <div className="placing-hint" role="status">
    <span className="placing-hint-dot" aria-hidden="true" />
    Velg stedet på kartet
    <button type="button" onClick={onCancel}>
      Avbryt
    </button>
  </div>
);

const PlacesSection = ({ places }) => {
  const { places: list, placing, pending, startPlacing, cancel, save, download, importFile, clearAll, zoomTo, NOTE_MAX } = places;
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const fileRef = useRef(null);

  const inHazard = list.filter((p) => p.hazard).length;

  const onSave = (e) => {
    e.preventDefault();
    save({ category, note });
    setNote("");
    setMessage("");
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const count = await importFile(file);
      setMessage(count ? `La til ${count} ${count === 1 ? "sted" : "steder"} fra filen.` : "Fant ingen steder i filen.");
    } catch {
      setMessage("Kunne ikke lese filen. Bruk en GeoJSON-fil lastet ned herfra.");
    }
  };

  const onClear = () => {
    if (window.confirm("Fjerne alle stedene du har merket i denne nettleseren? Det kan ikke angres.")) {
      clearAll();
      setMessage("");
    }
  };

  return (
    <section className="map-panel-section places" aria-labelledby="places-heading">
      <h3 id="places-heading" className="map-panel-heading">
        Merk viktige steder
      </h3>
      <p className="places-intro">
        Hvilke steder mister du tilgang til hvis et skred stenger veien? Merk dem på kartet og se om de ligger i en
        faresone.
      </p>

      {!placing && !pending && (
        <button type="button" className="btn btn-primary places-add" onClick={startPlacing}>
          <span aria-hidden="true">+</span> Merk et sted
        </button>
      )}

      {placing && (
        <div className="places-hint">
          Velg stedet på kartet (klikk eller trykk).
          <button type="button" className="places-link" onClick={cancel}>
            Avbryt
          </button>
        </div>
      )}

      {pending && (
        <form className="places-form" onSubmit={onSave}>
          <fieldset>
            <legend>Hva slags sted?</legend>
            <div className="places-cats">
              {CATEGORIES.map((c) => (
                <label key={c.id} className={category === c.id ? "is-selected" : ""}>
                  <input
                    type="radio"
                    name="place-category"
                    value={c.id}
                    checked={category === c.id}
                    onChange={() => setCategory(c.id)}
                  />
                  <span className="places-cat-dot" style={{ background: c.color }} aria-hidden="true" />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="places-note">
            <span>Navn eller notat (valgfritt)</span>
            <input type="text" value={note} maxLength={NOTE_MAX} onChange={(e) => setNote(e.target.value)} />
          </label>
          <p className={`places-hazard ${pending.hazard ? "is-inside" : ""}`}>
            {hazardText(pending)}
            {!pending.hazardChecked && " Slå på «Faresoner» under Kartlag og merk stedet på nytt for å sjekke."}
          </p>
          <div className="places-actions">
            <button type="submit" className="btn btn-primary">
              Lagre
            </button>
            <button type="button" className="places-link" onClick={cancel}>
              Avbryt
            </button>
          </div>
        </form>
      )}

      {list.length > 0 && (
        <div className="places-summary">
          <p>
            <strong>
              {list.length} {list.length === 1 ? "sted" : "steder"} merket
            </strong>
            {inHazard > 0 && `, ${inHazard} i en faresone`}.
          </p>
          <div className="places-actions">
            <button type="button" className="places-link" onClick={zoomTo}>
              Vis alle
            </button>
            <button type="button" className="places-link" onClick={download}>
              Last ned (GeoJSON)
            </button>
            <button type="button" className="places-link" onClick={onClear}>
              Fjern alle
            </button>
          </div>
        </div>
      )}

      <div className="places-actions places-import">
        <button type="button" className="places-link" onClick={() => fileRef.current?.click()}>
          Last inn steder fra fil
        </button>
        <input ref={fileRef} type="file" accept=".geojson,.json,application/geo+json,application/json" hidden onChange={onFile} />
      </div>
      {message && <p className="places-message">{message}</p>}

      <p className="places-note-small">
        Prototype for medvirkende kartlegging. Stedene lagres bare i denne nettleseren og sendes ikke noe sted. Til
        verksteder: last ned filene og last dem inn på én maskin for å samle alles steder.
      </p>
    </section>
  );
};

export default PlacesSection;
