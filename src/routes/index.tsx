import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Hud } from "@/pool/Hud";
import { PoolCanvas } from "@/pool/PoolScene";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(true), []);
  return (
    <main className="fixed inset-0 overflow-hidden bg-[#cfe8db] text-fg">
      {on ? <PoolCanvas /> : null}
      <Hud />
    </main>
  );
}
