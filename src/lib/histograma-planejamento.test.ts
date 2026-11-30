import { describe, expect, it } from "vitest";
import {
  montarHistogramaPlanejamento,
  statusFuturoPelasDatas,
  statusHPDoTexto,
  type LinhaPlanejamentoHP,
} from "./histograma-planejamento";

const linha = (p: Partial<LinhaPlanejamentoHP>): LinhaPlanejamentoHP => ({
  nome: "FULANO",
  matricula: "1",
  status: "PROGRAMADO",
  unidade: "BRAVO",
  bsp: "25-1031",
  funcao: "CALDEIREIRO",
  embarque: null,
  desembarque: null,
  duracao_embarque_dias: null,
  folga_inicio: null,
  folga_fim: null,
  ferias_inicio: null,
  ferias_fim: null,
  programado_1: null,
  programado_2: null,
  ...p,
});

describe("statusHPDoTexto", () => {
  it("mapeia os status digitados", () => {
    expect(statusHPDoTexto("EMBARCADO")).toBe("E");
    expect(statusHPDoTexto("BLOQUEIO - BASE - HENRIQUE")).toBe("BBH");
    expect(statusHPDoTexto("BASE HENRIQUE")).toBe("BH");
    expect(statusHPDoTexto("INDISPONIVEL")).toBe("IND");
    expect(statusHPDoTexto("CASA")).toBe("CASA");
    expect(statusHPDoTexto("Em treinamento")).toBe("TR");
    expect(statusHPDoTexto("TERCEIRIZADO")).toBeNull();
    expect(statusHPDoTexto("")).toBeNull();
  });
});

describe("statusFuturoPelasDatas", () => {
  it("Embarcado até o desembarque, depois folga", () => {
    const r = linha({
      status: "EMBARCADO",
      embarque: "2026-11-10",
      desembarque: "2026-11-24",
      folga_inicio: "2026-11-25",
      folga_fim: "2026-12-08",
    });
    expect(statusFuturoPelasDatas(r, "2026-11-24")).toBe("E");
    expect(statusFuturoPelasDatas(r, "2026-11-25")).toBe("F");
    expect(statusFuturoPelasDatas(r, "2026-12-09")).toBeNull();
  });
  it("Programado 1 por Duração dias", () => {
    const r = linha({ programado_1: "2026-12-01", duracao_embarque_dias: 14 });
    expect(statusFuturoPelasDatas(r, "2026-12-14")).toBe("P");
    expect(statusFuturoPelasDatas(r, "2026-12-15")).toBeNull();
  });
  it("status parado segue como está", () => {
    expect(statusFuturoPelasDatas(linha({ status: "BASE HENRIQUE" }), "2027-01-10")).toBe("BH");
  });
});

describe("montarHistogramaPlanejamento", () => {
  it("passado pela foto, hoje pela lista, futuro pelas datas", () => {
    const viva = [linha({ status: "EMBARCADO", embarque: "2026-11-18", desembarque: "2026-11-21" })];
    const fotos = [
      { snapshot_date: "2026-11-17", colaborador_nome: "Fulano", status: "PROGRAMADO", unidade: "BRAVO", bsp: null, funcao: null },
      { snapshot_date: "2026-11-17", colaborador_nome: "SAIU", status: "FOLGA", unidade: null, bsp: null, funcao: "PINTOR" },
    ];
    const [fulano, saiu] = montarHistogramaPlanejamento(
      viva,
      fotos,
      ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-22"],
      "2026-11-19",
    );
    expect(fulano.nome).toBe("FULANO");
    expect(fulano.dias.get("2026-11-16")).toBeUndefined(); // antes da 1ª foto
    expect(fulano.dias.get("2026-11-17")?.status).toBe("P");
    expect(fulano.dias.get("2026-11-18")?.status).toBe("P"); // dia sem foto → foto anterior
    expect(fulano.dias.get("2026-11-19")?.fonte).toBe("hoje");
    expect(fulano.dias.get("2026-11-22")).toBeUndefined(); // depois do desembarque, sem folga
    expect(saiu.funcao).toBe("PINTOR");
  });
});
