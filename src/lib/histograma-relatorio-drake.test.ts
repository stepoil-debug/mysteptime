import { describe, expect, it } from "vitest";
import type { ComputedStatus } from "./histogramaNovo";
import type { TrechoHistograma } from "./histograma-relatorio-periodos";
import { atividadesNoFormatoDrake } from "./histograma-relatorio-drake";

const t = (status: ComputedStatus, de: number, ate: number, unidade: string | null = null, bsp: string | null = null): TrechoHistograma => ({
  status,
  inicio: `2026-11-${String(de).padStart(2, "0")}`,
  fim: `2026-11-${String(ate).padStart(2, "0")}`,
  unidade,
  bsp,
});

describe("atividadesNoFormatoDrake", () => {
  it("junta FI + E + DES(c/ BSP) + FI + E do mesmo BSP e anexa o hotel anterior", () => {
    const r = atividadesNoFormatoDrake([
      t("DDN", 1, 2, "ALEXANDRE GUSMÃO"),
      t("FIH", 3, 3, "FPSO ESPIRITO SANTO"),
      t("FI", 4, 10, "FPSO ESPIRITO SANTO", "26-1018"),
      t("F", 11, 13, "BASE"),
      t("FI", 14, 14, "BRAVO", "26-593"),
      t("E", 15, 15, "BRAVO", "26-593"),
      t("DES", 16, 16, "BRAVO", "26-593"),
      t("FI", 17, 22, "BRAVO", "26-593"),
      t("E", 23, 25, "BRAVO", "26-593"),
      t("DES", 26, 26, "BASE"),
    ]);
    expect(r).toEqual([
      { principal: "EMBARQUE", extra: "HOTEL - 03/11", unidade: "FPSO ESPIRITO SANTO", bsp: "26-1018", inicio: "2026-11-04", fim: "2026-11-10", dias: 7 },
      { principal: "EMBARQUE", extra: "", unidade: "BRAVO", bsp: "26-593", inicio: "2026-11-14", fim: "2026-11-25", dias: 12 },
    ]);
  });

  it("cancelamento sem embarque em seguida vira linha própria; férias/atestado não entram", () => {
    const r = atividadesNoFormatoDrake([
      t("FE", 1, 5),
      t("FIC", 20, 20, "CDI - CIDADE ILHA BELA"),
      t("AT", 21, 22),
      t("FI", 27, 29, "PCH-1", "26-893-01"),
      t("E", 30, 30, "PCH-1", "26-893-01"),
    ]);
    expect(r.map((l) => [l.principal, l.extra, l.inicio, l.dias])).toEqual([
      ["", "EMBARQUE CANCELADO - 20/11", "2026-11-20", 1],
      ["EMBARQUE", "", "2026-11-27", 4],
    ]);
  });

  it("trabalho externo (inclui FI Trabalho Externo) e hotel de vários dias", () => {
    const r = atividadesNoFormatoDrake([
      t("TE", 3, 6, "SEPETIBA"),
      t("FIE", 7, 7, "SEPETIBA"),
      t("HTL", 9, 11, "DEEP BLUE"),
      t("E", 12, 20, "DEEP BLUE", "26-894"),
    ]);
    expect(r.map((l) => [l.principal, l.extra, l.inicio, l.fim])).toEqual([
      ["TRABALHO EXTERNO", "", "2026-11-03", "2026-11-07"],
      ["EMBARQUE", "HOTEL - 09/11 A 11/11", "2026-11-12", "2026-11-20"],
    ]);
  });
});
