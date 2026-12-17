"use client";

import { useSyncExternalStore, useState } from "react";
import { useAppStore } from "@/lib/store";
import { useToastContext } from "@/components/ui/toast";
import { Plus, Wallet, CheckCircle2, Clock, TrendingDown, Search, SlidersHorizontal } from "lucide-react";
import { DespesaTable } from "./components/despesa-table";
import { DespesaFilters } from "./components/despesa-filters";
import { DespesaFormModal } from "./components/despesa-form-modal";
import { DespesaDetalhe } from "./components/despesa-detalhe";
import { ConfirmModal } from "@/components/confirm-modal";
import { formatAOA } from "@/lib/formatters";
import { usePermissions } from "@/hooks/use-permissions";

export default function DespesasPage() {
  const store = useAppStore();
  const { can } = usePermissions();
  const canManage = can("expenses.manage");
  const { success, error } = useToastContext();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [searchTerm, setSearchTerm] = useState("");
  const [estadoFiltro, setEstadoFiltro] = useState<string>("Todos");
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>("Todas");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const isMobile = useSyncExternalStore(
    (cb) => { window.addEventListener("resize", cb); return () => window.removeEventListener("resize", cb); },
    () => window.innerWidth < 640,
    () => false
  );

  const handleDelete = async () => {
    if (deleteId) {
      try {
        await store.deleteDespesa(deleteId);
        setViewId(null);
        success("Sucesso", "Despesa removida com sucesso.");
      } catch (e) {
        error("Erro", `Falha ao remover despesa: ${(e as Error).message}`);
      }
      setDeleteId(null);
    }
  };

  if (!mounted) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-6 space-y-5 animate-pulse">
        <div className="h-8 w-40 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-14 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  const categorias = Array.from(new Set(store.despesas.map((d) => d.categoria).filter(Boolean))).sort();

  const filteredDespesas = store.despesas.filter((d) => {
    if (estadoFiltro !== "Todos" && d.estado !== estadoFiltro) return false;
    if (categoriaFiltro !== "Todas" && d.categoria !== categoriaFiltro) return false;

    if (searchTerm.trim() !== "") {
      const term = searchTerm.toLowerCase();
      const matchDescricao = d.descricao.toLowerCase().includes(term);
      const matchCategoria = d.categoria.toLowerCase().includes(term);
      const fornecedor = d.fornecedorId ? store.getFornecedorPorId(d.fornecedorId) : undefined;
      const matchFornecedor = (fornecedor?.nome || "").toLowerCase().includes(term);
      if (!matchDescricao && !matchCategoria && !matchFornecedor) {
        return false;
      }
    }

    return true;
  });

  const hasActiveFilters =
    searchTerm !== "" || estadoFiltro !== "Todos" || categoriaFiltro !== "Todas";

  const totalDespesas = store.despesas.length;
  const valorTotal = store.despesas.reduce((sum, d) => sum + Number(d.total), 0);
  const despesasPagas = store.despesas.filter((d) => d.estado === "Paga");
  const despesasPendentes = store.despesas.filter((d) => d.estado === "Pendente");
  const valorPendente = despesasPendentes.reduce((sum, d) => sum + Number(d.total), 0);

  if (showForm) {
    const despesaParaEditarForm = editingId ? store.getDespesaPorId(editingId) : undefined;
    if (isMobile) {
      return (
        <DespesaFormModal
          despesa={despesaParaEditarForm}
          onClose={() => { setShowForm(false); setEditingId(null); }}
          onSave={() => { setShowForm(false); setEditingId(null); }}
        />
      );
    }
    return (
      <div className="max-w-7xl mx-auto space-y-5 animate-slide-up">
        <DespesaFormModal
          inline
          despesa={despesaParaEditarForm}
          onClose={() => { setShowForm(false); setEditingId(null); }}
          onSave={() => { setShowForm(false); setEditingId(null); }}
        />
      </div>
    );
  }

  const despesaDetalhe = viewId ? store.getDespesaPorId(viewId) : undefined;
  if (despesaDetalhe) {
    return (
      <>
        <DespesaDetalhe
          despesa={despesaDetalhe}
          fornecedorNome={
            despesaDetalhe.fornecedorId
              ? store.getFornecedorPorId(despesaDetalhe.fornecedorId)?.nome
              : undefined
          }
          onBack={() => setViewId(null)}
          onEdit={() => { setEditingId(despesaDetalhe.id); setShowForm(true); }}
          onDelete={() => setDeleteId(despesaDetalhe.id)}
          canManage={canManage}
        />
        {deleteId && (
          <ConfirmModal
            title="Remover Despesa"
            description="Tem certeza de que deseja remover esta despesa? Esta ação é irreversível."
            confirmText="Remover"
            variant="danger"
            onClose={() => setDeleteId(null)}
            onConfirm={handleDelete}
          />
        )}
      </>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-5 animate-slide-up">
      {/* ═══════════════════════════════════════════════════
          MOBILE — < sm  (Segmented + Cards)
          ═══════════════════════════════════════════════════ */}

      {/* ── MO: HEADER ── */}
      <div className="sm:hidden flex items-center gap-3 px-4 pt-4">
        <div className="flex-1">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Despesas</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {store.despesas.length} {store.despesas.length === 1 ? "despesa registada" : "despesas registadas"}
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => { setEditingId(null); setShowForm(true); }}
            className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20"
          >
            <Plus size={18} />
          </button>
        )}
      </div>

      {/* ── MO: SEGMENTED ESTADO FILTER ── */}
      <div className="sm:hidden flex gap-2 px-4">
        {([
          { label: "Todos", value: "Todos", count: totalDespesas },
          { label: "Pagas", value: "Paga", count: despesasPagas.length },
          { label: "Pendentes", value: "Pendente", count: despesasPendentes.length },
        ] as const).map((t) => (
          <button
            key={t.value}
            onClick={() => setEstadoFiltro(estadoFiltro === t.value ? "Todos" : t.value)}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${
              estadoFiltro === t.value
                ? t.value === "Paga"
                  ? "bg-teal-500 text-white shadow-md shadow-teal-500/20"
                  : t.value === "Pendente"
                    ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                    : "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
            }`}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {/* ── MO: SEARCH + FILTER TOGGLE ── */}
      <div className="sm:hidden flex items-center gap-2 px-4">
        <div className="flex-1 flex items-center gap-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 shadow-sm">
          <Search size={15} className="text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Pesquisar despesas…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 border-none outline-none text-xs text-slate-900 dark:text-white bg-transparent placeholder-slate-400 dark:placeholder-slate-500"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm("")} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          )}
        </div>
        <button
          onClick={() => setShowMobileFilters(!showMobileFilters)}
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-all ${
            showMobileFilters || categoriaFiltro !== "Todas"
              ? "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500"
          }`}
        >
          <SlidersHorizontal size={15} />
        </button>
      </div>

      {/* ── MO: EXPANDABLE CATEGORIA FILTER ── */}
      <div className={`sm:hidden overflow-hidden transition-all duration-300 ${showMobileFilters ? "max-h-60 opacity-100" : "max-h-0 opacity-0"}`}>
        <div className="mx-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 shadow-sm space-y-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Categoria</p>
            <select
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[13px] font-semibold text-slate-700 dark:text-slate-300"
            >
              <option value="Todas">Todas as categorias</option>
              {categorias.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          {hasActiveFilters && (
            <button
              onClick={() => { setSearchTerm(""); setEstadoFiltro("Todos"); setCategoriaFiltro("Todas"); setShowMobileFilters(false); }}
              className="w-full py-2 rounded-lg text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 transition-colors"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* ── MO: RESULT COUNT ── */}
      <div className="sm:hidden flex items-center justify-between px-4">
        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
          {filteredDespesas.length} {filteredDespesas.length === 1 ? "resultado" : "resultados"}
        </span>
        {hasActiveFilters && (
          <button
            onClick={() => { setSearchTerm(""); setEstadoFiltro("Todos"); setCategoriaFiltro("Todas"); setShowMobileFilters(false); }}
            className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* ── MO: TABELA (cards) ── */}
      <div className="sm:hidden">
        <DespesaTable
          despesas={filteredDespesas}
          onView={setViewId}
          onEdit={(id) => { setEditingId(id); setShowForm(true); }}
          onDelete={(id) => setDeleteId(id)}
          hasQuery={hasActiveFilters}
          canManage={canManage}
        />
      </div>

      {/* ═══════════════════════════════════════════════════
          DESKTOP — ≥ sm
          ═══════════════════════════════════════════════════ */}

      {/* ── DESKTOP: HEADER ── */}
      <div className="hidden sm:flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30">
            <Wallet size={20} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Despesas</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {store.despesas.length} {store.despesas.length === 1 ? "despesa registada" : "despesas registadas"}
            </p>
          </div>
        </div>

        {canManage && (
          <button
            id="despesas-btn-nova"
            onClick={() => { setEditingId(null); setShowForm(true); }}
            className="btn-primary"
          >
            <Plus size={16} />
            Nova Despesa
          </button>
        )}
      </div>

      {/* ── DESKTOP: MÉTRICAS ── */}
      <div className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total de Despesas
            </span>
            <span className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Wallet size={16} />
            </span>
          </div>
          <p className="text-[22px] font-extrabold leading-tight text-slate-900 dark:text-white mt-1.5">
            {totalDespesas}
          </p>
          <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
            {totalDespesas === 1 ? "Despesa registada" : "Despesas registadas"}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Valor Total
            </span>
            <span className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center">
              <TrendingDown size={16} />
            </span>
          </div>
          <p className="text-[22px] font-extrabold leading-tight text-slate-900 dark:text-white mt-1.5">
            {formatAOA(valorTotal)}
          </p>
          <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
            Todas as despesas
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pagas
            </span>
            <span className="w-9 h-9 rounded-lg bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <p className="text-[22px] font-extrabold leading-tight text-slate-900 dark:text-white mt-1.5">
            {despesasPagas.length}
          </p>
          <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
            {formatAOA(despesasPagas.reduce((sum, d) => sum + Number(d.total), 0))}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-start justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pendentes
            </span>
            <span className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock size={16} />
            </span>
          </div>
          <p className="text-[22px] font-extrabold leading-tight text-slate-900 dark:text-white mt-1.5">
            {despesasPendentes.length}
          </p>
          <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
            {formatAOA(valorPendente)}
          </p>
        </div>
      </div>

      {/* ── DESKTOP: FILTROS ── */}
      <div className="hidden sm:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm">
        <DespesaFilters
          searchTerm={searchTerm}
          onSearchTermChange={setSearchTerm}
          estadoFiltro={estadoFiltro}
          onEstadoChange={setEstadoFiltro}
          categoriaFiltro={categoriaFiltro}
          onCategoriaChange={setCategoriaFiltro}
          categorias={categorias}
        />
      </div>

      {/* ── DESKTOP: TABELA ── */}
      <div className="hidden sm:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm overflow-hidden">
        <DespesaTable
          despesas={filteredDespesas}
          onView={setViewId}
          onEdit={(id) => { setEditingId(id); setShowForm(true); }}
          onDelete={(id) => setDeleteId(id)}
          hasQuery={hasActiveFilters}
          canManage={canManage}
        />
      </div>

      {/* ── MODAL DE CONFIRMAÇÃO ─────────────────────── */}
      {deleteId && (
        <ConfirmModal
          title="Remover Despesa"
          description="Tem certeza de que deseja remover esta despesa? Esta ação é irreversível."
          confirmText="Remover"
          variant="danger"
          onClose={() => setDeleteId(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
