import { describe, expect, it } from "vitest";
import { computeDayStatus, type HistNovoPeriodo } from "./histogramaNovo";
import { trechosDoHistograma } from "./histograma-relatorio-periodos";

const periodo = (p: Partial<HistNovoPeriodo>): HistNovoPeriodo => ({
  id: Math.random().toString(36),
  colaborador_id: "c1",
  unidade_operacional: null,
  centro_de_custo: null,
  bsp: null,
  tipo: "E",
  data_inicio: "2026-11-01",
  data_fim: "2026-11-01",
  dias: null,
  origem: "drake",
  created_at: "2026-11-01T00:00:00Z",
  ...p,
});

const dias = (de: number, ate: number) =>
  Array.from({ length: ate - de + 1 }, (_, i) => `2026-11-${String(de + i).padStart(2, "0")}`);

describe("trechosDoHistograma", () => {
  it("junta dias seguidos com o mesmo status, unidade e BSP", () => {
    const periodos = [
      periodo({ tipo: "E", data_inicio: "2026-11-01", data_fim: "2026-11-05", unidade_operacional: "BRAVO", bsp: "BSP 25-1031" }),
      periodo({ tipo: "E", data_inicio: "2026-11-06", data_fim: "2026-11-07", unidade_operacional: "DEEP BLUE", bsp: "26-894" }),
      periodo({ tipo: "F", data_inicio: "2026-11-08", data_fim: "2026-11-10" }),
    ];
    const t = trechosDoHistograma(periodos, dias(1, 10));
    expect(t.map((x) => [x.inicio, x.fim, x.unidade, x.bsp])).toEqual([
      ["2026-11-01", "2026-11-05", "BRAVO", "25-1031"],
      ["2026-11-06", "2026-11-07", "DEEP BLUE", "26-894"],
      ["2026-11-08", "2026-11-10", null, null],
    ]);
    expect(t[0].status).toBe(computeDayStatus(periodos, "2026-11-01").status);
    expect(t[2].status).toBe(computeDayStatus(periodos, "2026-11-08").status);
  });

  it("intervalo vazio não gera linha", () => {
    expect(trechosDoHistograma([], [])).toEqual([]);
  });
});
