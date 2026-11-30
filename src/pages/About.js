import React from "react";
import { NavLink } from "react-router-dom";
import "./About.css";

const SOURCES = [
  {
    title: "Skredfaresoner og skredhendelser",
    by: "Norges vassdrags- og energidirektorat (NVE)",
    text: "Skredfaresoner (versjon før 2026) og NVEs nasjonale database over registrerte skredhendelser.",
    href: "https://www.nve.no/",
    link: "nve.no",
  },
  {
    title: "Isbreer og bresjøer i Norge",
    by: "Andreassen, Nagy, Kjøllmoen og Leigh (2022)",
    text: "An inventory of Norway’s glaciers and ice-marginal lakes from 2018–19 Sentinel-2 data. Journal of Glaciology 68(272), 1085–1106.",
    href: "https://doi.org/10.1017/jog.2022.20",
    link: "doi:10.1017/jog.2022.20",
  },
  {
    title: "Randolph Glacier Inventory 7.0",
    by: "RGI Consortium (2023)",
    text: "Et globalt datasett med breomriss, brukt for isbreene på kartet.",
    href: "https://www.glims.org/RGI/",
    link: "glims.org/RGI",
  },
  {
    title: "Vegnett (NVDB)",
    by: "Kartverket / Statens vegvesen",
    text: "Vegnett2 WMS med europaveger, riksveger, fylkesveger og bilferjestrekninger fra Nasjonal vegdatabank.",
    href: "https://kartkatalog.geonorge.no/metadata/vegnett2-wms/302fcb0e-a7dc-44f4-a336-8c9ee9709d73",
    link: "geonorge.no",
  },
  {
    title: "Jernbane – Banenettverk",
    by: "Bane NOR SF",
    text: "Inneholder data under Norsk lisens for offentlige data (NLOD) gjort tilgjengelig av Bane NOR SF.",
    href: "https://data.norge.no/nlod/no/2.0",
    link: "NLOD 2.0",
  },
  {
    title: "Jøkulhlaup (GLOF)",
    by: "NVE (2025)",
    text: "NVEs oversikt over registrerte jøkulhlaup fra bresjøer i Norge.",
    href: "https://glacier.nve.no/Glacier/viewer/GLOF/en/",
    link: "glacier.nve.no",
  },
];

const About = () => (
  <div className="about-page">
    <header className="page-hero">
      <div className="container">
        <span className="eyebrow">Om kartet</span>
        <h1>Norsk Landslide Map</h1>
        <p>
          Et lett, interaktivt kart for å utforske skredfare i Norge. Det viser NVEs faresoner og registrerte
          skredhendelser, og lar besøkende merke stedene de er avhengige av for å se hvilke som ligger i en faresone.
        </p>
      </div>
    </header>

    <section className="container about-body">
      <div className="about-main">
        <article className="card about-card">
          <h2>Hva kartet viser</h2>
          <ul className="about-list">
            <li>
              <strong>Faresoner:</strong> NVEs soner for skred i bratt terreng, etter årlig sannsynlighet (1/100,
              1/1000 og 1/5000).
            </li>
            <li>
              <strong>Skredhendelser:</strong> registrerte steinsprang, jordskred, flomskred og andre skred, med
              dato, type og skader der det er kjent.
            </li>
            <li>
              <strong>Veger og jernbane:</strong> hovedveger og ferjestrekninger (NVDB) og jernbanelinjer (Bane NOR)
              over faresonene.
            </li>
            <li>
              <strong>Merk viktige steder:</strong> plasser nåler på legekontor, skoler, ferjekaier, alternative veger og
              andre steder du er avhengig av, og se om de ligger i en faresone. Stedene kan lastes ned og lastes inn igjen,
              slik at alles steder kan samles på ett kart i et verksted.
            </li>
            <li>
              <strong>Isbreer og bresjøer:</strong> breomriss og sjøer ved brekanten, inkludert sjøer som har tømt seg
              i jøkulhlaup.
            </li>
            <li>
              <strong>3D-terreng:</strong> vipp kartet for å se fjellsidene, og les av høyde og koordinater under
              musepekeren.
            </li>
          </ul>
          <NavLink to="/" className="btn btn-primary">
            Åpne kartet
          </NavLink>
        </article>

        <article className="card about-card">
          <h2>Status</h2>
          <p>
            Nettstedet er i <strong>beta</strong> og viser foreløpig bare data fra Møre og Romsdal. Det er et konsept for
            å gjøre faredata mer tilgjengelige, og en prototype for medvirkende kartlegging: offisielle farekart satt
            sammen med lokal kunnskap om hvilke veger, tjenester og steder lokalsamfunn ikke kan klare seg uten.
            Merkede steder lagres bare i din egen nettleser.
          </p>
          <p>
            Faresonene kommer fra NVEs datasett Skredfaresoner (versjon før 2026), som NVE siden har erstattet med
            «Faresonekart for skred i bratt terreng». Faresonene bør leses sammen med NVEs rapporter.
          </p>
          <p className="about-note">
            Kartet er et formidlingsverktøy, ikke et offisielt farevarsel, og egner seg ikke til planformål. For
            gjeldende varsler om jordskred og flom, se{" "}
            <a href="https://www.varsom.no/" target="_blank" rel="noopener noreferrer">
              varsom.no
            </a>
            .
          </p>
        </article>

        <article className="card about-card">
          <h2>Kilder</h2>
          <ul className="about-sources">
            {SOURCES.map((s) => (
              <li key={s.title}>
                <strong>{s.title}</strong>
                <span className="about-source-by">{s.by}</span>
                <span>{s.text}</span>
                <a href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.link} ↗
                </a>
              </li>
            ))}
          </ul>
        </article>
      </div>

      <aside className="about-aside">
        <article className="card about-card">
          <h2>Om meg</h2>
          <p>
            Kartet er laget av <strong>Sean Fagan</strong> som et porteføljeprosjekt. Sean arbeider med jøkulhlaup ved
            University of Alaska og forsker på sosial-økologiske regimeskifter ved Stockholm Resilience Centre.
          </p>
          <p>Innspill og hjelp tas imot med takk.</p>
          <a className="about-email" href="mailto:sean.fagan@su.se">
            sean.fagan@su.se
          </a>
        </article>
      </aside>
    </section>
  </div>
);

export default About;
