"use client";

import {
  ArrowLeft,
  Pencil,
  Trash2,
  Wallet,
  Building2,
  CreditCard,
  CalendarDays,
  StickyNote,
} from "lucide-react";
import { Despesa } from "@/lib/types";
import { formatAOA, formatDataCompleta } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import {
  antiguidadeDesde,
  diferencaEmDias,
  FichaHero,
  GrelhaDetalhe,
  iniciais,
  ItemDetalhe,
  KpiCard,
  KpiGrid,
  LinhaResumo,
  PainelFicha,
} from "@/components/detalhe-ficha";

interface DespesaDetalheProps {
  despesa: Despesa;
  fornecedorNome?: string;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  canManage?: boolean;
}

export function DespesaDetalhe({
  despesa,
  fornecedorNome,
  onBack,
  onEdit,
  onDelete,
  canManage = true,
}: DespesaDetalheProps) {
  const paga = despesa.estado === "Paga";
  const valorIVA = Number(despesa.total) - Number(despesa.valor);
  const dias = diferencaEmDias(despesa.dataCriacao);

  return (
    <div className="max-w-7xl mx-auto space-y-5 animate-slide-up">
      {/* ── Barra de navegação ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12.5px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <ArrowLeft size={15} />
          Voltar às despesas
        </button>

        {canManage && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Pencil size={14} />
              Editar
            </Button>
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12.5px] font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <Trash2 size={14} />
              Remover
            </button>
          </div>
        )}
      </div>

      {/* ── Perfil executivo ── */}
      <FichaHero
        circular
        icon={iniciais(despesa.descricao) || <Wallet size={24} />}
        eyebrow={`Ficha de despesa · ${despesa.categoria || "Sem categoria"}`}
        titulo={despesa.descricao}
        meta={[
          fornecedorNome || "Sem fornecedor",
          formatDataCompleta(despesa.data),
          formatAOA(despesa.total),
        ]}
        estado={despesa.estado}
        estadoAtivo={paga}
        estadoTom={paga ? "positivo" : "aviso"}
      />

      <KpiGrid>
        <KpiCard
          label="Valor total"
          value={formatAOA(despesa.total)}
          detail={paga ? "Despesa paga" : "Pagamento pendente"}
          tom={paga ? "positivo" : "aviso"}
        />
        <KpiCard
          label="Valor base"
          value={formatAOA(despesa.valor)}
          detail="Montante antes de IVA"
        />
        <KpiCard
          label="IVA"
          value={despesa.taxaIVA === 0 ? "Isento" : `${despesa.taxaIVA}%`}
          detail={despesa.taxaIVA === 0 ? "Operação isenta" : `Imposto: ${formatAOA(valorIVA)}`}
        />
        <KpiCard
          label="Antiguidade"
          value={antiguidadeDesde(despesa.dataCriacao)}
          detail={dias === 0 ? "Registada hoje" : `Há ${dias} dia${dias === 1 ? "" : "s"}`}
        />
      </KpiGrid>

      {/* ── Corpo: ficha + resumo ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-4">
          <PainelFicha titulo="Identificação">
            <GrelhaDetalhe>
              <ItemDetalhe label="Descrição" value={despesa.descricao || "-"} completo />
              <ItemDetalhe label="Categoria" value={despesa.categoria || "Geral"} />
              <ItemDetalhe label="Fornecedor" value={fornecedorNome || "Sem fornecedor associado"} />
              <ItemDetalhe label="Estado" value={despesa.estado} />
              <ItemDetalhe label="Data da despesa" value={formatDataCompleta(despesa.data)} />
            </GrelhaDetalhe>
          </PainelFicha>

          <PainelFicha titulo="Valores">
            <GrelhaDetalhe>
              <ItemDetalhe label="Valor base" value={formatAOA(despesa.valor)} mono />
              <ItemDetalhe
                label="Taxa de IVA"
                value={despesa.taxaIVA === 0 ? "Isento" : `${despesa.taxaIVA}%`}
              />
              <ItemDetalhe label="Valor de IVA" value={formatAOA(valorIVA)} mono />
              <ItemDetalhe label="Valor total" value={formatAOA(despesa.total)} mono />
            </GrelhaDetalhe>
          </PainelFicha>

          <PainelFicha titulo="Pagamento">
            <GrelhaDetalhe>
              <ItemDetalhe label="Data" value={formatDataCompleta(despesa.data)} />
              <ItemDetalhe label="Forma de pagamento" value={despesa.formaPagamento} />
              <ItemDetalhe label="Estado" value={despesa.estado} />
            </GrelhaDetalhe>
          </PainelFicha>

          <PainelFicha titulo="Observações">
            <p className="text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              {despesa.observacoes || "Sem observações registadas."}
            </p>
          </PainelFicha>
        </div>

        {/* ── Resumo lateral ── */}
        <div className="space-y-4 lg:sticky lg:top-5 lg:self-start">
          <PainelFicha titulo="Resumo do pagamento">
            <LinhaResumo label="Valor base" value={formatAOA(despesa.valor)} mono />
            <LinhaResumo
              label="IVA"
              value={despesa.taxaIVA === 0 ? "Isento" : `${despesa.taxaIVA}%`}
            />
            <LinhaResumo
              label="Total"
              value={formatAOA(despesa.total)}
              mono
              tom={paga ? "positivo" : "aviso"}
            />
            <LinhaResumo label="Estado" value={despesa.estado} tom={paga ? "positivo" : "aviso"} />
            <LinhaResumo label="Forma" value={despesa.formaPagamento} />
          </PainelFicha>

          <PainelFicha titulo="Detalhes rápidos">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5 text-[12.5px] font-medium text-slate-700 dark:text-slate-300">
                <Building2 size={14} className="shrink-0" />
                <span className="truncate">{fornecedorNome || "Sem fornecedor"}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[12.5px] font-medium text-slate-700 dark:text-slate-300">
                <CalendarDays size={14} className="shrink-0" />
                <span className="truncate">{formatDataCompleta(despesa.data)}</span>
              </div>
              <div className="flex items-center gap-2.5 text-[12.5px] font-medium text-slate-700 dark:text-slate-300">
                <CreditCard size={14} className="shrink-0" />
                <span className="truncate">{despesa.formaPagamento}</span>
              </div>
              <div className="flex items-start gap-2.5 text-[12.5px] font-medium text-slate-700 dark:text-slate-300">
                <StickyNote size={14} className="mt-0.5 shrink-0" />
                <span>{despesa.observacoes || "Sem observações"}</span>
              </div>
            </div>
          </PainelFicha>

          <PainelFicha titulo="Registo">
            <LinhaResumo label="Criada em" value={formatDataCompleta(despesa.dataCriacao)} />
            <LinhaResumo label="Atualizada em" value={formatDataCompleta(despesa.ultimaAtualizacao)} />
            <LinhaResumo label="Identificador" value={despesa.id.slice(0, 8).toUpperCase()} mono />
          </PainelFicha>

          <div className="rounded-xl border border-blue-200/60 bg-blue-50/60 p-4 dark:border-blue-500/25 dark:bg-blue-500/10">
            <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              Esta despesa é usada no controlo de custos e no apuramento de resultados. Alterações
              aplicam-se apenas a registos futuros.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
