import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { hasOperatorAccess } from "@/lib/access-roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { notify } from "@/lib/notify";
import { Loader2, Mail, Lock, Eye, EyeOff, User } from "lucide-react";
import heroUrl from "@/assets/ChatGPT Image 18 de jun. de 2026, 09_16_55.png";
import { pageTitle } from "@/lib/pageTitle";

export const Route = createFileRoute("/auth")({ head: () => pageTitle("Login"), component: AuthPage });

function AuthPage() {
  const { user, role, roleLoaded, signIn, loading } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  // Acesso único pela Intranet (controle só por e-mail). Senha só em preview/local, para testes.
  const [senhaPermitida, setSenhaPermitida] = useState(false);
  useEffect(() => {
    const h = window.location.hostname;
    setSenhaPermitida(h === "localhost" || h === "127.0.0.1" || (h.endsWith(".vercel.app") && h !== "mysteptime.vercel.app"));
  }, []);

  useEffect(() => {
    if (loading) return;
    if (user) {
      // Só redireciona depois que o papel do usuário foi carregado, senão o PM
      // cai na área do colaborador e fica preso no carregamento.
      if (!roleLoaded) return;
      if (!role || role === "pending") navigate({ to: "/pending" });
      else if (hasOperatorAccess(role)) navigate({ to: "/admin/histograma-novo" });
      else if (role === "pm") navigate({ to: "/pm" });
      else if (role === "rh" || role === "sms") navigate({ to: "/rh-sms" });
      else if (role === "visitante") navigate({ to: "/admin/transport" });
      else if (role === "medicao") navigate({ to: "/admin/bm" });
      else if (role === "orcamentos_projetos") navigate({ to: "/admin/cost-simulator" });
      else if (role === "qualidade" || role === "aprovacao_tecnica") navigate({ to: "/admin/nominations" });
      else if (role === "collaborator") navigate({ to: "/app" });
      else navigate({ to: "/admin/histograma-novo" });
    }
  }, [user, role, roleLoaded, loading, navigate]);

  // Activate ONLY after the deployed SSO exchange has passed end-to-end tests.
  // Removing the password form before the new Supabase users are restored would
  // lock out the company. This flag is disabled unless explicitly configured.
  if (!senhaPermitida) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#0e1c38] px-6 text-white">
        <section className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 text-center shadow-xl">
          <h1 className="text-2xl font-bold">STEP TIME HUB</h1>
          <p className="mt-4 text-sm text-slate-300">
            O acesso à Logística de Pessoal é realizado pela Intranet STEP One, com a identidade corporativa.
          </p>
          <a
            href="https://intranet.step-og.com/intranet/offshore/mysteptime"
            className="mt-7 inline-flex rounded-xl bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500"
          >
            Acessar pela Intranet
          </a>
        </section>
      </main>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(14px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className="relative flex min-h-screen w-full overflow-hidden"
    >
      {/* Metade esquerda: imagem de fundo com a logo STEP e os selos (Segurança/Transporte/Eficiência). */}
      <div
        className="hidden bg-cover bg-left lg:block lg:w-1/2"
        style={{ backgroundImage: `url(${heroUrl})` }}
        aria-hidden
      />

      {/* Metade direita: painel azul marinho com o formulário. */}
      <div className="flex w-full flex-col items-center justify-center bg-[#0e1c38] p-8 lg:w-1/2">
        <motion.div
          className="w-full max-w-md text-center"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
        >
          <h1
            className="font-serif text-2xl uppercase tracking-[0.15em] text-white"
            style={{ textShadow: "0 0 18px rgba(255,255,255,0.45), 0 0 40px rgba(96,165,250,0.35)" }}
          >
            Step Time Hub
          </h1>
          <div className="relative mx-auto mt-3 h-px w-40 bg-gradient-to-r from-transparent via-white/50 to-transparent">
            <div
              className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
              style={{ boxShadow: "0 0 10px 2px rgba(255,255,255,0.9), 0 0 22px 6px rgba(96,165,250,0.5)" }}
            />
          </div>
          <p className="mt-3 text-xs uppercase tracking-widest text-slate-500">Logística de Pessoal</p>

          <div className="mt-8 text-left">
            <h2 className="text-2xl font-bold text-white">Acesso</h2>
            <p className="mt-1 text-sm text-slate-400">Entre com seu e-mail corporativo.</p>
          </div>

          {/* O acesso é liberado pelo admin da Intranet: a entrada normal é pelo card do Mysteptime.
              E-mail e senha ficam só para quem tem senha definida pela administração (ex.: link de preview). */}
          <a
            href="https://intranet.step-og.com/intranet/offshore/mysteptime"
            className="mt-6 flex h-11 w-full items-center justify-center rounded-xl bg-sky-600 text-sm font-semibold text-white hover:bg-sky-500"
          >
            Entrar pela Intranet
          </a>
          <Tabs defaultValue="signin" className="mt-4">
            <TabsList className="grid h-11 w-full grid-cols-1 rounded-xl bg-white/5 p-1">
              <TabsTrigger value="signin" className="rounded-lg text-sm text-slate-400 data-[state=active]:bg-white/10 data-[state=active]:text-white">Entrar com e-mail e senha</TabsTrigger>
            </TabsList>
            <TabsContent value="signin">
              <Form busy={busy} setBusy={setBusy} onSubmit={async (email, password) => {
                const { error } = await signIn(email, password);
                if (error) notify.error(error);
              }} />
              <ForgotPassword />
            </TabsContent>
          </Tabs>
        </motion.div>

        <p className="mt-10 text-xs text-slate-600">© {new Date().getFullYear()} STEP Integrated Solutions</p>
      </div>
    </motion.div>
  );
}

// Campos escuros (pra combinar com o painel azul marinho), com ícone à esquerda e espaço
// reservado à direita pro botão de mostrar/ocultar senha.
const AUTH_INPUT_CLASS =
  "h-12 rounded-xl border-white/10 bg-white/5 pl-11 pr-11 text-sm text-white shadow-none placeholder:text-slate-500 " +
  "focus-visible:ring-1 focus-visible:ring-blue-400/60 focus-visible:ring-offset-0 " +
  "[&:-webkit-autofill]:[-webkit-text-fill-color:#fff] [&:-webkit-autofill]:[box-shadow:inset_0_0_0px_1000px_#132038]";

function Form({ busy, setBusy, onSubmit, withName }: { busy: boolean; setBusy: (b: boolean) => void; onSubmit: (email: string, password: string, name?: string) => Promise<void>; withName?: boolean }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  return (
    <form
      className="mt-6 space-y-3"
      onSubmit={async (e) => { e.preventDefault(); setBusy(true); await onSubmit(email, password, name); setBusy(false); }}
    >
      {withName && (
        <div>
          <Label htmlFor="name" className="text-xs font-medium text-slate-400">Nome completo</Label>
          <div className="relative mt-1.5">
            <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input id="name" placeholder="Digite seu nome completo" className={AUTH_INPUT_CLASS} value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
        </div>
      )}
      <div>
        <Label htmlFor="email" className="text-xs font-medium text-slate-400">E-mail</Label>
        <div className="relative mt-1.5">
          <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input id="email" type="email" placeholder="Digite seu e-mail" className={AUTH_INPUT_CLASS} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </div>
      </div>
      <div>
        <Label htmlFor="password" className="text-xs font-medium text-slate-400">Senha</Label>
        <div className="relative mt-1.5">
          <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="Digite sua senha"
            className={AUTH_INPUT_CLASS}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete={withName ? "new-password" : "current-password"}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <Button type="submit" className="mt-2 h-12 w-full rounded-xl bg-gradient-to-r from-blue-500 to-blue-700 text-sm font-semibold uppercase tracking-widest hover:from-blue-400 hover:to-blue-600" disabled={busy}>
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {withName ? "Criar conta" : "Entrar"}
      </Button>
    </form>
  );
}

function ForgotPassword() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 w-full text-center text-xs text-sky-400 hover:underline">
        Esqueci minha senha
      </button>
    );
  }
  if (sent) {
    return <p className="mt-3 text-center text-xs text-slate-300">Se o e-mail tiver acesso à Logística de Pessoal, você receberá um link da caixa noreply em instantes. Confira também o lixo eletrônico.</p>;
  }
  return (
    <form
      className="mt-4 space-y-2 rounded-xl border border-white/10 p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const { requestPasswordReset } = await import("@/lib/api/passwordReset.functions");
          await requestPasswordReset({ data: { email } });
          setSent(true);
        } catch {
          notify.error("Não foi possível enviar agora. Tente de novo em instantes.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <Label htmlFor="reset-email" className="text-xs font-medium text-slate-400">E-mail para receber o link</Label>
      <Input id="reset-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={AUTH_INPUT_CLASS.replace("pl-11 pr-11", "px-4")} placeholder="seu.email@step-og.com" />
      <Button type="submit" disabled={busy} className="h-10 w-full rounded-xl bg-sky-600 hover:bg-sky-500">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enviar link"}
      </Button>
    </form>
  );
}
