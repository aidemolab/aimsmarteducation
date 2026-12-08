// Procedural heart for the GCSE Biology heart explainer (AQA 8461 4.2.2).
// Everything is built from code: no downloaded models.
//
// Coordinates: the heart viewed from the front (camera on +z). x runs to the
// viewer's right, so the heart's RIGHT side (right atrium, right ventricle) is at
// negative x, on the viewer's left. The coronal section is the plane z = 0.
//
// The outer surface maps a sphere onto a 2D outline, so the section of the outer
// surface at z = 0 is exactly OUTLINE. The cut face (cap) is that outline with the
// two cavities (right: atrium + ventricle + pulmonary artery root; left: atrium +
// ventricle + aorta root) as holes, and each cavity's back half is a pocket.
// Simplified anatomy, drawn the way GCSE diagrams show the heart.

export const OUTLINE = [
  [-0.75, 1.34], [-1.22, 1.2], [-1.52, 0.75], [-1.6, 0.15], [-1.42, -0.45], [-0.98, -1.02],
  [-0.22, -1.52], [0.55, -1.8], [0.98, -1.56], [1.42, -0.95], [1.68, -0.2], [1.72, 0.5],
  [1.55, 1.02], [1.0, 1.32], [0.3, 1.4],
];
export const CENTRE = [0.05, 0.02];

// Right cavity: right atrium (top), opening with a valve, right ventricle (thin wall),
// and the channel up to the pulmonary artery.
export const RIGHT_CAVITY = [
  [-0.88, 1.12], [-1.24, 0.9], [-1.3, 0.48], [-1.05, 0.24], [-1.2, 0.02], [-1.24, -0.45],
  [-0.78, -0.98], [-0.4, -0.88], [-0.17, -0.38], [-0.13, 0.12], [-0.13, 1.16], [-0.42, 1.16],
  [-0.42, 0.26], [-0.6, 0.24], [-0.52, 0.5], [-0.56, 0.95],
];
// Left cavity: left atrium, opening with a valve, left ventricle (thick wall), and the
// channel up to the aorta.
export const LEFT_CAVITY = [
  [0.88, 1.08], [1.32, 0.88], [1.34, 0.5], [1.02, 0.28], [1.08, 0.0], [1.08, -0.5],
  [0.78, -1.08], [0.44, -0.95], [0.26, -0.42], [0.12, 0.02], [0.08, 1.16], [0.36, 1.16],
  [0.36, 0.32], [0.55, 0.28], [0.5, 0.56], [0.56, 0.96],
];

// Valve openings: hinge points of the two flaps (cusps drawn as flaps).
export const VALVES = {
  rightAV: { a: [-1.05, 0.21], b: [-0.6, 0.21], opens: 'down' },
  leftAV: { a: [0.55, 0.27], b: [1.02, 0.27], opens: 'down' },
  pulmonary: { a: [-0.42, 0.52], b: [-0.13, 0.52], opens: 'up' },
  aortic: { a: [0.08, 0.52], b: [0.36, 0.52], opens: 'up' },
};

// Where things are (heart-local), shared by labels, picking and the trace activity.
export const SPOTS = {
  rightAtrium: { surface: [-1.0, 0.82], cut: [-0.9, 0.7, -0.22] },
  rightVentricle: { surface: [-0.72, -0.5], cut: [-0.72, -0.42, -0.22] },
  leftAtrium: { surface: [1.15, 0.78], cut: [0.92, 0.72, -0.22] },
  leftVentricle: { surface: [0.82, -0.62], cut: [0.68, -0.48, -0.22] },
};

const SPHERE_W = 128;
const SPHERE_H = 96;
const DEPTH_FRONT = 1.0;
const DEPTH_BACK = 0.82;

// ---------------------------------------------------------------- 2D helpers

function smoothClosed(THREE, pts, n) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal');
  return curve.getSpacedPoints(n).slice(0, n).map((p) => [p.x, p.y]);
}

// Radius of a star-shaped polygon from c at angle a (ray-segment intersection).
function radiusTable(poly, c, steps = 1440) {
  const table = new Float32Array(steps);
  for (let s = 0; s < steps; s++) {
    const a = (s / steps) * Math.PI * 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let best = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      const ex = x2 - x1;
      const ey = y2 - y1;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const qx = x1 - c[0];
      const qy = y1 - c[1];
      const t = (qx * ey - qy * ex) / den;   // along the ray
      const u = (qx * dy - qy * dx) / den;   // along the edge
      if (t > 0 && u >= 0 && u <= 1) best = Math.max(best, t);
    }
    table[s] = best;
  }
  return (a) => {
    let f = (a / (Math.PI * 2)) % 1;
    if (f < 0) f += 1;
    const x = f * steps;
    const i = Math.floor(x) % steps;
    const j = (i + 1) % steps;
    return table[i] + (table[j] - table[i]) * (x - Math.floor(x));
  };
}

// ---------------------------------------------------------------- outer surface

export function makeSurface(THREE) {
  const outline = smoothClosed(THREE, OUTLINE, 160);
  const R = radiusTable(outline, CENTRE);
  // Front height of the surface above (x, y), for placing things on the heart.
  const frontZ = (x, y) => {
    const dx = x - CENTRE[0];
    const dy = y - CENTRE[1];
    const r = Math.hypot(dx, dy) / R(Math.atan2(dy, dx));
    if (r >= 1) return 0;
    return DEPTH_FRONT * Math.sqrt(1 - r * r) * bulge(Math.atan2(dy, dx), r);
  };
  return { outline, R, frontZ };
}

// Gentle, deterministic shaping: fuller over the ventricles, a little flatter at the top.
function bulge(a, r) {
  return 1 + 0.06 * Math.sin(2 * a + 0.6) * r - 0.05 * Math.max(0, Math.sin(a)) * r;
}

export function buildOuterGeometry(THREE, surf) {
  const g = new THREE.SphereGeometry(1, SPHERE_W, SPHERE_H);
  // Sphere poles on ±z map to the centre of the front and back.
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // SphereGeometry has its poles on ±y; turn them to ±z.
    const sx = v.x;
    const sy = -v.z;
    const sz = v.y;
    const r = Math.min(1, Math.hypot(sx, sy));
    const a = Math.atan2(sy, sx);
    const rad = surf.R(a) * r;
    const x = CENTRE[0] + Math.cos(a) * rad;
    const y = CENTRE[1] + Math.sin(a) * rad;
    const depth = sz >= 0 ? DEPTH_FRONT : DEPTH_BACK;
    pos.setXYZ(i, x, y, sz * depth * bulge(a, r));
  }
  g.computeVertexNormals();
  // Vertex colours start white; a blocked coronary artery darkens a region.
  const col = new Float32Array(pos.count * 3).fill(1);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function shapeFrom(THREE, pts) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

function pathFrom(THREE, pts) {
  const p = new THREE.Path();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

// Rounded versions of the cavity outlines (shared by the cap holes and the pockets).
export function cavityOutlines() {
  return { right: chaikin(RIGHT_CAVITY, 3), left: chaikin(LEFT_CAVITY, 3) };
}

// Corner rounding that cannot make the outline cross itself (Chaikin's method), so the
// narrow strips of muscle between a cavity's parts stay valid for triangulation.
function chaikin(pts, rounds) {
  let out = pts;
  for (let k = 0; k < rounds; k++) {
    const next = [];
    for (let i = 0; i < out.length; i++) {
      const [x1, y1] = out[i];
      const [x2, y2] = out[(i + 1) % out.length];
      next.push([0.75 * x1 + 0.25 * x2, 0.75 * y1 + 0.25 * y2], [0.25 * x1 + 0.75 * x2, 0.25 * y1 + 0.75 * y2]);
    }
    out = next;
  }
  return out;
}

export function buildCapGeometry(THREE, surf, cav) {
  const shape = shapeFrom(THREE, surf.outline);
  // Holes wind the other way from the outer contour.
  shape.holes.push(pathFrom(THREE, cav.right.slice().reverse()), pathFrom(THREE, cav.left.slice().reverse()));
  const g = new THREE.ShapeGeometry(shape, 1);
  // Just behind the cut plane (z = 0), which keeps z <= 0.
  g.translate(0, 0, -0.003);
  return g;
}

export function buildPocketGeometry(THREE, pts, depth) {
  const bevel = 0.14;
  const g = new THREE.ExtrudeGeometry(shapeFrom(THREE, pts), {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: 0.06, bevelOffset: -0.06, bevelSegments: 5, curveSegments: 4,
  });
  // Extrusion runs from -bevel to depth + bevel; put the open rim at z = 0.
  g.translate(0, 0, -(depth + bevel));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- vessels

export const VESSEL_PATHS = {
  aorta: [[0.22, 0.95, -0.05], [0.22, 1.6, -0.05], [0.3, 2.1, -0.15], [0.7, 2.42, -0.45], [1.15, 2.3, -0.8], [1.32, 1.8, -1.05], [1.32, 0.8, -1.22], [1.22, -1.75, -1.25]],
  pulmonaryTrunk: [[-0.27, 0.95, 0.0], [-0.27, 1.42, 0.16], [-0.18, 1.82, 0.12], [-0.1, 2.05, -0.45]],
  pulmonaryRight: [[-0.1, 2.05, -0.45], [-0.8, 2.02, -0.52], [-1.6, 1.92, -0.56], [-2.28, 1.82, -0.58]],
  pulmonaryLeft: [[-0.1, 2.05, -0.45], [0.42, 2.02, -0.72], [0.95, 1.98, -0.74], [1.6, 1.92, -0.68], [2.28, 1.84, -0.62]],
  venaCavaSup: [[-0.96, 2.5, -0.15], [-0.93, 1.75, -0.1], [-0.88, 1.02, -0.06]],
  venaCavaInf: [[-0.95, -2.05, -0.92], [-1.0, -0.8, -0.98], [-1.0, 0.2, -0.82], [-0.95, 0.45, -0.42]],
  pvLeftUpper: [[2.3, 1.02, -0.72], [1.65, 0.96, -0.76], [1.05, 0.82, -0.55]],
  pvLeftLower: [[2.3, 0.52, -0.72], [1.65, 0.56, -0.76], [1.05, 0.64, -0.55]],
  pvRightUpper: [[-2.3, 1.08, -0.9], [-1.4, 1.02, -0.98], [-0.2, 0.9, -0.95], [0.66, 0.82, -0.55]],
  pvRightLower: [[-2.3, 0.6, -0.9], [-1.4, 0.6, -0.98], [-0.2, 0.62, -0.95], [0.66, 0.66, -0.55]],
};
export const VESSEL_RADIUS = {
  aorta: 0.2, pulmonaryTrunk: 0.18, pulmonaryRight: 0.14, pulmonaryLeft: 0.14,
  venaCavaSup: 0.17, venaCavaInf: 0.18, pvLeftUpper: 0.1, pvLeftLower: 0.1, pvRightUpper: 0.1, pvRightLower: 0.1,
};
export const VESSEL_BLOOD = {
  aorta: 'oxy', pvLeftUpper: 'oxy', pvLeftLower: 'oxy', pvRightUpper: 'oxy', pvRightLower: 'oxy',
  pulmonaryTrunk: 'deoxy', pulmonaryRight: 'deoxy', pulmonaryLeft: 'deoxy', venaCavaSup: 'deoxy', venaCavaInf: 'deoxy',
};

export function curveOf(THREE, pts) {
  return new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
}

export function buildVesselGeometry(THREE, key) {
  const g = new THREE.TubeGeometry(curveOf(THREE, VESSEL_PATHS[key]), 64, VESSEL_RADIUS[key], 20, false);
  return g;
}

// ---------------------------------------------------------------- coronary arteries

// Paths over the front surface (x, y); z comes from the surface.
export const CORONARY_PATHS = {
  right: [[0.12, 1.02], [-0.3, 0.62], [-0.82, 0.3], [-1.28, 0.12], [-1.52, -0.12]],
  leftDescending: [[0.3, 1.0], [0.18, 0.62], [0.12, 0.05], [0.22, -0.55], [0.42, -1.15], [0.56, -1.62]],
  leftCircumflex: [[0.3, 1.0], [0.78, 0.66], [1.28, 0.4], [1.62, 0.16]],
  branch: [[0.15, -0.2], [0.55, -0.45], [0.95, -0.7]],
};
export const PLAQUE_AT = [0.15, 0.4];  // on the left descending artery

export function coronaryCurve(THREE, surf, key, lift = 0.05) {
  const pts = CORONARY_PATHS[key];
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let s = 0; s < 8; s++) {
      const t = s / 8;
      const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t;
      const y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
      out.push(new THREE.Vector3(x, y, surf.frontZ(x, y) + lift));
    }
  }
  const [lx, ly] = pts[pts.length - 1];
  out.push(new THREE.Vector3(lx, ly, surf.frontZ(lx, ly) + lift));
  return new THREE.CatmullRomCurve3(out, false, 'centripetal');
}

// Weight 0..1 of each outer vertex in the region supplied by the left descending artery
// below the plaque (front of the left ventricle, towards the apex).
export function territoryWeights(THREE, geom) {
  const pos = geom.attributes.position;
  const lad = CORONARY_PATHS.leftDescending.filter(([, y]) => y <= PLAQUE_AT[1]);
  const seg = [[PLAQUE_AT, lad[0]], ...lad.slice(0, -1).map((p, i) => [p, lad[i + 1]]), ...CORONARY_PATHS.branch.slice(0, -1).map((p, i) => [p, CORONARY_PATHS.branch[i + 1]])];
  const w = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (z < 0.05 || y > PLAQUE_AT[1] + 0.1) continue;
    let d = Infinity;
    for (const [[ax, ay], [bx, by]] of seg) {
      const ex = bx - ax;
      const ey = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
      d = Math.min(d, Math.hypot(x - ax - ex * t, y - ay - ey * t));
    }
    const side = x > -0.05 ? 1 : Math.max(0, 1 + (x + 0.05) / 0.25); // mostly the left ventricle
    const near = 1 - smooth(0.25, 0.72, d);
    w[i] = near * side * smooth(0.05, 0.35, z);
  }
  return w;
}

function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// ---------------------------------------------------------------- lungs (alveoli clusters)

export const LUNG_CENTRES = { right: [-2.62, 1.45, -0.62], left: [2.62, 1.38, -0.66] };

export function buildLungCluster(THREE, material, centre, mirror) {
  const g = new THREE.Group();
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  // Deterministic cluster of alveoli (air sacs) around the end of the vessels.
  const offsets = [[0, 0, 0, 0.26], [0.22, 0.2, 0.05, 0.2], [-0.05, 0.32, -0.12, 0.2], [0.25, -0.18, -0.05, 0.21],
    [-0.12, -0.28, 0.08, 0.19], [0.36, 0.05, -0.2, 0.18], [0.08, 0.1, 0.25, 0.17], [-0.2, 0.08, -0.25, 0.18],
    [0.42, 0.3, 0.12, 0.15], [0.3, -0.38, 0.15, 0.15]];
  for (const [ox, oy, oz, r] of offsets) {
    const m = new THREE.Mesh(sphere, material);
    m.scale.setScalar(r);
    m.position.set(centre[0] + (mirror ? ox : -ox), centre[1] + oy, centre[2] + oz);
    g.add(m);
  }
  return g;
}
