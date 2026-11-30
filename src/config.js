// Public Mapbox token (pk.*), restricted to www.norsklandslide.org in the Mapbox dashboard.
// For local testing, put an unrestricted test token in .env.local as REACT_APP_MAPBOX_TOKEN.
export const MAPBOX_TOKEN =
  process.env.REACT_APP_MAPBOX_TOKEN ||
  "pk.eyJ1IjoibWFwZmVhbjIiLCJhIjoiY21pcW15czFtMDBwMjNkcTVnMGhhYjR5dyJ9.VgAM8pGsqn--nTvsiWn9NQ";
