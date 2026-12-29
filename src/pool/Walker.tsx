import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { blocked, clampEye, moveCollide } from "@/pool/collide";
import { EYE, VIEWS } from "@/pool/layout";
import { input, pose, readout } from "@/pool/input";

const WALK = 4.35;
const RUN = 7.8;
const LIFT = 4.2;
const MOUSE = 0.00215;

export type ControlsProbe = {
  getYaw: () => number;
  getSpeed: () => number;
  getPos: () => { x: number; y: number; z: number };
  setKeys: (codes: string[]) => void;
  setLift: (v: number) => void;
  setPose: (x: number, z: number, yaw: number, y?: number, pitch?: number) => void;
};

declare global {
  interface Window {
    __controlsTest?: ControlsProbe;
  }
}

export function Walker() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const yaw = useRef(pose.yaw);
  const pitch = useRef(pose.pitch);
  const pos = useRef(new THREE.Vector3(pose.x, pose.y, pose.z));
  const speed = useRef(0);
  const lookAt = useRef(new THREE.Vector3());

  useEffect(() => {
    if (blocked(pose.x, pose.z, pose.y)) console.error("spawn blocked");
    const down = (e: KeyboardEvent) => {
      input.keys.add(e.code);
      if (
        e.code === "ArrowUp" ||
        e.code === "ArrowDown" ||
        e.code === "ArrowLeft" ||
        e.code === "ArrowRight" ||
        e.code === "Space" ||
        e.code === "KeyQ" ||
        e.code === "KeyE" ||
        e.code === "KeyC" ||
        e.code === "ControlLeft" ||
        e.code === "ControlRight"
      ) {
        e.preventDefault();
      }
      if (e.code >= "Digit1" && e.code <= "Digit5") {
        const view = VIEWS[Number(e.code.slice(5)) - 1];
        if (view) {
          pose.x = view.x;
          pose.z = view.z;
          pose.y = EYE;
          pose.yaw = view.yaw;
          pose.pitch = view.pitch;
          pose.dirty = true;
        }
      }
    };
    const up = (e: KeyboardEvent) => input.keys.delete(e.code);
    const blur = () => {
      input.keys.clear();
      input.rise = false;
      input.fall = false;
    };
    const vis = () => {
      if (document.hidden) blur();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", vis);
    window.__controlsTest = {
      getYaw: () => yaw.current,
      getSpeed: () => speed.current,
      getPos: () => ({ x: pos.current.x, y: pos.current.y, z: pos.current.z }),
      setKeys: (codes) => {
        input.probe = new Set(codes);
      },
      setLift: (v) => {
        input.rise = v > 0.2;
        input.fall = v < -0.2;
      },
      setPose: (x, z, nextYaw, y, pitch) => {
        pose.x = x;
        pose.z = z;
        pose.y = y ?? EYE;
        pose.yaw = nextYaw;
        pose.pitch = pitch ?? -0.1;
        pose.dirty = true;
      },
    };
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", vis);
      delete window.__controlsTest;
    };
  }, []);

  useFrame((_, dt) => {
    const delta = Math.min(dt, 0.05);
    if (pose.dirty) {
      pos.current.set(pose.x, pose.y, pose.z);
      yaw.current = pose.yaw;
      pitch.current = pose.pitch;
      pose.dirty = false;
    }

    yaw.current -= input.lookDX * MOUSE;
    yaw.current -= input.lookX * delta;
    pitch.current -= input.lookDY * MOUSE;
    pitch.current += input.lookY * delta;
    input.lookDX = 0;
    input.lookDY = 0;
    pitch.current = Math.max(-1.05, Math.min(1.05, pitch.current));

    const keys = input.probe ?? input.keys;
    let fwd = 0;
    let str = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) fwd += 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) fwd -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) str += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) str -= 1;
    fwd += input.forward;
    str += input.strafe;
    const mag = Math.hypot(fwd, str);
    if (mag > 1) {
      fwd /= mag;
      str /= mag;
    }
    const sprint = keys.has("ShiftLeft") || keys.has("ShiftRight") || input.sprint;
    const vel = mag > 0.01 ? (sprint ? RUN : WALK) : 0;
    const fx = -Math.sin(yaw.current);
    const fz = -Math.cos(yaw.current);
    const rx = Math.cos(yaw.current);
    const rz = -Math.sin(yaw.current);
    const ox = pos.current.x;
    const oz = pos.current.z;
    const next = moveCollide(
      ox,
      oz,
      (fx * fwd + rx * str) * vel * delta,
      (fz * fwd + rz * str) * vel * delta,
      pos.current.y,
    );

    let lift = 0;
    if (keys.has("Space") || keys.has("KeyE") || input.rise) lift += 1;
    if (
      keys.has("ControlLeft") ||
      keys.has("ControlRight") ||
      keys.has("KeyQ") ||
      keys.has("KeyC") ||
      input.fall
    ) {
      lift -= 1;
    }
    const y = clampEye(pos.current.y + lift * LIFT * delta, next.x, next.z);
    pos.current.set(next.x, y, next.z);
    speed.current = delta > 0 ? Math.hypot(next.x - ox, next.z - oz) / delta : 0;
    readout.x = next.x;
    readout.y = y;
    readout.z = next.z;
    readout.yaw = yaw.current;

    const cp = Math.cos(pitch.current);
    lookAt.current.set(next.x + fx * cp, y + Math.sin(pitch.current), next.z + fz * cp);
    camera.position.copy(pos.current);
    camera.lookAt(lookAt.current);
  });

  return null;
}
