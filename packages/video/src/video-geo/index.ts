// @studio/video-geo: devices, maps (MapLibre) and Earth (three.js) scenes on @studio/video-core. 16:9, laid out on a 1920x1080 reference stage.
export { Phone, type PhoneProps } from './device.tsx';
export { MapPhone, MonoMap, type MapPhoneProps, type MapCamera } from './map.tsx';
export { Globe, Earth, SpaceLights, CameraRig, SpaceCopy, Segment, type GlobeProps } from './space.tsx';
export { phoneGeometry, metersPerPixel, mapStyle, MONO_DARK_MAP, type MapPalette, latLngToVec, OSM_ATTRIBUTION, EARTH_CREDIT, MONO_PAPER_MAP, mercator, flyCamera, projectToScreen } from './geo.ts';
export { MapZoom, type MapPin } from './zoom.tsx';
export { Object3D, SHAPES, type Object3DProps, type Shape } from './object.tsx';
export { turntable, fitDistance } from './geo.ts';
export { Stage, STAGE, Kicker, frameOf, useNumberStyle } from './kit.tsx';
export { Surface3D, type Surface3DProps } from './surface.tsx';
export { surfaceMesh, orbitPos, rampColor } from './surface-math.ts';
export { PhysicsScene, usePhysics, type PhysicsSceneProps } from './physics.tsx';
export { simulate, type PhysicsSpec, type PhysicsBody, type PhysicsTrack, type BodyShape } from './physics-sim.ts';
