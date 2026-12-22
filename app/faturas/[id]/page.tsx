"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/store";
import { Documento, FaturaLinha, FormaPagamento, TipoCliente } from "@/lib/types";
import { formatMoedaAOA, formatData, formatDataCompleta } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ArrowLeft,
  Download,
  Printer,
  CreditCard,
  FileText,
  LoaderCircle,
  Mail,
  Phone,
} from "lucide-react";
import Link from "next/link";
import { gerarPDFFatura } from "@/lib/pdf-generator";
import { gerarHashFiscal, formatarHash } from "@/lib/fiscal-hash";
import { usePermissions } from "@/hooks/use-permissions";
import { obterRotuloDocumento } from "@/lib/constants";
import { PagamentoModal } from "./components/pagamento-modal";
import {
  FichaHero,
  KpiCard,
  KpiGrid,
  LinhaResumo,
  PainelFicha,
  type Tom,
} from "@/components/detalhe-ficha";

/**
 * Imprime um PDF já gerado por `gerarPDFFatura` sem sair da página.
 *
 * Vive nesta página (e não em `lib/pdf-generator`) para não depender de uma
 * nova exportação desse módulo em clientes já carregados via HMR: a impressão
 * sai exactamente com o mesmo layout de "Baixar documento", em vez de imprimir
 * a página HTML em ecrã (`window.print()`). Se o navegador não conseguir
 * imprimir pelo iframe, abre o PDF numa nova aba.
 */
function imprimirPDF(pdfDoc: Awaited<ReturnType<typeof gerarPDFFatura>>): void {
  const blob = pdfDoc.output("blob");
  const url = URL.createObjectURL(blob);

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  let limpo = false;
  const limpar = () => {
    if (limpo) return;
    limpo = true;
    iframe.remove();
    URL.revokeObjectURL(url);
  };

  iframe.onload = () => {
    try {
      const win = iframe.contentWindow;
      if (!win) throw new Error("Janela de impressão indisponível");
      win.addEventListener("afterprint", limpar, { once: true });
      win.focus();
      win.print();
      // Fallback caso `afterprint` não dispare (alguns navegadores/visualizadores).
      setTimeout(limpar, 60_000);
    } catch {
      const novaAba = window.open(url, "_blank");
      if (!novaAba) {
        limpar();
      } else {
        // Mantém a URL válida enquanto a aba estiver aberta.
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
        iframe.remove();
        limpo = true;
      }
    }
  };

  iframe.src = url;
}

const ESTADO_TOM: Record<string, Tom> = {
  Pago: "positivo",
  Processado: "positivo",
  Pendente: "aviso",
  Cancelado: "negativo",
  Rascunho: "neutro",
};

type FaturaApi = Documento & {
  cliente?: {
    id: string;
    nome: string;
    nif: string;
    tipo?: string;
    morada?: string;
    telefone?: string;
    email?: string;
    ativo?: boolean;
    dataCriacao?: string;
    ultimaAtualizacao?: string;
  };
};

export default function FaturaDetailPage() {
  const params = useParams();
  const store = useAppStore();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const { can } = usePermissions();
  const [apiFatura, setApiFatura] = useState<FaturaApi | null>(null);
  const [loadingApi, setLoadingApi] = useState(() =>
    Boolean(params.id && !store.getFaturaPorId(params.id as string))
  );
  const [showPagamentoModal, setShowPagamentoModal] = useState(false);
  const [hashFiscal, setHashFiscal] = useState<string | null>(null);
  const [acaoPdf, setAcaoPdf] = useState<"imprimir" | "baixar" | null>(null);

  const faturaLocal = params.id ? store.getFaturaPorId(params.id as string) : null;
  const fatura = faturaLocal || apiFatura;

  const clienteLocal = fatura && fatura.clienteId ? store.getClientePorId(fatura.clienteId) : null;
  const cliente = clienteLocal || (fatura?.cliente ? {
    id: fatura.cliente.id,
    nome: fatura.cliente.nome,
    nif: fatura.cliente.nif,
    tipo: (fatura.cliente.tipo || "Empresa") as TipoCliente,
    morada: fatura.cliente.morada || "",
    telefone: fatura.cliente.telefone || "",
    email: fatura.cliente.email || "",
    ativo: fatura.cliente.ativo ?? true,
    dataCriacao: fatura.cliente.dataCriacao ? new Date(fatura.cliente.dataCriacao) : new Date(),
    ultimaAtualizacao: fatura.cliente.ultimaAtualizacao ? new Date(fatura.cliente.ultimaAtualizacao) : new Date(),
  } : null);

  useEffect(() => {
    if (params.id && !store.getFaturaPorId(params.id as string)) {
      fetch(`/api/invoices/${params.id}`)
        .then((res) => {
          if (!res.ok) return null;
          const contentType = res.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            return res.json();
          }
          return null;
        })
        .then((data) => {
          if (data && data.success && data.data) {
            setApiFatura({
              ...data.data,
              dataEmissao: new Date(data.data.dataEmissao),
              dataVencimento: new Date(data.data.dataVencimento),
              linhas: data.data.linhas?.map((l: FaturaLinha) => ({
                ...l,
                quantidade: Number(l.quantidade),
                preco: Number(l.preco),
                taxaIVA: Number(l.taxaIVA),
                total: Number(l.total),
              })) || [],
            });
          }
        })
        .catch((err) => console.error("Erro ao buscar fatura da API:", err))
        .finally(() => setLoadingApi(false));
    }
  }, [params.id]);

  const hashExistente = fatura?.hash;

  // Hash fiscal determinístico para exibição (Art. 10º j — DP 71/25)
  useEffect(() => {
    if (!fatura || hashExistente) return;
    gerarHashFiscal({
      tipo: fatura.tipo,
      serie: fatura.serie,
      numero: String(fatura.numero),
      numeroCompleto: fatura.numeroCompleto || `${fatura.serie}/${String(fatura.numero).padStart(6, "0")}`,
      dataEmissao: fatura.dataEmissao,
      clienteNif: cliente?.nif,
      subtotal: fatura.subtotal,
      totalIVA: fatura.totalIVA,
      total: fatura.total,
      formaPagamento: fatura.formaPagamento,
      linhas: fatura.linhas || [],
    })
      .then(setHashFiscal)
      .catch(() => setHashFiscal(null));
  }, [fatura, hashExistente, cliente?.nif]);

  if (!mounted || loadingApi) {
    return <div className="max-w-6xl mx-auto px-4 py-8 animate-pulse text-slate-500">Carregando fatura...</div>;
  }

  if (!fatura || !cliente) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p className="text-red-500 text-lg font-semibold">Fatura não encontrada</p>
        <p className="text-slate-500 text-sm mt-1 mb-4">A fatura solicitada não existe ou foi removida.</p>
        <Link href="/faturas">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl">Voltar para Faturas</Button>
        </Link>
      </div>
    );
  }

  const handleDownloadPDF = async (via: "original" | "2via" = "original") => {
    try {
      setAcaoPdf("baixar");
      const pdf = await gerarPDFFatura(fatura, cliente, store.empresa, { via });
      const fileName = `${fatura.tipo || "Documento"}_${fatura.numeroCompleto || fatura.numero}.pdf`.replace(/[\/\\?%*:|"<>]/g, "_");
      pdf.save(fileName);
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
    } finally {
      setAcaoPdf(null);
    }
  };

  // Imprimir gera o MESMO PDF do "Baixar documento" (único estilo/layout),
  // em vez de `window.print()` da página em ecrã, que produzia outro documento.
  const handlePrint = async () => {
    try {
      setAcaoPdf("imprimir");
      const pdf = await gerarPDFFatura(fatura, cliente, store.empresa, { via: "original" });
      imprimirPDF(pdf);
    } catch (error) {
      console.error("Erro ao gerar PDF para impressão:", error);
    } finally {
      setAcaoPdf(null);
    }
  };

  const handleConfirmPagamento = async (data: Date, formaPagamento: string, valor: number) => {
    if (faturaLocal) {
      try {
        await store.updateFatura(faturaLocal.id, {
          status: "Pago",
          dataPagamento: data,
          formaPagamento: formaPagamento as FormaPagamento,
        });
      } catch (e) {
        console.error("Erro ao atualizar fatura:", e);
      }
    }
    setShowPagamentoModal(false);
  };

  const rotulo = obterRotuloDocumento(fatura.tipo, fatura.numeroCompleto, fatura.serie);
  const numero = fatura.numeroCompleto || `${fatura.serie}/${String(fatura.numero).padStart(6, "0")}`;
  const totalLinhas = fatura.linhas?.length ?? 0;
  const pago = fatura.status === "Pago";
  const cancelado = fatura.status === "Cancelado";
  const vencido =
    !pago && !cancelado && new Date(fatura.dataVencimento).getTime() < Date.now();
  const tomVencimento: Tom = cancelado ? "neutro" : pago ? "positivo" : vencido ? "negativo" : "aviso";
  const hashExibido = hashFiscal || hashExistente || "";

  return (
    <div className="max-w-7xl mx-auto space-y-5 animate-slide-up">
      {/* ── Barra de navegação ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Link href="/faturas" className="self-start">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[12.5px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <ArrowLeft size={15} />
            Voltar aos documentos
          </button>
        </Link>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <Button variant="outline" size="sm" onClick={handlePrint} disabled={acaoPdf !== null}>
            {acaoPdf === "imprimir" ? <LoaderCircle size={14} className="animate-spin" /> : <Printer size={14} />}
            Imprimir
          </Button>
          {!pago && !cancelado && can("invoices.update") && (
            <Button variant="outline" size="sm" onClick={() => setShowPagamentoModal(true)}>
              <CreditCard size={14} />
              Registar pagamento
            </Button>
          )}
          <Button
            size="sm"
            className={cn("col-span-2 sm:col-span-1", pago || cancelado || !can("invoices.update") ? "sm:ml-auto" : undefined)}
            onClick={() => handleDownloadPDF("original")}
            disabled={acaoPdf !== null}
          >
            {acaoPdf === "baixar" ? <LoaderCircle size={14} className="animate-spin" /> : <Download size={14} />}
            Baixar documento
          </Button>
        </div>
      </div>

      {/* ── Perfil executivo ── */}
      <FichaHero
        icon={<FileText size={26} />}
        eyebrow={`Ficha de documento · ${rotulo}`}
        titulo={numero}
        meta={[cliente.nome, `Emitido a ${formatDataCompleta(fatura.dataEmissao)}`, fatura.formaPagamento]}
        estado={fatura.status}
        estadoTom={ESTADO_TOM[fatura.status] ?? "neutro"}
      />

      <KpiGrid>
        <KpiCard
          label="Valor total"
          value={formatMoedaAOA(fatura.total)}
          detail={pago ? `Liquidado a ${formatData(fatura.dataPagamento || fatura.dataEmissao)}` : "Com IVA incluído"}
        />
        <KpiCard
          label="Total de IVA"
          value={formatMoedaAOA(fatura.totalIVA)}
          detail={`Subtotal ${formatMoedaAOA(fatura.subtotal)}`}
        />
        <KpiCard
          label="Linhas do documento"
          value={`${totalLinhas} ${totalLinhas === 1 ? "linha" : "linhas"}`}
          detail="Itens faturados"
        />
        <KpiCard
          label="Vencimento"
          value={formatData(fatura.dataVencimento)}
          detail={
            cancelado
              ? "Documento cancelado"
              : pago
                ? "Documento liquidado"
                : vencido
                  ? "Pagamento em atraso"
                  : "Data limite de pagamento"
          }
          tom={tomVencimento}
        />
      </KpiGrid>

      {/* ── Corpo: documento + resumo ── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
        {/* Canvas do documento */}
        <main className="rounded-xl border border-slate-200 bg-white p-4 sm:p-8 space-y-5 sm:space-y-6 dark:border-slate-800 dark:bg-slate-900">
          {/* Cabeçalho do documento */}
          <div className="flex flex-wrap justify-between items-start gap-3 border-b border-slate-200 dark:border-slate-800 pb-5">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-7 h-7 bg-blue-600 text-white rounded-lg flex items-center justify-center font-bold text-xs">
                  K
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {store.empresa?.nomeEmpresa || "KIMA SOLUÇÕES, LDA"}
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                NIF: {store.empresa?.nif || "5417082910"} · Luanda, Angola
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {rotulo.toUpperCase()}
              </span>
              <p className="text-base font-bold font-mono text-slate-900 dark:text-white mt-0.5">
                {numero}
              </p>
            </div>
          </div>

          {/* Dados do cliente & datas */}
          <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-bold text-slate-400 uppercase tracking-wider text-[10px] mb-1">
                Faturado a
              </p>
              <p className="font-bold text-slate-900 dark:text-white text-sm">{cliente.nome}</p>
              <p className="text-slate-500 mt-0.5">
                NIF: <strong className="font-mono">{cliente.nif}</strong>
              </p>
              {cliente.morada && <p className="text-slate-500">{cliente.morada}</p>}
            </div>

            <div>
              <p className="font-bold text-slate-400 uppercase tracking-wider text-[10px] mb-1">
                Detalhes da Emissão
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                Data de Emissão: <strong>{formatData(new Date(fatura.dataEmissao))}</strong>
              </p>
              <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                Data de Vencimento: <strong>{formatData(new Date(fatura.dataVencimento))}</strong>
              </p>
              <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                Forma de Pagamento: <strong>{fatura.formaPagamento}</strong>
              </p>
              {fatura.documentoReferenciado && (
                <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                  {fatura.tipo === "Recibo" ? "Fatura Liquidada: " : "Fatura de Origem: "}
                  <strong className="font-mono">{fatura.documentoReferenciado}</strong>
                </p>
              )}
              {fatura.dataPagamento && (
                <p className="text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">
                  Pago a: {formatData(new Date(fatura.dataPagamento))}
                </p>
              )}
            </div>
          </div>

          {/* Tabela de itens */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-slate-800/50">
                <TableRow>
                  <TableHead className="text-xs font-semibold">Descrição</TableHead>
                  <TableHead className="text-center text-xs font-semibold">Qtd</TableHead>
                  <TableHead className="text-right text-xs font-semibold">Preço Unit.</TableHead>
                  <TableHead className="text-center text-xs font-semibold">IVA</TableHead>
                  <TableHead className="text-right text-xs font-semibold">Total c/ IVA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {totalLinhas === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-6 text-center text-xs text-slate-400">
                      Sem linhas registadas neste documento.
                    </TableCell>
                  </TableRow>
                )}
                {fatura.linhas?.map((linha: FaturaLinha) => {
                  const totalLinhaComIVA = linha.total + (linha.total * linha.taxaIVA) / 100 - (linha.total * (linha.retencao ?? 0)) / 100;
                  return (
                    <TableRow key={linha.id}>
                      <TableCell className="font-medium text-xs text-slate-900 dark:text-white">
                        {linha.descricao}
                      </TableCell>
                      <TableCell className="text-center text-xs font-mono">{linha.quantidade}</TableCell>
                      <TableCell className="text-right text-xs font-mono">{formatMoedaAOA(linha.preco)}</TableCell>
                      <TableCell className="text-center text-xs font-mono">{linha.taxaIVA}%</TableCell>
                      <TableCell className="text-right text-xs font-bold font-mono">
                        {formatMoedaAOA(totalLinhaComIVA)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Totais resumidos */}
          <div className="flex justify-end pt-2">
            <div className="w-full sm:w-64 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Subtotal (sem IVA):</span>
                <span className="font-mono font-medium">{formatMoedaAOA(fatura.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Total IVA:</span>
                <span className="font-mono font-medium">{formatMoedaAOA(fatura.totalIVA)}</span>
              </div>
              <div className="flex justify-between items-center text-sm font-bold text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700 pt-2.5 mt-1">
                <span>TOTAL A PAGAR:</span>
                <span className="font-mono text-base text-blue-600 dark:text-blue-400">
                  {formatMoedaAOA(fatura.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Observações se existirem */}
          {fatura.observacoes && (
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 text-xs text-slate-600 dark:text-slate-400">
              <p className="font-bold text-slate-700 dark:text-slate-300 mb-1">Observações:</p>
              <p className="whitespace-pre-wrap">{fatura.observacoes}</p>
            </div>
          )}

          {/* Rodapé técnico certificação AGT */}
          <div className="border-t border-dashed border-slate-200 dark:border-slate-800 pt-4 flex flex-col sm:flex-row justify-between items-center text-[11px] text-slate-400 gap-1">
            <p>
              Processado por {store.empresa?.softwareNome || "Kima Fatura"} · Certificação AGT{" "}
              {store.empresa?.softwareCertificacaoNumero || "não definido"}
            </p>
            {hashExibido && (
              <p className="font-mono text-[10px]">Hash: {formatarHash(hashExibido, 4, 8)}</p>
            )}
          </div>
        </main>

        {/* ── Resumo lateral ── */}
        <div className="space-y-4 lg:sticky lg:top-5 lg:self-start">
          <PainelFicha titulo="Cliente">
            <p className="text-[13px] font-bold text-slate-900 dark:text-white">{cliente.nome}</p>
            <div className="mt-2.5 space-y-2.5">
              <p className="font-mono text-[11.5px] text-slate-500 dark:text-slate-400">
                NIF {cliente.nif}
              </p>
              <a
                href={cliente.telefone ? `tel:${cliente.telefone}` : undefined}
                className="flex items-center gap-2.5 text-[12.5px] font-medium text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
              >
                <Phone size={14} className="shrink-0" />
                <span className="truncate">{cliente.telefone || "Sem telefone"}</span>
              </a>
              <a
                href={cliente.email ? `mailto:${cliente.email}` : undefined}
                className="flex items-center gap-2.5 text-[12.5px] font-medium text-slate-700 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400"
              >
                <Mail size={14} className="shrink-0" />
                <span className="truncate">{cliente.email || "Sem email"}</span>
              </a>
            </div>
          </PainelFicha>

          <PainelFicha titulo="Registo">
            <LinhaResumo label="Emitido em" value={formatDataCompleta(fatura.dataEmissao)} />
            <LinhaResumo label="Vencimento" value={formatDataCompleta(fatura.dataVencimento)} />
            {fatura.dataPagamento && (
              <LinhaResumo
                label="Pago em"
                value={formatDataCompleta(fatura.dataPagamento)}
                tom="positivo"
              />
            )}
            <LinhaResumo label="Forma de pagamento" value={fatura.formaPagamento} />
            <LinhaResumo label="Série" value={fatura.serie || "—"} mono />
            {fatura.documentoReferenciado && (
              <LinhaResumo label="Documento de origem" value={fatura.documentoReferenciado} mono />
            )}
          </PainelFicha>

          <PainelFicha titulo="Conformidade AGT">
            <LinhaResumo
              label="Estado de transmissão"
              value={fatura.statusAGT || "Pendente"}
              tom={fatura.statusAGT === "Transmitido" ? "positivo" : fatura.statusAGT === "Erro" || fatura.statusAGT === "Rejeitado" ? "negativo" : "neutro"}
            />
            <LinhaResumo
              label="Hash fiscal"
              value={hashExibido ? formatarHash(hashExibido, 4, 5) : "A gerar…"}
              mono
            />
            <LinhaResumo
              label="Certificação"
              value={store.empresa?.softwareCertificacaoNumero || "Não definida"}
              mono
            />
            <LinhaResumo
              label="Assinatura digital"
              value={fatura.assinaturaJWS || fatura.assinadoPor ? "Assinado" : "Pendente"}
              tom={fatura.assinaturaJWS || fatura.assinadoPor ? "positivo" : "aviso"}
            />
          </PainelFicha>

          <div className="rounded-xl border border-blue-200/60 bg-blue-50/60 p-4 dark:border-blue-500/25 dark:bg-blue-500/10">
            <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              Documento emitido com hash fiscal e cadeia de imutabilidade. Os dados de emissão não podem
              ser alterados; correções fazem-se por nota de crédito ou débito.
            </p>
          </div>
        </div>
      </div>

      {/* Modal de confirmação de pagamento */}
      {showPagamentoModal && (
        <PagamentoModal
          faturaTotal={fatura.total}
          formaPagamentoInicial={fatura.formaPagamento}
          onClose={() => setShowPagamentoModal(false)}
          onConfirm={handleConfirmPagamento}
        />
      )}
    </div>
  );
}
