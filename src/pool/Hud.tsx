import { useEffect, useRef, useState } from "react";
import { Lock } from "lucide-react";
import { input, readout, teleport } from "@/pool/input";
import { VIEWS } from "@/pool/layout";
import { SPECS, edit, redo, select, setMode, setTool, toggleLock, undo, useEditClock } from "@/pool/edit";

function headingLabel(yaw: number) {
  const deg = ((yaw * 180) / Math.PI + 360) % 360;
  const names = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const i = Math.round(deg / 45) % 8;
  return `${names[i]} ${Math.round(deg)}°`;
}

function Stick({
  label,
  onChange,
}: {
  label: string;
  onChange: (x: number, y: number) => void;
}) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const apply = (clientX: number, clientY: number) => {
    const el = base.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    let dx = (clientX - (r.left + r.width / 2)) / (r.width / 2);
    let dy = (clientY - (r.top + r.height / 2)) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    if (Math.hypot(dx, dy) < 0.12) {
      dx = 0;
      dy = 0;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx, -dy);
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        ref={base}
        className="relative h-28 w-28 touch-none rounded-full border border-line bg-bg/75"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          apply(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          apply(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
          setKnob({ x: 0, y: 0 });
          onChange(0, 0);
        }}
        role="slider"
        aria-label={label}
        aria-valuemin={-1}
        aria-valuemax={1}
        aria-valuenow={0}
      >
        <span
          className="absolute top-1/2 left-1/2 h-12 w-12 rounded-full bg-fg/90"
          style={{ transform: `translate(calc(-50% + ${knob.x * 32}px), calc(-50% + ${knob.y * 32}px))` }}
        />
      </div>
      <span className="text-xs tracking-wide text-muted uppercase">{label}</span>
    </div>
  );
}

function HoldButton({
  label,
  onHold,
}: {
  label: string;
  onHold: (held: boolean) => void;
}) {
  const [held, setHeld] = useState(false);
  const set = (next: boolean) => {
    setHeld(next);
    onHold(next);
  };
  return (
    <button
      type="button"
      className={
        "h-12 min-w-14 touch-none rounded-full border px-3 text-sm " +
        (held ? "border-accent bg-accent text-accent-ink" : "border-line bg-bg/80 text-fg")
      }
      onPointerDown={(e) => {
        e.stopPropagation();
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        set(true);
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
        set(false);
      }}
      onPointerCancel={() => set(false)}
      onLostPointerCapture={() => set(false)}
      aria-label={label}
      aria-pressed={held}
    >
      {label}
    </button>
  );
}

function LiftPair() {
  return (
    <div className="flex flex-col items-center gap-2">
      <HoldButton label="Up" onHold={(held) => (input.rise = held)} />
      <HoldButton label="Down" onHold={(held) => (input.fall = held)} />
    </div>
  );
}

function toolClass(on: boolean) {
  return (
    "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border px-3 py-2 text-sm " +
    (on ? "border-accent bg-accent text-accent-ink" : "border-line bg-chip text-fg disabled:opacity-40")
  );
}

function EditBar() {
  const selected = edit.selected ? edit.props[edit.selected] : null;
  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {SPECS.map((spec) => {
          const state = edit.props[spec.id]!;
          const on = edit.selected === spec.id;
          return (
            <button
              key={spec.id}
              type="button"
              className={toolClass(on)}
              onClick={() => (state.locked ? toggleLock(spec.id) : select(spec.id))}
            >
              {state.locked ? <Lock className="size-4" aria-hidden /> : null}
              {state.locked ? `解鎖${spec.name}` : spec.name}
            </button>
          );
        })}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button type="button" className={toolClass(edit.tool === "translate")} onClick={() => setTool("translate")}>
          移動
        </button>
        <button type="button" className={toolClass(edit.tool === "rotate")} onClick={() => setTool("rotate")}>
          旋轉
        </button>
        <button type="button" className={toolClass(edit.tool === "scale")} onClick={() => setTool("scale")}>
          縮放
        </button>
        <button type="button" className={toolClass(false)} disabled={edit.undo.length === 0} onClick={() => undo()}>
          復原
        </button>
        <button type="button" className={toolClass(false)} disabled={edit.redo.length === 0} onClick={() => redo()}>
          重做
        </button>
        <button type="button" className={toolClass(false)} disabled={!selected} onClick={() => selected && toggleLock(selected.id)}>
          <Lock className="size-4" aria-hidden />
          鎖定
        </button>
      </div>
    </div>
  );
}

export function Hud() {
  const [active, setActive] = useState(VIEWS[0]!.id);
  const [locked, setLocked] = useState(false);
  const [where, setWhere] = useState({ x: readout.x, y: readout.y, z: readout.z, yaw: readout.yaw });
  useEditClock();

  useEffect(() => {
    const id = window.setInterval(() => {
      setWhere({ x: readout.x, y: readout.y, z: readout.z, yaw: readout.yaw });
    }, 200);
    const onLock = () => setLocked(document.pointerLockElement != null);
    const onKey = (e: KeyboardEvent) => {
      if (edit.mode !== "edit" || !(e.ctrlKey || e.metaKey)) return;
      if (e.code === "KeyZ") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (e.code === "KeyY") {
        e.preventDefault();
        redo();
      }
    };
    document.addEventListener("pointerlockchange", onLock);
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("pointerlockchange", onLock);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const go = (id: string) => {
    const view = VIEWS.find((v) => v.id === id);
    if (!view) return;
    teleport(view.x, view.z, view.yaw, view.pitch);
    setActive(id);
  };

  return (
    <>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 p-3 sm:p-4">
        <div className="pointer-events-auto w-full max-w-xl rounded-card border border-line bg-bg/80 px-4 py-3 backdrop-blur-md">
          <div className="flex items-baseline justify-between gap-3">
            <h1 className="font-display text-2xl leading-none text-fg">Stillwater</h1>
            <p className="font-mono text-xs text-muted tabular-nums">
              {headingLabel(where.yaw)} · {where.y.toFixed(1)}m
            </p>
          </div>
          {edit.mode === "explore" ? (
            <p className="mt-1 text-sm leading-snug text-muted">水已經淹過地面。池心垂著一根水管。</p>
          ) : (
            <p className="mt-1 text-sm leading-snug text-muted">點物件後拖軸向。樓梯、象梯、水管也能搬。鎖定後不能再選。</p>
          )}
          {edit.mode === "explore" ? (
            <p className="mt-1 hidden text-sm text-muted sm:block">
              {locked
                ? "Mouse captured · Esc releases · Space rise · Ctrl sink"
                : "WASD walk · drag to look · Space rise · Ctrl sink · Shift run · 1–5 views"}
            </p>
          ) : null}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setMode("explore")}
              className={
                "inline-flex min-h-11 shrink-0 items-center rounded-full border px-3 py-2 text-sm " +
                (edit.mode === "explore" ? "border-accent bg-accent text-accent-ink" : "border-line bg-chip text-fg")
              }
            >
              探索
            </button>
            <button
              type="button"
              onClick={() => setMode("edit")}
              className={
                "inline-flex min-h-11 shrink-0 items-center rounded-full border px-3 py-2 text-sm " +
                (edit.mode === "edit" ? "border-accent bg-accent text-accent-ink" : "border-line bg-chip text-fg")
              }
            >
              編輯
            </button>
            {edit.mode === "explore"
              ? VIEWS.map((v, i) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => go(v.id)}
                    className={
                      "inline-flex min-h-11 shrink-0 items-center rounded-full border px-3 py-2 text-sm " +
                      (active === v.id ? "border-accent bg-accent text-accent-ink" : "border-line bg-chip text-fg")
                    }
                  >
                    {i + 1} {v.label}
                  </button>
                ))
              : null}
          </div>
          {edit.mode === "edit" ? <EditBar /> : null}
        </div>
      </header>

      {edit.mode === "explore" ? (
        <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-fg/50" />
      ) : null}

      <div className="lift-desktop pointer-events-none absolute inset-x-0 bottom-0 z-10 justify-center pb-5">
        <div className="pointer-events-auto flex gap-2">
          <LiftPair />
        </div>
      </div>

      <div className="touch-controls pointer-events-none absolute inset-x-0 bottom-0 z-10 px-3 pb-4">
        <div className="flex items-end justify-between gap-2">
          <div className="pointer-events-auto">
            <Stick
              label="Move"
              onChange={(x, y) => {
                input.strafe = x;
                input.forward = y;
              }}
            />
          </div>
          <div className="pointer-events-auto mb-5 flex flex-col items-center gap-2">
            <LiftPair />
            <button
              type="button"
              className="h-11 touch-none rounded-full border border-line bg-bg/80 px-4 text-sm text-fg"
              onPointerDown={(e) => {
                e.stopPropagation();
                input.sprint = true;
              }}
              onPointerUp={() => {
                input.sprint = false;
              }}
              onPointerCancel={() => {
                input.sprint = false;
              }}
              onPointerLeave={() => {
                input.sprint = false;
              }}
            >
              Run
            </button>
          </div>
          <div className="pointer-events-auto">
            <Stick
              label="Look"
              onChange={(x, y) => {
                input.lookX = x * 1.25;
                input.lookY = y * 0.9;
              }}
            />
          </div>
        </div>
      </div>
    </>
  );
}
