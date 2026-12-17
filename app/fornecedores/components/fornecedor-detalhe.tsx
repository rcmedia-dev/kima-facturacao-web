"use client";

import { ArrowLeft, Pencil, Trash2, Truck, Phone, Mail, MapPin } from "lucide-react";
import { Fornecedor } from "@/lib/types";
import { formatDataCompleta } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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

interface FornecedorDetalheProps {
  fornecedor: Fornecedor;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  canManage?: boolean;
}

export function FornecedorDetalhe({
  fornecedor,
  onBack,
  onEdit,
  onDelete,
  canManage = true,
}: FornecedorDetalheProps) {
  const contactosPreenchidos = [fornecedor.telefone, fornecedor.email, fornecedor.morada].filter(
    Boolean
  ).length;
  const temDadosBancarios = Boolean((fornecedor.bancaria || "").trim());
  const dias = diferencaEmDias(fornecedor.ultimaAtualizacao);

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
          Voltar aos fornecedores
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
        icon={iniciais(fornecedor.nome) || <Truck size={26} />}
        eyebrow={`Ficha de fornecedor · NIF ${fornecedor.nif || "—"}`}
        titulo={fornecedor.nome}
        meta={[
          "Fornecedor",
          fornecedor.morada || "Sem morada",
          `Fornecedor desde ${formatDataCompleta(fornecedor.dataCriacao)}`,
        ]}
        estado={fornecedor.ativo ? "Ativo" : "Inativo"}
        estadoAtivo={fornecedor.ativo}
      />

      <KpiGrid>
        <KpiCard
          label="Contactos preenchidos"
          value={`${contactosPreenchidos} de 3`}
          detail="Telefone · email · morada"
          tom={contactosPreenchidos === 3 ? "positivo" : contactosPreenchidos >= 2 ? "neutro" : "aviso"}
        />
        <KpiCard
          label="Dados bancários"
          value={temDadosBancarios ? "Registado" : "Em falta"}
          detail={temDadosBancarios ? "Conta / IBAN para pagamentos" : "Sem conta associada"}
          tom={temDadosBancarios ? "positivo" : "aviso"}
        />
        <KpiCard
          label="Antiguidade"
          value={antiguidadeDesde(fornecedor.dataCriacao)}
          detail="Tempo como fornecedor registado"
        />
        <KpiCard
          label="Última atualização"
          value={dias === 0 ? "Hoje" : `Há ${dias} dia${dias === 1 ? "" : "s"}`}
          detail={formatDataCompleta(fornecedor.ultimaAtualizacao)}
        />
      </KpiGrid>

      {/* ── Corpo: ficha + resumo ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-4">
          <PainelFicha titulo="Identificação">
            <GrelhaDetalhe>
              <ItemDetalhe label="Denominação" value={fornecedor.nome || "-"} completo />
              <ItemDetalhe label="NIF" value={fornecedor.nif || "-"} mono />
              <ItemDetalhe label="Tipo" value="Fornecedor" />
              <ItemDetalhe label="Estado" value={fornecedor.ativo ? "Ativo" : "Inativo"} />
              <ItemDetalhe label="Morada fiscal" value={fornecedor.morada || "-"} completo />
            </GrelhaDetalhe>
          </PainelFicha>

          <PainelFicha titulo="Contactos">
            <GrelhaDetalhe>
              <ItemDetalhe label="Telefone" value={fornecedor.telefone || "Sem telefone"} mono />
              <ItemDetalhe label="Email" value={fornecedor.email || "Sem email"} />
              <ItemDetalhe label="Morada" value={fornecedor.morada || "Sem morada"} completo />
            </GrelhaDetalhe>
          </PainelFicha>

          <PainelFicha titulo="Dados bancários">
            <GrelhaDetalhe>
              <ItemDetalhe
                label="Conta / IBAN"
                value={fornecedor.bancaria || "Sem dados bancários registados"}
                mono={temDadosBancarios}
                completo
              />
            </GrelhaDetalhe>
          </PainelFicha>
        </div>

        {/* ── Resumo lateral ── */}
        <div className="space-y-4 lg:sticky lg:top-5 lg:self-start">
          <PainelFicha titulo="Contacto rápido">
            <div className="space-y-2.5">
              <a
                href={fornecedor.telefone ? `tel:${fornecedor.telefone}` : undefined}
                className={cn(
                  "flex items-center gap-2.5 text-[12.5px] font-medium",
                  fornecedor.telefone
                    ? "text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                    : "pointer-events-none text-slate-400 dark:text-slate-500"
                )}
              >
                <Phone size={14} className="shrink-0" />
                <span className="truncate">{fornecedor.telefone || "Sem telefone"}</span>
              </a>
              <a
                href={fornecedor.email ? `mailto:${fornecedor.email}` : undefined}
                className={cn(
                  "flex items-center gap-2.5 text-[12.5px] font-medium",
                  fornecedor.email
                    ? "text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                    : "pointer-events-none text-slate-400 dark:text-slate-500"
                )}
              >
                <Mail size={14} className="shrink-0" />
                <span className="truncate">{fornecedor.email || "Sem email"}</span>
              </a>
              <div className="flex items-start gap-2.5 text-[12.5px] font-medium text-slate-700 dark:text-slate-300">
                <MapPin size={14} className="mt-0.5 shrink-0" />
                <span>{fornecedor.morada || "Sem morada"}</span>
              </div>
            </div>
          </PainelFicha>

          <PainelFicha titulo="Registo">
            <LinhaResumo label="Fornecedor desde" value={formatDataCompleta(fornecedor.dataCriacao)} />
            <LinhaResumo label="Atualizado em" value={formatDataCompleta(fornecedor.ultimaAtualizacao)} />
            <LinhaResumo label="Identificador" value={fornecedor.id.slice(0, 8).toUpperCase()} mono />
          </PainelFicha>

          <div className="rounded-xl border border-blue-200/60 bg-blue-50/60 p-4 dark:border-blue-500/25 dark:bg-blue-500/10">
            <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              Este fornecedor é usado nas despesas e documentos de compra. Alterações aos dados
              aplicam-se apenas a documentos futuros.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
