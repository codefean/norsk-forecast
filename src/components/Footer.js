import React from "react";
import "./Footer.css";

const Footer = () => (
  <footer className="site-footer">
    <div className="site-footer-inner">
      <div className="site-footer-block">
        <span className="site-footer-label">Laget av</span>
        <p>
          <strong>Sean Fagan</strong> ·{" "}
          <a href="mailto:sean.fagan@su.se">sean.fagan@su.se</a>
        </p>
        <p className="site-footer-muted">Beta. Dekker foreløpig Møre og Romsdal.</p>
      </div>

      <div className="site-footer-block">
        <span className="site-footer-label">Data</span>
        <p>
          <a href="https://www.nve.no/" target="_blank" rel="noopener noreferrer">
            NVE
          </a>{" "}
          Skredfaresoner (versjon før 2026) og skredhendelser · Kartverket / Statens vegvesen (NVDB) · Bane NOR
          (NLOD) · Andreassen et al. (2022) · <a href="https://www.glims.org/RGI/" target="_blank" rel="noopener noreferrer">RGI 7.0</a>
        </p>
        <p className="site-footer-muted">
          Kartet er et formidlingsverktøy, ikke et offisielt farevarsel, og ikke for planformål. Se{" "}
          <a href="https://www.varsom.no/" target="_blank" rel="noopener noreferrer">
            varsom.no
          </a>{" "}
          for gjeldende varsler.
        </p>
      </div>
    </div>
  </footer>
);

export default Footer;
