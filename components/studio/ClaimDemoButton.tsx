"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ClaimDemoButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function claim() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/events/claim-demo", { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "No se pudo tomar el demo");
      setBusy(false);
      return;
    }
    router.push(`/studio/${data.event.id}`);
  }

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={claim}
        className="rounded-full border border-ink/20 px-5 py-3 text-xs uppercase tracking-[0.16em] disabled:opacity-60"
      >
        {busy ? "Asignando…" : "Usar demo Sofía & Martín"}
      </button>
      {error ? <p className="mt-2 text-sm text-rose">{error}</p> : null}
    </div>
  );
}
