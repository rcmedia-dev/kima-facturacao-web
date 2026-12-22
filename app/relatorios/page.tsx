"use client";

import { useMemo, useState, useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { useToastContext } from "@/components/ui/toast";
import { usePermissions } from "@/hooks/use-permissions";
import { formatMoedaAOA } from "@/lib/formatters";
import { gerarRelatorioDPIVA } from "@/lib/saft-generator";
import { FileDown, FileSpreadsheet, LoaderCircle, ChevronLeft, ChevronRight, ChartColumn } from "lucide-react";

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function downloadFicheiro(conteudo: string, nome: string, tipo: string) {
  const blob = new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
}

export default function RelatoriosPage() {
  const router = useRouter();
  const { can, loaded: permsLoaded } = usePermissions();
  const store = useAppStore();
  const { success } = useToastContext();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);

  // Verificar permissão
  useEffect(() => {
    if (permsLoaded && !can("reports.view")) {
      router.replace("/acesso-negado");
    }
  }, [permsLoaded, can, router]);

  const hoje = new Date();
  const mesAtual = hoje.getMonth() + 1;
  const anoAtual = hoje.getFullYear();

  const [mes, setMes] = useState(mesAtual);
  const [ano, setAno] = useState(anoAtual);
  const [activeTab, setActiveTab] = useState<"documentos" | "dpiva">("documentos");

  const navegarMes = (direcao: -1 | 1) => {
    let novoMes = mes + direcao;
    let novoAno = ano;
    if (novoMes < 1) { novoMes = 12; novoAno--; }
    if (novoMes > 12) { novoMes = 1; novoAno++; }
    setMes(novoMes);
    setAno(novoAno);
  };

  const documentosDoPeriodo = useMemo(() => {
    if (!mounted) return [];
    return store.documentos.filter((d) => {
      const data = new Date(d.dataEmissao);
      return data.getMonth() + 1 === mes && data.getFullYear() === ano;
    });
  }, [mounted, store.documentos, mes, ano]);

  const documentosPorTipo = useMemo(() => {
    const grupos = new Map<string, { tipo: string; serie: string; quantidade: number; total: number }>();
    for (const d of documentosDoPeriodo) {
      const key = `${d.tipo}|${d.serie}`;
      const atual = grupos.get(key);
      if (atual) {
        atual.quantidade += 1;
        atual.total += Number(d.total);
      } else {
        grupos.set(key, {
          tipo: d.tipo,
          serie: d.serie,
          quantidade: 1,
          total: Number(d.total),
        });
      }
    }
    return Array.from(grupos.values());
  }, [documentosDoPeriodo]);

  const totalDocumentos = documentosDoPeriodo.length;
  const totalFaturado = documentosDoPeriodo.reduce((s, d) => s + Number(d.total), 0);
  const totalIVA = documentosDoPeriodo.reduce((s, d) => s + Number(d.totalIVA), 0);
  const totalClientes = new Set(
    documentosDoPeriodo.map((d) => d.clienteId).filter(Boolean)
  ).size;

  const abreviarValor = (v: number): string => {
    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(".0", "")}M`;
    if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`;
    return String(v);
  };

  // T3.4 — Modelo DP-IVA (Declaração Periódica de IVA)
  const relatorioDPIVA = useMemo(() => {
    if (!mounted) return null;
    return gerarRelatorioDPIVA(store.documentos, mes, ano);
  }, [mounted, store.documentos, mes, ano]);

  const exportarDPIVACSV = () => {
    if (!relatorioDPIVA) return;
    const linhas = [
      ["Campo", "Valor"],
      ["Período", `${String(relatorioDPIVA.periodo.mes).padStart(2, "0")}/${relatorioDPIVA.periodo.ano}`],
      ["Incidência tributável IVA 14%", relatorioDPIVA.incidenciaTributavel.taxa14.toFixed(2)],
      ["Incidência tributável IVA 7%", relatorioDPIVA.incidenciaTributavel.taxa7.toFixed(2)],
      ["Incidência tributável IVA 0% (Isento)", relatorioDPIVA.incidenciaTributavel.taxa0.toFixed(2)],
      ["Imposto apurado 14%", relatorioDPIVA.impostoApurado.taxa14.toFixed(2)],
      ["Imposto apurado 7%", relatorioDPIVA.impostoApurado.taxa7.toFixed(2)],
      ["Total de imposto", relatorioDPIVA.impostoApurado.totalImposto.toFixed(2)],
      ["Base tributável global", relatorioDPIVA.totalGeral.baseTributavel.toFixed(2)],
      ["Faturação global do período", relatorioDPIVA.totalGeral.faturacaoGlobal.toFixed(2)],
    ];
    const csv = linhas.map((l) => l.join(";")).join("\n");
    downloadFicheiro(csv, `DP-IVA_${ano}-${String(mes).padStart(2, "0")}.csv`, "text/csv");
    success("DP-IVA exportado", "Dados para a Declaração Periódica gerados em CSV.");
  };

  if (!permsLoaded || !can("reports.view")) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoaderCircle size={24} className="animate-spin text-blue-600" />
      </div>
    );
  }

  if (!mounted) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-5 animate-pulse">
        <div className="h-8 w-56 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto sm:px-4 sm:py-8 animate-fade-in">

      {/* ═══════════════════════════════════════════════════════════════
          ALL MOBILE CONTENT
          ═══════════════════════════════════════════════════════════════ */}
      <div className="sm:hidden space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[18px] font-[800] text-slate-900 dark:text-white">Relatórios</h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Documentos, faturação e IVA</p>
          </div>
          <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white">
            <ChartColumn size={18} />
          </div>
        </div>

        {/* Period Selector */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[12px] p-3 shadow-sm flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-500 shrink-0"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <select
            value={mes}
            onChange={(e) => setMes(parseInt(e.target.value, 10))}
            aria-label="Mês do relatório"
            className="flex-1 min-w-0 h-10 text-[13px] font-[600] text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 font-[inherit]"
          >
            {MESES.map((m, i) => (
              <option key={m} value={i + 1}>{m} {ano}</option>
            ))}
          </select>
          <div className="flex gap-1">
            <button onClick={() => navegarMes(-1)} aria-label="Mês anterior" className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 active:bg-slate-100 dark:hover:bg-slate-800">
              <ChevronLeft size={16} />
            </button>
            <button onClick={() => navegarMes(1)} aria-label="Mês seguinte" className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 active:bg-slate-100 dark:hover:bg-slate-800">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Compact Stats Bar */}
        <div className="flex gap-px bg-slate-200 dark:bg-slate-700 rounded-[10px] overflow-hidden">
          <div className="flex-1 bg-white dark:bg-slate-900 py-2.5 text-center">
            <p className="text-[16px] font-[800] text-slate-900 dark:text-white">{totalDocumentos}</p>
            <p className="text-[9px] font-[600] uppercase tracking-wider text-slate-400">Docs</p>
          </div>
          <div className="flex-1 bg-white dark:bg-slate-900 py-2.5 text-center">
            <p className="text-[14px] font-[800] text-slate-900 dark:text-white font-mono">{abreviarValor(totalFaturado)}</p>
            <p className="text-[9px] font-[600] uppercase tracking-wider text-slate-400">Faturado</p>
          </div>
          <div className="flex-1 bg-white dark:bg-slate-900 py-2.5 text-center">
            <p className="text-[14px] font-[800] text-violet-600 dark:text-violet-400 font-mono">{abreviarValor(totalIVA)}</p>
            <p className="text-[9px] font-[600] uppercase tracking-wider text-slate-400">IVA</p>
          </div>
          <div className="flex-1 bg-white dark:bg-slate-900 py-2.5 text-center">
            <p className="text-[16px] font-[800] text-teal-600 dark:text-teal-400">{totalClientes}</p>
            <p className="text-[9px] font-[600] uppercase tracking-wider text-slate-400">Clientes</p>
          </div>
        </div>

        {/* Segmented Tabs */}
        <div className="flex gap-1.5">
          <button onClick={() => setActiveTab("documentos")} className={`flex-1 py-2.5 px-2 rounded-[10px] text-[11px] font-[700] border-[1.5px] text-center transition-all ${activeTab === "documentos" ? "bg-blue-600 text-white border-blue-600 shadow-[0_2px_8px_rgba(59,130,246,0.25)]" : "bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"}`}>Documentos</button>
          <button onClick={() => setActiveTab("dpiva")} className={`flex-1 py-2.5 px-2 rounded-[10px] text-[11px] font-[700] border-[1.5px] text-center transition-all ${activeTab === "dpiva" ? "bg-blue-600 text-white border-blue-600 shadow-[0_2px_8px_rgba(59,130,246,0.25)]" : "bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"}`}>DP-IVA</button>
        </div>

        {/* Tab: Documentos */}
        {activeTab === "documentos" && (
          <div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-[500] mb-2">
              {documentosPorTipo.length} tipos de documento
            </p>
            {documentosPorTipo.map((d, i) => {
              const pct = totalDocumentos > 0 ? (d.quantidade / totalDocumentos) * 100 : 0;
              const colors = ["blue", "emerald", "amber", "violet", "rose"];
              const color = colors[i % colors.length];
              return (
                <div key={`${d.tipo}-${d.serie}-${i}`} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[12px] p-3.5 shadow-sm mb-2 border-l-[3px] border-l-blue-500">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-[700] bg-${color}-50 text-${color}-700 dark:bg-${color}-950/60 dark:text-${color}-400`}>{d.serie}</span>
                      <p className="text-[13px] font-[600] text-slate-900 dark:text-white">{d.tipo}</p>
                    </div>
                    <p className={`text-[14px] font-[800] text-${color}-600 dark:text-${color}-400 font-mono`}>{formatMoedaAOA(d.total)}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] text-slate-400">{d.quantidade} documentos</p>
                    <div className="w-20 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full bg-${color}-500 rounded-full`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
            {documentosPorTipo.length === 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[12px] p-6 text-center shadow-sm">
                <p className="text-[13px] text-slate-400">Sem documentos no período</p>
              </div>
            )}
          </div>
        )}

        {/* Tab: DP-IVA */}
        {activeTab === "dpiva" && relatorioDPIVA && (
          <div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[12px] shadow-sm overflow-hidden">
              <div className="flex items-center justify-between p-3.5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet size={14} className="text-blue-500" />
                  <p className="text-[12px] font-[700] text-slate-900 dark:text-white">DP-IVA</p>
                </div>
                <button onClick={exportarDPIVACSV} className="flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] font-[600] text-slate-500 cursor-pointer font-[inherit]">
                  <FileDown size={10} /> CSV
                </button>
              </div>
              <div className="overflow-x-auto">
              <table className="w-full min-w-[360px] text-[11px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50">
                    <th className="text-left px-3.5 py-2 font-[700] text-slate-500 uppercase tracking-wider">Taxa</th>
                    <th className="text-right px-3.5 py-2 font-[700] text-slate-500 uppercase tracking-wider">Incidência</th>
                    <th className="text-right px-3.5 py-2 font-[700] text-slate-500 uppercase tracking-wider">Imposto</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-3.5 py-2.5 font-[600] text-slate-900 dark:text-white">IVA 14%</td>
                    <td className="px-3.5 py-2.5 text-right font-mono">{formatMoedaAOA(relatorioDPIVA.incidenciaTributavel.taxa14)}</td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-violet-600 dark:text-violet-400">{formatMoedaAOA(relatorioDPIVA.impostoApurado.taxa14)}</td>
                  </tr>
                  <tr className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-3.5 py-2.5 font-[600] text-slate-900 dark:text-white">IVA 7%</td>
                    <td className="px-3.5 py-2.5 text-right font-mono">{formatMoedaAOA(relatorioDPIVA.incidenciaTributavel.taxa7)}</td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-violet-600 dark:text-violet-400">{formatMoedaAOA(relatorioDPIVA.impostoApurado.taxa7)}</td>
                  </tr>
                  <tr className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-3.5 py-2.5 font-[600] text-slate-900 dark:text-white">Isento</td>
                    <td className="px-3.5 py-2.5 text-right font-mono">{formatMoedaAOA(relatorioDPIVA.incidenciaTributavel.taxa0)}</td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-slate-400">—</td>
                  </tr>
                  <tr className="bg-blue-50 dark:bg-blue-950/20 border-t border-blue-100 dark:border-blue-900/40">
                    <td className="px-3.5 py-2.5 font-[800] text-blue-700 dark:text-blue-400">Total</td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-[800] text-blue-700 dark:text-blue-400">{formatMoedaAOA(relatorioDPIVA.totalGeral.baseTributavel)}</td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-[800] text-blue-700 dark:text-blue-400">{formatMoedaAOA(relatorioDPIVA.totalGeral.imposto)}</td>
                  </tr>
                </tbody>
              </table>
              </div>
            </div>
            <p className="text-[10px] text-slate-400 mt-2 px-1">
              Faturação global: {formatMoedaAOA(relatorioDPIVA.totalGeral.faturacaoGlobal)}
            </p>
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          ALL DESKTOP CONTENT
          ═══════════════════════════════════════════════════════════════ */}
      <div className="hidden sm:block space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30">
            <ChartColumn size={20} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Relatórios</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Resumo de documentos, faturação e IVA do período
            </p>
          </div>
        </div>

        {/* Seleção de período */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row items-end gap-4">
          <div className="w-full sm:w-64">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Mês</label>
            <select value={mes} onChange={(e) => setMes(parseInt(e.target.value, 10))} className="input-kima">
              {MESES.map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
          </div>
          <div className="w-full sm:w-44">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Ano</label>
            <input type="number" min={2020} max={2100} value={ano} onChange={(e) => setAno(parseInt(e.target.value, 10) || new Date().getFullYear())} className="input-kima" />
          </div>
        </div>

        {/* Resumo do período */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Documentos</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
              {totalDocumentos}
            </p>
            <p className="text-xs text-slate-400 mt-1">{MESES[mes - 1]} {ano}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Faturado</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 font-mono">
              {formatMoedaAOA(totalFaturado)}
            </p>
            <p className="text-xs text-slate-400 mt-1">IVA incluído</p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">IVA Liquidado</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 font-mono">
              {formatMoedaAOA(totalIVA)}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              IVA 7%: {formatMoedaAOA(relatorioDPIVA?.impostoApurado.taxa7 ?? 0)} · IVA 14%: {formatMoedaAOA(relatorioDPIVA?.impostoApurado.taxa14 ?? 0)}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Clientes</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{totalClientes}</p>
            <p className="text-xs text-slate-400 mt-1">com documentos no período</p>
          </div>
        </div>

        {/* Detalhe por tipo */}
        {documentosPorTipo.length > 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 font-bold text-slate-900 dark:text-white text-sm">
              Documentos por tipo
            </div>
            <div className="overflow-x-auto pb-2">
              <table className="w-full text-xs min-w-[500px] sm:min-w-full">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr className="text-slate-500 dark:text-slate-400 text-[11px]">
                    <th className="text-left px-5 py-2.5 font-semibold">Tipo</th>
                    <th className="text-left px-5 py-2.5 font-semibold">Série</th>
                    <th className="text-center px-5 py-2.5 font-semibold">Quantidade</th>
                    <th className="text-right px-5 py-2.5 font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {documentosPorTipo.map((d, i) => (
                    <tr key={`${d.tipo}-${d.serie}-${i}`}>
                      <td className="px-5 py-2.5 font-medium text-slate-900 dark:text-white">{d.tipo}</td>
                      <td className="px-5 py-2.5 font-mono">{d.serie}</td>
                      <td className="px-5 py-2.5 text-center font-mono">{d.quantidade}</td>
                      <td className="px-5 py-2.5 text-right font-mono">{formatMoedaAOA(d.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* DP-IVA */}
        {relatorioDPIVA && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                <FileSpreadsheet className="w-4 h-4 text-blue-500" />
                Modelo DP-IVA — Declaração Periódica de IVA
              </div>
              <button onClick={exportarDPIVACSV} className="btn-outline h-8 px-3 text-[11px]">
                <FileDown className="w-3.5 h-3.5 mr-1" /> Exportar CSV
              </button>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Dados para a Declaração Periódica de IVA · {MESES[mes - 1]} {ano} · Imposto cobrado (14%, 7% e isento)
              </p>
              <div className="overflow-x-auto pb-2">
                <table className="w-full text-xs min-w-[500px] sm:min-w-full">
                  <thead className="bg-slate-50 dark:bg-slate-800/50">
                    <tr className="text-slate-500 dark:text-slate-400 text-[11px]">
                      <th className="text-left px-4 py-2.5 font-semibold">Taxa</th>
                      <th className="text-right px-4 py-2.5 font-semibold">Incidência Tributável</th>
                      <th className="text-right px-4 py-2.5 font-semibold">Imposto Apurado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr>
                      <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white">IVA 14%</td>
                      <td className="px-4 py-2.5 text-right font-mono">{formatMoedaAOA(relatorioDPIVA.incidenciaTributavel.taxa14)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{formatMoedaAOA(relatorioDPIVA.impostoApurado.taxa14)}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white">IVA 7%</td>
                      <td className="px-4 py-2.5 text-right font-mono">{formatMoedaAOA(relatorioDPIVA.incidenciaTributavel.taxa7)}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{formatMoedaAOA(relatorioDPIVA.impostoApurado.taxa7)}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white">Isento (0%)</td>
                      <td className="px-4 py-2.5 text-right font-mono">{formatMoedaAOA(relatorioDPIVA.incidenciaTributavel.taxa0)}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-400">—</td>
                    </tr>
                    <tr className="bg-slate-50 dark:bg-slate-800/50 font-bold">
                      <td className="px-4 py-2.5 text-slate-900 dark:text-white">Total de imposto</td>
                      <td className="px-4 py-2.5 text-right font-mono">{formatMoedaAOA(relatorioDPIVA.totalGeral.baseTributavel)}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-blue-600 dark:text-blue-400">{formatMoedaAOA(relatorioDPIVA.totalGeral.imposto)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-400 mt-3">
                Faturação global do período: {formatMoedaAOA(relatorioDPIVA.totalGeral.faturacaoGlobal)}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
