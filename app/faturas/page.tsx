"use client";

import { useAppStore } from "@/lib/store";
import {
  Plus,
  FileText,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  Palette,
  SlidersHorizontal,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { FaturaFilters } from "./components/fatura-filters";
import { FaturaTable } from "./components/fatura-table";
import { DesignModelos } from "./components/design-modelos";
import { formatMoedaAOA } from "@/lib/formatters";
import { usePermissions } from "@/hooks/use-permissions";
import { useState } from "react";
import { cn } from "@/lib/utils";

const TIPOS_TAB = [
  { value: "Todos", label: "Todos" },
  { value: "Fatura", label: "Faturas" },
  { value: "FaturaRecibo", label: "Faturas-Recibo" },
  { value: "NotaCredito", label: "Notas de Crédito" },
  { value: "NotaDebito", label: "Notas de Débito" },
  { value: "Orcamento", label: "Pro-forma" },
  { value: "Recibo", label: "Recibos" },
];

const STATUS_MOBILE = [
  { value: "Todos", label: "Todos", tone: "bg-primary text-white" },
  { value: "Pendente", label: "Pendentes", tone: "bg-amber-600 text-white" },
  { value: "Pago", label: "Pagos", tone: "bg-emerald-700 text-white" },
  { value: "Cancelado", label: "Cancelados", tone: "bg-red-700 text-white" },
];

export default function FaturasPage() {
  // Seletores individuais para garantir reatividade correcta no Zustand
  const documentos = useAppStore((s) => s.documentos);
  const getClientePorId = useAppStore((s) => s.getClientePorId);
  const { can } = usePermissions();
  const canCreate = can("invoices.create");
  const canUpdate = can("invoices.update");
  const canDelete = can("invoices.delete");

  const [dataInicio, setDataInicio] = useState<Date | null>(null);
  const [dataFim, setDataFim] = useState<Date | null>(null);
  const [statusFiltro, setStatusFiltro] = useState<string>("Todos");
  const [tipoFiltro, setTipoFiltro] = useState<string>("Todos");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [activeTab, setActiveTab] = useState<"documentos" | "design">("documentos");

  // Base dinâmica: filtra por tipo seleccionado na aba (ou todos)
  const documentosBase = tipoFiltro === "Todos"
    ? documentos
    : documentos.filter((d) => d.tipo === tipoFiltro);

  // Label dinâmico para os cards
  const tipoLabel = tipoFiltro === "Todos"
    ? "documentos"
    : TIPOS_TAB.find((t) => t.value === tipoFiltro)?.label.toLowerCase() || "documentos";

  const todosDocumentos = documentos;

  const filteredFaturas = todosDocumentos.filter((fatura) => {
    if (tipoFiltro !== "Todos" && fatura.tipo !== tipoFiltro) return false;
    if (statusFiltro !== "Todos" && fatura.status !== statusFiltro) return false;

    if (dataInicio && new Date(fatura.dataEmissao) < dataInicio) return false;

    if (dataFim) {
      const fim = new Date(dataFim);
      fim.setHours(23, 59, 59, 999);
      if (new Date(fatura.dataEmissao) > fim) return false;
    }

    if (searchTerm.trim() !== "") {
      const term = searchTerm.toLowerCase();
      const cliente = fatura.clienteId ? getClientePorId(fatura.clienteId) : undefined;
      const numCompleto = (fatura.numeroCompleto || `${fatura.serie}/${String(fatura.numero).padStart(6, "0")}`).toLowerCase();
      const matchNum = numCompleto.includes(term) || String(fatura.numero).includes(term);
      const matchCliente = (cliente?.nome || "").toLowerCase().includes(term) || (cliente?.nif || "").toLowerCase().includes(term);
      if (!matchNum && !matchCliente) return false;
    }

    return true;
  });

  const faturasOrdenadas = [...filteredFaturas].sort(
    (a, b) => new Date(b.dataEmissao).getTime() - new Date(a.dataEmissao).getTime()
  );

  // Métricas Dinâmicas — baseadas no tipo seleccionado na aba
  const agora = new Date();
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);
  const fimMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 0, 23, 59, 59, 999);

  const documentosValidosMes = documentosBase.filter((f) => {
    const d = new Date(f.dataEmissao);
    return f.status !== "Cancelado" && d >= inicioMes && d <= fimMes;
  });

  const totalFaturadoMes = documentosValidosMes.reduce((sum, f) => sum + (f.total || 0), 0);
  const documentosPendentes = documentosBase.filter((f) => f.status === "Pendente");
  const totalPendente = documentosPendentes.reduce((sum, f) => sum + (f.total || 0), 0);
  const documentosPagos = documentosBase.filter((f) => f.status === "Pago");
  const documentosCancelados = documentosBase.filter((f) => f.status === "Cancelado");

  const contagemStatus: Record<string, number> = {
    Todos: todosDocumentos.length,
    Pendente: documentosPendentes.length,
    Pago: documentosPagos.length,
    Cancelado: documentosCancelados.length,
  };

  const temFiltros =
    Boolean(searchTerm) ||
    Boolean(dataInicio) ||
    Boolean(dataFim) ||
    statusFiltro !== "Todos" ||
    tipoFiltro !== "Todos";

  const limparTudo = () => {
    setSearchTerm("");
    setDataInicio(null);
    setDataFim(null);
    setStatusFiltro("Todos");
    setTipoFiltro("Todos");
    setShowMobileFilters(false);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 animate-slide-up">

      {/* ── ABAS: DOCUMENTOS / DESIGN & MODELOS ── */}
      <div className="inline-flex items-center gap-1 bg-muted border border-border p-1 rounded-lg text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab("documentos")}
          className={cn(
            "flex items-center justify-center gap-2 px-3.5 h-8 rounded-md transition-colors",
            activeTab === "documentos"
              ? "bg-card text-foreground border border-border"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <FileText size={14} />
          Documentos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("design")}
          className={cn(
            "flex items-center justify-center gap-2 px-3.5 h-8 rounded-md transition-colors",
            activeTab === "design"
              ? "bg-primary text-white"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Palette size={14} />
          Design &amp; Modelos
        </button>
      </div>

      {activeTab === "documentos" ? (
        <>
          {/* ── CABEÇALHO ── */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-foreground font-display">
                Faturas &amp; Documentos
              </h2>
              <p className="text-[12px] text-muted-foreground mt-0.5">
                {todosDocumentos.length}{" "}
                {todosDocumentos.length === 1 ? "documento emitido" : "documentos emitidos"}
              </p>
            </div>
            {canCreate && (
              <Link href="/faturas/nova" id="faturas-btn-nova" className="btn-primary whitespace-nowrap shrink-0">
                <Plus size={16} />
                <span className="hidden sm:inline">Novo Documento</span>
                <span className="sm:hidden">Novo</span>
              </Link>
            )}
          </div>

          {/* ── MÉTRICAS / CARTÕES CLICÁVEIS (desktop) ── */}
          <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => setStatusFiltro("Todos")}
              className={cn(
                "kpi text-left cursor-pointer transition-colors hover:border-primary/40",
                statusFiltro === "Todos" && "border-primary ring-2 ring-primary/20"
              )}
            >
              <div className="flex items-start justify-between">
                <span className="kpi-label">Emitidos (mês)</span>
                <TrendingUp size={15} className="text-muted-foreground" />
              </div>
              <p className="kpi-value">{formatMoedaAOA(totalFaturadoMes)}</p>
              <p className="kpi-delta text-muted-foreground">
                {documentosValidosMes.length} {tipoLabel} {documentosValidosMes.length === 1 ? "emitido" : "emitidos"}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFiltro(statusFiltro === "Pendente" ? "Todos" : "Pendente")}
              className={cn(
                "kpi text-left cursor-pointer transition-colors hover:border-amber-500/60",
                statusFiltro === "Pendente" && "border-amber-600 ring-2 ring-amber-500/20"
              )}
            >
              <div className="flex items-start justify-between">
                <span className="kpi-label">Pendentes</span>
                <Clock size={15} className="text-amber-700 dark:text-amber-400" />
              </div>
              <p className="kpi-value">{documentosPendentes.length}</p>
              <p className="kpi-delta text-amber-700 dark:text-amber-400">
                {formatMoedaAOA(totalPendente)} em aberto
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFiltro(statusFiltro === "Pago" ? "Todos" : "Pago")}
              className={cn(
                "kpi text-left cursor-pointer transition-colors hover:border-emerald-600/60",
                statusFiltro === "Pago" && "border-emerald-700 ring-2 ring-emerald-600/20"
              )}
            >
              <div className="flex items-start justify-between">
                <span className="kpi-label">Pagos</span>
                <CheckCircle2 size={15} className="text-emerald-700 dark:text-emerald-400" />
              </div>
              <p className="kpi-value">{documentosPagos.length}</p>
              <p className="kpi-delta text-emerald-700 dark:text-emerald-400">
                {tipoLabel} {documentosPagos.length === 1 ? "recebido" : "recebidos"}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFiltro(statusFiltro === "Cancelado" ? "Todos" : "Cancelado")}
              className={cn(
                "kpi text-left cursor-pointer transition-colors hover:border-danger/60",
                statusFiltro === "Cancelado" && "border-danger ring-2 ring-danger/20"
              )}
            >
              <div className="flex items-start justify-between">
                <span className="kpi-label">Cancelados</span>
                <XCircle size={15} className="text-danger" />
              </div>
              <p className="kpi-value">{documentosCancelados.length}</p>
              <p className="kpi-delta text-danger">{tipoLabel} cancelados</p>
            </button>
          </div>

          {/* ── BARRA DE FILTROS UNIFICADA (desktop) ── */}
          <div className="hidden sm:block panel p-3.5 space-y-3">
            <FaturaFilters
              statusFiltro={statusFiltro}
              onResetStatus={() => setStatusFiltro("Todos")}
              dataInicio={dataInicio}
              onDataInicioChange={setDataInicio}
              dataFim={dataFim}
              onDataFimChange={setDataFim}
              searchTerm={searchTerm}
              onSearchTermChange={setSearchTerm}
            />
            <div className="flex items-center gap-1.5 overflow-x-auto border-t border-border pt-3 scrollbar-hide">
              {TIPOS_TAB.map((tab) => {
                const count = tab.value === "Todos"
                  ? todosDocumentos.length
                  : todosDocumentos.filter((d) => d.tipo === tab.value).length;
                const isActive = tipoFiltro === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => { setTipoFiltro(tab.value); setStatusFiltro("Todos"); }}
                    className={cn(
                      "flex items-center gap-1.5 shrink-0 h-8 rounded-lg px-3 text-xs font-medium transition-colors",
                      isActive
                        ? "bg-primary text-white font-semibold"
                        : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/70"
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded text-[10px] font-bold tabular",
                        isActive ? "bg-primary/70 text-white" : "bg-card text-muted-foreground"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ── BARRA DE FILTROS UNIFICADA (mobile) ── */}
          <div className="sm:hidden panel p-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-2.5 h-10 border border-border rounded-lg px-3 bg-muted/50">
                <Search size={15} className="text-muted-foreground shrink-0" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Nº documento ou cliente"
                  className="flex-1 min-w-0 border-none outline-none text-[13px] text-foreground bg-transparent placeholder:text-muted-foreground"
                />
                {searchTerm && (
                  <button type="button" onClick={() => setSearchTerm("")} aria-label="Limpar pesquisa" className="text-muted-foreground">
                    <X size={14} />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowMobileFilters(!showMobileFilters)}
                aria-label="Mostrar filtros"
                aria-expanded={showMobileFilters}
                className={cn(
                  "relative w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 transition-colors",
                  showMobileFilters || temFiltros
                    ? "bg-accent border-primary/40 text-primary"
                    : "bg-card border-border text-muted-foreground"
                )}
              >
                <SlidersHorizontal size={16} />
              </button>
            </div>

            {showMobileFilters && (
              <div className="space-y-3 border-t border-border pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {STATUS_MOBILE.map((s) => {
                    const isActive = statusFiltro === s.value;
                    return (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => setStatusFiltro(s.value)}
                        className={cn(
                          "h-8 px-3 rounded-lg text-[11.5px] font-semibold transition-colors",
                          isActive
                            ? s.tone
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {s.label} ({contagemStatus[s.value]})
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide">
                  {TIPOS_TAB.map((tab) => {
                    const isActive = tipoFiltro === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        onClick={() => { setTipoFiltro(tab.value); }}
                        className={cn(
                          "shrink-0 h-8 px-3 rounded-lg text-[11.5px] font-medium transition-colors",
                          isActive
                            ? "bg-primary text-white font-semibold"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="mo-data-inicio" className="block text-[11px] font-medium text-muted-foreground mb-1">
                      Data inicial
                    </label>
                    <input
                      id="mo-data-inicio"
                      type="date"
                      value={dataInicio ? dataInicio.toISOString().split("T")[0] : ""}
                      onChange={(e) => setDataInicio(e.target.value ? new Date(e.target.value) : null)}
                      className="w-full h-9 px-2.5 rounded-lg border border-border bg-muted/50 text-xs text-foreground [color-scheme:light] dark:[color-scheme:dark]"
                    />
                  </div>
                  <div>
                    <label htmlFor="mo-data-fim" className="block text-[11px] font-medium text-muted-foreground mb-1">
                      Data final
                    </label>
                    <input
                      id="mo-data-fim"
                      type="date"
                      value={dataFim ? dataFim.toISOString().split("T")[0] : ""}
                      onChange={(e) => setDataFim(e.target.value ? new Date(e.target.value) : null)}
                      className="w-full h-9 px-2.5 rounded-lg border border-border bg-muted/50 text-xs text-foreground [color-scheme:light] dark:[color-scheme:dark]"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-[11.5px] text-muted-foreground">
                {faturasOrdenadas.length} de {todosDocumentos.length}{" "}
                {todosDocumentos.length === 1 ? "documento" : "documentos"}
              </span>
              {temFiltros && (
                <button type="button" onClick={limparTudo} className="text-[11.5px] text-primary font-semibold">
                  Limpar filtros
                </button>
              )}
            </div>
          </div>

          {/* ── TABELA (mobile) ── */}
          <div className="sm:hidden">
            <FaturaTable
              faturas={faturasOrdenadas}
              itemsPerPage={20}
              canUpdate={canUpdate}
              canDelete={canDelete}
            />
          </div>

          {/* ── TABELA (desktop) ── */}
          <div className="hidden sm:block panel overflow-hidden">
            <FaturaTable
              faturas={faturasOrdenadas}
              itemsPerPage={20}
              canUpdate={canUpdate}
              canDelete={canDelete}
            />
          </div>
        </>
      ) : (
        <DesignModelos />
      )}

    </div>
  );
}
