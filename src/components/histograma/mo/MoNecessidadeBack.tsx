import { useMemo } from "react";
import { Card } from "@/components/ui/card";

// "Onde falta gente no pico" (pedido 2026-12-01; substitui o quadro Necessidade x Back).
// Por função, no período De/Até (de hoje em diante):
// - Pico       = maior M.O planejada num dia (mesma base do Detalhamento – Planejado).
// - Disponível = coluna M.O Disponível do Detalhamento nesse dia (com ajustes manuais).
// - Falta      = Pico − Disponível. Só aparecem funções com falta.

interface Props {
  linhas: { chave: string; funcao: string; sem: boolean }[];
  planejado: Map<string, { porDia: Map<string, number> }>;
  disponivel: Map<string, { porDia: Map<string, number | null> }>;
  hoje: string;
  /** Dias do filtro De/Até do Detalhamento. */
  dias: string[];
}

const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

export function MoNecessidadeBack({ linhas, planejado, disponivel, hoje, dias }: Props) {
  const diasPeriodo = useMemo(() => dias.filter((d) => d >= hoje), [dias, hoje]);
  const faltas = useMemo(() => {
    const out: { funcao: string; pico: number; picoEm: string; disponivel: number; falta: number }[] = [];
    for (const l of linhas) {
      if (l.sem) continue;
      const plan = planejado.get(l.chave)?.porDia;
      const disp = disponivel.get(l.chave)?.porDia;
      let melhor: { d: string; p: number; disp: number } | null = null;
      for (const d of diasPeriodo) {
        const p = Math.round(plan?.get(d) ?? 0);
        if (p <= 0) continue;
        const v = disp?.get(d) ?? 0;
        // Dia de maior planejado; empate → o de menor disponível (pior caso).
        if (!melhor || p > melhor.p || (p === melhor.p && v < melhor.disp)) melhor = { d, p, disp: v };
      }
      if (!melhor) continue;
      const falta = melhor.p - melhor.disp;
      if (falta > 0)
        out.push({ funcao: l.funcao, pico: melhor.p, picoEm: melhor.d, disponivel: melhor.disp, falta });
    }
    return out.sort((a, b) => b.falta - a.falta || a.funcao.localeCompare(b.funcao, "pt-BR"));
  }, [linhas, planejado, disponivel, diasPeriodo]);

  if (!diasPeriodo.length) return null;

  return (
    <Card className="space-y-3 border-dashed p-4">
      <div>
        <h3 className="text-sm font-semibold">Onde falta gente no pico</h3>
        <p className="text-xs text-muted-foreground">
          Período {ddmm(diasPeriodo[0])} a {ddmm(diasPeriodo[diasPeriodo.length - 1])}. <b>Pico</b>: maior
          M.O planejada da função num dia do período. <b>Disponível</b>: coluna M.O Disponível nesse dia.
          <b> Falta</b> = Pico − Disponível. Só aparecem funções com falta.
        </p>
      </div>
      {faltas.length === 0 ? (
        <p className="text-xs text-green-700">Nenhuma função com falta no pico deste período.</p>
      ) : (
        <div className="overflow-auto rounded border">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="px-3 py-2 text-left">Função</th>
                <th className="px-3 py-2 text-right">Pico</th>
                <th className="px-3 py-2 text-right">Disponível</th>
                <th className="px-3 py-2 text-right">Falta</th>
              </tr>
            </thead>
            <tbody>
              {faltas.map((f) => (
                <tr key={f.funcao} className="border-t">
                  <td className="px-3 py-1.5 font-medium">{f.funcao}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums" title={`Pico em ${ddmm(f.picoEm)}`}>
                    {f.pico}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{f.disponivel}</td>
                  <td className="px-3 py-1.5 text-right font-bold tabular-nums text-red-700">{f.falta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
