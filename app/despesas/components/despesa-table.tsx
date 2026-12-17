"use client";

import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Despesa } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { Wallet, MoreVertical, Pencil, Trash2, ChevronLeft, ChevronRight, ChevronRight as ChevronRightIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatAOA, formatData } from "@/lib/formatters";
import { useAppStore } from "@/lib/store";

interface DespesaTableProps {
  despesas: Despesa[];
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  hasQuery?: boolean;
  isSearching?: boolean;
  itemsPerPage?: number;
  canManage?: boolean;
}

const ESTADO_BADGE = {
  Paga: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400 border border-teal-200 dark:border-teal-800",
  Pendente: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800",
};

export function DespesaTable({
  despesas,
  onView,
  onEdit,
  onDelete,
  hasQuery = false,
  isSearching = false,
  itemsPerPage = 20,
  canManage = true,
}: DespesaTableProps) {
  const store = useAppStore();
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(despesas.length / itemsPerPage) || 1;
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const startIndex = (safePage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, despesas.length);
  const currentDespesas = despesas.slice(startIndex, endIndex);

  if (isSearching) {
    return (
      <div className="p-12 text-center space-y-3">
        <div className="flex justify-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-sm text-gray-400">A pesquisar despesas…</p>
      </div>
    );
  }

  if (despesas.length === 0) {
    return (
      <div className="p-12 text-center space-y-3">
        <div className="flex justify-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <Wallet className="w-5 h-5 text-slate-400" />
          </div>
        </div>
        {hasQuery ? (
          <>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Sem resultados</p>
            <p className="text-xs text-slate-400">Tente pesquisar por outro termo ou categoria.</p>
          </>
        ) : (
          <>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Nenhuma despesa registada</p>
            <p className="text-xs text-slate-400">Clique em &quot;Nova Despesa&quot; para começar.</p>
          </>
        )}
      </div>
    );
  }

  return (
    <>
      {/* ── MOBILE CARD LIST ────────────────────────────── */}
      <div className="sm:hidden">
        {currentDespesas.map((despesa, index) => {
          const fornecedor = despesa.fornecedorId ? store.getFornecedorPorId(despesa.fornecedorId) : undefined;
          return (
            <div
              key={despesa.id}
              onClick={() => onView(despesa.id)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 active:bg-slate-50 dark:active:bg-slate-800/30 transition-colors cursor-pointer animate-in fade-in slide-in-from-bottom-1 border-l-[3px]",
                despesa.estado === "Paga" ? "border-l-teal-500" : "border-l-amber-500"
              )}
              style={{ animationDelay: `${index * 30}ms`, animationFillMode: "both" }}
            >
              <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                  {despesa.descricao.split(" ").filter(Boolean).map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[14px] font-semibold text-slate-900 dark:text-white truncate">
                    {despesa.descricao}
                  </p>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded text-[10px] font-bold uppercase shrink-0",
                      despesa.estado === "Paga"
                        ? "bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400"
                        : "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
                    )}
                  >
                    {despesa.estado}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {fornecedor?.nome || "Sem fornecedor"} · {formatData(despesa.data)}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <span className="text-[13px] font-bold text-slate-900 dark:text-white font-mono">
                  {formatAOA(despesa.total)}
                </span>
                <ChevronRightIcon size={16} className="text-slate-300 dark:text-slate-600 ml-1" />
              </div>
            </div>
          );
        })}

        {/* Mobile pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Página {safePage} de {totalPages}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={safePage === 1}
                className="px-3 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 disabled:opacity-40"
              >
                Anterior
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={safePage === totalPages}
                className="px-3 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 disabled:opacity-40"
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── DESKTOP TABLE ───────────────────────────────── */}
      <div className="hidden sm:block">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descrição</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Fornecedor</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-right">Valor Total</TableHead>
                <TableHead>Estado</TableHead>
                {canManage && <TableHead className="text-right">Ações</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentDespesas.map((despesa, index) => {
                const fornecedor = despesa.fornecedorId ? store.getFornecedorPorId(despesa.fornecedorId) : undefined;
                return (
                  <TableRow
                    key={despesa.id}
                    onClick={() => onView(despesa.id)}
                    className={cn(
                      "cursor-pointer transition-colors duration-150 border-b border-slate-100 dark:border-slate-800/80",
                      index % 2 !== 0 && "bg-slate-50/60 dark:bg-slate-800/20",
                      "hover:bg-blue-50/40 dark:hover:bg-slate-800/50",
                      "animate-in fade-in slide-in-from-bottom-1"
                    )}
                    style={{ animationDelay: `${index * 30}ms`, animationFillMode: "both" }}
                  >
                    <TableCell className="font-medium">{despesa.descricao}</TableCell>
                    <TableCell className="text-gray-600">{despesa.categoria}</TableCell>
                    <TableCell className="text-gray-600">{fornecedor?.nome || "-"}</TableCell>
                    <TableCell className="text-gray-600">{formatData(despesa.data)}</TableCell>
                    <TableCell className="text-right font-mono font-semibold">
                      {formatAOA(despesa.total)}
                    </TableCell>
                    <TableCell>
                      <Badge className={ESTADO_BADGE[despesa.estado]}>
                        {despesa.estado}
                      </Badge>
                    </TableCell>
                    {canManage && (
                    <TableCell className="text-right">
                      <MenuPrimitive.Root>
                        <MenuPrimitive.Trigger
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center justify-center p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                          aria-label="Ações da despesa"
                        >
                          <MoreVertical size={16} />
                        </MenuPrimitive.Trigger>
                        <MenuPrimitive.Portal>
                          <MenuPrimitive.Positioner side="bottom" align="end" sideOffset={6} className="isolate z-50">
                            <MenuPrimitive.Popup className="relative min-w-[180px] origin-(--transform-origin) rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-1.5 animate-scale-in">
                              <MenuPrimitive.Item
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEdit(despesa.id);
                                }}
                                className={cn(
                                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 outline-none select-none cursor-pointer transition-colors",
                                  "data-highlighted:bg-slate-100 dark:data-highlighted:bg-slate-800"
                                )}
                              >
                                <Pencil size={16} className="text-slate-400 shrink-0" />
                                Editar
                              </MenuPrimitive.Item>

                              <MenuPrimitive.Separator className="my-1 h-px bg-slate-100 dark:bg-slate-800" />

                              <MenuPrimitive.Item
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDelete(despesa.id);
                                }}
                                className={cn(
                                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-red-600 dark:text-red-400 outline-none select-none cursor-pointer transition-colors",
                                  "data-highlighted:bg-red-50 dark:data-highlighted:bg-red-950/40"
                                )}
                              >
                                <Trash2 size={16} className="shrink-0" />
                                Remover
                              </MenuPrimitive.Item>
                            </MenuPrimitive.Popup>
                          </MenuPrimitive.Positioner>
                        </MenuPrimitive.Portal>
                      </MenuPrimitive.Root>
                    </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {/* Controles de Paginação (20 itens por página) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            A exibir <strong className="font-semibold text-slate-800 dark:text-slate-200">{startIndex + 1}</strong> a{" "}
            <strong className="font-semibold text-slate-800 dark:text-slate-200">{endIndex}</strong> de{" "}
            <strong className="font-semibold text-slate-800 dark:text-slate-200">{despesas.length}</strong> despesas
          </p>

          {totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={safePage === 1}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Página Anterior"
              >
                <ChevronLeft size={16} />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all ${
                    pageNum === safePage
                      ? "bg-blue-600 text-white shadow-sm"
                      : "border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={safePage === totalPages}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Próxima Página"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
