# @studio/video-geo

Devices, maps and space on top of `@studio/video-core`: `Phone` (generic handset, no brand look-alike), `MapPhone` / `MonoMap` (MapLibre GL over OpenStreetMap data; `mapStyle({ colors })` / `mapColors` prop for your palette, Monodot greys by default), `Globe` plus building blocks for your own space scenes (`Earth`, `SpaceLights`, `CameraRig`, `SpaceCopy`, `Segment`; three.js through `@remotion/three`), and geometry helpers (`latLngToVec`, `metersPerPixel`). The GPS constellation scenes moved to the channel that uses them in 0.2.0. Published as `@<owner>/video-geo` on GitHub Packages.

Separate from the core because three.js and MapLibre are large and need GPU-friendly render settings.

- Peers (one copy in the channel's bundle): `three`, `@react-three/fiber`, `@remotion/three`, `maplibre-gl`, plus the core's peers.
- MapLibre's worker must be served from the channel's `public/vendor/maplibre/` (video-platform's `vp` copies it).
- Renders: `chromiumOptions.gl = 'angle'` on macOS (GPU), `swangle` on Linux/CI; allow a longer frame timeout for map and 3D scenes.
- Map data: "© OpenStreetMap contributors" (`OSM_ATTRIBUTION`) on screen and in the description. Earth texture credit: `EARTH_CREDIT`.

```bash
npm i @studio/video-core@npm:@<owner>/video-core @studio/video-geo@npm:@<owner>/video-geo
```
Wrap components in the core's `VideoProvider`.
