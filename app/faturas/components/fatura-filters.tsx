"use client";

import { Search, X, FilterX } from "lucide-react";

interface FaturaFiltersProps {
  dataInicio: Date | null;
  onDataInicioChange: (data: Date | null) => void;
  dataFim: Date | null;
  onDataFimChange: (data: Date | null) => void;
  searchTerm: string;
  onSearchTermChange: (term: string) => void;
  onResetStatus: () => void;
  statusFiltro: string;
}

/** Barra de filtros compacta: pesquisa + intervalo de datas + limpar, numa linha. */
export function FaturaFilters({
  dataInicio,
  onDataInicioChange,
  dataFim,
  onDataFimChange,
  searchTerm,
  onSearchTermChange,
  onResetStatus,
  statusFiltro,
}: FaturaFiltersProps) {
  const temDatas = dataInicio !== null || dataFim !== null;
  const hasActiveFilters = statusFiltro !== "Todos" || temDatas || searchTerm !== "";

  const handleClear = () => {
    onResetStatus();
    onDataInicioChange(null);
    onDataFimChange(null);
    onSearchTermChange("");
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
      {/* Pesquisa */}
      <div className="relative flex-1 min-w-0">
        <label htmlFor="faturas-pesquisa" className="sr-only">
          Pesquisar documentos
        </label>
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          id="faturas-pesquisa"
          type="text"
          value={searchTerm}
          onChange={(e) => onSearchTermChange(e.target.value)}
          placeholder="Pesquisar por nº de documento ou cliente…"
          className="input-kima pl-9 pr-8"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => onSearchTermChange("")}
            aria-label="Limpar pesquisa"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Datas */}
      <div className="flex items-center gap-2">
        <div>
          <label htmlFor="faturas-data-inicio" className="sr-only">
            Data inicial
          </label>
          <input
            id="faturas-data-inicio"
            type="date"
            value={dataInicio ? dataInicio.toISOString().split("T")[0] : ""}
            onChange={(e) =>
              onDataInicioChange(e.target.value ? new Date(e.target.value) : null)
            }
            title="Data inicial"
            className="h-10 px-3 rounded-lg text-[13px] bg-muted/60 border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 [color-scheme:light] dark:[color-scheme:dark]"
          />
        </div>
        <span className="text-muted-foreground text-xs">a</span>
        <div>
          <label htmlFor="faturas-data-fim" className="sr-only">
            Data final
          </label>
          <input
            id="faturas-data-fim"
            type="date"
            value={dataFim ? dataFim.toISOString().split("T")[0] : ""}
            onChange={(e) =>
              onDataFimChange(e.target.value ? new Date(e.target.value) : null)
            }
            title="Data final"
            className="h-10 px-3 rounded-lg text-[13px] bg-muted/60 border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 [color-scheme:light] dark:[color-scheme:dark]"
          />
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClear}
            className="btn-ghost h-10 border border-border"
            title="Limpar filtros"
          >
            <FilterX size={14} />
            Limpar
          </button>
        )}
      </div>
    </div>
  );
}
