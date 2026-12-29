import { BOUNDS, CIRCLES, EYE, HALL, HOLES, PLAYER_R, POOL, SOLIDS, SPLASH } from "@/pool/layout";
import { propHits } from "@/pool/edit";

/** Above this eye height the pool openings can be crossed. Walking height stays blocked. */
export const FLIGHT_CLEAR = 2.2;
/** Stay under the ceiling beams. */
export const CEILING_Y = 12.72;
const DECK_MIN = 0.4;
const WATER_CLEAR = 0.26;

function inRect(x: number, z: number, r: { x0: number; x1: number; z0: number; z1: number }, pad = 0) {
  return x > r.x0 + pad && x < r.x1 - pad && z > r.z0 + pad && z < r.z1 - pad;
}

function inHole(x: number, z: number) {
  for (const h of HOLES) {
    if (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) return true;
  }
  return false;
}

/** Lowest eye height: deck, or just above the water when hovering a basin. */
export function floorEye(x: number, z: number) {
  if (inRect(x, z, POOL, 0.36)) return POOL.water + WATER_CLEAR;
  if (inRect(x, z, SPLASH, 0.3)) return SPLASH.water + WATER_CLEAR;
  return DECK_MIN;
}

export function clampEye(y: number, x: number, z: number) {
  return Math.min(CEILING_Y, Math.max(floorEye(x, z), y));
}

export function blocked(x: number, z: number, y = EYE, ox = x, oz = z) {
  if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) return true;
  for (const c of CIRCLES) {
    const dx = x - c.x;
    const dz = z - c.z;
    const rr = c.r + PLAYER_R;
    if (dx * dx + dz * dz < rr * rr) return true;
  }
  for (const b of SOLIDS) {
    if (x > b.x0 - PLAYER_R && x < b.x1 + PLAYER_R && z > b.z0 - PLAYER_R && z < b.z1 + PLAYER_R) {
      return true;
    }
  }
  if (propHits(x, z, y)) return true;
  // Pool stays solid at walking height so the deck path is unchanged.
  // Once already over the water, or once high enough to cross, flight is free.
  if (y < FLIGHT_CLEAR && inHole(x, z) && !inHole(ox, oz)) return true;
  if (y > HALL.h) return true;
  return false;
}

export function moveCollide(x: number, z: number, dx: number, dz: number, y = EYE) {
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(dist / 0.12));
  const sx = dx / steps;
  const sz = dz / steps;
  let cx = x;
  let cz = z;
  for (let i = 0; i < steps; i++) {
    const nx = cx + sx;
    if (!blocked(nx, cz, y, cx, cz)) cx = nx;
    const nz = cz + sz;
    if (!blocked(cx, nz, y, cx, cz)) cz = nz;
  }
  return { x: cx, z: cz };
}
