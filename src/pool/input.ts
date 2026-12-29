import { EYE, VIEWS } from "@/pool/layout";

export const input = {
  keys: new Set<string>(),
  /** QA override. Null means use the real keyboard. */
  probe: null as Set<string> | null,
  forward: 0,
  strafe: 0,
  lookDX: 0,
  lookDY: 0,
  lookX: 0,
  lookY: 0,
  sprint: false,
  /** Held vertical buttons. Independent of move / look. */
  rise: false,
  fall: false,
};

const start = VIEWS[0]!;

export const pose = {
  x: start.x,
  z: start.z,
  y: EYE,
  yaw: start.yaw,
  pitch: start.pitch,
  dirty: false,
};

export const readout = { x: start.x, y: EYE, z: start.z, yaw: start.yaw };

export function teleport(x: number, z: number, yaw: number, pitch: number) {
  pose.x = x;
  pose.z = z;
  pose.y = EYE;
  pose.yaw = yaw;
  pose.pitch = pitch;
  pose.dirty = true;
}
