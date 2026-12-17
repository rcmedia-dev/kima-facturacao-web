"use client";

import { ArrowLeft, Pencil, Trash2, Phone, Mail, MapPin, Building2 } from "lucide-react";
import { Cliente } from "@/lib/types";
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

interface ClienteDetalheProps {
  cliente: Cliente;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export function ClienteDetalhe({
  cliente,
  onBack,
  onEdit,
  onDelete,
  canEdit = true,
  canDelete = true,
}: ClienteDetalheProps) {
  const isPJ = cliente.tipo === "PJ";
  const tipoLabel = isPJ ? "Pessoa Jurídica" : "Pessoa Física";
  const contactosPreenchidos = [cliente.telefone, cliente.email, cliente.morada].filter(Boolean).length;
  const antiguidade = antiguidadeDesde(cliente.dataCriacao);
  const dias = diferencaEmDias(cliente.ultimaAtualizacao);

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
          Voltar aos clientes
        </button>

        <div className="flex items-center gap-2">
          {canEdit && (
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Pencil size={14} />
              Editar
            </Button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12.5px] font-semibold text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <Trash2 size={14} />
              Remover
            </button>
          )}
        </div>
      </div>

      {/* ── Perfil executivo ── */}
      <FichaHero
        circular
        icon={iniciais(cliente.nome) || <Building2 size={24} />}
        eyebrow={`Ficha de cliente · NIF ${cliente.nif || "—"}`}
        titulo={cliente.nome}
        meta={[tipoLabel, cliente.morada || "Sem morada", `Cliente desde ${formatDataCompleta(cliente.dataCriacao)}`]}
        estado={cliente.ativo ? "Ativo" : "Inativo"}
        estadoAtivo={cliente.ativo}
      />

      <KpiGrid>
        <KpiCard
          label="Tipo de entidade"
          value={isPJ ? "Empresa" : "Particular"}
          detail={tipoLabel}
        />
        <KpiCard
          label="Contactos preenchidos"
          value={`${contactosPreenchidos} de 3`}
          detail="Telefone · email · morada"
          tom={contactosPreenchidos === 3 ? "positivo" : contactosPreenchidos >= 2 ? "neutro" : "aviso"}
        />
        <KpiCard label="Antiguidade" value={antiguidade} detail="Tempo como cliente registado" />
        <KpiCard
          label="Última atualização"
          value={dias === 0 ? "Hoje" : `Há ${dias} dia${dias === 1 ? "" : "s"}`}
          detail={formatDataCompleta(cliente.ultimaAtualizacao)}
        />
      </KpiGrid>

      {/* ── Corpo: ficha + resumo ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-4">
          <PainelFicha titulo={isPJ ? "Perfil institucional" : "Perfil do cliente"}>
            <GrelhaDetalhe>
              <ItemDetalhe label="Denominação" value={cliente.nome || "-"} completo />
              <ItemDetalhe label="NIF" value={cliente.nif || "-"} mono />
              <ItemDetalhe label="Tipo de entidade" value={tipoLabel} />
              <ItemDetalhe label="Estado" value={cliente.ativo ? "Ativo" : "Inativo"} />
              <ItemDetalhe label="Morada fiscal" value={cliente.morada || "-"} completo />
              {isPJ && (
                <>
                  <ItemDetalhe label="Responsável" value={cliente.responsavel || "-"} />
                  <ItemDetalhe label="Inscrição social" value={cliente.inscricaoSocial || "-"} mono />
                </>
              )}
            </GrelhaDetalhe>
          </PainelFicha>

          <PainelFicha titulo="Contactos">
            <GrelhaDetalhe>
              <ItemDetalhe label="Telefone" value={cliente.telefone || "Sem telefone"} mono />
              <ItemDetalhe label="Email" value={cliente.email || "Sem email"} />
              <ItemDetalhe label="Morada" value={cliente.morada || "Sem morada"} completo />
            </GrelhaDetalhe>
          </PainelFicha>
        </div>

        {/* ── Resumo lateral ── */}
        <div className="space-y-4 lg:sticky lg:top-5 lg:self-start">
          <PainelFicha titulo="Contacto rápido">
            <div className="space-y-2.5">
              <a
                href={cliente.telefone ? `tel:${cliente.telefone}` : undefined}
                className={cn(
                  "flex items-center gap-2.5 text-[12.5px] font-medium",
                  cliente.telefone
                    ? "text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                    : "pointer-events-none text-slate-400 dark:text-slate-500"
                )}
              >
                <Phone size={14} className="shrink-0" />
                <span className="truncate">{cliente.telefone || "Sem telefone"}</span>
              </a>
              <a
                href={cliente.email ? `mailto:${cliente.email}` : undefined}
                className={cn(
                  "flex items-center gap-2.5 text-[12.5px] font-medium",
                  cliente.email
                    ? "text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
                    : "pointer-events-none text-slate-400 dark:text-slate-500"
                )}
              >
                <Mail size={14} className="shrink-0" />
                <span className="truncate">{cliente.email || "Sem email"}</span>
              </a>
              <div className="flex items-start gap-2.5 text-[12.5px] font-medium text-slate-700 dark:text-slate-300">
                <MapPin size={14} className="mt-0.5 shrink-0" />
                <span>{cliente.morada || "Sem morada"}</span>
              </div>
            </div>
          </PainelFicha>

          <PainelFicha titulo="Registo">
            <LinhaResumo label="Cliente desde" value={formatDataCompleta(cliente.dataCriacao)} />
            <LinhaResumo label="Atualizado em" value={formatDataCompleta(cliente.ultimaAtualizacao)} />
            <LinhaResumo label="Identificador" value={cliente.id.slice(0, 8).toUpperCase()} mono />
          </PainelFicha>

          <div className="rounded-xl border border-blue-200/60 bg-blue-50/60 p-4 dark:border-blue-500/25 dark:bg-blue-500/10">
            <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              Este cliente é usado nas faturas e propostas. Alterações aos dados de faturação aplicam-se
              apenas a documentos futuros.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
