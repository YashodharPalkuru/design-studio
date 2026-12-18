// Frame-exact physics for video: the whole run is simulated up front with Rapier's cross-platform DETERMINISTIC
// build, one fixed step per frame (plus substeps), so every render tab and every re-render gets the same frames.
// (react-three-rapier steps in real time, which is why it is not used for rendering.)
export type BodyShape = 'box' | 'ball' | 'cylinder';
export type PhysicsBody = {
  id: string; shape: BodyShape;
  /** box: [w, h, d]; ball: [r]; cylinder: [r, h]. Metres (= scene units). */
  size: number[];
  pos: [number, number, number];
  /** Euler angles in degrees. */
  rot?: [number, number, number];
  vel?: [number, number, number]; spin?: [number, number, number];
  /** Fixed bodies never move (floors, walls, ramps). */
  fixed?: boolean;
  /** Bounciness 0..1, friction, density. */
  bounce?: number; friction?: number; density?: number;
  /** Frame the body appears (dropped in). Default 0. */
  from?: number;
};
export type PhysicsSpec = { gravity?: [number, number, number]; floor?: boolean | { y?: number; bounce?: number; friction?: number }; bodies: PhysicsBody[]; substeps?: number };
/** Per body: 7 numbers a frame (x, y, z, qx, qy, qz, qw). Frames before `from` hold the start pose. */
export type PhysicsTrack = Record<string, Float32Array>;

type Rapier = typeof import('@dimforge/rapier3d-deterministic-compat');
let ready: Promise<Rapier> | null = null;
const load = () => (ready ??= import('@dimforge/rapier3d-deterministic-compat').then(async (m) => { const R = (m as unknown as { default?: Rapier }).default ?? m; await R.init(); return R; }));

const DEG = Math.PI / 180;
function quat(e: [number, number, number] = [0, 0, 0]) {
  const [x, y, z] = e.map((v) => (v * DEG) / 2); const [cx, cy, cz, sx, sy, sz] = [Math.cos(x), Math.cos(y), Math.cos(z), Math.sin(x), Math.sin(y), Math.sin(z)];
  return { x: sx * cy * cz + cx * sy * sz, y: cx * sy * cz - sx * cy * sz, z: cx * cy * sz + sx * sy * cz, w: cx * cy * cz - sx * sy * sz }; // XYZ order, as three.js
}

/** Runs the scene for `frames` frames at `fps`. */
export async function simulate(spec: PhysicsSpec, frames: number, fps: number): Promise<PhysicsTrack> {
  const R = await load();
  const world = new R.World(new R.Vector3(...(spec.gravity ?? [0, -9.81, 0])));
  const sub = Math.max(1, spec.substeps ?? 4); world.timestep = 1 / (fps * sub);
  if (spec.floor !== false) {
    const fl = typeof spec.floor === 'object' ? spec.floor : {};
    const b = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0, (fl.y ?? 0) - 0.5, 0));
    world.createCollider(R.ColliderDesc.cuboid(500, 0.5, 500).setRestitution(fl.bounce ?? 0.3).setFriction(fl.friction ?? 0.7), b);
  }
  const live = new Map<string, InstanceType<Rapier['RigidBody']>>();
  const add = (d: PhysicsBody) => {
    const desc = (d.fixed ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic()).setTranslation(...d.pos).setRotation(quat(d.rot));
    if (d.vel) desc.setLinvel(...d.vel); if (d.spin) desc.setAngvel(new R.Vector3(...d.spin));
    const body = world.createRigidBody(desc);
    const c = d.shape === 'ball' ? R.ColliderDesc.ball(d.size[0]) : d.shape === 'cylinder' ? R.ColliderDesc.cylinder(d.size[1] / 2, d.size[0]) : R.ColliderDesc.cuboid(d.size[0] / 2, d.size[1] / 2, d.size[2] / 2);
    world.createCollider(c.setRestitution(d.bounce ?? 0.3).setFriction(d.friction ?? 0.6).setDensity(d.density ?? 1), body);
    live.set(d.id, body);
  };
  const track: PhysicsTrack = Object.fromEntries(spec.bodies.map((b) => [b.id, new Float32Array(frames * 7)]));
  for (let f = 0; f < frames; f++) {
    for (const d of spec.bodies) if ((d.from ?? 0) === f) add(d);
    if (f > 0) for (let s = 0; s < sub; s++) world.step();
    for (const d of spec.bodies) {
      const out = track[d.id]; const body = live.get(d.id);
      if (!body) { const q = quat(d.rot); out.set([...d.pos, q.x, q.y, q.z, q.w], f * 7); continue; }
      const p = body.translation(), q = body.rotation(); out.set([p.x, p.y, p.z, q.x, q.y, q.z, q.w], f * 7);
    }
  }
  world.free();
  return track;
}
