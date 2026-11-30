# Norsk Landslide Map

Landslide hazard explorer: an interactive web map of landslide and rockfall hazard in Norway, built on open data from the Norwegian Water Resources and Energy Directorate (NVE).

Live site: https://www.norsklandslide.org

The site is in beta and currently covers Møre og Romsdal. It is a concept for making hazard data easier to explore, and a starting point for participatory mapping work with communities and planners.

## Features

- Mark places you depend on (clinic, school, ferry quay, alternative route, ...) and see whether they fall inside an NVE hazard zone; pins are stored only in the browser and can be downloaded as GeoJSON and loaded back in, so pins from a workshop can be combined on one map
- NVE hazard zones and historical landslide events, coloured by slide type, with popups for each feature
- Main roads and ferry links (NVDB via Kartverket) and railway lines (Bane NOR) over the hazard zones
- Glacier outlines and glacial lakes with recorded outburst floods (toggle)
- 3D terrain with adjustable pitch and live elevation readout
- Norwegian interface; works on phones (the panel becomes a bottom sheet)
- Search by place name or glacier

## Data

- NVE Skredfaresoner (pre-2026 version; since replaced by "Faresonekart for skred i bratt terreng") and the national landslide database (Skredhendelser)
- Andreassen et al. (2022), inventory of Norway's glaciers and ice-marginal lakes, *Journal of Glaciology* 68(272)
- RGI Consortium (2023), Randolph Glacier Inventory v7.0
- Kartverket Vegnett2 WMS (NVDB road network) and Bane NOR Jernbane – Banenettverk WMS, both under NLOD

Hazard and glacier layers are served as Mapbox vector tilesets; lake centroids are loaded from `public/GLO_2019_WGS84.csv`.

Not for planning decisions: read hazard zones together with NVE's reports.

## Running locally

Requires Node 18+.

```bash
npm install
npm start          # http://localhost:3000
npm run build      # production build in build/
npm run deploy     # publish build/ to the gh-pages branch
```

The Mapbox public token is set in `src/config.js`. It is restricted to www.norsklandslide.org; for local testing put an unrestricted test token in `.env.development.local` as `REACT_APP_MAPBOX_TOKEN`.

## Project structure

```
src/
  App.js              routes (/ map, /om about)
  config.js           Mapbox token
  styles/theme.css    shared design tokens (same as the Alaska and Juneau dashboards)
  components/         header and footer
  pages/
    weatherMap.js     main map
    MapPanel.js       side panel: search, layer switches with legend, 3D angle, reset
    landslide.js      NVE hazard zones and landslide events, popups
    glaciers.js       glacier outlines and hover card
    lakes.js          glacial lakes and outburst-flood lakes
    transport.js      NVDB roads and Bane NOR railway (Kartverket WMS)
    places.js         "mark a place": pins, hazard check, GeoJSON download/load
    PlacesSection.js  the pin panel section and the placing hint
    search.js, IntroCard.js, loc.js, About.js
```

## Author

Sean Fagan · sean.fagan@su.se
