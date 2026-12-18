# @studio/video-geo

Devices, maps and space on top of `@studio/video-core`: `Phone` (generic handset, no brand look-alike), `Object3D` (a `.glb` model or a primitive shape on a turntable, drawn as a technical illustration: lit flat faces + ink edges; `accentParts` colours the named meshes; looks `edges`, `clay`, `wire`), `MapZoom` (one continuous zoom from a country or city down to a street, with labelled pins that stay on their place; paper palette `MONO_PAPER_MAP` on light grounds; `flyCamera`, `projectToScreen` for your own moves), `MapPhone` / `MonoMap` (MapLibre GL over OpenStreetMap data; `mapStyle({ colors })` / `mapColors` prop for your palette, Monodot greys by default), `Globe` plus building blocks for your own space scenes (`Earth`, `SpaceLights`, `CameraRig`, `SpaceCopy`, `Segment`; three.js through `@remotion/three`), and geometry helpers (`latLngToVec`, `metersPerPixel`). The GPS constellation scenes moved to the channel that uses them in 0.2.0. Published as `@<owner>/video-geo` on GitHub Packages.

Separate from the core because three.js and MapLibre are large and need GPU-friendly render settings.

- Peers (one copy in the channel's bundle): `three`, `@react-three/fiber`, `@remotion/three`, `maplibre-gl`, plus the core's peers.
- MapLibre's worker must be served from the channel's `public/vendor/maplibre/` (video-platform's `vp` copies it).
- Renders: `chromiumOptions.gl = 'angle'` on macOS (GPU), `swangle` on Linux/CI; allow a longer frame timeout for map and 3D scenes.
- Map data: "© OpenStreetMap contributors" (`OSM_ATTRIBUTION`) on screen and in the description. Earth texture credit: `EARTH_CREDIT`. The texture itself is not in the package: put a NASA Blue Marble image (public domain) in the channel's `public/` and pass its path as `earthTexture` (default `assets/earth/blue-marble-mono-4096.jpg`).

```bash
npm i @studio/video-core@npm:@<owner>/video-core @studio/video-geo@npm:@<owner>/video-geo
```
Wrap components in the core's `VideoProvider`.

## Maths surfaces and physics (18 Dec 2026)

- `Surface3D`: z = f(x, y) as a shaded, height-coloured surface with wire grid and arrowed axes; rises from flat, orbiting camera.
- `PhysicsScene` / `simulate`: rigid bodies (box, ball, cylinder) that fall, roll, bounce and collide. Simulated up front with Rapier's deterministic build (`@dimforge/rapier3d-deterministic-compat`, Apache-2.0, installed with this package), one fixed step per frame, so every render tab and re-render gets identical frames. react-three-rapier is not used: it steps in real time.

