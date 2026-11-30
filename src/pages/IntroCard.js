// IntroCard.js: short welcome card shown the first time someone opens the map.
// It doesn't block the map, and stays closed once dismissed (remembered in this browser).
import React, { useState } from "react";
import "./IntroCard.css";

const STORAGE_KEY = "norsk-landslide-intro-dismissed";

const wasDismissed = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

const IntroCard = () => {
  const [open, setOpen] = useState(() => !wasDismissed());

  if (!open) return null;

  const close = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // private browsing: the card will just show again next time
    }
  };

  return (
    <section className="intro-card" aria-labelledby="intro-card-title">
      <span className="intro-card-badge">Beta</span>
      <h2 id="intro-card-title">Utforsk skredfare i Møre og Romsdal</h2>
      <p>
        Kartet viser hvor skred og steinsprang kan nå: NVEs faresoner med årlig sannsynlighet 1/100, 1/1000 og
        1/5000, sammen med registrerte skredhendelser, veger og jernbane.
      </p>
      <p>
        <strong>Nytt:</strong> merk stedene du er avhengig av, som legekontor, skole, ferjekai eller en alternativ vei,
        og se om de ligger i en faresone.
      </p>
      <p className="intro-card-small">
        Faredata: NVE Skredfaresoner (versjon før 2026). Les faresonene sammen med NVEs rapporter; kartet er ikke for
        planformål. For gjeldende jordskredvarsler, se{" "}
        <a href="https://www.varsom.no/" target="_blank" rel="noopener noreferrer">
          varsom.no
        </a>
        .
      </p>
      <button type="button" className="btn btn-primary intro-card-button" onClick={close}>
        Utforsk kartet
      </button>
    </section>
  );
};

export default IntroCard;
