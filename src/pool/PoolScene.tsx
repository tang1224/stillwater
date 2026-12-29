import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLUMNS,
  FLOOD,
  HALL,
  MUSHROOMS,
  PLAY_PLATES,
  POOL,
  SLIDES,
  SOUTH_DOOR,
  SPLASH,
  STAIR,
  TOWER,
  buildShell,
  deckPads,
  type GlassPane,
  type Rect,
} from "@/pool/layout";
import { makeTileMaterial, makeWaterMaterial } from "@/pool/materials";
import { input } from "@/pool/input";
import { edit, select } from "@/pool/edit";
import { Editable, PropGizmo, SelectionOutline, installPickFilter } from "@/pool/PropsEdit";
import { Walker } from "@/pool/Walker";

function Floor({
  rect,
  y,
  mat,
}: {
  rect: Rect;
  y: number;
  mat: THREE.Material;
}) {
  const w = rect.x1 - rect.x0;
  const d = rect.z1 - rect.z0;
  return (
    <mesh
      dispose={null}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[(rect.x0 + rect.x1) / 2, y, (rect.z0 + rect.z1) / 2]}
      receiveShadow
      material={mat}
    >
      <planeGeometry args={[w, d]} />
    </mesh>
  );
}

function Coping({
  x0,
  x1,
  z0,
  z1,
  color,
}: {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  color: string;
}) {
  const t = 0.4;
  const h = 0.07;
  const y = h / 2;
  const parts = [
    { x: (x0 + x1) / 2, z: z0 - t / 2, sx: x1 - x0 + t * 2, sz: t },
    { x: (x0 + x1) / 2, z: z1 + t / 2, sx: x1 - x0 + t * 2, sz: t },
    { x: x0 - t / 2, z: (z0 + z1) / 2, sx: t, sz: z1 - z0 },
    { x: x1 + t / 2, z: (z0 + z1) / 2, sx: t, sz: z1 - z0 },
  ];
  return (
    <group>
      {parts.map((p, i) => (
        <mesh key={i} position={[p.x, y, p.z]} receiveShadow castShadow>
          <boxGeometry args={[p.sx, h, p.sz]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

function Basin({
  x0,
  x1,
  z0,
  z1,
  floorY,
  wallMat,
}: {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  floorY: number;
  wallMat: THREE.Material;
}) {
  const t = 0.16;
  const top = 0.015;
  const h = top - floorY;
  const y = (top + floorY) / 2;
  const walls = [
    { x: (x0 + x1) / 2, z: z0 + t / 2, sx: x1 - x0, sz: t },
    { x: (x0 + x1) / 2, z: z1 - t / 2, sx: x1 - x0, sz: t },
    { x: x0 + t / 2, z: (z0 + z1) / 2, sx: t, sz: z1 - z0 - t * 2 },
    { x: x1 - t / 2, z: (z0 + z1) / 2, sx: t, sz: z1 - z0 - t * 2 },
  ];
  return (
    <group>
      <Floor rect={{ x0: x0 + t, x1: x1 - t, z0: z0 + t, z1: z1 - t }} y={floorY} mat={wallMat} />
      {walls.map((w, i) => (
        <mesh key={i} dispose={null} position={[w.x, y, w.z]} receiveShadow material={wallMat}>
          <boxGeometry args={[w.sx, h, w.sz]} />
        </mesh>
      ))}
    </group>
  );
}

function Water({
  x0,
  x1,
  z0,
  z1,
  y,
  mat,
}: {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
  mat: THREE.Material;
}) {
  return (
    <mesh
      dispose={null}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[(x0 + x1) / 2, y, (z0 + z1) / 2]}
      material={mat}
    >
      <planeGeometry args={[x1 - x0, z1 - z0, 48, 48]} />
    </mesh>
  );
}

function Columns() {
  return (
    <group>
      {COLUMNS.map((c, i) => (
        <group key={i} position={[c.x, 0, c.z]}>
          <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[c.r + 0.12, c.r + 0.16, 0.32, 20]} />
            <meshStandardMaterial color={c.color} roughness={0.62} />
          </mesh>
          <mesh position={[0, 6.9, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[c.r, c.r, 13.16, 22]} />
            <meshStandardMaterial color={c.color} roughness={0.58} />
          </mesh>
          <mesh position={[0, 13.58, 0]} castShadow>
            <cylinderGeometry args={[c.r + 0.1, c.r + 0.02, 0.22, 20]} />
            <meshStandardMaterial color={c.color} roughness={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function spotOnCap(capR: number, stemH: number, theta: number, phi: number) {
  const st = Math.sin(theta);
  return [
    st * Math.cos(phi) * capR,
    stemH + Math.cos(theta) * capR * 0.52,
    st * Math.sin(phi) * capR,
  ] as const;
}

function Mushrooms() {
  return (
    <>
      {MUSHROOMS.map((m, i) => {
        const spots = [0, 1, 2, 3].map((k) => spotOnCap(m.capR, m.stemH, 0.45 + (k % 2) * 0.35, k * 1.5 + i));
        return (
          <Editable key={m.color} id={`mushroom-${i}`}>
            <mesh position={[0, m.stemH / 2, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[m.stemR * 0.82, m.stemR, m.stemH, 18]} />
              <meshStandardMaterial color="#f6f1e6" roughness={0.72} />
            </mesh>
            <mesh position={[0, m.stemH, 0]} scale={[m.capR, m.capR * 0.52, m.capR]} castShadow>
              <sphereGeometry args={[1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={m.color} roughness={0.58} />
            </mesh>
            <mesh position={[0, m.stemH + 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[m.capR * 0.98, 24]} />
              <meshStandardMaterial color={m.color} roughness={0.8} side={THREE.DoubleSide} />
            </mesh>
            {spots.map((p, s) => (
              <mesh key={s} position={p} castShadow>
                <sphereGeometry args={[m.capR * 0.11, 12, 10]} />
                <meshStandardMaterial color={m.spots} roughness={0.5} />
              </mesh>
            ))}
          </Editable>
        );
      })}
    </>
  );
}

function Slide({ pts, color, radius }: { pts: [number, number, number][]; color: string; radius: number }) {
  const { geom, posts } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const tube = new THREE.TubeGeometry(curve, 72, radius, 14, false);
    const list: { x: number; y: number; z: number }[] = [];
    for (let i = 1; i <= 6; i++) {
      const p = curve.getPoint(i / 7);
      if (p.y < 1.05) continue;
      if (p.x > SPLASH.x0 && p.x < SPLASH.x1 && p.z > SPLASH.z0 && p.z < SPLASH.z1) continue;
      if (p.x > TOWER.x0 && p.x < TOWER.x1 && p.z > TOWER.z0 && p.z < TOWER.z1) continue;
      list.push({ x: p.x, y: p.y - radius, z: p.z });
    }
    return { geom: tube, posts: list };
  }, [pts, radius]);

  return (
    <group>
      <mesh geometry={geom} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.02} />
      </mesh>
      {posts.map((p, i) => (
        <mesh key={i} position={[p.x, p.y / 2, p.z]} castShadow>
          <cylinderGeometry args={[0.11, 0.14, p.y, 10]} />
          <meshStandardMaterial color="#f7f3ea" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function TowerAndStairs() {
  const steps = useMemo(() => {
    const list: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
    const width = STAIR.x1 - STAIR.x0;
    const x = (STAIR.x0 + STAIR.x1) / 2;
    for (let i = 0; i < STAIR.steps; i++) {
      const a = STAIR.zSouth + ((STAIR.zNorth - STAIR.zSouth) * i) / STAIR.steps;
      const b = STAIR.zSouth + ((STAIR.zNorth - STAIR.zSouth) * (i + 1)) / STAIR.steps;
      const top = (STAIR.rise * (i + 1)) / STAIR.steps;
      const depth = Math.abs(b - a) - 0.012;
      list.push({ x, y: top / 2, z: (a + b) / 2, sx: width, sy: top, sz: depth });
    }
    return list;
  }, []);

  const run = Math.abs(STAIR.zNorth - STAIR.zSouth);
  const len = Math.hypot(run, STAIR.rise);
  const angle = Math.atan2(STAIR.rise, run);
  const railY = STAIR.rise / 2 + 0.72;
  const railZ = (STAIR.zSouth + STAIR.zNorth) / 2;

  return (
    <group>
      <mesh position={[(TOWER.x0 + TOWER.x1) / 2, TOWER.top / 2, (TOWER.z0 + TOWER.z1) / 2]} castShadow receiveShadow>
        <boxGeometry args={[TOWER.x1 - TOWER.x0, TOWER.top, TOWER.z1 - TOWER.z0]} />
        <meshStandardMaterial color="#f6e7a4" roughness={0.62} />
      </mesh>
      <mesh position={[(TOWER.x0 + TOWER.x1) / 2, TOWER.top + 0.06, (TOWER.z0 + TOWER.z1) / 2]} castShadow>
        <boxGeometry args={[TOWER.x1 - TOWER.x0 + 0.45, 0.12, TOWER.z1 - TOWER.z0 + 0.35]} />
        <meshStandardMaterial color="#f6d0de" roughness={0.5} />
      </mesh>
      {[TOWER.x0 + 0.15, TOWER.x1 - 0.15].map((x) =>
        [TOWER.z0 + 0.15, TOWER.z1 - 0.15].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, TOWER.top + 0.62, z]} castShadow>
            <boxGeometry args={[0.1, 1.0, 0.1]} />
            <meshStandardMaterial color="#f6d0de" roughness={0.45} />
          </mesh>
        )),
      )}
      {steps.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, s.z]} castShadow receiveShadow>
          <boxGeometry args={[s.sx, s.sy, s.sz]} />
          <meshStandardMaterial color={i % 2 ? "#f3d56a" : "#f7e29a"} roughness={0.58} />
        </mesh>
      ))}
      {[STAIR.x0 + 0.08, STAIR.x1 - 0.08].map((x) => (
        <mesh key={x} position={[x, railY, railZ]} rotation={[angle, 0, 0]} castShadow>
          <boxGeometry args={[0.1, 0.1, len]} />
          <meshStandardMaterial color="#f3b7c8" roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Duck() {
  const bob = useRef<THREE.Group>(null);
  const reduce = useRef(false);
  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);
  useFrame(({ clock }) => {
    const g = bob.current;
    if (!g || reduce.current) return;
    const t = clock.elapsedTime;
    g.position.y = Math.sin(t * 0.7) * 0.055;
    g.rotation.z = Math.sin(t * 0.45) * 0.025;
  });
  return (
    <Editable id="duck">
      <group ref={bob}>
        <mesh position={[0, 0.78, 0]} scale={[1.4, 1.0, 1.82]} castShadow>
          <sphereGeometry args={[1, 28, 22]} />
          <meshStandardMaterial color="#ffe14a" emissive="#ffe14a" emissiveIntensity={0.12} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[1.18, 0.2, 12, 28]} />
          <meshStandardMaterial color="#fff06a" roughness={0.38} />
        </mesh>
        <mesh position={[0, 1.62, 1.05]} castShadow>
          <sphereGeometry args={[0.7, 22, 18]} />
          <meshStandardMaterial color="#ffe14a" emissive="#ffe14a" emissiveIntensity={0.12} roughness={0.42} />
        </mesh>
        <mesh position={[0, 1.52, 1.72]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.26, 0.62, 16]} />
          <meshStandardMaterial color="#f08a2a" roughness={0.45} />
        </mesh>
        {[-0.28, 0.28].map((x) => (
          <group key={x} position={[x, 1.8, 1.64]}>
            <mesh>
              <sphereGeometry args={[0.16, 12, 12]} />
              <meshStandardMaterial color="#f7f7f2" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.11]}>
              <sphereGeometry args={[0.07, 10, 10]} />
              <meshStandardMaterial color="#1c2430" roughness={0.35} />
            </mesh>
          </group>
        ))}
        <mesh position={[1.15, 0.85, 0.05]} scale={[0.55, 0.22, 0.85]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#ffe56a" roughness={0.42} />
        </mesh>
        <mesh position={[-1.15, 0.85, 0.05]} scale={[0.55, 0.22, 0.85]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#ffe56a" roughness={0.42} />
        </mesh>
      </group>
    </Editable>
  );
}

function LowWalls() {
  const walls = [
    { x: -12, z: 27.41, sx: 14.8, sz: 0.42, color: "#f3b7c8" },
    { x: 12, z: 27.41, sx: 14.8, sz: 0.42, color: "#d7c6f3" },
  ];
  return (
    <group>
      {walls.map((w) => (
        <mesh key={w.x} position={[w.x, 0.52, w.z]} castShadow receiveShadow>
          <boxGeometry args={[w.sx, 1.04, w.sz]} />
          <meshStandardMaterial color={w.color} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function SwimRing() {
  return (
    <Editable id="ring">
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.72, 0.16, 18, 48]} />
        <meshStandardMaterial color="#f08ab0" roughness={0.38} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
        <torusGeometry args={[0.72, 0.038, 8, 40]} />
        <meshStandardMaterial color="#ffe4ef" roughness={0.32} />
      </mesh>
    </Editable>
  );
}

function railHook(x: number) {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(x, 0.02, 0),
    new THREE.Vector3(x, 0.58, -0.02),
    new THREE.Vector3(x, 0.82, -0.22),
    new THREE.Vector3(x, 0.86, -0.48),
    new THREE.Vector3(x, 0.52, -0.7),
    new THREE.Vector3(x, 0.02, -0.88),
    new THREE.Vector3(x, -0.58, -1.08),
    new THREE.Vector3(x, -1.05, -1.2),
  ]);
}

function PoolRail() {
  const geoms = useMemo(
    () => [-0.17, 0.17].map((x) => new THREE.TubeGeometry(railHook(x), 56, 0.03, 12, false)),
    [],
  );
  return (
    <Editable id="rail">
      {geoms.map((geom, i) => (
        <mesh key={i} geometry={geom} castShadow>
          <meshStandardMaterial color="#e7f1f4" metalness={0.78} roughness={0.18} />
        </mesh>
      ))}
      {[-0.17, 0.17].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.012, 0]} castShadow>
            <cylinderGeometry args={[0.072, 0.078, 0.022, 18]} />
            <meshStandardMaterial color="#d5e2e8" metalness={0.7} roughness={0.28} />
          </mesh>
          <mesh position={[x, -1.05, -1.2]}>
            <sphereGeometry args={[0.03, 12, 10]} />
            <meshStandardMaterial color="#e7f1f4" metalness={0.78} roughness={0.18} />
          </mesh>
        </group>
      ))}
    </Editable>
  );
}

function chute(curve: THREE.CatmullRomCurve3, width: number, count: number) {
  const up = new THREE.Vector3(0, 1, 0);
  const pieces: {
    pos: [number, number, number];
    quat: THREE.Quaternion;
    len: number;
    left: [number, number, number];
    right: [number, number, number];
  }[] = [];
  for (let i = 0; i < count; i++) {
    const a = curve.getPoint(i / count);
    const b = curve.getPoint((i + 1) / count);
    const mid = a.clone().lerp(b, 0.5);
    const len = Math.max(0.12, a.distanceTo(b) + 0.03);
    const quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(mid, b, up));
    const flat = b.clone().sub(a);
    flat.y = 0;
    if (flat.lengthSq() < 1e-6) flat.set(0, 0, 1);
    flat.normalize();
    const side = new THREE.Vector3(-flat.z, 0, flat.x);
    const left = mid.clone().addScaledVector(side, width * 0.46);
    const right = mid.clone().addScaledVector(side, -width * 0.46);
    pieces.push({
      pos: [mid.x, mid.y, mid.z],
      quat,
      len,
      left: [left.x, left.y + 0.09, left.z],
      right: [right.x, right.y + 0.09, right.z],
    });
  }
  return pieces;
}

function Chute({
  pieces,
  width,
  color,
  rail,
}: {
  pieces: ReturnType<typeof chute>;
  width: number;
  color: string;
  rail: string;
}) {
  return (
    <group>
      {pieces.map((p, i) => (
        <group key={i}>
          <mesh position={p.pos} quaternion={p.quat} castShadow receiveShadow>
            <boxGeometry args={[width, 0.055, p.len]} />
            <meshStandardMaterial color={color} roughness={0.18} metalness={0.04} transparent opacity={0.82} />
          </mesh>
          <mesh position={p.left} quaternion={p.quat} castShadow>
            <boxGeometry args={[0.055, 0.16, p.len]} />
            <meshStandardMaterial color={rail} roughness={0.35} />
          </mesh>
          <mesh position={p.right} quaternion={p.quat} castShadow>
            <boxGeometry args={[0.055, 0.16, p.len]} />
            <meshStandardMaterial color={rail} roughness={0.35} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function LoftSlide() {
  const pieces = useMemo(
    () =>
      chute(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.2, 3.22, 0),
          new THREE.Vector3(2.55, 2.55, 0.04),
          new THREE.Vector3(4.05, 1.75, 0.06),
          new THREE.Vector3(5.45, 1.12, 0.02),
          new THREE.Vector3(6.45, 0.92, 0),
        ]),
        0.92,
        9,
      ),
    [],
  );
  const posts: [number, number][] = [
    [-1.55, -1.05],
    [-1.55, 1.05],
    [0.85, -1.05],
    [0.85, 1.05],
  ];
  return (
    <Editable id="loft">
      {posts.map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 1.32, z]} castShadow>
          <cylinderGeometry args={[0.08, 0.1, 2.64, 10]} />
          <meshStandardMaterial color="#d5e0e4" metalness={0.45} roughness={0.32} />
        </mesh>
      ))}
      <mesh position={[-0.35, 2.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.15, 0.16, 2.55]} />
        <meshStandardMaterial color="#d7e6ea" roughness={0.55} />
      </mesh>
      <mesh position={[-1.85, 3.72, 0]} castShadow>
        <boxGeometry args={[0.12, 2.05, 2.55]} />
        <meshStandardMaterial color="#c5ddd8" roughness={0.62} />
      </mesh>
      <mesh position={[-0.35, 3.72, -1.22]} castShadow>
        <boxGeometry args={[2.9, 2.05, 0.12]} />
        <meshStandardMaterial color="#c5ddd8" roughness={0.62} />
      </mesh>
      <mesh position={[-0.35, 3.72, 1.22]} castShadow>
        <boxGeometry args={[2.9, 2.05, 0.12]} />
        <meshStandardMaterial color="#b7d0c8" roughness={0.62} />
      </mesh>
      <mesh position={[-0.35, 4.7, 0]} castShadow>
        <boxGeometry args={[3.2, 0.1, 2.6]} />
        <meshStandardMaterial color="#dfe8ea" roughness={0.7} />
      </mesh>
      <mesh position={[-0.7, 3.55, 1.16]}>
        <boxGeometry args={[0.7, 0.55, 0.04]} />
        <meshStandardMaterial color="#1c3330" roughness={0.4} />
      </mesh>
      <mesh position={[1.18, 3.15, 0]}>
        <boxGeometry args={[0.16, 0.95, 1.2]} />
        <meshStandardMaterial color="#1a2c30" roughness={0.8} />
      </mesh>
      <Chute pieces={pieces} width={0.92} color="#9ed8d0" rail="#3e6d78" />
    </Editable>
  );
}

function ElephantSlide() {
  const pieces = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      pts.push(new THREE.Vector3(Math.sin(t * Math.PI * 2) * 0.22, 1.42 - t * 1.28, 0.85 + t * 2.35));
    }
    return chute(new THREE.CatmullRomCurve3(pts), 0.78, 8);
  }, []);
  const legs: [number, number][] = [
    [-0.42, -0.28],
    [0.42, -0.28],
    [-0.38, 0.32],
    [0.38, 0.32],
  ];
  return (
    <Editable id="elephant">
      {legs.map(([x, z]) => (
        <group key={`${x}-${z}`}>
          <mesh position={[x, 0.38, z]} castShadow>
            <cylinderGeometry args={[0.09, 0.11, 0.76, 10]} />
            <meshStandardMaterial color="#e4d15c" roughness={0.45} />
          </mesh>
          <mesh position={[x, 0.78, z]}>
            <sphereGeometry args={[0.11, 12, 10]} />
            <meshStandardMaterial color="#e7a8cf" roughness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.15, 0.05]} scale={[1.05, 0.78, 0.82]} castShadow>
        <sphereGeometry args={[0.62, 22, 16]} />
        <meshStandardMaterial color="#d7f3e2" roughness={0.48} />
      </mesh>
      <mesh position={[0, 1.42, 0.62]} castShadow>
        <sphereGeometry args={[0.42, 20, 16]} />
        <meshStandardMaterial color="#c9efd8" roughness={0.46} />
      </mesh>
      {[-0.38, 0.38].map((x) => (
        <mesh key={x} position={[x, 1.48, 0.5]} rotation={[0.2, 0, x > 0 ? -0.5 : 0.5]}>
          <sphereGeometry args={[0.28, 14, 10]} />
          <meshStandardMaterial color="#f3b7d0" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0.16, 1.5, 0.92]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshStandardMaterial color="#1c2a28" roughness={0.35} />
      </mesh>
      <mesh position={[-0.16, 1.5, 0.92]}>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshStandardMaterial color="#1c2a28" roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.22, 1.15]} rotation={[0.6, 0, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 0.55, 10]} />
        <meshStandardMaterial color="#b7e6c8" roughness={0.42} />
      </mesh>
      <mesh position={[0.72, 0.85, 1.7]} castShadow>
        <boxGeometry args={[0.08, 1.15, 1.5]} />
        <meshStandardMaterial color="#e07a45" roughness={0.55} />
      </mesh>
      {[1.15, 2.35].map((z) => (
        <group key={z}>
          <mesh position={[-0.55, 0.7, z]} castShadow>
            <cylinderGeometry args={[0.07, 0.08, 1.4, 10]} />
            <meshStandardMaterial color="#e4d15c" roughness={0.42} />
          </mesh>
          <mesh position={[-0.55, 1.42, z]}>
            <sphereGeometry args={[0.1, 10, 8]} />
            <meshStandardMaterial color="#e7a8cf" roughness={0.4} />
          </mesh>
        </group>
      ))}
      <Chute pieces={pieces} width={0.78} color="#b7e7cf" rail="#f2f7f4" />
    </Editable>
  );
}

function CeilingPipe() {
  return (
    <Editable id="pipe">
      <mesh position={[0, 6.4, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 12.6, 20]} />
        <meshStandardMaterial color="#d5dee3" metalness={0.88} roughness={0.16} />
      </mesh>
      <mesh position={[0, 12.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.2, 0.62, 32]} />
        <meshStandardMaterial color="#141c1f" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 12.66, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.08, 16]} />
        <meshStandardMaterial color="#101618" roughness={0.9} />
      </mesh>
      <mesh position={[0, 12.48, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.15, 0.16, 16]} />
        <meshStandardMaterial color="#e4ecef" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.05, 16]} />
        <meshStandardMaterial color="#c5d0d4" metalness={0.7} roughness={0.25} />
      </mesh>
    </Editable>
  );
}

function Ladder() {
  const x = 3.35;
  const z = 10.72;
  const rails = [x - 0.22, x + 0.22];
  return (
    <group>
      {rails.map((rx) => (
        <mesh key={rx} position={[rx, -0.5, z]} castShadow>
          <boxGeometry args={[0.06, 1.95, 0.06]} />
          <meshStandardMaterial color="#d5ddd8" metalness={0.55} roughness={0.32} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[x, -1.15 + i * 0.38, z]} castShadow>
          <boxGeometry args={[0.5, 0.045, 0.045]} />
          <meshStandardMaterial color="#d5ddd8" metalness={0.55} roughness={0.32} />
        </mesh>
      ))}
    </group>
  );
}

function DoorScale() {
  const bayW = SOUTH_DOOR.a1 - SOUTH_DOOR.a0 - 0.4;
  const z = 29.22;
  return (
    <group>
      <mesh position={[0, 2.5, z]} castShadow>
        <boxGeometry args={[bayW, 0.08, 0.1]} />
        <meshStandardMaterial color="#f7f4ee" roughness={0.5} />
      </mesh>
      {[-1.02, 1.02].map((x) => (
        <mesh key={x} position={[x, 1.25, z]} castShadow>
          <boxGeometry args={[0.1, 2.5, 0.1]} />
          <meshStandardMaterial color="#f7f4ee" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function Shell({ boxes, glass, wallMat }: { boxes: ReturnType<typeof buildShell>["boxes"]; glass: GlassPane[]; wallMat: THREE.Material }) {
  return (
    <group>
      {boxes.map((b, i) => (
        <mesh key={i} dispose={null} position={[b.x, b.y, b.z]} castShadow receiveShadow material={wallMat}>
          <boxGeometry args={[b.sx, b.sy, b.sz]} />
        </mesh>
      ))}
      {glass.map((g, i) => (
        <mesh key={i} position={[g.x, g.y, g.z]} rotation={[0, g.rotY, 0]}>
          <planeGeometry args={[g.w, g.h]} />
          <meshStandardMaterial
            color="#d7f3ea"
            emissive="#c9ffe6"
            emissiveIntensity={0.42}
            transparent
            opacity={0.2}
            roughness={0.06}
            metalness={0.02}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function World() {
  const mats = useMemo(
    () => ({
      wall: makeTileMaterial({ color: "#e7f4ee", grout: "#b7cfc6", tile: 0.78, groutW: 0.028, wainscot: true, variation: 0.045 }),
      cream: makeTileMaterial({ color: "#f3efe4", grout: "#c5d0c8", tile: 0.9, groutW: 0.032, variation: 0.04 }),
      playY: makeTileMaterial({ color: "#f8f1c8", grout: "#e0d5a2", tile: 0.85, groutW: 0.03, variation: 0.04 }),
      playM: makeTileMaterial({ color: "#e4f6ea", grout: "#b7d4c4", tile: 0.8, groutW: 0.028, variation: 0.045 }),
      playP: makeTileMaterial({ color: "#fbe7ee", grout: "#e4c6d2", tile: 0.8, groutW: 0.028, variation: 0.045 }),
      pool: makeTileMaterial({ color: "#e7fff8", grout: "#7dcec6", tile: 0.42, groutW: 0.02, roughness: 0.62, variation: 0.07 }),
      splash: makeTileMaterial({ color: "#d9fff6", grout: "#8fd4cc", tile: 0.36, groutW: 0.018, roughness: 0.6, variation: 0.06 }),
      ceil: makeTileMaterial({ color: "#f5f8f6", grout: "#d5e2db", tile: 1.7, groutW: 0.04, roughness: 0.92, variation: 0.02 }),
      water: (() => {
        const mat = makeWaterMaterial();
        mat.opacity = 0.42;
        mat.side = THREE.DoubleSide;
        mat.color.set("#178f88");
        return mat;
      })(),
    }),
    [],
  );

  const shell = useMemo(() => buildShell(), []);
  const pads = useMemo(() => deckPads(), []);

  useFrame(({ clock }) => {
    const shader = mats.water.userData.shader as { uniforms: { uTime: { value: number } } } | undefined;
    if (!shader) return;
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    shader.uniforms.uTime.value = reduce ? 0 : clock.elapsedTime;
  });

  return (
    <>
      <color attach="background" args={["#cfe8db"]} />
      <fog attach="fog" args={["#c6e4d4", 30, 84]} />
      <ambientLight color="#a8dcc4" intensity={0.5} />
      <hemisphereLight args={["#e7f6ee", "#6fbfa8", 0.8]} />
      <directionalLight
        position={[8, 28, -6]}
        intensity={1.28}
        color="#fff6e2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={2}
        shadow-camera-far={120}
        shadow-camera-left={-42}
        shadow-camera-right={42}
        shadow-camera-top={42}
        shadow-camera-bottom={-42}
        shadow-bias={-0.00035}
        shadow-normalBias={0.045}
      />
      <directionalLight position={[0, 9, 26]} intensity={0.5} color="#e4f7ec" />
      <directionalLight position={[-14, 8, 6]} intensity={0.12} color="#ead8f8" />

      <mesh dispose={null} rotation={[Math.PI / 2, 0, 0]} position={[0, HALL.h, 0]} material={mats.ceil}>
        <planeGeometry args={[HALL.x1 - HALL.x0 + 0.4, HALL.z1 - HALL.z0 + 0.4]} />
      </mesh>
      {[-20, -2, 12, 23].map((z) => (
        <mesh key={z} position={[0, 13.48, z]} castShadow>
          <boxGeometry args={[42, 0.36, 0.42]} />
          <meshStandardMaterial color="#e4eeea" roughness={0.8} />
        </mesh>
      ))}
      {[-11, 5.2, 17.6].map((z) => (
        <mesh key={z} position={[0, 13.9, z]}>
          <boxGeometry args={[3.4, 0.06, 7.2]} />
          <meshStandardMaterial color="#f7fff9" emissive="#dfffe8" emissiveIntensity={0.7} />
        </mesh>
      ))}

      <Shell boxes={shell.boxes} glass={shell.glass} wallMat={mats.wall} />
      {pads.map((p, i) => (
        <Floor key={i} rect={p.rect} y={0} mat={mats[p.kind]} />
      ))}
      {PLAY_PLATES.map((p, i) => (
        <Floor key={`play-${i}`} rect={p.rect} y={0.028} mat={mats[p.kind]} />
      ))}

      <Basin x0={POOL.x0} x1={POOL.x1} z0={POOL.z0} z1={POOL.z1} floorY={POOL.floor} wallMat={mats.pool} />
      <Coping x0={POOL.x0} x1={POOL.x1} z0={POOL.z0} z1={POOL.z1} color="#f7f3ea" />
      {[-7.55, 7.55].map((x) => (
        <mesh key={x} position={[x, POOL.floor + 0.06, 0.6]}>
          <boxGeometry args={[0.1, 0.05, 16.5]} />
          <meshStandardMaterial color="#083" emissive="#8ffff0" emissiveIntensity={0.85} />
        </mesh>
      ))}

      <Basin x0={SPLASH.x0} x1={SPLASH.x1} z0={SPLASH.z0} z1={SPLASH.z1} floorY={SPLASH.floor} wallMat={mats.splash} />
      <Coping x0={SPLASH.x0} x1={SPLASH.x1} z0={SPLASH.z0} z1={SPLASH.z1} color="#f8efc0" />

      <Water
        x0={HALL.x0 + 0.6}
        x1={HALL.x1 - 0.6}
        z0={HALL.z0 + 0.6}
        z1={HALL.z1 - 0.6}
        y={FLOOD}
        mat={mats.water}
      />

      <Columns />
      <Mushrooms />
      <TowerAndStairs />
      {SLIDES.map((s) => (
        <Slide key={s.color} pts={s.pts} color={s.color} radius={s.radius} />
      ))}
      <Duck />
      <SwimRing />
      <PoolRail />
      <LoftSlide />
      <ElephantSlide />
      <CeilingPipe />
      <LowWalls />
      <Ladder />
      <DoorScale />
      <Walker />
      <PropGizmo />
      <SelectionOutline />
    </>
  );
}

export function PoolCanvas() {
  const drag = useRef(false);
  const frame = useRef<HTMLDivElement>(null);
  const lite = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 1;
  }, []);

  useEffect(() => {
    const fit = () => {
      const el = frame.current;
      if (!el) return;
      const view = window.visualViewport;
      const w = view?.width ?? window.innerWidth;
      const h = view?.height ?? window.innerHeight;
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);
    window.visualViewport?.addEventListener("resize", fit);
    const again = window.setTimeout(fit, 250);
    return () => {
      window.clearTimeout(again);
      window.removeEventListener("resize", fit);
      window.removeEventListener("orientationchange", fit);
      window.visualViewport?.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <div
      ref={frame}
      className="absolute inset-0 touch-none"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        drag.current = true;
        if (edit.mode === "edit") return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const canvas = e.currentTarget.querySelector("canvas");
        canvas?.requestPointerLock?.();
      }}
      onPointerMove={(e) => {
        if (document.pointerLockElement) return;
        if (!drag.current || e.pointerType !== "mouse") return;
        if (edit.mode === "edit" && edit.dragging) return;
        input.lookDX += e.movementX;
        input.lookDY += e.movementY;
      }}
      onPointerUp={() => {
        drag.current = false;
      }}
      onPointerCancel={() => {
        drag.current = false;
      }}
    >
      <Canvas
        shadows={!lite}
        dpr={lite ? [1, 1.25] : [1, 1.6]}
        camera={{ position: [0, 1.64, 25.6], fov: 58, near: 0.08, far: 140 }}
        gl={{
          antialias: !lite,
          alpha: false,
          powerPreference: lite ? "low-power" : "high-performance",
          failIfMajorPerformanceCaveat: false,
        }}
        onCreated={({ gl, events }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          installPickFilter(events);
        }}
        onPointerMissed={() => {
          if (edit.mode !== "edit" || edit.dragging || edit.justDragged) return;
          select(null);
        }}
        style={{ width: "100%", height: "100%", display: "block", touchAction: "none" }}
      >
        <World />
      </Canvas>
    </div>
  );
}
