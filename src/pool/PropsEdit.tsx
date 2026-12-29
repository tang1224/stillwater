import { useEffect, useLayoutEffect, useMemo, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { TransformControls } from "three/addons/controls/TransformControls.js";
import * as THREE from "three";
import {
  SPECS,
  applyToObject,
  commitDrag,
  edit,
  nodeOf,
  objectFits,
  poseLegal,
  readNode,
  registerNode,
  select,
  snapshot,
  subscribe,
  unregisterNode,
  useEditClock,
} from "@/pool/edit";

function hasGizmo(obj: THREE.Object3D) {
  let cursor: THREE.Object3D | null = obj;
  while (cursor) {
    if (cursor.userData.gizmo) return true;
    cursor = cursor.parent;
  }
  return false;
}

export function installPickFilter(events: { filter?: (items: THREE.Intersection[], state: never) => THREE.Intersection[] }) {
  const prev = events.filter;
  events.filter = (items, state) => {
    const next = items.filter((hit) => !hasGizmo(hit.object));
    return prev ? prev(next, state) : next;
  };
}

export function useEditVersion() {
  return useEditClock();
}

export function Editable({ id, children }: { id: string; children: ReactNode }) {
  const ref = useMemo(() => new THREE.Group(), []);
  const version = useEditVersion();

  useLayoutEffect(() => {
    registerNode(id, ref);
    return () => unregisterNode(id);
  }, [id, ref]);

  useLayoutEffect(() => {
    if (edit.dragging && edit.selected === id) return;
    applyToObject(id, ref);
  }, [id, ref, version]);

  const state = edit.props[id];
  if (!state) return null;

  return (
    <primitive
      object={ref}
      onClick={(e: { stopPropagation: () => void }) => {
        if (edit.mode !== "edit" || edit.dragging || edit.justDragged) return;
        if (edit.props[id]?.locked) return;
        e.stopPropagation();
        select(id);
      }}
    >
      {children}
      {state.locked ? <LockMark specId={id} /> : null}
    </primitive>
  );
}

function LockMark({ specId }: { specId: string }) {
  const spec = SPECS.find((item) => item.id === specId)!;
  const state = edit.props[specId]!;
  const inv: [number, number, number] = [1 / state.scale[0], 1 / state.scale[1], 1 / state.scale[2]];
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, spec.foot + 0.045, 0]}>
        <ringGeometry args={[spec.radius * 0.62, spec.radius * 0.78, 32]} />
        <meshBasicMaterial color="#c45c6e" transparent opacity={0.9} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, spec.head + 0.34 * inv[1], 0]} scale={inv}>
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[0.32, 0.24, 0.1]} />
          <meshStandardMaterial color="#c45c6e" emissive="#c45c6e" emissiveIntensity={0.35} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.34, 0]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.11, 0.035, 8, 16, Math.PI]} />
          <meshStandardMaterial color="#c45c6e" emissive="#c45c6e" emissiveIntensity={0.35} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

function SelectBox({ target }: { target: THREE.Object3D }) {
  const helper = useMemo(() => {
    const box = new THREE.BoxHelper(target, new THREE.Color("#f0d56b"));
    box.raycast = () => {};
    box.frustumCulled = false;
    return box;
  }, [target]);
  useFrame(() => helper.update());
  return <primitive object={helper} />;
}

export function SelectionOutline() {
  useEditVersion();
  const id = edit.mode === "edit" ? edit.selected : null;
  const target = id ? nodeOf(id) : null;
  const state = id ? edit.props[id] : null;
  if (!target || !state || state.locked) return null;
  return <SelectBox target={target} />;
}

export function PropGizmo() {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const ctrl = useMemo(() => {
    const controls = new TransformControls(camera, gl.domElement);
    controls.space = "world";
    controls.size = 1.15;
    return controls;
  }, [camera, gl]);

  useEffect(() => {
    const helper = ctrl.getHelper();
    helper.userData.gizmo = true;
    helper.traverse((obj) => {
      obj.userData.gizmo = true;
      obj.castShadow = false;
      obj.receiveShadow = false;
    });
    scene.add(helper);
    return () => {
      ctrl.detach();
      scene.remove(helper);
      ctrl.dispose();
    };
  }, [ctrl, scene]);

  useEffect(() => {
    const lastP = new THREE.Vector3();
    const lastQ = new THREE.Quaternion();
    const lastS = new THREE.Vector3();
    let before: ReturnType<typeof snapshot> | null = null;
    let dragTimer = 0;

    const remember = (obj: THREE.Object3D) => {
      lastP.copy(obj.position);
      lastQ.copy(obj.quaternion);
      lastS.copy(obj.scale);
    };
    const revert = (obj: THREE.Object3D) => {
      obj.position.copy(lastP);
      obj.quaternion.copy(lastQ);
      obj.scale.copy(lastS);
    };
    const sync = () => {
      const id = edit.selected;
      const obj = id ? nodeOf(id) : null;
      const state = id ? edit.props[id] : null;
      const live = edit.mode === "edit" && !!obj && !!state && !state.locked;
      ctrl.enabled = live;
      ctrl.mode = edit.tool;
      if (!live || !obj) {
        ctrl.detach();
        return;
      }
      if (ctrl.object !== obj) {
        ctrl.attach(obj);
        remember(obj);
      }
    };
    const onDown = () => {
      if (!ctrl.dragging) return;
      edit.dragging = true;
      before = snapshot();
      if (ctrl.object) remember(ctrl.object);
    };
    const onChange = () => {
      const id = edit.selected;
      const obj = id ? nodeOf(id) : null;
      if (!id || !obj) return;
      if (!poseLegal(id, obj.position, obj.scale) || !objectFits(obj)) revert(obj);
      else remember(obj);
      readNode(id);
    };
    const onUp = () => {
      if (!edit.dragging) return;
      edit.dragging = false;
      edit.justDragged = true;
      window.clearTimeout(dragTimer);
      dragTimer = window.setTimeout(() => {
        edit.justDragged = false;
      }, 280);
      if (before) commitDrag(before);
      before = null;
    };

    ctrl.addEventListener("mouseDown", onDown);
    ctrl.addEventListener("objectChange", onChange);
    ctrl.addEventListener("mouseUp", onUp);
    const unsub = subscribe(sync);
    sync();
    return () => {
      window.clearTimeout(dragTimer);
      unsub();
      ctrl.removeEventListener("mouseDown", onDown);
      ctrl.removeEventListener("objectChange", onChange);
      ctrl.removeEventListener("mouseUp", onUp);
    };
  }, [ctrl]);

  return null;
}
