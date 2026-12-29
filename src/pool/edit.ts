import * as THREE from "three";
import { useEffect, useState } from "react";
import { COLUMNS, DUCK, FLOOD, HALL, MUSHROOMS, PLAYER_R, POOL, SOLIDS, SPLASH } from "@/pool/layout";

export type Tool = "translate" | "rotate" | "scale";
export type Mode = "explore" | "edit";

export type PropState = {
  id: string;
  name: string;
  position: [number, number, number];
  quaternion: [number, number, number, number];
  scale: [number, number, number];
  locked: boolean;
};

type Spec = {
  id: string;
  name: string;
  position: [number, number, number];
  quaternion: [number, number, number, number];
  scale: [number, number, number];
  /** Local Y of the underside. */
  foot: number;
  /** Local Y of the top. */
  head: number;
  /** Horizontal radius at scale 1, used to keep props out of walls and each other. */
  radius: number;
  /** Walker blocking radius at scale 1. Mushrooms use the stem, not the cap. */
  blockR: number;
};

function eulerQuat(x: number, y: number, z: number): [number, number, number, number] {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
  return [q.x, q.y, q.z, q.w];
}

const NAMES = ["黃菇", "粉菇", "紫菇", "綠菇"];

export const SPECS: Spec[] = [
  {
    id: "duck",
    name: "鴨",
    position: [DUCK.x, FLOOD, DUCK.z],
    quaternion: eulerQuat(0, 0.55, 0),
    scale: [1.55, 1.55, 1.55],
    foot: -0.22,
    head: 2.15,
    radius: 1.72,
    blockR: 1.52,
  },
  {
    id: "ring",
    name: "泳圈",
    position: [2.35, FLOOD, 7.55],
    quaternion: [0, 0, 0, 1],
    scale: [1, 1, 1],
    foot: -0.18,
    head: 1.15,
    radius: 0.92,
    blockR: 0.78,
  },
  {
    id: "rail",
    name: "扶梯",
    position: [5.35, 0, 11.58],
    quaternion: [0, 0, 0, 1],
    scale: [1, 1, 1],
    foot: 0,
    head: 1.45,
    radius: 0.55,
    blockR: 0.34,
  },
  {
    id: "loft",
    name: "樓梯",
    position: [-11.6, 0, 1.1],
    quaternion: [0, 0, 0, 1],
    scale: [1, 1, 1],
    foot: 0,
    head: 4.85,
    radius: 2.35,
    blockR: 0.55,
  },
  {
    id: "elephant",
    name: "象梯",
    position: [11.2, 0, 3.2],
    quaternion: eulerQuat(0, -Math.PI / 2, 0),
    scale: [1, 1, 1],
    foot: 0,
    head: 2.05,
    radius: 1.65,
    blockR: 0.72,
  },
  {
    id: "pipe",
    name: "水管",
    position: [0, FLOOD, 0.75],
    quaternion: [0, 0, 0, 1],
    scale: [1, 1, 1],
    foot: 0,
    head: 12.8,
    radius: 0.46,
    blockR: 0.26,
  },
  ...MUSHROOMS.map((m, i) => ({
    id: `mushroom-${i}`,
    name: NAMES[i] ?? `菇 ${i + 1}`,
    position: [m.x, 0, m.z] as [number, number, number],
    quaternion: [0, 0, 0, 1] as [number, number, number, number],
    scale: [1, 1, 1] as [number, number, number],
    foot: 0,
    head: m.stemH + m.capR * 0.52,
    radius: m.capR * 0.9,
    blockR: m.stemR + 0.08,
  })),
];

const KEY = "stillwater-props-v1";
const SCALE_MIN = 0.4;
const SCALE_MAX = 2.4;

function cloneState(s: PropState): PropState {
  return {
    id: s.id,
    name: s.name,
    position: [...s.position],
    quaternion: [...s.quaternion],
    scale: [...s.scale],
    locked: s.locked,
  };
}

function defaults(): Record<string, PropState> {
  const out: Record<string, PropState> = {};
  for (const spec of SPECS) {
    out[spec.id] = {
      id: spec.id,
      name: spec.name,
      position: [...spec.position],
      quaternion: [...spec.quaternion],
      scale: [...spec.scale],
      locked: false,
    };
  }
  return out;
}

function load(): Record<string, PropState> {
  const base = defaults();
  if (typeof window === "undefined") return base;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const data = JSON.parse(raw) as Record<string, Partial<PropState>>;
    for (const spec of SPECS) {
      const saved = data[spec.id];
      const p = saved?.position;
      const q = saved?.quaternion;
      const s = saved?.scale;
      if (!p || !q || !s || p.length !== 3 || q.length !== 4 || s.length !== 3) continue;
      const y = spec.id === "duck" || spec.id === "ring" ? Math.max(p[1]!, FLOOD) : p[1]!;
      base[spec.id] = {
        id: spec.id,
        name: spec.name,
        position: [p[0]!, y, p[2]!],
        quaternion: [q[0]!, q[1]!, q[2]!, q[3]!],
        scale: [s[0]!, s[1]!, s[2]!],
        locked: !!saved?.locked,
      };
    }
  } catch {
    /* keep defaults */
  }
  return base;
}

export const edit = {
  mode: "explore" as Mode,
  tool: "translate" as Tool,
  selected: null as string | null,
  dragging: false,
  justDragged: false,
  props: load(),
  undo: [] as Record<string, PropState>[],
  redo: [] as Record<string, PropState>[],
};

const listeners = new Set<() => void>();
let version = 0;

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useEditClock() {
  const [tick, setTick] = useState(0);
  useEffect(() => subscribe(() => setTick((n) => n + 1)), []);
  return tick;
}

export function editVersion() {
  return version;
}

function emit() {
  version += 1;
  for (const fn of listeners) fn();
}

function persist() {
  if (typeof window === "undefined") return;
  const data: Record<string, PropState> = {};
  for (const [id, state] of Object.entries(edit.props)) data[id] = cloneState(state);
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function snapshot(): Record<string, PropState> {
  const out: Record<string, PropState> = {};
  for (const [id, state] of Object.entries(edit.props)) out[id] = cloneState(state);
  return out;
}

function sameSnap(a: Record<string, PropState>, b: Record<string, PropState>) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function pushHistory(before: Record<string, PropState>) {
  const now = snapshot();
  if (sameSnap(before, now)) return;
  edit.undo.push(before);
  if (edit.undo.length > 40) edit.undo.shift();
  edit.redo = [];
  persist();
  emit();
}

export function setMode(mode: Mode) {
  if (edit.mode === mode) return;
  edit.mode = mode;
  edit.dragging = false;
  emit();
}

export function setTool(tool: Tool) {
  if (edit.tool === tool) return;
  edit.tool = tool;
  emit();
}

export function select(id: string | null) {
  if (id && edit.props[id]?.locked) return;
  if (edit.selected === id) return;
  edit.selected = id;
  emit();
}

export function toggleLock(id: string) {
  const prop = edit.props[id];
  if (!prop) return;
  const before = snapshot();
  prop.locked = !prop.locked;
  if (prop.locked && edit.selected === id) edit.selected = null;
  pushHistory(before);
}

export function undo() {
  const prev = edit.undo.pop();
  if (!prev) return;
  edit.redo.push(snapshot());
  edit.props = prev;
  if (edit.selected && edit.props[edit.selected]?.locked) edit.selected = null;
  persist();
  emit();
}

export function redo() {
  const next = edit.redo.pop();
  if (!next) return;
  edit.undo.push(snapshot());
  edit.props = next;
  if (edit.selected && edit.props[edit.selected]?.locked) edit.selected = null;
  persist();
  emit();
}

const nodes = new Map<string, THREE.Object3D>();

export function registerNode(id: string, obj: THREE.Object3D) {
  nodes.set(id, obj);
  applyToObject(id, obj);
}

export function unregisterNode(id: string) {
  nodes.delete(id);
}

export function nodeOf(id: string) {
  return nodes.get(id) ?? null;
}

export function applyToObject(id: string, obj: THREE.Object3D) {
  const state = edit.props[id];
  if (!state) return;
  obj.position.set(state.position[0], state.position[1], state.position[2]);
  obj.quaternion.set(state.quaternion[0], state.quaternion[1], state.quaternion[2], state.quaternion[3]);
  obj.scale.set(state.scale[0], state.scale[1], state.scale[2]);
}

const _fit = new THREE.Box3();

/** World bounds after rotation and scale. Stops props clipping the floor, ceiling, or walls. */
export function objectFits(obj: THREE.Object3D) {
  obj.updateMatrixWorld(true);
  _fit.setFromObject(obj);
  if (_fit.isEmpty()) return false;
  const cx = (_fit.min.x + _fit.max.x) / 2;
  const cz = (_fit.min.z + _fit.max.z) / 2;
  if (_fit.min.y < ground(cx, cz) - 0.05) return false;
  if (_fit.max.y > HALL.h - 0.25) return false;
  if (_fit.min.x < HALL.x0 + 0.3 || _fit.max.x > HALL.x1 - 0.3) return false;
  if (_fit.min.z < HALL.z0 + 0.3 || _fit.max.z > HALL.z1 - 0.3) return false;
  return true;
}

export function readNode(id: string) {
  const obj = nodes.get(id);
  const state = edit.props[id];
  if (!obj || !state) return;
  state.position = [obj.position.x, obj.position.y, obj.position.z];
  state.quaternion = [obj.quaternion.x, obj.quaternion.y, obj.quaternion.z, obj.quaternion.w];
  state.scale = [obj.scale.x, obj.scale.y, obj.scale.z];
}

export function commitDrag(before: Record<string, PropState>) {
  if (edit.selected) readNode(edit.selected);
  pushHistory(before);
}

function inRect(x: number, z: number, r: { x0: number; x1: number; z0: number; z1: number }, pad = 0) {
  return x > r.x0 + pad && x < r.x1 - pad && z > r.z0 + pad && z < r.z1 - pad;
}

function ground(x: number, z: number) {
  if (inRect(x, z, POOL, -0.15)) return POOL.floor;
  if (inRect(x, z, SPLASH, -0.1)) return SPLASH.floor;
  return 0;
}

export function poseLegal(id: string, position: THREE.Vector3, scale: THREE.Vector3) {
  const spec = SPECS.find((item) => item.id === id);
  if (!spec) return false;
  if (scale.x < SCALE_MIN || scale.y < SCALE_MIN || scale.z < SCALE_MIN) return false;
  if (scale.x > SCALE_MAX || scale.y > SCALE_MAX || scale.z > SCALE_MAX) return false;
  const radius = spec.radius * Math.max(scale.x, scale.z);
  const x = position.x;
  const y = position.y;
  const z = position.z;
  const wall = 0.4;
  if (x - radius < HALL.x0 + wall || x + radius > HALL.x1 - wall) return false;
  if (z - radius < HALL.z0 + wall || z + radius > HALL.z1 - wall) return false;
  const foot = y + spec.foot * scale.y;
  const head = y + spec.head * scale.y;
  if (foot < ground(x, z) - 0.02) return false;
  if (head > HALL.h - 0.3) return false;
  for (const column of COLUMNS) {
    const dx = x - column.x;
    const dz = z - column.z;
    const reach = radius + column.r;
    if (dx * dx + dz * dz < reach * reach && foot < 13.2) return false;
  }
  if (foot < 5.7) {
    for (const box of SOLIDS) {
      if (x > box.x0 - radius && x < box.x1 + radius && z > box.z0 - radius && z < box.z1 + radius) return false;
    }
  }
  for (const other of SPECS) {
    if (other.id === id) continue;
    const state = edit.props[other.id];
    if (!state) continue;
    const otherRadius = other.radius * Math.max(state.scale[0], state.scale[2]);
    const otherFoot = state.position[1] + other.foot * state.scale[1];
    const otherHead = state.position[1] + other.head * state.scale[1];
    if (head < otherFoot + 0.04 || foot > otherHead - 0.04) continue;
    const dx = x - state.position[0];
    const dz = z - state.position[2];
    const reach = (radius + otherRadius) * 0.86;
    if (dx * dx + dz * dz < reach * reach) return false;
  }
  return true;
}

/** Walker collision against the duck and mushrooms at their current pose. */
export function propHits(x: number, z: number, y: number) {
  for (const spec of SPECS) {
    const state = edit.props[spec.id];
    if (!state) continue;
    const foot = state.position[1] + spec.foot * state.scale[1];
    const head = state.position[1] + spec.head * state.scale[1];
    if (y < foot - 0.15 || y > head + 0.45) continue;
    const radius = spec.blockR * Math.max(state.scale[0], state.scale[2]) + PLAYER_R;
    const dx = x - state.position[0];
    const dz = z - state.position[2];
    if (dx * dx + dz * dz < radius * radius) return true;
  }
  return false;
}
