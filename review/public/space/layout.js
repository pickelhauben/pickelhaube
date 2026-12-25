// Camera framing and object anchors. No library.
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
export function frameCamera(spec, width, height) {
  const aspect = width / height, name = aspect < 0.8 ? 'phone' : 'wide', L = spec.layouts[name], t = Math.tan(L.fov * Math.PI / 360);
  const distance = Math.max(L.frameHeight / 2 / t, L.minFrameWidth / 2 / (t * aspect));
  const eye = [0, L.eyeY, distance], target = [0, 0, 0];
  const f = unit(sub(target, eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f);
  // world point on the plane z = zp that shows at screen fraction (sx, sy)
  const unproject = (sx, sy, zp = 0) => { const nx = (sx * 2 - 1) * t * aspect, ny = (1 - sy * 2) * t; const d = f.map((v, i) => v + r[i] * nx + u[i] * ny); const k = (zp - eye[2]) / d[2]; return eye.map((v, i) => v + d[i] * k); };
  const project = p => { const d = sub(p, eye), z = dot(d, f); return [(dot(d, r) / (z * t * aspect) + 1) / 2, (1 - dot(d, u) / (z * t)) / 2, z]; };
  const anchors = {};
  for (const [k, o] of Object.entries(L.objects)) {
    const z = o.cssZ * L.frameHeight / 900, position = unproject(o.screen[0], o.screen[1], z), depth = dot(sub(position, eye), f);
    anchors[k] = { position, rotationY: o.turnDeg * Math.PI / 180, width: o.size[0] * 2 * depth * t * aspect, height: o.size[1] * 2 * depth * t, glow: o.glow };
  }
  const hp = project(unproject(...L.hologramScreen, 0)), hr = name === 'phone' ? [0.55, 0.36] : [0.25, 0.6]; // clear ellipse, NDC
  const clear = [hp[0] * 2 - 1, 1 - hp[1] * 2, hr[0], hr[1]];
  return { clear, layout: name, fov: L.fov, aspect, distance, eye, target, anchors, hologram: unproject(...L.hologramScreen, 0),

    fog: { near: distance + spec.fog.nearPastSubject, far: distance + spec.fog.farPastSubject }, project, unproject };
}

/** A short, stable camera move: sx, sy in -1..1. The eye shifts a little; the target (the sculpture) stays centred. */
export function cameraAt(spec, view, sx = 0, sy = 0) {
  const [rx, ry] = spec.camera.range[view.layout], k = v => Math.max(-1, Math.min(1, v));
  return { eye: [view.eye[0] + k(sx) * rx, view.eye[1] + k(sy) * ry, view.eye[2]], target: view.target };
}
/** The demonstration drift. reducedMotion holds everything still. */
export function driftAt(spec, seconds, reducedMotion = false) {
  const d = spec.camera.drift, t = reducedMotion ? 0 : seconds;
  return { sx: Math.sin(t * 2 * Math.PI / d.periodX), sy: Math.sin(t * 2 * Math.PI / d.periodY), phase: t * d.phasePerSecond, time: t };
}

/** The comet at a given time, or null between passes. Repeatable: the same second always gives the same comet. */
export function cometAt(spec, layout, seconds) {
  const C = spec.comet, L = C[layout], k = Math.floor((seconds - C.firstAt) / C.every); if (k < 0) return null;
  const h = n => { const x = Math.sin((k + 1) * 91.7 + n * 47.3) * 43758.5453; return x - Math.floor(x); };
  const t = (seconds - C.firstAt - k * C.every - (k ? h(1) * C.jitter : 0)) / C.duration; if (t <= 0 || t >= 1) return null;
  const side = k % 2 ? 1 : -1, y0 = L.yFrom[0] + h(2) * (L.yFrom[1] - L.yFrom[0]), y1 = L.yTo[0] + h(3) * (L.yTo[1] - L.yTo[0]), sag = 1.5 * h(4);
  const x = side * L.x * (1 - 2 * t), y = y0 + (y1 - y0) * t + sag * 4 * t * (1 - t), dx = -2 * side * L.x, dy = y1 - y0 + sag * 4 * (1 - 2 * t), n = Math.hypot(dx, dy);
  const ease = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  return { head: [x, y, L.z], dir: [dx / n, dy / n], size: [L.length * (0.75 + 0.45 * h(5)), L.width], scale: C.scale, fade: C.strength * ease(t / 0.18) * ease((1 - t) / 0.22) };
}

/** where the vessel and the Moon are after some seconds, both on one ellipse with the ring's centre at its focus, turning the way the dust does.
 *  As on a real ellipse they are slowest at the far end, in front of the viewer, and quickest behind the camera. At 0 seconds they are at home.
 *  shift: how far the vessel has moved; turn: the angle travelled about the centre; moon: the Moon's place */
export function orbitAt(spec, layout, seconds) {
  const S = spec.ship, L = S[layout], [x, y, z] = L.position, { eccentricity: e, lean } = L.orbit, h = spec.layouts[layout].disc.height;
  const a0 = Math.atan2(x, -z), p = Math.hypot(x, z) * (1 - e * Math.cos(a0)), rise = (y - h - lean * x) / -z; // angles are measured from straight ahead; the plane passes through the ring's centre and the home position
  const k = Math.sqrt((1 - e) / (1 + e)), E0 = Math.PI + 2 * Math.atan(Math.tan(a0 / 2) / k); // straight ahead is the far end of the ellipse, E = pi
  let M = (E0 - e * Math.sin(E0) + 2 * Math.PI * seconds / S.orbitPeriod) % (2 * Math.PI), E = Math.PI; for (let i = 0; i < 24; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const a = seconds === 0 ? a0 : 2 * Math.atan(Math.tan((E - Math.PI) / 2) * k), r = p / (1 - e * Math.cos(a)), X = r * Math.sin(a), Z = -r * Math.cos(a), at = [X, h - rise * Z + lean * X, Z];
  const d = a - a0, [mx, my, mz] = L.moon.map(v => v * L.scale), c = Math.cos(d), n = Math.sin(d);
  return { shift: at.map((v, i) => v - L.position[i]), turn: d, vessel: at, moon: [at[0] + c * mx - n * mz, at[1] + my, at[2] + n * mx + c * mz] };
}
