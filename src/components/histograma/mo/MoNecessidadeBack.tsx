import { useMemo } from "react";
import { Bar, CartesianGrid, ComposedChart, LabelList, Line, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import { Card } from "@/components/ui/card";
import type { LinhaDisponibilidade } from "@/lib/mo-disponivel";
import { necessidadeDaSemana, pessoasPorFuncaoNosDias, type NecessidadeFuncao } from "@/lib/mo-necessidade";
import type { SemanaPxD } from "@/lib/mo-planejado-x-disponivel";

// Necessidade de M.O x Back (gráfico semanal, src/lib/mo-necessidade.ts) +
// "Onde falta gente no pico" (2026-12-01): por função, no período De/Até de hoje em diante,
// Pico = maior M.O planejada num dia; Disponível = coluna M.O Disponível nesse dia; Falta = Pico − Disponível.

const config = {
  apontadas: { label: "Apontadas (a bordo)", color: "#16A34A" },
  faltaFixos: { label: "Falta fixos", color: "#DC2626" },
  backCoberto: { label: "Back com cobertura", color: "#2E8CAB" },
  backPendente: { label: "Back pendente", color: "#F59E0B" },
  necessidade: { label: "Necessidade", color: "#1E293B" },
} satisfies ChartConfig;

const semZero = (v: unknown) => (Number(v) ? String(v) : "");
const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

interface Props {
  linhas: { chave: string; funcao: string; sem: boolean }[];
  planejado: Map<string, { porDia: Map<string, number> }>;
  disponivel: Map<string, { porDia: Map<string, number | null> }>;
  semanas: SemanaPxD[];
  planejamento: LinhaDisponibilidade[];
  hoje: string;
  /** Dias do filtro De/Até do Detalhamento. */
  dias: string[];
}

export function MoNecessidadeBack({ linhas, planejado, disponivel, semanas, planejamento, hoje, dias }: Props) {
  const futuras = useMemo(() => semanas.filter((w) => w.fim >= hoje), [semanas, hoje]);
  const pessoas = useMemo(
    () => pessoasPorFuncaoNosDias(planejamento, futuras.flatMap((w) => w.dias), hoje),
    [planejamento, futuras, hoje],
  );
  const funcoes = useMemo(
    () =>
      linhas
        .filter((l) => !l.sem)
        .map((l) => ({ chave: l.chave, funcao: l.funcao, porDia: planejado.get(l.chave)?.porDia })),
    [linhas, planejado],
  );
  const porSemana = useMemo(
    () =>
      futuras.map((w) => {
        const fs = necessidadeDaSemana(funcoes, pessoas, w.dias);
        const soma = (k: keyof NecessidadeFuncao) => fs.reduce((s, f) => s + (f[k] as number), 0);
        const necessidade = soma("necessidade");
        const faltaFixos = soma("faltaFixos");
        const backPendente = soma("backPendente");
        return {
          rotulo: w.rotulo,
          necessidade,
          apontadas: necessidade - faltaFixos,
          faltaFixos,
          backCoberto: soma("backNecessario") - backPendente,
          backPendente,
        };
      }),
    [futuras, funcoes, pessoas],
  );

  const diasPeriodo = useMemo(() => dias.filter((d) => d >= hoje), [dias, hoje]);
  const faltas = useMemo(() => {
    const out: { funcao: string; pico: number; picoEm: string; disponivel: number; falta: number }[] = [];
    for (const l of linhas) {
      if (l.sem) continue;
      const plan = planejado.get(l.chave)?.porDia;
      const disp = disponivel.get(l.chave)?.porDia;
      let melhor: { d: string; p: number; v: number } | null = null;
      for (const d of diasPeriodo) {
        const p = Math.round(plan?.get(d) ?? 0);
        if (p <= 0) continue;
        const v = disp?.get(d) ?? 0;
        // Dia de maior planejado; empate → o de menor disponível (pior caso).
        if (!melhor || p > melhor.p || (p === melhor.p && v < melhor.v)) melhor = { d, p, v };
      }
      if (melhor)
        out.push({ funcao: l.funcao, pico: melhor.p, picoEm: melhor.d, disponivel: melhor.v, falta: Math.max(0, melhor.p - melhor.v) });
    }
    return out.sort((a, b) => b.falta - a.falta || a.funcao.localeCompare(b.funcao, "pt-BR"));
  }, [linhas, planejado, disponivel, diasPeriodo]);
  const totalFalta = faltas.reduce((s, f) => s + f.falta, 0);
  const maiorFalta = faltas[0]?.falta || 1;
  const comFalta = faltas.filter((f) => f.falta > 0).length;

  if (!porSemana.length && !diasPeriodo.length) return null;

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b bg-gradient-to-r from-slate-900 to-slate-700 px-5 py-4 text-white">
        <h3 className="text-sm font-semibold tracking-wide">NECESSIDADE DE MÃO DE OBRA x BACK</h3>
        {diasPeriodo.length > 0 && (
          <p className="text-xs text-white/70">
            Período {ddmm(diasPeriodo[0])} a {ddmm(diasPeriodo[diasPeriodo.length - 1])} ·{" "}
            {diasPeriodo.length} dias
          </p>
        )}
      </div>

      <div className="space-y-5 p-5">
        {porSemana.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Por semana. Barra da esquerda: necessidade = apontadas a bordo + falta de fixos. Barra da
              direita: back necessário (1 por posição) = com cobertura (Disponível, Na Base ou Programado
              livres) + pendente. Linha preta: necessidade total.
            </p>
            <ChartContainer config={config} className="aspect-auto h-[320px] w-full">
              <ComposedChart data={porSemana} margin={{ top: 20, right: 8, bottom: 4, left: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="rotulo" tickLine={false} axisLine={false} tick={{ fontSize: 10 }}
                  interval={0} angle={-45} textAnchor="end" height={44} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                <ChartTooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const s = payload[0].payload as (typeof porSemana)[number];
                    return (
                      <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-md">
                        <p className="font-semibold">Semana {s.rotulo}</p>
                        <p>Necessidade: {s.necessidade}</p>
                        <p>Apontadas: {s.apontadas}</p>
                        <p className="text-red-600">Falta fixos: {s.faltaFixos}</p>
                        <p>Back com cobertura: {s.backCoberto}</p>
                        <p className="text-amber-600">Back pendente: {s.backPendente}</p>
                      </div>
                    );
                  }}
                />
                <ChartLegend verticalAlign="bottom" content={<ChartLegendContent />} />
                <Bar dataKey="apontadas" stackId="fixo" fill="var(--color-apontadas)" />
                <Bar dataKey="faltaFixos" stackId="fixo" fill="var(--color-faltaFixos)" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="faltaFixos" position="top" formatter={semZero}
                    style={{ fontSize: 10, fontWeight: 700, fill: "#DC2626" }} />
                </Bar>
                <Bar dataKey="backCoberto" stackId="back" fill="var(--color-backCoberto)" />
                <Bar dataKey="backPendente" stackId="back" fill="var(--color-backPendente)" radius={[4, 4, 0, 0]}>
                  <LabelList dataKey="backPendente" position="top" formatter={semZero}
                    style={{ fontSize: 10, fontWeight: 700, fill: "#B45309" }} />
                </Bar>
                <Line dataKey="necessidade" stroke="var(--color-necessidade)" strokeWidth={1.5}
                  dot={{ r: 2 }} isAnimationActive={false} />
              </ComposedChart>
            </ChartContainer>
          </div>
        )}

        {diasPeriodo.length > 0 && (
          <div className="space-y-3 border-t pt-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h4 className="text-sm font-semibold">Onde falta gente no pico</h4>
                <p className="text-xs text-muted-foreground">
                  <b>Pico</b>: maior M.O planejada da função num dia do período ·{" "}
                  <b>Disponível</b>: coluna M.O Disponível nesse dia · <b>Falta</b> = Pico − Disponível (0 = completo)
                </p>
              </div>
              <div className="flex gap-2">
                <div className="rounded-lg border bg-red-50 px-3 py-1.5 text-center">
                  <p className="text-lg font-bold leading-tight text-red-700 tabular-nums">{totalFalta}</p>
                  <p className="text-[10px] uppercase tracking-wide text-red-700/80">pessoas faltando</p>
                </div>
                <div className="rounded-lg border bg-muted/50 px-3 py-1.5 text-center">
                  <p className="text-lg font-bold leading-tight tabular-nums">{comFalta}</p>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground">funções com falta</p>
                </div>
              </div>
            </div>

            {faltas.length === 0 ? (
              <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
                Nenhuma função com M.O planejada neste período.
              </p>
            ) : (
              <div className="overflow-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/70 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-semibold">Função</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Pico</th>
                      <th className="px-4 py-2.5 text-right font-semibold">Disponível</th>
                      <th className="w-[38%] px-4 py-2.5 text-left font-semibold">Falta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {faltas.map((f, i) => (
                      <tr key={f.funcao} className={`border-t ${i % 2 ? "bg-muted/20" : ""} hover:bg-muted/40`}>
                        <td className="px-4 py-2 font-medium">{f.funcao}</td>
                        <td className="px-4 py-2 text-right tabular-nums">
                          {f.pico}
                          <span className="ml-1.5 text-[10px] text-muted-foreground">em {ddmm(f.picoEm)}</span>
                        </td>
                        <td className="px-4 py-2 text-right tabular-nums">{f.disponivel}</td>
                        <td className="px-4 py-2">
                          <div className="flex items-center gap-2">
                            <span className={`w-8 text-right font-bold tabular-nums ${f.falta ? "text-red-700" : "text-green-700"}`}>{f.falta}</span>
                            {f.falta > 0 ? (
                              <div className="h-2 flex-1 overflow-hidden rounded-full bg-red-100">
                                <div className="h-full rounded-full bg-red-500"
                                  style={{ width: `${Math.max(4, (f.falta / maiorFalta) * 100)}%` }} />
                              </div>
                            ) : (
                              <span className="text-[11px] text-green-700">completo</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
