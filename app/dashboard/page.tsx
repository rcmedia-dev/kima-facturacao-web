"use client";

import { useAppStore } from "@/lib/store";
import { formatMoedaAOA } from "@/lib/formatters";
import {
  FileText,
  FileMinus,
  FileClock,
  HandCoins,
  FilePlus2,
  Receipt,
  Plus,
  ChartColumn,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { TipoDocumento } from "@/lib/types";
import { DashboardFaturaTable } from "./components/dashboard-fatura-table";
import { DashboardGraficoFaturacao } from "./components/dashboard-grafico-faturacao";
import { usePermissions } from "@/hooks/use-permissions";
import { AgtSeal } from "@/components/agt-seal";

const QUICK_TIPOS: {
  tipo: TipoDocumento;
  label: string;
  Icon: LucideIcon;
  tone: string;
}[] = [
  { tipo: "Fatura", label: "Fatura", Icon: FileText, tone: "text-blue-600 dark:text-blue-400" },
  { tipo: "FaturaRecibo", label: "Fatura-Recibo", Icon: Receipt, tone: "text-emerald-600 dark:text-emerald-400" },
  { tipo: "NotaCredito", label: "Nota de Crédito", Icon: FileMinus, tone: "text-red-600 dark:text-red-400" },
  { tipo: "NotaDebito", label: "Nota de Débito", Icon: FilePlus2, tone: "text-amber-700 dark:text-amber-400" },
  { tipo: "Orcamento", label: "Fatura pro-forma", Icon: FileClock, tone: "text-violet-600 dark:text-violet-400" },
  { tipo: "Recibo", label: "Recibo", Icon: HandCoins, tone: "text-emerald-600 dark:text-emerald-400" },
];

function DashboardSkeleton() {
  return (
    <div
      className="max-w-7xl mx-auto space-y-5"
      aria-busy="true"
      aria-label="A carregar o dashboard"
    >
      <div className="hidden sm:flex items-center justify-between gap-4 mb-1">
        <div className="space-y-2">
          <div className="h-5 w-36 rounded bg-muted animate-pulse" />
          <div className="h-3 w-56 rounded bg-muted animate-pulse" />
        </div>
        <div className="h-10 w-72 rounded-lg bg-muted animate-pulse" />
      </div>

      <div className="panel p-5 sm:p-6 space-y-3">
        <div className="h-3 w-28 rounded bg-muted animate-pulse" />
        <div className="h-9 sm:h-11 w-56 sm:w-72 rounded bg-muted animate-pulse" />
        <div className="h-3 w-44 rounded bg-muted animate-pulse" />
        <div className="grid grid-cols-3 gap-3 border-t border-border pt-4 mt-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-3 w-16 rounded bg-muted animate-pulse" />
              <div className="h-5 w-20 rounded bg-muted animate-pulse" />
            </div>
          ))}
        </div>
      </div>

      <div className="panel p-4 space-y-3">
        <div className="h-4 w-40 rounded bg-muted animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 rounded-lg bg-muted animate-pulse" />
          ))}
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="px-4 py-3.5 border-b border-border">
          <div className="h-4 w-40 rounded bg-muted animate-pulse" />
        </div>
        <div className="p-4 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-9 rounded bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const documentos = useAppStore((s) => s.documentos);
  const clientes = useAppStore((s) => s.clientes);
  const loaded = useAppStore((s) => s._loaded);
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
  const totalPendente = faturasPendentes.reduce((sum, f) => sum + (f.total || 0), 0);
  const totalClientes = clientes.length;
  const totalFaturas = faturasValidas.length;

  const ultimasFaturas = [...todasFaturas]
    .sort((a, b) => new Date(b.dataEmissao).getTime() - new Date(a.dataEmissao).getTime())
    .slice(0, 6);

  if (!loaded) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-5 animate-slide-up">

      {/* ── CABEÇALHO ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-1">
        <div>
          <h2 className="text-[19px] sm:text-[20px] font-bold text-foreground leading-tight font-display">
            Dashboard
          </h2>
          <p className="text-[12.5px] text-muted-foreground mt-1">
            Resumo da faturação · Exercício {agora.getFullYear()}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {canViewReports && (
            <Link href="/relatorios" className="btn-secondary">
              <ChartColumn size={15} />
              Ver relatórios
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

      {/* ── NÚMERO PRINCIPAL + MÉTRICAS SECUNDÁRIAS ───────── */}
      <div className="panel p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="section-title">Faturado este mês</p>
            <p className="mt-2 font-display text-[32px] sm:text-[44px] font-bold tracking-tight text-foreground leading-none tabular">
              {formatMoedaAOA(totalFaturadoMes)}
            </p>
            <p className="mt-2.5 text-[12.5px] text-muted-foreground">
              {faturasEsteMes.length}{" "}
              {faturasEsteMes.length === 1 ? "documento emitido" : "documentos emitidos"} em{" "}
              {agora.toLocaleDateString("pt-PT", { month: "long", year: "numeric" })}
            </p>
          </div>
          <AgtSeal className="hidden sm:flex" size={62} />
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
          <div>
            <p className="kpi-label">Pendentes</p>
            <p className="font-display text-[18px] sm:text-[20px] font-bold text-foreground mt-1 leading-none">
              {faturasPendentes.length}
            </p>
            <p className="text-[11.5px] sm:text-[12px] text-amber-700 dark:text-amber-400 mt-1.5 tabular">
              {formatMoedaAOA(totalPendente)} em aberto
            </p>
          </div>
          <div>
            <p className="kpi-label">Clientes</p>
            <p className="font-display text-[18px] sm:text-[20px] font-bold text-foreground mt-1 leading-none">
              {totalClientes}
            </p>
            <p className="text-[11.5px] sm:text-[12px] text-muted-foreground mt-1.5">
              Base ativa
            </p>
          </div>
          <div>
            <p className="kpi-label">Documentos</p>
            <p className="font-display text-[18px] sm:text-[20px] font-bold text-foreground mt-1 leading-none">
              {totalFaturas}
            </p>
            <p className="text-[11.5px] sm:text-[12px] text-muted-foreground mt-1.5">
              Faturas emitidas
            </p>
          </div>
        </div>
      </div>

      {/* ── CRIAÇÃO RÁPIDA ────────────────────────────────── */}
      {canCreate && (
        <div>
          <div className="flex items-baseline justify-between mb-2.5 px-1">
            <h3 className="font-display text-[15px] font-bold text-foreground">
              Criar documento
            </h3>
            <span className="text-[12px] text-muted-foreground hidden sm:inline">
              O tipo já abre selecionado
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
            {QUICK_TIPOS.map(({ tipo, label, Icon, tone }) => (
              <Link
                key={tipo}
                href={`/faturas/nova?tipo=${tipo}`}
                className="flex items-center gap-2 min-w-0 h-11 sm:h-10 rounded-lg border border-border bg-card px-2.5 sm:px-3 text-[12.5px] sm:text-[13px] font-semibold text-foreground hover:bg-muted hover:border-primary/40 active:scale-[0.98] transition-colors duration-150"
              >
                <Icon size={16} className={`${tone} shrink-0`} />
                <span className="truncate">{label}</span>
                <Plus size={13} className="ml-auto shrink-0 text-muted-foreground/70 hidden sm:block" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── DOCUMENTOS RECENTES ───────────────────────────── */}
      <div className="panel overflow-hidden">
        <div className="panel-head">
          <h3 className="panel-title">Documentos recentes</h3>
          <Link href="/faturas" className="btn-ghost">
            Ver todas
          </Link>
        </div>
        <DashboardFaturaTable faturas={ultimasFaturas} />
      </div>

      {/* ── EVOLUÇÃO ──────────────────────────────────────── */}
      <DashboardGraficoFaturacao />

    </div>
  );
}
