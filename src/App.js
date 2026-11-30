import React, { useEffect } from "react";
import { HashRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";

import LandslideMap from "./pages/weatherMap";
import About from "./pages/About";
import Header from "./components/Header";
import Footer from "./components/Footer";

import "./App.css";

const SITE = "Norsk Landslide Map";

const Page = ({ title, children }) => {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE;
  }, [title]);
  return children;
};

// The map fills the screen under the header (no footer, no page scroll)
const Layout = () => {
  const { pathname } = useLocation();
  const isMap = !pathname.startsWith("/om");

  return (
    <div className={`app-container ${isMap ? "is-map-route" : ""}`}>
      <Header />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Page title="Kart"><LandslideMap /></Page>} />
          <Route path="/kart" element={<Navigate to="/" replace />} />
          <Route path="/om" element={<Page title="Om"><About /></Page>} />
          {/* old addresses */}
          <Route path="/weatherMap" element={<Navigate to="/" replace />} />
          <Route path="/norsk-forecast" element={<Navigate to="/" replace />} />
          <Route path="/about" element={<Navigate to="/om" replace />} />
          <Route path="/About" element={<Navigate to="/om" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isMap && <Footer />}
    </div>
  );
};

const App = () => (
  <Router>
    <Layout />
  </Router>
);

export default App;
