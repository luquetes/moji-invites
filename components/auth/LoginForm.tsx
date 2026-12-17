"use client";

import { useState, type FormEvent } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { publicOrigin } from "@/lib/publicUrl";

export function LoginForm({ nextPath = "/studio" }: { nextPath?: string }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  function rememberNext() {
    document.cookie = `moji-auth-next=${encodeURIComponent(nextPath)}; Path=/; Max-Age=3600; SameSite=Lax`;
  }

  async function sendMagicLink(e: FormEvent) {
    e.preventDefault();
    setBusy("email");
    setError("");
    try {
      rememberNext();
      const supabase = createBrowserSupabase();
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${publicOrigin(window.location.origin)}/auth/callback`,
          shouldCreateUser: true,
        },
      });
      if (otpError) {
        setError(otpError.message);
        setBusy(null);
        return;
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar el link");
    } finally {
      setBusy(null);
    }
  }

  async function signInWithGoogle() {
    setBusy("google");
    setError("");
    try {
      rememberNext();
      const supabase = createBrowserSupabase();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${publicOrigin(window.location.origin)}/auth/callback`,
          queryParams: { prompt: "select_account" },
        },
      });
      if (oauthError) {
        setError(oauthError.message);
        setBusy(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar con Google");
      setBusy(null);
    }
  }

  if (sent) {
    return (
      <div className="rounded-3xl border border-ink/10 bg-paper px-5 py-6">
        <p className="font-display text-2xl">Revisá tu mail</p>
        <p className="mt-2 text-sm text-ink/65">
          Te mandamos un link a <span className="font-medium text-ink">{email}</span>.
          Abrilo en <span className="font-medium text-ink">este mismo navegador</span>{" "}
          (el que usaste para pedirlo).
        </p>
        <button
          type="button"
          onClick={() => {
            setSent(false);
            setBusy(null);
          }}
          className="mt-5 text-xs uppercase tracking-widest text-gold-deep"
        >
          Usar otro mail
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => void signInWithGoogle()}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-xs uppercase tracking-[0.16em] text-cream disabled:opacity-60"
      >
        {busy === "google" ? "Redirigiendo…" : "Continuar con Google"}
      </button>

      <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-ink/35">
        <span className="h-px flex-1 bg-ink/10" />
        o con mail
        <span className="h-px flex-1 bg-ink/10" />
      </div>

      <form onSubmit={(e) => void sendMagicLink(e)} className="space-y-4">
        <label className="block">
          <span className="text-xs uppercase tracking-widest text-ink/45">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@mail.com"
            className="mt-2 w-full rounded-2xl border border-ink/15 bg-cream px-4 py-3 text-sm outline-none focus:border-ink/40"
          />
        </label>
        <button
          type="submit"
          disabled={busy !== null || !email.trim()}
          className="w-full rounded-full border border-ink/20 bg-paper px-5 py-3 text-xs uppercase tracking-[0.16em] disabled:opacity-60"
        >
          {busy === "email" ? "Enviando…" : "Enviarme un link"}
        </button>
      </form>

      {error ? <p className="text-sm text-rose">{error}</p> : null}
    </div>
  );
}
