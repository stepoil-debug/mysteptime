// "Histograma Planejamento" (pedido dela, 2026-11-19): o mesmo histograma por colaborador × dia
// do Histograma Offshore, mas montado SÓ pelo Planejamento de Embarque (não pelo Drake). Puro —
// ver histograma-planejamento.test.ts.
//
// De onde vem o status de cada dia:
// - Dias que já passaram: a foto diária do Planejamento (planejamento_embarque_snapshots, tirada
//   1x por dia desde 22/09/2026) daquele dia — num dia sem foto, a foto anterior mais recente
//   (mesma regra dos gráficos mensais do Dashboard). Antes da 1ª foto: sem dado (célula vazia).
// - Hoje: a lista atual do Planejamento (Status digitado).
// - Próximos dias: projeção pelas datas da lista atual, nesta ordem de prioridade:
//   Férias (Início/Fim Férias) > Embarque–Desembarque (Embarcado se o Status for Embarcado,
//   senão Programado) > Programado 1 (e Programado 2, quando for data) por "Duração" dias >
//   Folga (Início/Fim Folga). Sem data cobrindo o dia: Embarcado sem Desembarque segue
//   Embarcado; status "parados" (Base, Bloqueios, Indisponível, Casa, Disponível, Afastamento…)
//   seguem como estão; o resto fica vazio (não dá pra saber).
// Terceirizado fica fora (igual a todas as contagens do Planejamento).
import { criarBuscaFotoDoDia } from "./histograma/dashboard-planning-source";
import { classificarStatusPlanejamento, palavrasStatus } from "./dashboard-status-planejamento";

export type StatusHP =
  | "E"
  | "P"
  | "F"
  | "TE"
  | "DISP"
  | "BASE"
  | "BH"
  | "BBH"
  | "BT"
  | "BRH"
  | "FE"
  | "AT"
  | "AFA"
  | "IND"
  | "CASA"
  | "TR"
  | "OUT";

export const STATUS_HP_ORDEM: StatusHP[] = [
  "E",
  "P",
  "F",
  "TE",
  "DISP",
  "BASE",
  "BH",
  "BBH",
  "BT",
  "BRH",
  "FE",
  "AT",
  "AFA",
  "IND",
  "CASA",
  "TR",
  "OUT",
];

// Cores iguais às do Histograma Offshore onde o status existe lá; os Bloqueados em vermelho
// (mesma família da rosquinha "Bloqueados Henrique" do Dashboard).
export const STATUS_HP: Record<StatusHP, { sigla: string; label: string; cor: string }> = {
  E: { sigla: "E", label: "Embarcado", cor: "#1D9E75" },
  P: { sigla: "P", label: "Programado", cor: "#d1d5db" },
  F: { sigla: "F", label: "Folga", cor: "#E8DCC0" },
  TE: { sigla: "TE", label: "Trabalho Externo", cor: "#BA7517" },
  DISP: { sigla: "D", label: "Disponível", cor: "#e2e8f0" },
  BASE: { sigla: "B", label: "Na Base", cor: "#0d9488" },
  BH: { sigla: "BH", label: "Base Henrique", cor: "#7f1d1d" },
  BBH: { sigla: "BBH", label: "Bloqueio - Base - Henrique", cor: "#b91c1c" },
  BT: { sigla: "BT", label: "Bloqueio Temporário", cor: "#ef4444" },
  BRH: { sigla: "BRH", label: "Bloqueio RH", cor: "#991B1B" },
  FE: { sigla: "FE", label: "Férias", cor: "#378ADD" },
  AT: { sigla: "AT", label: "Atestado", cor: "#EF9F27" },
  AFA: { sigla: "AF", label: "Afastamento", cor: "#F5C77E" },
  IND: { sigla: "I", label: "Indisponível", cor: "#6b7280" },
  CASA: { sigla: "C", label: "Casa", cor: "#97C459" },
  TR: { sigla: "TR", label: "Treinamento", cor: "#A78BFA" },
  OUT: { sigla: "O", label: "Outros", cor: "#cbd5e1" },
};

/** Status digitado → sigla do histograma; null = Terceirizado (fora) ou vazio. */
export function statusHPDoTexto(
  status: string | null | undefined,
  rhBloqueado = false,
): StatusHP | null {
  if (!rhBloqueado && !(status ?? "").trim()) return null;
  const b = classificarStatusPlanejamento(status, rhBloqueado);
  switch (b) {
    case "embarcado":
      return "E";
    case "programado":
      return "P";
    case "folga":
      return "F";
    case "trabalhoExterno":
      return "TE";
    case "standBy":
      return "DISP";
    case "naBase":
      return "BASE";
    case "baseHenrique":
      return "BH";
    case "bloqueioBaseHenrique":
      return "BBH";
    case "bloqueioTemporario":
      return "BT";
    case "bloqueioRH":
      return "BRH";
    case "ferias":
      return "FE";
    case "atestado":
      return "AT";
    case "afastamento":
      return "AFA";
    case "indisponivel":
      return "IND";
    case "terceirizado":
      return null;
    default: {
      const p = palavrasStatus(status);
      if (p.join(" ") === "CASA") return "CASA";
      if (p.some((w) => w.startsWith("TREINAMENTO") || w.startsWith("QUALIFICACAO"))) return "TR";
      return "OUT";
    }
  }
}

// Status que não seguem um ciclo de datas: no futuro sem data, a pessoa continua como está.
const PARADOS = new Set<StatusHP>([
  "DISP",
  "BASE",
  "BH",
  "BBH",
  "BT",
  "BRH",
  "AFA",
  "IND",
  "CASA",
  "TR",
  "OUT",
]);

export interface LinhaPlanejamentoHP {
  nome: string;
  matricula: string | null;
  status: string | null;
  rh_bloqueado?: boolean;
  unidade: string | null;
  bsp: string | null;
  funcao: string | null;
  embarque: string | null;
  desembarque: string | null;
  duracao_embarque_dias: number | null;
  folga_inicio: string | null;
  folga_fim: string | null;
  ferias_inicio: string | null;
  ferias_fim: string | null;
  programado_1: string | null;
  programado_2: string | null;
}

export interface FotoPlanejamentoHP {
  snapshot_date: string;
  colaborador_nome: string;
  status: string | null;
  unidade: string | null;
  bsp: string | null;
  funcao: string | null;
}

export interface DiaHP {
  status: StatusHP;
  /** Texto do Status como estava digitado (ou "planejado pelas datas" no futuro). */
  texto: string;
  unidade: string | null;
  bsp: string | null;
  fonte: "foto" | "hoje" | "datas";
}

export interface PessoaHP {
  chave: string;
  nome: string;
  matricula: string | null;
  funcao: string | null;
  unidade: string | null;
  bsp: string | null;
  dias: Map<string, DiaHP>;
}

export const chaveNomeHP = (nome: string) =>
  nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();

const addDias = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dataIso = (v: string | null | undefined) => {
  const m = /^(\d{4}-\d{2}-\d{2})/.exec((v ?? "").trim());
  return m ? m[1] : null;
};
const dentro = (dia: string, ini: string | null, fim: string | null) =>
  !!ini && !!fim && ini <= dia && dia <= fim;

/** Status projetado pelas datas da lista atual, para um dia DEPOIS de hoje. */
export function statusFuturoPelasDatas(r: LinhaPlanejamentoHP, dia: string): StatusHP | null {
  const atual = statusHPDoTexto(r.status, r.rh_bloqueado);
  if (atual === null) return null;
  if (dentro(dia, dataIso(r.ferias_inicio), dataIso(r.ferias_fim))) return "FE";
  const emb = dataIso(r.embarque);
  const des = dataIso(r.desembarque);
  if (emb && des && dentro(dia, emb, des)) return atual === "E" ? "E" : "P";
  const duracao = r.duracao_embarque_dias && r.duracao_embarque_dias > 0 ? r.duracao_embarque_dias : 1;
  for (const prog of [dataIso(r.programado_1), dataIso(r.programado_2)]) {
    if (prog && dentro(dia, prog, addDias(prog, duracao - 1))) return "P";
  }
  if (dentro(dia, dataIso(r.folga_inicio), dataIso(r.folga_fim))) return "F";
  if (atual === "E" && !des && (!emb || emb <= dia)) return "E";
  if (PARADOS.has(atual)) return atual;
  return null;
}

export function montarHistogramaPlanejamento(
  viva: LinhaPlanejamentoHP[],
  fotos: FotoPlanejamentoHP[],
  dias: string[],
  hoje: string,
): PessoaHP[] {
  const fotoDoDia = criarBuscaFotoDoDia(fotos);
  const pessoas = new Map<string, PessoaHP>();
  const pessoa = (nome: string) => {
    const chave = chaveNomeHP(nome);
    let p = pessoas.get(chave);
    if (!p) {
      p = {
        chave,
        nome: nome.trim(),
        matricula: null,
        funcao: null,
        unidade: null,
        bsp: null,
        dias: new Map(),
      };
      pessoas.set(chave, p);
    }
    return p;
  };
  // Cadastro atual (função/unidade/BSP/matrícula) vem da lista viva.
  for (const r of viva) {
    if (!r.nome?.trim()) continue;
    const p = pessoa(r.nome);
    p.nome = r.nome.trim();
    p.matricula = r.matricula?.trim() || null;
    p.funcao = r.funcao?.trim() || null;
    p.unidade = r.unidade?.trim() || null;
    p.bsp = r.bsp?.trim() || null;
  }
  const vivaPorChave = new Map(viva.filter((r) => r.nome?.trim()).map((r) => [chaveNomeHP(r.nome), r]));

  for (const dia of dias) {
    if (dia < hoje) {
      const foto = fotoDoDia(dia);
      if (!foto) continue;
      for (const f of foto) {
        const status = statusHPDoTexto(f.status);
        if (!status || !f.colaborador_nome?.trim()) continue;
        const p = pessoa(f.colaborador_nome);
        if (!vivaPorChave.has(p.chave)) {
          // Quem saiu do Planejamento: cadastro pela foto mais recente que aparecer.
          p.funcao = f.funcao?.trim() || p.funcao;
          p.unidade = f.unidade?.trim() || p.unidade;
          p.bsp = f.bsp?.trim() || p.bsp;
        }
        p.dias.set(dia, {
          status,
          texto: f.status?.trim() ?? "",
          unidade: f.unidade?.trim() || null,
          bsp: f.bsp?.trim() || null,
          fonte: "foto",
        });
      }
      continue;
    }
    for (const r of viva) {
      if (!r.nome?.trim()) continue;
      const status =
        dia === hoje ? statusHPDoTexto(r.status, r.rh_bloqueado) : statusFuturoPelasDatas(r, dia);
      if (!status) continue;
      pessoa(r.nome).dias.set(dia, {
        status,
        texto: dia === hoje ? (r.status?.trim() ?? "") : "planejado pelas datas",
        unidade: r.unidade?.trim() || null,
        bsp: r.bsp?.trim() || null,
        fonte: dia === hoje ? "hoje" : "datas",
      });
    }
  }

  return Array.from(pessoas.values())
    .filter((p) => p.dias.size > 0)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
