export const FORMAS_PAGAMENTO = ["Numerário", "Transferência", "Multicaixa", "POS", "Cheque", "Crédito"] as const;

export const TIPOS_DOCUMENTO = {
  FATURA: "Fatura",
  FATURA_RECIBO: "FaturaRecibo",
  NOTA_CREDITO: "NotaCredito",
  NOTA_DEBITO: "NotaDebito",
  ORCAMENTO: "Orcamento",
  RECIBO: "Recibo",
} as const;

/** Rótulos oficiais dos documentos conforme o Decreto Presidencial nº 71/25 (Art. 3º e Art. 4º, nº 9) */
export const LABELS_DOCUMENTO: Record<string, string> = {
  Fatura: "Fatura",
  FaturaRecibo: "Fatura-Recibo",
  NotaCredito: "Nota de Crédito",
  NotaDebito: "Nota de Débito",
  Orcamento: "Fatura pro-forma",
  Recibo: "Recibo",
};

export const STATUS_DOCUMENTO = {
  PAGO: "Pago",
  PENDENTE: "Pendente",
  CANCELADO: "Cancelado",
  PROCESSADO: "Processado",
  RASCUNHO: "Rascunho",
} as const;

export const TIPOS_CLIENTE = {
  PF: "PF",
  PJ: "PJ",
} as const;

export const UNIDADES_MEDIDA = ["UN", "KG", "M", "M2", "L", "H", "DIA", "MES"] as const;

export const TIPOS_MOVIMENTO_STOCK = ["Entrada", "Saída", "Ajuste"] as const;

export const TAXAS_IVA = [0, 7, 14] as const;

export const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  Pago: { bg: "bg-green-100", text: "text-green-800" },
  Pendente: { bg: "bg-amber-100", text: "text-amber-800" },
  Cancelado: { bg: "bg-red-100", text: "text-red-800" },
  Processado: { bg: "bg-blue-100", text: "text-blue-800" },
  Rascunho: { bg: "bg-gray-100", text: "text-gray-800" },
};

export const DIAS_VENCIMENTO_DEFAULT = 30;

/**
 * Identidade do software de facturação certificado pela AGT (Art. 10º, alínea j,
 * do Decreto Presidencial nº 71/25). Estes valores são FIXOS — pertencem à
 * certificação do software Kima, não à empresa utilizadora, e não podem ser
 * editados na página de configurações (evita adulteração da identidade fiscal).
 */
export const SOFTWARE_NOME = "Kima Fatura";
export const SOFTWARE_VERSAO = "1.0.0";
export const SOFTWARE_CERTIFICACAO_AGT = "999/AGT/2026";


/** Rótulo oficial do documento (DP 71/25), com fallback por série/prefixo. */
export function obterRotuloDocumento(tipo?: string, numeroCompleto?: string, serie?: string): string {
  if (tipo) {
    if (LABELS_DOCUMENTO[tipo]) return LABELS_DOCUMENTO[tipo];
    const norm = tipo.toLowerCase().replace(/[_\s-]/g, "");
    if (norm === "fatura" || norm === "factura") return "Fatura";
    if (norm === "faturarecibo" || norm === "facturarecibo") return "Fatura-Recibo";
    if (norm === "notacredito" || norm === "notadecredito") return "Nota de Crédito";
    if (norm === "notadebito" || norm === "notadedebito") return "Nota de Débito";
    if (norm === "orcamento" || norm === "proforma" || norm === "faturaproforma" || norm === "facturaproforma") return "Fatura pro-forma";
    if (norm === "recibo") return "Recibo";
  }

  // Fallback baseado na série / prefixo se tipo for genérico
  const s = (serie || "").toUpperCase();
  const nc = (numeroCompleto || "").toUpperCase();
  if (s.startsWith("RC") || nc.startsWith("RC") || s.startsWith("REC")) return "Recibo";
  if (s.startsWith("FR") || nc.startsWith("FR") || s.startsWith("FACREC")) return "Fatura-Recibo";
  if (s.startsWith("NC") || nc.startsWith("NC")) return "Nota de Crédito";
  if (s.startsWith("ND") || nc.startsWith("ND")) return "Nota de Débito";
  if (s.startsWith("FP") || nc.startsWith("FP") || s.startsWith("ORC") || s.startsWith("PRO")) return "Fatura pro-forma";
  if (s.startsWith("FT") || nc.startsWith("FT") || s.startsWith("FAC")) return "Fatura";

  return tipo || "Fatura";
}
