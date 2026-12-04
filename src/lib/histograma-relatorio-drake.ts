// Relatório do Histograma no layout do relatório DRAKE (pedido 2026-12-04): uma linha por
// atividade principal (Embarque / Trabalho Externo) com o período da atividade, mais a coluna
// "Atividade Extra" (Hotel / Embarque Cancelado com as datas). Puro — ver o .test.ts.
// Regras:
// - EMBARQUE = dias seguidos de Embarcado, Dobra e Folga Indenizada no mesmo BSP; Desembarque
//   com BSP só "costura" o ciclo (não estende o término); término = último E/DB/FI.
// - TRABALHO EXTERNO = Trabalho Externo + Folga Indenizada Trabalho Externo (mesma unidade, seguidos).
// - Extras: Hotel/Folga Indenizada Hotel → "HOTEL"; Embarque Cancelado/FI Cancelamento →
//   "EMBARQUE CANCELADO". Vão na atividade que começa até 3 dias depois na mesma unidade
//   (Hotel também na atividade em curso); sem atividade, viram linha própria.
// - Férias, Atestado, Folga, Standby etc. não entram.
import type { ComputedStatus } from "./histogramaNovo";
import type { TrechoHistograma } from "./histograma-relatorio-periodos";

export type AtividadePrincipal = "EMBARQUE" | "TRABALHO EXTERNO" | "";

export interface LinhaAtividadeDrake {
  principal: AtividadePrincipal;
  extra: string;
  unidade: string | null;
  bsp: string | null;
  inicio: string; // ISO yyyy-mm-dd
  fim: string;
  dias: number;
}

const EMB: ComputedStatus[] = ["E", "DB", "FI", "DES"];
const TEXT: ComputedStatus[] = ["TE", "FIE"];
const HOTEL: ComputedStatus[] = ["HTL", "FIH"];
const CANC: ComputedStatus[] = ["CANC", "FIC"];

const diaMs = 86_400_000;
const toMs = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const difDias = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / diaMs);
const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

interface Ativ {
  principal: AtividadePrincipal;
  unidade: string | null;
  bsp: string | null;
  inicio: string;
  fim: string;
  fimBruto: string;
  extras: string[];
}

export function atividadesNoFormatoDrake(trechos: TrechoHistograma[]): LinhaAtividadeDrake[] {
  const ativs: Ativ[] = [];
  const extras: { tipo: string; unidade: string | null; inicio: string; fim: string }[] = [];

  for (const t of trechos) {
    const ultima = ativs[ativs.length - 1];
    if (EMB.includes(t.status) && t.bsp) {
      const define = t.status !== "DES";
      if (
        ultima &&
        ultima.principal === "EMBARQUE" &&
        ultima.bsp === t.bsp &&
        difDias(ultima.fimBruto, t.inicio) <= 1
      ) {
        ultima.fimBruto = t.fim;
        if (define) ultima.fim = t.fim;
      } else if (define) {
        ativs.push({ principal: "EMBARQUE", unidade: t.unidade, bsp: t.bsp, inicio: t.inicio, fim: t.fim, fimBruto: t.fim, extras: [] });
      }
    } else if (TEXT.includes(t.status)) {
      if (
        ultima &&
        ultima.principal === "TRABALHO EXTERNO" &&
        ultima.unidade === t.unidade &&
        difDias(ultima.fim, t.inicio) <= 1
      ) {
        ultima.fim = ultima.fimBruto = t.fim;
      } else {
        ativs.push({ principal: "TRABALHO EXTERNO", unidade: t.unidade, bsp: null, inicio: t.inicio, fim: t.fim, fimBruto: t.fim, extras: [] });
      }
    } else if (HOTEL.includes(t.status) || CANC.includes(t.status)) {
      extras.push({ tipo: HOTEL.includes(t.status) ? "HOTEL" : "EMBARQUE CANCELADO", unidade: t.unidade, inicio: t.inicio, fim: t.fim });
    }
  }

  const linhasSoExtra: Ativ[] = [];
  for (const e of extras) {
    let alvo = ativs.find((a) => a.unidade === e.unidade && difDias(e.fim, a.inicio) >= 0 && difDias(e.fim, a.inicio) <= 3);
    if (!alvo && e.tipo === "HOTEL")
      alvo = ativs.find((a) => a.unidade === e.unidade && a.inicio <= e.inicio && difDias(a.fim, e.inicio) <= 1);
    const texto = `${e.tipo} - ${e.inicio === e.fim ? ddmm(e.inicio) : `${ddmm(e.inicio)} A ${ddmm(e.fim)}`}`;
    if (alvo) alvo.extras.push(texto);
    else linhasSoExtra.push({ principal: "", unidade: e.unidade, bsp: null, inicio: e.inicio, fim: e.fim, fimBruto: e.fim, extras: [texto] });
  }

  return [...ativs, ...linhasSoExtra]
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .map((a) => ({
      principal: a.principal,
      extra: a.extras.join(" / "),
      unidade: a.unidade,
      bsp: a.bsp,
      inicio: a.inicio,
      fim: a.fim,
      dias: difDias(a.inicio, a.fim) + 1,
    }));
}

