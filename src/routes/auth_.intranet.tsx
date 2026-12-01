import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth_/intranet")({
  component: IntranetAuthPage,
});

// Uma única tentativa por carregamento da página: se o componente montar de novo (hidratação,
// troca de rota), reaproveita a mesma promessa em vez de ler o hash já apagado e acusar
// "ticket inválido" enquanto o login real ainda está em andamento.
let attempt: Promise<void> | null = null;

function intranetLogin(): Promise<void> {
  if (attempt) return attempt;
  const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const ticket = fragment.get("ticket") || "";
  // Remove the credential from browser history immediately.
  window.history.replaceState(window.history.state, "", window.location.pathname);
  attempt = (async () => {
    if (!/^[0-9a-f]{64}$/.test(ticket)) {
      throw new Error("O acesso temporário da Intranet é inválido ou já expirou. Abra o card da Logística de Pessoal de novo.");
    }
    const response = await fetch(`${import.meta.env.BASE_URL}api/auth/intranet`, {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket }),
    });
    const data = await response.json().catch(() => ({})) as { ok?: boolean; tokenHash?: string; error?: string };
    if (!response.ok || !data.ok || !data.tokenHash) {
      throw new Error(data.error || `Não foi possível validar o acesso corporativo (${response.status}).`);
    }
    // A sessão é emitida pelo Supabase Auth para o usuário real.
    const { error: authError } = await supabase.auth.verifyOtp({ token_hash: data.tokenHash, type: "magiclink" });
    if (authError) throw new Error("A autenticação da Logística de Pessoal não pôde ser concluída.");
    window.location.replace(import.meta.env.BASE_URL);
  })();
  return attempt;
}

function IntranetAuthPage() {
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    intranetLogin().catch((e) => {
      if (alive) setError(e instanceof Error ? e.message : "Não foi possível concluir o acesso integrado.");
    });
    return () => { alive = false; };
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0e1c38] px-6 text-white">
      <section className="w-full max-w-lg rounded-2xl border border-white/10 bg-white/5 p-8 text-center shadow-xl" aria-live="polite">
        <ShieldCheck className="mx-auto mb-4 h-9 w-9 text-sky-400" aria-hidden="true" />
        <h1 className="text-2xl font-bold">Logística de Pessoal — Acesso STEP One</h1>
        {error ? (
          <>
            <p className="mt-4 text-sm text-rose-200">{error}</p>
            <a href="https://intranet.step-og.com/intranet/offshore" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-3 font-semibold hover:bg-sky-500">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar à Intranet
            </a>
          </>
        ) : (
          <div className="mt-5 flex items-center justify-center gap-3 text-sm text-slate-200">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            Validando seu acesso corporativo...
          </div>
        )}
      </section>
    </main>
  );
}
