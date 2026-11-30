import React from "react";
import { NavLink } from "react-router-dom";
import "./Header.css";

const Header = () => (
  <header className="site-header">
    <div className="site-header-inner">
      <NavLink to="/" className="site-brand" aria-label="Norsk Landslide Map, til kartet">
        <span className="site-brand-title">Norsk Landslide Map</span>
        <span className="site-brand-beta">Beta</span>
      </NavLink>

      <nav className="site-nav" aria-label="Hovedmeny">
        <NavLink to="/" end className={({ isActive }) => `site-nav-link ${isActive ? "is-active" : ""}`}>
          Kart
        </NavLink>
        <NavLink to="/om" className={({ isActive }) => `site-nav-link ${isActive ? "is-active" : ""}`}>
          Om
        </NavLink>
      </nav>
    </div>
  </header>
);

export default Header;
