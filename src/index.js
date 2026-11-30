import React from "react";
import ReactDOM from "react-dom/client";
import "mapbox-gl/dist/mapbox-gl.css";
import App from "./App";
import "./App.css";
// Shared design tokens load last so they win over older page CSS
import "./styles/theme.css";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
