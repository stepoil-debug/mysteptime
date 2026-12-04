// Sub-aba "Histograma Planejamento" (pedido dela, 2026-11-19): mesmo visual do Histograma do
// Histograma Offshore (grade colaborador × dia, com De/Até, filtros e legenda clicável, e a
// visão "Por colaborador" do ano), mas montada SÓ pelo Planejamento de Embarque — ver as regras
// em src/lib/histograma-planejamento.ts.
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useTableSort } from "@/components/SortableTableHead";
import { StringMultiCombobox } from "@/components/histograma/HistogramaOffshoreNovo";
import {
  usePlanejamentoEmbarqueQuery,
  usePlanejamentoEmbarqueSnapshotsQuery,
} from "@/components/histograma/PlanejamentoEmbarqueTab";
import {
  buildYearDates,
  chaveBsp,
  generateDateRange,
  getContrastText,
  groupDatesByMonth,
  normalizeUnidadeOperacional,
  todayStr,
  weekdayAbbr,
} from "@/lib/histogramaNovo";
import {
  montarHistogramaPlanejamento,
  STATUS_HP,
  STATUS_HP_ORDEM,
  type DiaHP,
  type PessoaHP,
  type StatusHP,
} from "@/lib/histograma-planejamento";
import { ativarComTeclado } from "@/lib/teclado";

const VAZIO = "#f8fafc";

function inicioMes() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}
function fimProximoMes() {
  const d = new Date();
  d.setMonth(d.getMonth() + 2);
  d.setDate(0);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const fmtBr = (d: string) => d.split("-").reverse().join("/");
const unidadeCanon = (u: string | null) =>
  u ? (normalizeUnidadeOperacional(u) ?? u.trim().toUpperCase()) : null;

// Dia futuro: mesma cor, mais apagada (igual ao Histograma Offshore).
function apagarFuturo(cor: string, dia: string, hoje: string) {
  if (dia <= hoje) return cor;
  const h = cor.replace("#", "");
  if (h.length !== 6) return cor;
  const c = (i: number) =>
    Math.round(parseInt(h.slice(i, i + 2), 16) + (255 - parseInt(h.slice(i, i + 2), 16)) * 0.55)
      .toString(16)
      .padStart(2, "0");
  return `#${c(0)}${c(2)}${c(4)}`;
}

function Celula({
  dia,
  info,
  hoje,
  nome,
  grande = false,
  esmaecida = false,
}: {
  dia: string;
  info: DiaHP | undefined;
  hoje: string;
  nome?: string;
  grande?: boolean;
  esmaecida?: boolean;
}) {
  const cor = info ? apagarFuturo(STATUS_HP[info.status].cor, dia, hoje) : VAZIO;
  const title = info
    ? `${nome ? `${nome} · ` : ""}${fmtBr(dia)} · ${STATUS_HP[info.status].label}` +
      (info.texto && info.fonte !== "datas" ? ` (${info.texto})` : "") +
      ` · Unidade: ${info.unidade ?? "—"} · BSP: ${info.bsp ?? "—"}` +
      (info.fonte === "datas" ? " · previsto pelas datas do Planejamento" : "")
    : `${nome ? `${nome} · ` : ""}${fmtBr(dia)} · sem informação no Planejamento`;
  return (
    <td className="border border-border p-0 text-center" title={title}>
      <div
        className={`${grande ? "h-7 text-[10px]" : "h-6 text-[9px]"} w-[26px] flex items-center justify-center font-bold${esmaecida ? " opacity-25" : ""}`}
        style={{ backgroundColor: cor, color: info ? getContrastText(cor) : undefined }}
      >
        {info ? STATUS_HP[info.status].sigla : ""}
      </div>
    </td>
  );
}

type Coluna = "colaborador" | "funcao" | "bsp";

function GradeGeral({
  pessoas,
  dias,
  hoje,
  filtroLugar,
}: {
  pessoas: PessoaHP[];
  dias: string[];
  hoje: string;
  filtroLugar: (d: DiaHP) => boolean;
}) {
  const { sortColumn, sortDirection, toggleSort } = useTableSort<Coluna>();
  const ordenadas = useMemo(() => {
    if (!sortColumn) return pessoas;
    const dir = sortDirection === "asc" ? 1 : -1;
    const v = (p: PessoaHP) =>
      sortColumn === "colaborador" ? p.nome : sortColumn === "funcao" ? (p.funcao ?? "") : (chaveBsp(p.bsp) ?? "");
    return [...pessoas].sort((a, b) => dir * v(a).localeCompare(v(b), "pt-BR"));
  }, [pessoas, sortColumn, sortDirection]);

  const abaixoXl = useMediaQuery("(max-width: 1279.98px)");
  const JANELA = 14;
  const [offset, setOffset] = useState(0);
  useEffect(() => setOffset(0), [dias]);
  const maxOffset = Math.max(0, dias.length - JANELA);
  const off = Math.min(offset, maxOffset);
  const visiveis = abaixoXl ? dias.slice(off, off + JANELA) : dias;

  if (dias.length === 0)
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        Selecione um intervalo De/Até válido.
      </div>
    );
  const icone = (c: Coluna) =>
    sortColumn === c ? (
      sortDirection === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
    ) : (
      <ChevronsUpDown className="h-3 w-3 opacity-40" />
    );

  return (
    <div className="space-y-1.5">
      {abaixoXl && dias.length > JANELA && (
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2"
            disabled={off === 0}
            onClick={() => setOffset(Math.max(0, off - JANELA))}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Anterior
          </Button>
          <span>
            {fmtBr(visiveis[0]).slice(0, 5)} – {fmtBr(visiveis[visiveis.length - 1]).slice(0, 5)}
            {" · "}
            {off + 1}–{off + visiveis.length} de {dias.length} dias
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2"
            disabled={off >= maxOffset}
            onClick={() => setOffset(Math.min(maxOffset, off + JANELA))}
          >
            Próximo
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
      <div className="rounded-lg border border-border overflow-auto max-h-[70vh]">
        <table className="min-w-max border-collapse text-[10px]">
          <thead className="sticky top-0 z-20">
            <tr>
              <th role="button" tabIndex={0} onKeyDown={ativarComTeclado}
                className="sticky left-0 z-30 bg-muted border border-border px-2 py-1.5 text-left font-medium min-w-[160px] cursor-pointer select-none hover:text-foreground"
                onClick={() => toggleSort("colaborador")}
              >
                <span className="inline-flex items-center gap-1">Colaborador{icone("colaborador")}</span>
              </th>
              <th role="button" tabIndex={0} onKeyDown={ativarComTeclado}
                className="sticky left-[160px] z-30 bg-muted border border-border px-1.5 py-1.5 text-left font-medium min-w-[120px] max-w-[120px] cursor-pointer select-none hover:text-foreground"
                onClick={() => toggleSort("funcao")}
              >
                <span className="inline-flex items-center gap-1">Função{icone("funcao")}</span>
              </th>
              <th role="button" tabIndex={0} onKeyDown={ativarComTeclado}
                className="sticky left-[280px] z-30 bg-muted border border-border px-1.5 py-1.5 text-left font-medium min-w-[90px] max-w-[90px] cursor-pointer select-none hover:text-foreground"
                onClick={() => toggleSort("bsp")}
                title="BSP atual no Planejamento de Embarque"
              >
                <span className="inline-flex items-center gap-1 whitespace-nowrap">BSP{icone("bsp")}</span>
              </th>
              {visiveis.map((d) => (
                <th
                  key={d}
                  className="border border-border px-0 py-1 text-center font-normal min-w-[26px] bg-muted"
                  style={d === hoje ? { backgroundColor: "#0288d1", color: "white" } : undefined}
                >
                  <div className="text-[9px]">
                    {d.slice(8)}/{d.slice(5, 7)}
                  </div>
                  <div className="text-[8px] opacity-60">{weekdayAbbr(d)}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ordenadas.map((p) => (
              <tr key={p.chave} className="hover:bg-muted/40">
                <td
                  className="sticky left-0 z-10 bg-background border border-border px-2 py-0.5 font-medium truncate max-w-[160px]"
                  title={p.matricula ? `${p.nome} · Matrícula ${p.matricula}` : p.nome}
                >
                  {p.nome}
                </td>
                <td
                  className="sticky left-[160px] z-10 bg-background border border-border px-1.5 py-0.5 text-muted-foreground truncate min-w-[120px] max-w-[120px]"
                  title={p.funcao ?? undefined}
                >
                  {p.funcao || "—"}
                </td>
                <td
                  className="sticky left-[280px] z-10 bg-background border border-border px-1.5 py-0.5 text-muted-foreground truncate min-w-[90px] max-w-[90px]"
                  title={p.bsp ?? undefined}
                >
                  {chaveBsp(p.bsp) ?? "—"}
                </td>
                {visiveis.map((d) => {
                  const info = p.dias.get(d);
                  return (
                    <Celula
                      key={d}
                      dia={d}
                      info={info}
                      hoje={hoje}
                      nome={p.nome}
                      esmaecida={!!info && !filtroLugar(info)}
                    />
                  );
                })}
              </tr>
            ))}
            {pessoas.length === 0 && (
              <tr>
                <td colSpan={3 + visiveis.length} className="py-10 text-center text-sm text-muted-foreground">
                  Nenhum colaborador com informação neste intervalo.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function GradeAno({ pessoa, ano, hoje }: { pessoa: PessoaHP; ano: number; hoje: string }) {
  const meses = useMemo(() => groupDatesByMonth(buildYearDates(ano)), [ano]);
  const numeros = Array.from({ length: 31 }, (_, i) => i + 1);
  const contagem = useMemo(() => {
    const m = new Map<StatusHP, number>();
    pessoa.dias.forEach((d, dia) => {
      if (dia.startsWith(String(ano)) && dia <= hoje) m.set(d.status, (m.get(d.status) ?? 0) + 1);
    });
    return STATUS_HP_ORDEM.filter((s) => m.has(s)).map((s) => ({ s, n: m.get(s)! }));
  }, [pessoa, ano, hoje]);
  return (
    <div className="grid gap-4 items-start lg:grid-cols-[240px_1fr]">
      <div className="rounded-lg border border-border p-3 space-y-2 text-xs">
        <div className="font-semibold text-sm">{pessoa.nome}</div>
        <div className="text-muted-foreground">
          {pessoa.funcao ?? "—"} · {pessoa.unidade ?? "—"} · BSP {chaveBsp(pessoa.bsp) ?? "—"}
        </div>
        <div className="pt-1 font-medium">Dias em {ano} (até hoje)</div>
        {contagem.length === 0 ? (
          <div className="text-muted-foreground">Sem registros.</div>
        ) : (
          contagem.map(({ s, n }) => (
            <div key={s} className="flex items-center gap-2">
              <span
                className="inline-flex h-4 w-8 items-center justify-center rounded text-[10px] font-bold"
                style={{ backgroundColor: STATUS_HP[s].cor, color: getContrastText(STATUS_HP[s].cor) }}
              >
                {STATUS_HP[s].sigla}
              </span>
              <span className="flex-1">{STATUS_HP[s].label}</span>
              <span className="font-semibold">{n}</span>
            </div>
          ))
        )}
      </div>
      <div className="rounded-lg border border-border overflow-auto max-h-[70vh]">
        <table className="min-w-max border-collapse text-xs">
          <thead className="sticky top-0 z-10">
            <tr>
              <th className="sticky left-0 z-20 bg-muted border border-border px-2 py-1.5 text-left font-medium min-w-[80px]">
                Mês
              </th>
              {numeros.map((d) => (
                <th key={d} className="border border-border px-0 py-1 text-center font-normal min-w-[26px] bg-muted">
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {meses.map((m) => (
              <tr key={m.key} className="hover:bg-muted/40">
                <td className="sticky left-0 z-10 bg-background border border-border px-2 py-1 font-medium">
                  {m.label}
                </td>
                {numeros.map((n) => {
                  const dia = m.days[n - 1];
                  if (!dia) return <td key={n} className="border border-border p-0 bg-muted/30" />;
                  return <Celula key={n} dia={dia} info={pessoa.dias.get(dia)} hoje={hoje} grande />;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function HistogramaPlanejamentoTab() {
  const { data: viva = [], isLoading: carregandoViva } = usePlanejamentoEmbarqueQuery();
  const { data: fotos = [], isLoading: carregandoFotos } = usePlanejamentoEmbarqueSnapshotsQuery();
  const hoje = todayStr();

  const [modo, setModo] = useState<"geral" | "colaborador">("geral");
  const [de, setDe] = useState(inicioMes);
  const [ate, setAte] = useState(fimProximoMes);
  const [ano, setAno] = useState(new Date().getFullYear());
  const [selecionado, setSelecionado] = useState("");
  const [statusFiltro, setStatusFiltro] = useState<StatusHP[]>([]);
  const [unidadeFiltro, setUnidadeFiltro] = useState<string[]>([]);
  const [bspFiltro, setBspFiltro] = useState<string[]>([]);
  const [funcaoFiltro, setFuncaoFiltro] = useState<string[]>([]);

  const dias = useMemo(() => (de && ate && de <= ate ? generateDateRange(de, ate) : []), [de, ate]);
  const diasAno = useMemo(() => buildYearDates(ano), [ano]);
  const primeiraFoto = useMemo(
    () => fotos.reduce<string | null>((m, f) => (!m || f.snapshot_date < m ? f.snapshot_date : m), null),
    [fotos],
  );

  const pessoas = useMemo(
    () => montarHistogramaPlanejamento(viva, fotos, dias, hoje),
    [viva, fotos, dias, hoje],
  );
  const pessoasAno = useMemo(
    () => (modo === "colaborador" ? montarHistogramaPlanejamento(viva, fotos, diasAno, hoje) : []),
    [modo, viva, fotos, diasAno, hoje],
  );

  const unidadeOpcoes = useMemo(() => {
    const s = new Set<string>();
    pessoas.forEach((p) => p.dias.forEach((d) => d.unidade && s.add(unidadeCanon(d.unidade)!)));
    return Array.from(s).sort();
  }, [pessoas]);
  const bspOpcoes = useMemo(() => {
    const s = new Set<string>();
    pessoas.forEach((p) =>
      p.dias.forEach((d) => {
        if (unidadeFiltro.length && !unidadeFiltro.includes(unidadeCanon(d.unidade) ?? "")) return;
        const b = chaveBsp(d.bsp);
        if (b) s.add(b);
      }),
    );
    return Array.from(s).sort();
  }, [pessoas, unidadeFiltro]);
  const funcaoOpcoes = useMemo(
    () => Array.from(new Set(pessoas.map((p) => p.funcao).filter((f): f is string => !!f))).sort(),
    [pessoas],
  );

  const lugarAtivo = unidadeFiltro.length > 0 || bspFiltro.length > 0;
  const noLugar = (d: DiaHP) =>
    (!unidadeFiltro.length || unidadeFiltro.includes(unidadeCanon(d.unidade) ?? "")) &&
    (!bspFiltro.length || bspFiltro.includes(chaveBsp(d.bsp) ?? ""));

  const visiveis = useMemo(
    () =>
      pessoas.filter((p) => {
        if (funcaoFiltro.length && !funcaoFiltro.includes(p.funcao ?? "")) return false;
        const diasP = Array.from(p.dias.values());
        if (statusFiltro.length && !diasP.some((d) => statusFiltro.includes(d.status))) return false;
        // Unidade/BSP: só quem esteve Embarcado/Programado lá dentro do De/Até.
        if (lugarAtivo && !diasP.some((d) => (d.status === "E" || d.status === "P") && noLugar(d)))
          return false;
        return true;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pessoas, funcaoFiltro, statusFiltro, unidadeFiltro, bspFiltro],
  );

  const legenda = useMemo(() => {
    const presentes = new Set<StatusHP>();
    pessoas.forEach((p) => p.dias.forEach((d) => presentes.add(d.status)));
    return STATUS_HP_ORDEM.filter((s) => presentes.has(s));
  }, [pessoas]);

  const anos = useMemo(() => {
    const a = new Date().getFullYear();
    return [a - 1, a, a + 1];
  }, []);
  const pessoaSelecionada = pessoasAno.find((p) => p.chave === selecionado);

  const toggleStatus = (s: StatusHP) => {
    setStatusFiltro((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]));
    setModo("geral");
  };

  if (carregandoViva || carregandoFotos)
    return <p className="text-sm text-muted-foreground">Carregando...</p>;

  const rotulo = "text-[10px] uppercase tracking-wide text-muted-foreground/70";
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-0.5">
          <Label className={rotulo}>Visualização</Label>
          <Select value={modo} onValueChange={(v) => setModo(v as "geral" | "colaborador")}>
            <SelectTrigger className="w-44 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="geral" className="text-xs">
                Geral
              </SelectItem>
              <SelectItem value="colaborador" className="text-xs">
                Por colaborador
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {modo === "geral" ? (
          <>
            <div className="space-y-0.5">
              <Label className={rotulo}>De</Label>
              <Input type="date" className="h-8 w-36 text-xs" value={de} onChange={(e) => setDe(e.target.value)} />
            </div>
            <div className="space-y-0.5">
              <Label className={rotulo}>Até</Label>
              <Input type="date" className="h-8 w-36 text-xs" value={ate} onChange={(e) => setAte(e.target.value)} />
            </div>
            <div className="space-y-0.5 w-44">
              <Label className={rotulo}>Unidade Operacional</Label>
              <StringMultiCombobox
                options={unidadeOpcoes}
                value={unidadeFiltro}
                onChange={(v) => {
                  setUnidadeFiltro(v);
                  setBspFiltro([]);
                }}
                placeholder="Todas"
                searchPlaceholder="Buscar unidade..."
                emptyLabel="Nenhuma unidade encontrada."
              />
            </div>
            <div className="space-y-0.5 w-36">
              <Label className={rotulo}>BSP</Label>
              <StringMultiCombobox
                options={bspOpcoes}
                value={bspFiltro}
                onChange={setBspFiltro}
                searchPlaceholder="Buscar BSP..."
                emptyLabel="Nenhum BSP encontrado."
              />
            </div>
            <div className="space-y-0.5 w-44">
              <Label className={rotulo}>Função</Label>
              <StringMultiCombobox
                options={funcaoOpcoes}
                value={funcaoFiltro}
                onChange={setFuncaoFiltro}
                placeholder="Todas"
                searchPlaceholder="Buscar função..."
                emptyLabel="Nenhuma função encontrada."
              />
            </div>
          </>
        ) : (
          <>
            <div className="space-y-0.5">
              <Label className={rotulo}>Ano</Label>
              <Select value={String(ano)} onValueChange={(v) => setAno(Number(v))}>
                <SelectTrigger className="w-24 h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {anos.map((a) => (
                    <SelectItem key={a} value={String(a)} className="text-xs">
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-0.5 w-64">
              <Label className={rotulo}>Colaborador</Label>
              <Select value={selecionado} onValueChange={setSelecionado}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {pessoasAno.map((p) => (
                    <SelectItem key={p.chave} value={p.chave} className="text-xs">
                      {p.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}

        <div className="ml-auto flex flex-wrap gap-1.5">
          {legenda.map((s) => {
            const ativo = statusFiltro.includes(s);
            const cor = STATUS_HP[s].cor;
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleStatus(s)}
                className="flex items-center gap-1 rounded px-1 py-0.5 text-[10px] transition-all cursor-pointer"
                style={{
                  backgroundColor: ativo ? cor + "33" : "transparent",
                  boxShadow: ativo ? `0 0 0 1.5px ${cor}` : "none",
                }}
                title={ativo ? `Limpar filtro ${STATUS_HP[s].label}` : `Filtrar por ${STATUS_HP[s].label}`}
              >
                <span
                  className="inline-flex h-4 w-7 items-center justify-center rounded font-bold"
                  style={{ backgroundColor: cor, color: getContrastText(cor) }}
                >
                  {STATUS_HP[s].sigla}
                </span>
                <span className="text-muted-foreground">{STATUS_HP[s].label}</span>
              </button>
            );
          })}
          <div className="flex items-center gap-1.5 rounded px-2 py-0.5 text-[11px] bg-muted border border-border/60 ml-1">
            <Users className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-bold">{visiveis.length}</span>
            <span className="text-muted-foreground">
              {statusFiltro.length ? statusFiltro.map((s) => STATUS_HP[s].label).join(", ") : "colaboradores"}
            </span>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Fonte: Planejamento de Embarque. Dias que já passaram vêm da foto diária do Planejamento
        {primeiraFoto ? ` (desde ${fmtBr(primeiraFoto)})` : ""}; hoje, da lista atual; os próximos
        dias são previstos pelas datas (Embarque/Desembarque, Programado, Folga, Férias) e aparecem
        mais claros. Célula vazia = sem informação no Planejamento.
      </p>

      {modo === "geral" ? (
        <GradeGeral pessoas={visiveis} dias={dias} hoje={hoje} filtroLugar={(d) => !lugarAtivo || noLugar(d)} />
      ) : pessoaSelecionada ? (
        <GradeAno pessoa={pessoaSelecionada} ano={ano} hoje={hoje} />
      ) : (
        <div className="py-10 text-center text-sm text-muted-foreground">Selecione um colaborador.</div>
      )}
    </div>
  );
}
