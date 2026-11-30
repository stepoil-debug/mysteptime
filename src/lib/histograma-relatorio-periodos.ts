// Relatório exportado do Histograma Offshore (pedido dela, 2026-11-30): uma linha por trecho
// seguido de dias com o mesmo status (e mesma unidade/BSP) dentro do De/Até da grade — o
// mesmo status que cada célula mostra (computeDayStatus). Puro — ver o .test.ts.
import {
  bspDoPeriodo,
  chaveBsp,
  computeDayStatus,
  type ComputedStatus,
  type HistNovoPeriodo,
} from "./histogramaNovo";

export interface TrechoHistograma {
  status: ComputedStatus;
  inicio: string;
  fim: string;
  unidade: string | null;
  bsp: string | null;
}

export function trechosDoHistograma(periodos: HistNovoPeriodo[], dias: string[]): TrechoHistograma[] {
  const trechos: TrechoHistograma[] = [];
  for (const dia of dias) {
    const r = computeDayStatus(periodos, dia);
    const unidade = r.periodo?.unidade_operacional?.trim() || null;
    const bspBruta = r.periodo ? bspDoPeriodo(r.periodo) : null;
    const bsp = bspBruta ? chaveBsp(bspBruta) : null;
    const ultimo = trechos[trechos.length - 1];
    if (ultimo && ultimo.status === r.status && ultimo.unidade === unidade && ultimo.bsp === bsp) {
      ultimo.fim = dia;
    } else {
      trechos.push({ status: r.status, inicio: dia, fim: dia, unidade, bsp });
    }
  }
  return trechos;
}
