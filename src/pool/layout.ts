import * as THREE from "three";

/** Meters. +Y up. Pool center stays empty for two figures. */

export const HALL = { x0: -21, x1: 21, z0: -30, z1: 30, h: 14, thick: 0.5 };
export const POOL = { x0: -8.5, x1: 8.5, z0: -9.5, z1: 11, floor: -1.48, water: -0.045 };
export const SPLASH = { x0: 5.9, x1: 13.5, z0: -26.3, z1: -18.5, floor: -0.46, water: -0.04 };
/** One sheet over the whole floor, above the deck. */
export const FLOOD = 0.86;
export const TOWER = { x0: 13.7, x1: 19.35, z0: -28.15, z1: -21.35, top: 5.55 };
export const STAIR = { x0: 15.05, x1: 18.6, zSouth: -12.45, zNorth: -21.35, rise: 5.5, steps: 26 };

export const PLAYER_R = 0.32;
export const EYE = 1.64;

export const DUCK = { x: -4.35, z: 6.15 };

export type AABB = { x0: number; x1: number; z0: number; z1: number };
export type Circle = { x: number; z: number; r: number };

export type ArchBox = {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
};

export type GlassPane = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  rotY: number;
};

export type Rect = { x0: number; x1: number; z0: number; z1: number };

export type SlideSpec = { color: string; radius: number; pts: [number, number, number][] };

export const SLIDES: SlideSpec[] = [
  {
    color: "#f3a8c4",
    radius: 0.44,
    pts: [
      [13.55, 5.35, -26.5],
      [12.15, 4.5, -25.2],
      [10.5, 3.75, -23.5],
      [11.65, 2.95, -21.9],
      [9.7, 2.05, -23.15],
      [8.45, 1.15, -24.55],
      [7.85, 0.4, -23.45],
      [7.45, 0.14, -22.35],
    ],
  },
  {
    color: "#f2d56a",
    radius: 0.42,
    pts: [
      [13.55, 4.2, -24.55],
      [11.7, 3.5, -25.7],
      [10.05, 2.75, -26.05],
      [9.05, 1.95, -24.5],
      [10.35, 1.15, -23.15],
      [8.7, 0.48, -22.15],
      [8.05, 0.14, -20.95],
    ],
  },
  {
    color: "#cbb6f0",
    radius: 0.4,
    pts: [
      [13.55, 3.15, -22.55],
      [11.85, 2.5, -21.35],
      [10.25, 1.75, -22.55],
      [9.45, 1.05, -24.05],
      [8.35, 0.42, -23.15],
      [7.25, 0.14, -21.75],
    ],
  },
];

export type MushroomSpec = {
  x: number;
  z: number;
  capR: number;
  stemR: number;
  stemH: number;
  color: string;
  spots: string;
};

export const MUSHROOMS: MushroomSpec[] = [
  { x: -13.6, z: 16.6, capR: 2.75, stemR: 0.62, stemH: 2.45, color: "#f0d35f", spots: "#fff4c2" },
  { x: -8.8, z: 22.0, capR: 1.8, stemR: 0.5, stemH: 2.15, color: "#f3b4c8", spots: "#fff0f4" },
  { x: 13.4, z: 16.9, capR: 2.4, stemR: 0.58, stemH: 2.35, color: "#d2c0f4", spots: "#f6f0ff" },
  { x: 8.8, z: 22.3, capR: 1.65, stemR: 0.46, stemH: 2.05, color: "#b7e3c6", spots: "#f3fff6" },
];

export const COLUMNS: { x: number; z: number; r: number; color: string }[] = [
  { x: -14.7, z: -4.2, r: 0.76, color: "#f3f0e7" },
  { x: 14.7, z: -4.2, r: 0.76, color: "#f3f0e7" },
  { x: -14.7, z: 6.2, r: 0.76, color: "#e5d4f6" },
  { x: 14.7, z: 6.2, r: 0.76, color: "#f6d4e2" },
  { x: -15.6, z: -23.8, r: 0.7, color: "#f3f0e7" },
  { x: -5.2, z: -23.8, r: 0.7, color: "#efe6a4" },
  { x: 3.4, z: -24.6, r: 0.66, color: "#f3f0e7" },
  { x: -7.2, z: 18.0, r: 0.7, color: "#d7f0c9" },
  { x: 7.4, z: 18.2, r: 0.7, color: "#f3f0e7" },
  { x: -16.4, z: 25.4, r: 0.64, color: "#f3f0e7" },
  { x: 16.4, z: 25.4, r: 0.64, color: "#e5d4f6" },
];

export type View = {
  id: string;
  label: string;
  x: number;
  z: number;
  yaw: number;
  pitch: number;
};

export const VIEWS: View[] = [
  { id: "approach", label: "Approach", x: 0, z: 25.6, yaw: 0, pitch: -0.14 },
  { id: "edge", label: "Pool edge", x: 0, z: 12.25, yaw: 0, pitch: -0.34 },
  { id: "north", label: "North light", x: 0, z: -12.35, yaw: Math.PI, pitch: -0.1 },
  { id: "slides", label: "Slides", x: 1.6, z: -20.2, yaw: -1.22, pitch: -0.08 },
  { id: "play", label: "Playground", x: -11.4, z: 19.8, yaw: 0.62, pitch: -0.06 },
];

const TH = HALL.thick;

function windowRun(min: number, max: number, n: number, side: number, mull: number) {
  const w = (max - min - side * 2 - mull * (n - 1)) / n;
  const out: { a0: number; a1: number }[] = [];
  let a = min + side;
  for (let i = 0; i < n; i++) {
    out.push({ a0: a, a1: a + w });
    a += w + mull;
  }
  return out;
}

const southBays = windowRun(HALL.x0, HALL.x1, 5, 1.1, 0.48);
export const SOUTH_DOOR = southBays[2]!;

function uniq(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) {
    if (!out.length || Math.abs(v - out[out.length - 1]!) > 0.02) out.push(v);
  }
  return out;
}

function pushSpan(
  boxes: ArchBox[],
  along: "x" | "z",
  fixed: number,
  a: number,
  b: number,
  y0: number,
  y1: number,
) {
  const len = b - a;
  const hy = y1 - y0;
  if (len < 0.05 || hy < 0.05) return;
  const mid = (a + b) / 2;
  const y = (y0 + y1) / 2;
  if (along === "x") boxes.push({ x: mid, y, z: fixed, sx: len, sy: hy, sz: TH });
  else boxes.push({ x: fixed, y, z: mid, sx: TH, sy: hy, sz: len });
}

type Opening = { a0: number; a1: number; y0: number; y1: number };

function fillWall(
  boxes: ArchBox[],
  glass: GlassPane[],
  along: "x" | "z",
  fixed: number,
  min: number,
  max: number,
  openings: Opening[],
  glassAt: number,
  rotY: number,
) {
  const cuts = uniq([min, max, ...openings.flatMap((o) => [o.a0, o.a1])]);
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i]!;
    const b = cuts[i + 1]!;
    if (b - a < 0.04) continue;
    const midA = (a + b) / 2;
    const covering = openings.filter((o) => midA > o.a0 + 0.01 && midA < o.a1 - 0.01);
    if (!covering.length) {
      pushSpan(boxes, along, fixed, a, b, 0, HALL.h);
      continue;
    }
    const yCuts = uniq([0, HALL.h, ...covering.flatMap((o) => [o.y0, o.y1])]);
    for (let k = 0; k < yCuts.length - 1; k++) {
      const y0 = yCuts[k]!;
      const y1 = yCuts[k + 1]!;
      const midY = (y0 + y1) / 2;
      const open = covering.some((o) => midY > o.y0 + 0.01 && midY < o.y1 - 0.01);
      if (!open) pushSpan(boxes, along, fixed, a, b, y0, y1);
    }
  }

  for (const o of openings) {
    const w = o.a1 - o.a0 - 0.16;
    const h = o.y1 - o.y0 - 0.12;
    if (w < 0.3 || h < 0.3) continue;
    const aMid = (o.a0 + o.a1) / 2;
    const yMid = (o.y0 + o.y1) / 2 + 0.02;
    if (along === "x") glass.push({ x: aMid, y: yMid, z: glassAt, w, h, rotY });
    else glass.push({ x: glassAt, y: yMid, z: aMid, w, h, rotY });
  }
}

export function buildShell(): { boxes: ArchBox[]; glass: GlassPane[] } {
  const boxes: ArchBox[] = [];
  const glass: GlassPane[] = [];
  const northInner = HALL.z0 + TH / 2;
  const southInner = HALL.z1 - TH / 2;
  const eastInner = HALL.x1 - TH / 2;
  const westInner = HALL.x0 + TH / 2;

  const ns = windowRun(HALL.x0, HALL.x1, 5, 1.1, 0.48).map((b, i) => ({
    ...b,
    y0: 1.85,
    y1: 11.35,
    door: i === 2,
  }));

  fillWall(
    boxes,
    glass,
    "x",
    HALL.z0,
    HALL.x0,
    HALL.x1,
    ns.map(({ a0, a1, y0, y1 }) => ({ a0, a1, y0, y1 })),
    northInner + 0.05,
    0,
  );

  fillWall(
    boxes,
    glass,
    "x",
    HALL.z1,
    HALL.x0,
    HALL.x1,
    ns.map(({ a0, a1, y0, y1, door }) => ({ a0, a1, y0: door ? 0 : y0, y1 })),
    southInner - 0.05,
    Math.PI,
  );

  const zMin = HALL.z0 + TH / 2 - 0.08;
  const zMax = HALL.z1 - TH / 2 + 0.08;
  const clerestory = windowRun(zMin, zMax, 7, 1.25, 0.5).map((b) => ({
    ...b,
    y0: 9.15,
    y1: 12.65,
  }));

  fillWall(boxes, glass, "z", HALL.x1, zMin, zMax, clerestory, eastInner - 0.05, -Math.PI / 2);
  fillWall(boxes, glass, "z", HALL.x0, zMin, zMax, clerestory, westInner + 0.05, Math.PI / 2);

  return { boxes, glass };
}

function inRect(x: number, z: number, r: Rect) {
  return x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;
}

export function slidePosts(): Circle[] {
  const posts: Circle[] = [];
  for (const slide of SLIDES) {
    const curve = new THREE.CatmullRomCurve3(slide.pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    for (let i = 1; i <= 6; i++) {
      const p = curve.getPoint(i / 7);
      if (p.y < 1.05) continue;
      if (inRect(p.x, p.z, SPLASH) || inRect(p.x, p.z, TOWER)) continue;
      posts.push({ x: p.x, z: p.z, r: 0.16 });
    }
  }
  return posts;
}

export const SOLIDS: AABB[] = [
  { x0: TOWER.x0, x1: TOWER.x1, z0: TOWER.z0, z1: TOWER.z1 },
  { x0: STAIR.x0, x1: STAIR.x1, z0: -21.35, z1: -18.35 },
  { x0: STAIR.x0, x1: STAIR.x1, z0: -18.35, z1: -15.35 },
  { x0: STAIR.x0, x1: STAIR.x1, z0: -15.35, z1: STAIR.zSouth },
  { x0: -19.4, x1: -4.6, z0: 27.2, z1: 27.62 },
  { x0: 4.6, x1: 19.4, z0: 27.2, z1: 27.62 },
  { x0: -1.16, x1: -0.88, z0: 29.12, z1: 29.3 },
  { x0: 0.88, x1: 1.16, z0: 29.12, z1: 29.3 },
];

export const HOLES: AABB[] = [
  { x0: POOL.x0, x1: POOL.x1, z0: POOL.z0, z1: POOL.z1 },
  { x0: SPLASH.x0, x1: SPLASH.x1, z0: SPLASH.z0, z1: SPLASH.z1 },
];

export const CIRCLES: Circle[] = [...COLUMNS.map((c) => ({ x: c.x, z: c.z, r: c.r })), ...slidePosts()];

const inset = TH / 2 + PLAYER_R;
export const BOUNDS = {
  minX: HALL.x0 + inset,
  maxX: HALL.x1 - inset,
  minZ: HALL.z0 + inset,
  maxZ: HALL.z1 - inset,
};

export function deckPads(): { rect: Rect; kind: "cream" | "playY" | "playM" | "playP" }[] {
  const pads: { rect: Rect; kind: "cream" | "playY" | "playM" | "playP" }[] = [];
  const push = (x0: number, x1: number, z0: number, z1: number, kind: "cream" | "playY" | "playM" | "playP") => {
    if (x1 - x0 < 0.2 || z1 - z0 < 0.2) return;
    pads.push({ rect: { x0, x1, z0, z1 }, kind });
  };

  // North of splash
  push(HALL.x0, HALL.x1, HALL.z0, SPLASH.z0, "playY");
  // West of splash
  push(HALL.x0, SPLASH.x0, SPLASH.z0, SPLASH.z1, "playY");
  // East of splash
  push(SPLASH.x1, HALL.x1, SPLASH.z0, SPLASH.z1, "playY");
  // Between splash and the promenade
  push(HALL.x0, HALL.x1, SPLASH.z1, -15.2, "playY");
  // North promenade, cream, up to the pool
  push(HALL.x0, HALL.x1, -15.2, POOL.z0, "cream");
  // South of pool
  push(HALL.x0, HALL.x1, POOL.z1, HALL.z1, "cream");
  // West of pool
  push(HALL.x0, POOL.x0, POOL.z0, POOL.z1, "cream");
  // East of pool
  push(POOL.x1, HALL.x1, POOL.z0, POOL.z1, "cream");
  return pads;
}

export const PLAY_PLATES: { rect: Rect; kind: "playM" | "playP" }[] = [
  { rect: { x0: -20.15, x1: -4.15, z0: 14.7, z1: 28.55 }, kind: "playM" },
  { rect: { x0: 4.15, x1: 20.15, z0: 14.7, z1: 28.55 }, kind: "playP" },
];
