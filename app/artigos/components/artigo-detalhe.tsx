"use client";

import { ArrowLeft, Pencil, Trash2, Package, Wrench } from "lucide-react";
import { Artigo } from "@/lib/types";
import { formatMoedaAOA, formatDataCompleta } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  FichaHero,
  GrelhaDetalhe,
  ItemDetalhe,
  KpiCard,
  KpiGrid,
  LinhaResumo,
  PainelFicha,
} from "@/components/detalhe-ficha";

const UNIDADE_MEDIDA_LABEL: Record<string, string> = {
  UN: "Unidade",
  KG: "Kilogramas",
  M: "Metros",
  M2: "Metros Quadrados",
  L: "Litros",
  H: "Horas",
  DIA: "Dias",
  MES: "Meses",
};

interface ArtigoDetalheProps {
  artigo: Artigo;
  fornecedorNome?: string;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  canManage?: boolean;
}

export function ArtigoDetalhe({
  artigo,
  fornecedorNome,
  onBack,
  onEdit,
  onDelete,
  canManage = true,
}: ArtigoDetalheProps) {
  const isServico = artigo.tipo === "Serviço";
  const unidadeLabel = UNIDADE_MEDIDA_LABEL[artigo.unidadeMedida] || artigo.unidadeMedida;
  const codigo = artigo.codigo || artigo.id.slice(0, 8).toUpperCase();
  const stockBaixo = !isServico && artigo.stockMinimo > 0 && artigo.stock <= artigo.stockMinimo;
  const stockPct =
    artigo.stockMinimo > 0 ? Math.min(100, Math.round((artigo.stock / artigo.stockMinimo) * 100)) : 100;
  const valorIVA = artigo.preco * (artigo.taxaIVA / 100);
  const precoComIVA = artigo.preco + valorIVA;
  const valorStock = artigo.preco * artigo.stock;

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
          Voltar aos artigos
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
        icon={isServico ? <Wrench size={26} /> : <Package size={26} />}
        eyebrow={`Ficha de ${isServico ? "serviço" : "produto"} · ${codigo}`}
        titulo={artigo.descricao}
        meta={[artigo.categoria || "Sem categoria", artigo.tipo || "Produto", unidadeLabel, fornecedorNome || ""]}
        estado={artigo.ativo ? (stockBaixo ? "Ativo · Reposição" : "Ativo e vendável") : "Inativo"}
        estadoAtivo={artigo.ativo}
      />

      <KpiGrid>
        <KpiCard
          label="Preço de venda"
          value={formatMoedaAOA(precoComIVA)}
          detail={artigo.taxaIVA === 0 ? "Isento de IVA" : `IVA ${artigo.taxaIVA}% incluído`}
        />
        <KpiCard
          label="Preço sem IVA"
          value={formatMoedaAOA(artigo.preco)}
          detail={artigo.taxaIVA === 0 ? "Operação isenta" : `Base tributável · IVA ${formatMoedaAOA(valorIVA)}`}
        />
        <KpiCard
          label={isServico ? "Controlo de stock" : "Stock disponível"}
          value={isServico ? "Sem stock" : `${artigo.stock.toLocaleString("pt-PT")} un.`}
          detail={isServico ? "Prestação sob encomenda" : `Mínimo definido: ${artigo.stockMinimo} un.`}
          tom={isServico ? "neutro" : stockBaixo ? "aviso" : "positivo"}
        />
        <KpiCard
          label="Valor em stock"
          value={isServico ? "—" : formatMoedaAOA(valorStock)}
          detail={isServico ? "Não aplicável a serviços" : "Ao preço de venda atual"}
        />
      </KpiGrid>

      {/* ── Corpo: ficha + resumo ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-4">
          <PainelFicha titulo="Identificação">
            <GrelhaDetalhe>
              <ItemDetalhe label="Descrição" value={artigo.descricao || "-"} completo />
              <ItemDetalhe label="Código" value={codigo} mono />
              <ItemDetalhe label="Categoria" value={artigo.categoria || "Geral"} />
              <ItemDetalhe label="Tipo de artigo" value={artigo.tipo || "Produto"} />
              <ItemDetalhe label="Unidade de medida" value={unidadeLabel} />
              <ItemDetalhe label="Fornecedor" value={fornecedorNome || "Sem fornecedor associado"} />
              <ItemDetalhe label="Estado" value={artigo.ativo ? "Ativo" : "Inativo"} />
            </GrelhaDetalhe>
          </PainelFicha>

          <PainelFicha titulo="Preço e imposto">
            <GrelhaDetalhe>
              <ItemDetalhe label="Preço base" value={formatMoedaAOA(artigo.preco)} mono />
              <ItemDetalhe
                label="Taxa de IVA"
                value={artigo.taxaIVA === 0 ? "Isento" : `${artigo.taxaIVA}%`}
              />
              <ItemDetalhe label="Valor de IVA" value={formatMoedaAOA(valorIVA)} mono />
              <ItemDetalhe label="Preço com IVA" value={formatMoedaAOA(precoComIVA)} mono />
              {artigo.desconto != null && artigo.desconto > 0 && (
                <ItemDetalhe label="Desconto por omissão" value={`${artigo.desconto}%`} />
              )}
              {artigo.retencao != null && artigo.retencao > 0 && (
                <ItemDetalhe label="Retenção na fonte" value={`${artigo.retencao}%`} />
              )}
              {artigo.taxaIVA === 0 && artigo.motivoIsencao && (
                <ItemDetalhe label="Motivo de isenção" value={artigo.motivoIsencao} completo />
              )}
            </GrelhaDetalhe>
          </PainelFicha>
        </div>

        {/* ── Resumo lateral ── */}
        <div className="space-y-4 lg:sticky lg:top-5 lg:self-start">
          <PainelFicha titulo={isServico ? "Prestação do serviço" : "Controlo de inventário"}>
            {isServico ? (
              <p className="text-[12px] leading-relaxed text-slate-600 dark:text-slate-300">
                Serviço prestado sob encomenda, sem controlo de existências. A unidade de cobrança é{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {unidadeLabel.toLowerCase()}
                </span>
                .
              </p>
            ) : (
              <>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[22px] font-extrabold leading-none text-slate-900 dark:text-white">
                    {artigo.stock.toLocaleString("pt-PT")}
                    <span className="ml-1.5 text-[12px] font-medium text-slate-500 dark:text-slate-400">
                      unidades
                    </span>
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-semibold",
                      stockBaixo
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    )}
                  >
                    {stockBaixo ? "Reposição recomendada" : "Nível suficiente"}
                  </span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={cn("h-full rounded-full", stockBaixo ? "bg-amber-500" : "bg-emerald-500")}
                    style={{ width: `${stockPct}%` }}
                  />
                </div>
                <div className="mt-3">
                  <LinhaResumo label="Stock mínimo" value={`${artigo.stockMinimo} un.`} mono />
                  <LinhaResumo label="Valor em stock" value={formatMoedaAOA(valorStock)} mono />
                  <LinhaResumo
                    label="Preço com IVA"
                    value={formatMoedaAOA(precoComIVA)}
                    mono
                    tom="positivo"
                  />
                </div>
              </>
            )}
          </PainelFicha>

          <PainelFicha titulo="Registo">
            <LinhaResumo label="Criado em" value={formatDataCompleta(artigo.dataCriacao)} />
            <LinhaResumo label="Atualizado em" value={formatDataCompleta(artigo.ultimaAtualizacao)} />
          </PainelFicha>

          <div className="rounded-xl border border-blue-200/60 bg-blue-50/60 p-4 dark:border-blue-500/25 dark:bg-blue-500/10">
            <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              Este artigo é usado nas faturas e propostas. Alterações ao preço ou IVA aplicam-se apenas a
              documentos futuros.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
