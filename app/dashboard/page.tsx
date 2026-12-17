"use client";

import { useAppStore } from "@/lib/store";
import { formatMoedaAOA } from "@/lib/formatters";
import { ArrowRight, FileText, FileMinus, FileClock, HandCoins, FilePlus2, Receipt, Plus, BarChart3, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { TipoDocumento } from "@/lib/types";
import { DashboardFaturaTable } from "./components/dashboard-fatura-table";
import { DashboardGraficoFaturacao } from "./components/dashboard-grafico-faturacao";
import { usePermissions } from "@/hooks/use-permissions";

const QUICK_TIPOS: {
  tipo: TipoDocumento;
  label: string;
  Icon: LucideIcon;
  tone: string;
  hoverBorder: string;
}[] = [
  {
    tipo: "Fatura",
    label: "Factura",
    Icon: FileText,
    tone: "text-blue-600 dark:text-blue-400",
    hoverBorder: "hover:border-blue-500/60",
  },
  {
    tipo: "FaturaRecibo",
    label: "Factura-Recibo",
    Icon: Receipt,
    tone: "text-emerald-600 dark:text-emerald-400",
    hoverBorder: "hover:border-emerald-500/60",
  },
  {
    tipo: "NotaCredito",
    label: "Nota de Crédito",
    Icon: FileMinus,
    tone: "text-rose-600 dark:text-rose-400",
    hoverBorder: "hover:border-rose-500/60",
  },
  {
    tipo: "NotaDebito",
    label: "Nota de Débito",
    Icon: FilePlus2,
    tone: "text-orange-600 dark:text-orange-400",
    hoverBorder: "hover:border-orange-500/60",
  },
  {
    tipo: "Orcamento",
    label: "Factura pro-forma",
    Icon: FileClock,
    tone: "text-violet-600 dark:text-violet-400",
    hoverBorder: "hover:border-violet-500/60",
  },
  {
    tipo: "Recibo",
    label: "Recibo",
    Icon: HandCoins,
    tone: "text-green-600 dark:text-green-400",
    hoverBorder: "hover:border-green-500/60",
  },
];

export default function DashboardPage() {
  const documentos = useAppStore((s) => s.documentos);
  const clientes = useAppStore((s) => s.clientes);
  const { can } = usePermissions();
  const canCreate = can("invoices.create");
  const canViewReports = can("reports.view");

  // Filtrar apenas faturas ativas (não canceladas)
  const todasFaturas = documentos.filter(
    (d) => d.tipo === "Fatura" || d.tipo === "FaturaRecibo"
  );
  const faturasValidas = todasFaturas.filter((f) => f.status !== "Cancelado");

  // Métricas do Mês Atual
  const agora = new Date();
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);
  const fimMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 0, 23, 59, 59, 999);

  const faturasEsteMes = faturasValidas.filter((f) => {
    const d = new Date(f.dataEmissao);
    return d >= inicioMes && d <= fimMes;
  });

  const totalFaturadoMes = faturasEsteMes.reduce((sum, f) => sum + (f.total || 0), 0);
  const faturasPendentes = faturasValidas.filter((f) => f.status === "Pendente");
  const totalClientes = clientes.length;
  const totalFaturas = faturasValidas.length;

  const ultimasFaturas = [...todasFaturas]
    .sort((a, b) => new Date(b.dataEmissao).getTime() - new Date(a.dataEmissao).getTime())
    .slice(0, 6);

  return (
    <div className="max-w-7xl mx-auto space-y-5 animate-slide-up">

      {/* ════════════════════════════════════════════════════════
          DESKTOP: CABEÇALHO DE PÁGINA
          ════════════════════════════════════════════════════════ */}
      <div className="hidden sm:flex items-center justify-between gap-4 mb-1">
        <div>
          <h2 className="text-[20px] font-bold text-foreground leading-tight">Dashboard</h2>
          <p className="text-[12.5px] text-muted-foreground mt-1">
            Resumo da facturação · Exercício {agora.getFullYear()}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {canViewReports && (
            <Link href="/relatorios" className="btn-secondary">
              <BarChart3 size={15} />
              Ver Relatórios
            </Link>
          )}
          {canCreate && (
            <Link href="/faturas/nova" className="btn-primary">
              <Plus size={15} />
              Novo Documento
            </Link>
          )}
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════
          MOBILE — < sm
          ════════════════════════════════════════════════════════ */}

      {/* ── MO: SAUDAÇÃO + MÉTRICA DESTAQUE ── */}
      <div className="sm:hidden bg-card border border-border rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-[14px] font-semibold text-foreground">Bom dia, Km</p>
            <p className="text-[11.5px] text-muted-foreground mt-0.5">Gestão de facturação</p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
            {agora.toLocaleDateString("pt-PT", { month: "short", year: "numeric" })}
          </div>
        </div>
        <p className="section-title">Faturado este mês</p>
        <p className="text-[26px] font-bold tracking-tight text-foreground mt-1.5 leading-none">
          {formatMoedaAOA(totalFaturadoMes)}
        </p>
        <p className="text-[11.5px] text-emerald-600 dark:text-emerald-400 mt-1.5 font-medium">
          ● {faturasEsteMes.length} {faturasEsteMes.length === 1 ? "documento emitido" : "documentos emitidos"}
        </p>
      </div>

      {/* ── MO: MINI STATS ── */}
      <div className="sm:hidden grid grid-cols-3 gap-2.5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Pendentes</span>
          </div>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white">{faturasPendentes.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-teal-500" />
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Clientes</span>
          </div>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white">{totalClientes}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Faturas</span>
          </div>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white">{totalFaturas}</p>
        </div>
      </div>

      {/* ── MO: CRIAÇÃO RÁPIDA — scroll horizontal ── */}
      {canCreate && (
      <div className="sm:hidden">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <h3 className="font-bold text-slate-900 dark:text-white text-base">Criação Rápida</h3>
          <Link href="/faturas/nova" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors">
            Ver todas <ArrowRight size={13} />
          </Link>
        </div>
        <div className="flex gap-2.5 overflow-x-auto pb-2 -mx-1 px-1 snap-x snap-mandatory scrollbar-hide">
          {QUICK_TIPOS.map(({ tipo, label, Icon, tone, hoverBorder }) => (
            <Link
              key={tipo}
              href={`/faturas/nova?tipo=${tipo}`}
              className={`inline-flex items-center gap-2 flex-shrink-0 snap-start h-9 rounded-lg border border-border bg-card px-3 text-[12.5px] font-semibold text-foreground hover:bg-muted ${hoverBorder} transition-colors duration-150 active:scale-[0.97]`}
            >
              <Icon size={15} className={`${tone} shrink-0`} />
              <span className="whitespace-nowrap">{label}</span>
            </Link>
          ))}
        </div>
      </div>
      )}

      {/* ── MO: ÚLTIMAS FATURAS ── */}
      <div className="sm:hidden bg-card border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div>
            <h3 className="font-semibold text-foreground text-[14px]">Documentos recentes</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Documentos emitidos recentemente</p>
          </div>
          <Link href="/faturas" className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors">
            Ver Todas <ArrowRight size={15} />
          </Link>
        </div>
        <div className="p-0">
          <DashboardFaturaTable faturas={ultimasFaturas} />
        </div>
      </div>

      {/* ── MO: GRÁFICO ── */}
      <div className="sm:hidden">
        <DashboardGraficoFaturacao />
      </div>

      {/* ════════════════════════════════════════════════════════
          DESKTOP — ≥ sm (original)
          ════════════════════════════════════════════════════════ */}

      {/* ── DESKTOP: KPIs ── */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="kpi">
          <p className="kpi-label">Faturado (mês)</p>
          <p className="kpi-value">{formatMoedaAOA(totalFaturadoMes)}</p>
          <p className="kpi-delta text-emerald-600 dark:text-emerald-400">
            ● {faturasEsteMes.length} {faturasEsteMes.length === 1 ? "documento emitido" : "documentos emitidos"}
          </p>
        </div>

        <div className="kpi">
          <p className="kpi-label">Pendente</p>
          <p className="kpi-value">{faturasPendentes.length}</p>
          <p className="kpi-delta text-amber-600 dark:text-amber-400">
            ● {formatMoedaAOA(faturasPendentes.reduce((sum, f) => sum + (f.total || 0), 0))} em aberto
          </p>
        </div>

        <div className="kpi">
          <p className="kpi-label">Clientes ativos</p>
          <p className="kpi-value">{totalClientes}</p>
          <p className="kpi-delta text-primary">● Base de clientes</p>
        </div>

        <div className="kpi">
          <p className="kpi-label">Documentos</p>
          <p className="kpi-value">{totalFaturas}</p>
          <p className="kpi-delta text-muted-foreground">● Total de facturas emitidas</p>
        </div>
      </div>

      {/* ── DESKTOP: CRIAÇÃO RÁPIDA — grid 2×3 ── */}
      {canCreate && (
      <div className="hidden sm:block">
        <div className="flex items-center justify-between mb-3 px-1">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Criação Rápida de Documentos</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Emite um documento em segundos — o tipo já vem selecionado
            </p>
          </div>
          <Link
            href="/faturas/nova"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
          >
            Todas as opções <ArrowRight size={13} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {QUICK_TIPOS.map(({ tipo, label, Icon, tone, hoverBorder }) => (
            <Link
              key={tipo}
              href={`/faturas/nova?tipo=${tipo}`}
              className={`group inline-flex items-center gap-2.5 h-10 rounded-lg border border-border bg-card px-3 text-[13px] font-semibold text-foreground hover:bg-muted ${hoverBorder} transition-colors duration-150 active:scale-[0.98]`}
            >
              <Icon size={16} className={`${tone} shrink-0`} />
              <span className="truncate">{label}</span>
              <Plus size={13} className="ml-auto shrink-0 text-muted-foreground/50 group-hover:text-primary transition-colors" />
            </Link>
          ))}
        </div>
      </div>
      )}

      {/* ── DESKTOP: ÚLTIMAS FATURAS ── */}
      <div className="hidden sm:block bg-card border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-border">
          <div>
            <h3 className="panel-title">Documentos recentes</h3>
            <p className="text-[11.5px] text-muted-foreground mt-0.5">Documentos emitidos recentemente</p>
          </div>
          <Link
            href="/faturas"
            className="btn-ghost"
          >
            Ver todas <ArrowRight size={13} />
          </Link>
        </div>
        <div className="p-0">
          <DashboardFaturaTable faturas={ultimasFaturas} />
        </div>
      </div>

      {/* ── DESKTOP: GRÁFICO DE EVOLUÇÃO ── */}
      <div className="hidden sm:block">
        <DashboardGraficoFaturacao />
      </div>

    </div>
  );
}
