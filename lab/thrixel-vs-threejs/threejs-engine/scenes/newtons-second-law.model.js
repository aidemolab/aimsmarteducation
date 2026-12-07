// Idealised model of a dynamics trolley pushed by a constant force on a level
// track. Pure functions only: no state, no randomness, no three.js.
// Real SI units throughout (newtons, kilograms, metres, seconds).
//
// Assumptions (stated on the page as "idealised model"):
// - The track is level, so the resultant force is the applied force F.
// - No friction and no air resistance.
// - F is constant during a run and the trolley starts from rest at t = 0.
// So the acceleration is constant and the equations of motion are:
//   a = F ÷ m        (Newton's second law, F = ma)
//   v = a·t          (from rest)
//   x = ½·a·t²       (from rest)
// The run ends when the trolley's spring plunger reaches the far end stop,
// after RUN_LENGTH metres.

export const TROLLEY_MASS = 0.5;   // kg, the empty trolley
export const SLOTTED_MASS = 0.5;   // kg, each brass slotted mass
export const MAX_EXTRA_MASSES = 9; // 0.5 kg + 9 × 0.5 kg = 5 kg, the top of the mass slider
export const RUN_LENGTH = 0.8;     // m the trolley can travel before the far end stop
export const DOT_INTERVAL = 0.05;  // s between dots dropped on the track (like a ticker timer)

/** Newton's second law: acceleration (m/s²) from resultant force F (N) and mass m (kg). */
export function acceleration(force, mass) {
  if (!(mass > 0)) return 0;
  return Math.max(0, force) / mass;
}

/** Speed (m/s) after time t (s) from rest: v = at. */
export function velocity(a, t) {
  return a * Math.max(0, t);
}

/** Distance travelled (m) after time t (s) from rest: x = ½at². */
export function position(a, t) {
  const tt = Math.max(0, t);
  return 0.5 * a * tt * tt;
}

/** Time (s) to travel distance L from rest: t = √(2L ÷ a). Infinity when a = 0. */
export function timeToTravel(a, L = RUN_LENGTH) {
  return a > 0 ? Math.sqrt((2 * L) / a) : Infinity;
}

/** Number of 0.5 kg slotted masses needed on the trolley for a total mass m. */
export function extraMasses(mass) {
  const n = Math.round((mass - TROLLEY_MASS) / SLOTTED_MASS);
  return Math.max(0, Math.min(MAX_EXTRA_MASSES, n));
}

/**
 * Everything about a run at clock time t, for force F and mass m.
 * The clock may run past the end of the run; the motion stops at the end stop,
 * so tRun = min(t, tEnd) is the time the trolley has actually been moving.
 */
export function runState(force, mass, t) {
  const a = acceleration(force, mass);
  const tEnd = timeToTravel(a);
  const tRun = Math.min(Math.max(0, t), tEnd);
  return {
    a,
    tEnd,
    tRun,
    x: position(a, tRun),
    v: velocity(a, tRun),
    finished: t >= tEnd,
  };
}

/** Distances (m) of the dots dropped so far: one every DOT_INTERVAL seconds, from t = 0. */
export function dotPositions(a, tRun) {
  const out = [];
  const n = Math.floor(tRun / DOT_INTERVAL + 1e-9);
  for (let k = 0; k <= n; k++) out.push(position(a, k * DOT_INTERVAL));
  return out;
}
