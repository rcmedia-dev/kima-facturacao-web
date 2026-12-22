"use client";

import { useState, useRef, useEffect, type CSSProperties, type RefObject } from "react";
import { useAppStore } from "@/lib/store";
import { useToastContext } from "@/components/ui/toast";
import { ConfiguracaoEmpresa, ModeloDocumento, Documento } from "@/lib/types";
import { mensagemErro } from "@/lib/utils";
import { gerarPDFFatura } from "@/lib/pdf-generator";
import { Check, Download, LoaderCircle, Palette } from "lucide-react";
import styles from "./design-modelos.module.css";

const MODELOS_INFO: {
  id: ModeloDocumento;
  nome: string;
  tag: string;
  descricao: string;
  cor: string;
}[] = [
  {
    id: "studio",
    nome: "Studio Minimal",
    tag: "Design & Agências",
    descricao: "Linha vertical, tipografia marcante e muito espaço branco.",
    cor: "#7C3AED",
  },
  {
    id: "executivo",
    nome: "Corporate Executive",
    tag: "Consultoria & Finanças",
    descricao: "Banner suave, cartões com borda lateral e total destacado.",
    cor: "#1E293B",
  },
  {
    id: "nordic",
    nome: "Nordic Elegance",
    tag: "Boutiques & Estética",
    descricao: "Editorial escandinavo, linhas duplas e serifa refinada.",
    cor: "#0D9488",
  },
  {
    id: "bold",
    nome: "Bold Contrast",
    tag: "Indústria & Logística",
    descricao: "Cabeçalho sólido de alto impacto e forte contraste.",
    cor: "#DC2626",
  },
  {
    id: "grid",
    nome: "Modern Grid",
    tag: "Startups & SaaS",
    descricao: "Estrutura modular em cartões geométricos limpos.",
    cor: "#0284C7",
  },
  {
    id: "moderno",
    nome: "Modern Clean",
    tag: "Serviços & PMEs",
    descricao: "Linha de acento, tipografia leve e tabela arejada.",
    cor: "#059669",
  },
  {
    id: "classico",
    nome: "Kima Clássico",
    tag: "Padrão Corporativo",
    descricao: "Faixa superior, caixas estruturadas e cabeçalho sólido.",
    cor: "#2563EB",
  },
  {
    id: "compacto",
    nome: "Compact / Retalho",
    tag: "Comércio & POS",
    descricao: "Cabeçalho compacto e linhas condensadas para listas longas.",
    cor: "#D97706",
  },
];

const PRESET_CORES = [
  { nome: "Azul Kima", hex: "#2563EB" },
  { nome: "Verde Esmeralda", hex: "#059669" },
  { nome: "Roxo / Violeta", hex: "#7C3AED" },
  { nome: "Grafite / Slate", hex: "#1E293B" },
  { nome: "Bordô / Rubro", hex: "#DC2626" },
  { nome: "Âmbar / Laranja", hex: "#D97706" },
  { nome: "Ciano / Oceano", hex: "#0284C7" },
  { nome: "Petróleo / Teal", hex: "#0D9488" },
];

const TPL_CLASS: Record<ModeloDocumento, string> = {
  studio: styles.tplStudio,
  executivo: styles.tplExecutivo,
  nordic: styles.tplNordic,
  bold: styles.tplBold,
  grid: styles.tplGrid,
  moderno: styles.tplModerno,
  classico: styles.tplClassico,
  compacto: styles.tplCompacto,
};

const FATURA_ITENS = [
  { desc: "Consultoria em Gestão Financeira e Faturação", qtd: "1", un: "UN", preco: "450.000,00", iva: "14%", total: "450.000,00" },
  { desc: "Licenciamento Anual — Kima Financeiro", qtd: "1", un: "UN", preco: "180.000,00", iva: "14%", total: "180.000,00" },
  { desc: "Formação de Utilizadores (equipa de 8)", qtd: "2", un: "HH", preco: "75.000,00", iva: "14%", total: "150.000,00" },
  { desc: "Suporte Técnico Prioritário — 12 meses", qtd: "12", un: "Mês", preco: "22.500,00", iva: "14%", total: "270.000,00" },
];

/* ─── Folha A4 realista ─────────────────────────────────────────── */
function InvoiceSheet({ tpl, color }: { tpl: ModeloDocumento; color: string }) {
  const s = styles;
  return (
    <div className={`${s.sheet} ${TPL_CLASS[tpl]}`} style={{ "--c": color } as CSSProperties}>
      <div className={s.sheetInner}>
        <div className={s.head}>
          <div className={s.brand}>
            <div className={s.logo}>K</div>
            <div className={s.brandInfo}>
              <div className={s.brandName}>KIMA SOLUÇÕES, LDA</div>
              <div className={s.brandLine}>NIF 5417082910 · Registo AGT 999/AGT/2026</div>
              <div className={s.brandLine}>Luanda, Angola · +244 933 335 784</div>
              <div className={s.brandLine}>facturacao@kima.co.ao</div>
            </div>
          </div>
          <div className={s.doc}>
            <div className={s.docType}>FATURA</div>
            <div className={s.docNum}>FT 2026/000001</div>
            <div className={s.docRows}>
              <div className={s.docRow}><b>Série</b><span>FT2026</span></div>
              <div className={s.docRow}><b>Emissão</b><span>09/09/2026</span></div>
              <div className={s.docRow}><b>Vencimento</b><span>09/10/2026</span></div>
              <div className={s.docRow}><b>Moeda</b><span>AOA (Kz)</span></div>
            </div>
            <span className={s.badge}>Paga</span>
          </div>
        </div>

        <div className={s.parties}>
          <div className={s.card}>
            <div className={s.cardLabel}>Emissor</div>
            <div className={s.cardName}>KIMA SOLUÇÕES, LDA</div>
            <div className={s.cardLine}>NIF 5417082910</div>
            <div className={s.cardLine}>Luanda, Angola</div>
            <div className={s.cardLine}>+244 933 335 784 · facturacao@kima.co.ao</div>
          </div>
          <div className={s.card}>
            <div className={s.cardLabel}>Cliente</div>
            <div className={s.cardName}>EMPRESA CLIENTE, LDA</div>
            <div className={s.cardLine}>NIF 5000123456</div>
            <div className={s.cardLine}>Av. 4 de Fevereiro, Ingombota</div>
            <div className={s.cardLine}>Luanda · +244 923 456 789</div>
            <div className={s.cardLine}>financeiro@cliente.ao</div>
          </div>
        </div>

        <div className={s.items}>
          <table>
            <thead>
              <tr>
                <th className={s.thC} style={{ width: 34 }}>#</th>
                <th>Descrição</th>
                <th className={s.thC} style={{ width: 48 }}>Qtd</th>
                <th className={s.thC} style={{ width: 48 }}>Un.</th>
                <th className={s.thR} style={{ width: 98 }}>Preço unit.</th>
                <th className={s.thC} style={{ width: 56 }}>IVA</th>
                <th className={s.thR} style={{ width: 104 }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {FATURA_ITENS.map((item, index) => (
                <tr key={item.desc}>
                  <td className={`${s.tdC} ${s.mono}`} style={{ color: "#94a3b8" }}>{String(index + 1).padStart(2, "0")}</td>
                  <td className={s.tdDesc}>{item.desc}</td>
                  <td className={`${s.tdC} ${s.mono}`}>{item.qtd}</td>
                  <td className={s.tdC}>{item.un}</td>
                  <td className={`${s.tdR} ${s.mono}`}>{item.preco}</td>
                  <td className={s.tdC}>{item.iva}</td>
                  <td className={`${s.tdR} ${s.mono}`}>{item.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={s.bottom}>
          <div className={s.notes}>
            <div className={s.noteTitle}>Observações</div>
            <p>Pagamento por transferência bancária até 09/10/2026. Serviços prestados no âmbito do contrato de assistência técnica e licenciamento.</p>
            <div className={s.bank}>
              <div className={s.noteTitle}>Dados bancários</div>
              <div>Banco BAI · Conta n.º 0044 0000 6768 9012 3</div>
              <div className={s.iban}>IBAN AO06 0044 0000 6768 9012 3457 6</div>
            </div>
          </div>
          <div className={s.totals}>
            <div className={s.trow}><span>Subtotal</span><b>1.050.000,00 Kz</b></div>
            <div className={s.trow}><span>Desconto</span><b>0,00 Kz</b></div>
            <div className={s.trow}><span>IVA (14%)</span><b>147.000,00 Kz</b></div>
            <div className={`${s.trow} ${s.total}`}><span>Total a pagar</span><b>1.197.000,00 Kz</b></div>
          </div>
        </div>

        <div className={s.foot}>
          <div className={s.hash}>
            <div className={s.qr} aria-hidden="true" />
            <div>
              <div className={s.footLabel}>Assinatura digital</div>
              <div className={s.mono}>Hash: 4A7B-9X2Y-73KD</div>
              <div className={s.tiny}>Processado por programa certificado n.º 999/AGT/2026</div>
            </div>
          </div>
          <div className={s.sign}>
            <div className={s.signLine} />
            <div className={s.tiny}>Assinatura autorizada</div>
          </div>
        </div>

        <div className={s.pageFoot}>Kima Financeiro · Documento gerado electronicamente · Página 1 de 1</div>
      </div>
    </div>
  );
}

/* ─── Escala automática da folha ────────────────────────────────── */
function useFitScale(ref: RefObject<HTMLDivElement | null>, maxWidth = Number.POSITIVE_INFINITY, reserve = 0) {
  const [dim, setDim] = useState({ scale: 0.4, width: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const compute = () => {
      const width = el.clientWidth;
      let scale = Math.min(width, maxWidth) / 794;
      if (reserve > 0) {
        const maxHeight = Math.max(420, window.innerHeight - reserve);
        if (1123 * scale > maxHeight) scale = maxHeight / 1123;
      }
      setDim({ scale, width });
    };

    const raf = requestAnimationFrame(compute);
    const observer = new ResizeObserver(compute);
    observer.observe(el);
    window.addEventListener("resize", compute);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", compute);
    };
  }, [ref, maxWidth, reserve]);

  return dim;
}

function Thumb({ tpl, color }: { tpl: ModeloDocumento; color: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scale } = useFitScale(ref);

  return (
    <div
      ref={ref}
      className="relative w-full overflow-hidden rounded-[9px] border border-slate-200 bg-[#e9eef5]"
      style={{ height: 1123 * scale }}
    >
      <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${scale})` }}>
        <InvoiceSheet tpl={tpl} color={color} />
      </div>
    </div>
  );
}

function PreviewStage({ tpl, color }: { tpl: ModeloDocumento; color: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scale, width } = useFitScale(ref, 640, 260);
  const left = Math.max(0, (width - 794 * scale) / 2);

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[640px]" style={{ height: 1123 * scale }}>
      <div className="absolute top-0 origin-top-left" style={{ left, transform: `scale(${scale})` }}>
        <InvoiceSheet tpl={tpl} color={color} />
      </div>
    </div>
  );
}

/* ─── Ecrã ──────────────────────────────────────────────────────── */
export function DesignModelos() {
  const empresa = useAppStore((s) => s.empresa);
  const setEmpresa = useAppStore((s) => s.setEmpresa);
  const { success, error } = useToastContext();

  const [saving, setSaving] = useState(false);
  const [downloadingPreview, setDownloadingPreview] = useState(false);

  const [formData, setFormData] = useState({
    nomeEmpresa: empresa?.nomeEmpresa || "",
    nif: empresa?.nif || "",
    morada: empresa?.morada || "",
    telefone: empresa?.telefone || "",
    email: empresa?.email || "",
    logoUrl: empresa?.logoUrl || null,
    modeloDocumento: (empresa?.modeloDocumento || "classico") as ModeloDocumento,
    corPrimaria: empresa?.corPrimaria || "#2563EB",
    contaBancaria: empresa?.contaBancaria || "",
  });
  const [initialData, setInitialData] = useState(formData);
  const [hexDraft, setHexDraft] = useState((empresa?.corPrimaria || "#2563EB").toUpperCase());

  useEffect(() => {
    if (!empresa) return;
    const data = {
      nomeEmpresa: empresa.nomeEmpresa || "",
      nif: empresa.nif || "",
      morada: empresa.morada || "",
      telefone: empresa.telefone || "",
      email: empresa.email || "",
      logoUrl: empresa.logoUrl || null,
      modeloDocumento: (empresa.modeloDocumento || "classico") as ModeloDocumento,
      corPrimaria: empresa.corPrimaria || "#2563EB",
      contaBancaria: empresa.contaBancaria || "",
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormData(data);
    setInitialData(data);
  }, [empresa]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHexDraft(formData.corPrimaria.toUpperCase());
  }, [formData.corPrimaria]);

  useEffect(() => {
    if (useAppStore.getState().empresa !== null) return;
    fetch("/api/company")
      .then((res) => res.json())
      .then((json) => {
        if (!json?.success || !json.data) return;
        const e = json.data;
        useAppStore.setState({
          empresa: {
            id: e.id,
            nomeEmpresa: e.nomeEmpresa,
            nif: e.nif,
            morada: e.morada || "",
            telefone: e.telefone || "",
            email: e.email || "",
            logoUrl: e.logoUrl || undefined,
            modeloDocumento: e.modeloDocumento || "classico",
            corPrimaria: e.corPrimaria || "#2563EB",
            softwareNome: e.softwareNome || undefined,
            softwareCertificacaoNumero: e.softwareCertificacaoNumero || undefined,
            seriesPorTipo: e.seriesPorTipo || [],
            diasVencimentoPadrao: e.diasVencimentoPadrao || 30,
            criadoEm: e.criadoEm ? new Date(e.criadoEm) : new Date(),
            ultimaAtualizacao: e.ultimaAtualizacao ? new Date(e.ultimaAtualizacao) : new Date(),
          },
        });
      })
      .catch(() => {});
  }, []);

  const modeloAtual = MODELOS_INFO.find((m) => m.id === formData.modeloDocumento) || MODELOS_INFO[6];

  const hasChanges =
    formData.modeloDocumento !== initialData.modeloDocumento ||
    formData.corPrimaria !== initialData.corPrimaria;

  const setModelo = (id: ModeloDocumento) => setFormData((prev) => ({ ...prev, modeloDocumento: id }));
  const setCor = (hex: string) => setFormData((prev) => ({ ...prev, corPrimaria: hex }));

  const commitHex = () => {
    const value = hexDraft.trim();
    if (/^#[0-9a-fA-F]{6}$/.test(value)) {
      setCor(value.toUpperCase());
    } else {
      setHexDraft(formData.corPrimaria.toUpperCase());
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/company", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Erro ao guardar o design.");
      }

      setEmpresa({
        id: empresa?.id || "empresa-001",
        nomeEmpresa: formData.nomeEmpresa,
        nif: formData.nif,
        morada: formData.morada,
        telefone: formData.telefone,
        email: formData.email,
        logoUrl: formData.logoUrl || undefined,
        modeloDocumento: formData.modeloDocumento,
        corPrimaria: formData.corPrimaria,
        contaBancaria: formData.contaBancaria || undefined,
        softwareNome: empresa?.softwareNome,
        softwareCertificacaoNumero: empresa?.softwareCertificacaoNumero,
        seriesPorTipo: empresa?.seriesPorTipo || [],
        diasVencimentoPadrao: empresa?.diasVencimentoPadrao || 30,
        criadoEm: empresa?.criadoEm || new Date(),
        ultimaAtualizacao: new Date(),
      });
      setInitialData(formData);
      success("Sucesso", "Design e modelo guardados com sucesso.");
    } catch (err: unknown) {
      error("Erro", mensagemErro(err, "Erro ao guardar o design."));
    } finally {
      setSaving(false);
    }
  };

  const handleBaixarExemploPDF = async () => {
    try {
      setDownloadingPreview(true);
      const faturaExemplo: Documento = {
        id: "demo-001",
        tipo: "Fatura",
        serie: "FT",
        numero: "1",
        numeroCompleto: "FT 2026/000001",
        dataEmissao: new Date(),
        dataVencimento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        formaPagamento: "Transferência",
        status: "Pendente",
        subtotal: 150000,
        totalIVA: 21000,
        total: 171000,
        observacoes: "Documento de demonstração de layout e identidade visual gerado para teste.",
        dataAtualizacao: new Date(),
        linhas: [
          {
            id: "l1",
            descricao: "Consultoria em Gestão Financeira e Faturação",
            quantidade: 1,
            preco: 100000,
            taxaIVA: 14,
            total: 100000,
            unidadeMedida: "UN",
          },
          {
            id: "l2",
            descricao: "Licenciamento de Software Kima Financeiro (Anual)",
            quantidade: 1,
            preco: 50000,
            taxaIVA: 14,
            total: 50000,
            unidadeMedida: "UN",
          },
        ],
      };

      const empresaMock: ConfiguracaoEmpresa = {
        id: empresa?.id || "demo-empresa",
        nomeEmpresa: formData.nomeEmpresa || "KIMA SOLUÇÕES, LDA",
        nif: formData.nif || "5417082910",
        morada: formData.morada || "Luanda, Angola",
        telefone: formData.telefone || "933335784",
        email: formData.email || "contacto@empresa.co.ao",
        logoUrl: formData.logoUrl || undefined,
        modeloDocumento: formData.modeloDocumento,
        corPrimaria: formData.corPrimaria,
        contaBancaria: formData.contaBancaria || undefined,
        softwareNome: empresa?.softwareNome,
        softwareCertificacaoNumero: empresa?.softwareCertificacaoNumero,
        seriesPorTipo: [],
        diasVencimentoPadrao: 30,
        criadoEm: new Date(),
        ultimaAtualizacao: new Date(),
      };

      const clienteMock = {
        id: "c-demo",
        nome: "EMPRESA CLIENTE EXEMPLO, LDA",
        tipo: "PJ" as const,
        nif: "5000123456",
        morada: "Avenida 4 de Fevereiro, Luanda",
        telefone: "923456789",
        email: "financeiro@cliente.ao",
        dataCriacao: new Date(),
        ultimaAtualizacao: new Date(),
        ativo: true,
      };

      const pdf = await gerarPDFFatura(faturaExemplo, clienteMock, empresaMock);
      pdf.save(`Exemplo_${formData.modeloDocumento}_${formData.corPrimaria.replace("#", "")}.pdf`);
      success("PDF Gerado", "O documento de demonstração foi descarregado com sucesso.");
    } catch {
      error("Erro", "Não foi possível gerar o PDF de demonstração.");
    } finally {
      setDownloadingPreview(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* ── Cabeçalho ── */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
            <span>Documentos</span>
            <span className="opacity-50">/</span>
            <span className="text-slate-700 dark:text-slate-200">Design &amp; Modelos</span>
          </div>
          <h1 className="mt-2 flex items-center gap-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600 shadow-[inset_0_0_0_1px_#bfdbfe] dark:bg-blue-950/40 dark:text-blue-400 dark:shadow-none">
              <Palette size={19} />
            </span>
            Design &amp; Modelos
          </h1>
          <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
            Escolhe o modelo e a cor da marca. A pré-visualização mostra exactamente a folha A4 que será emitida no documento final.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleBaixarExemploPDF}
            disabled={downloadingPreview}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {downloadingPreview ? <LoaderCircle size={15} className="animate-spin" /> : <Download size={15} className="text-blue-600 dark:text-blue-400" />}
            Exemplo PDF
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !hasChanges}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition ${
              saving || !hasChanges
                ? "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 opacity-70 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-500"
                : "bg-blue-600 text-white shadow-[0_10px_22px_-10px_rgba(37,99,235,.7)] hover:bg-blue-700"
            }`}
          >
            {saving ? <LoaderCircle size={15} className="animate-spin" /> : <Check size={15} strokeWidth={3} />}
            Guardar alterações
          </button>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        {/* ── Controlos ── */}
        <div className="space-y-5">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 px-5 pt-5">
              <div>
                <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  <Palette size={15} className="text-blue-600 dark:text-blue-400" />
                  Modelo do documento
                </h2>
                <p className="mt-1 text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Oito layouts prontos. Clica para aplicar na pré-visualização.
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[10.5px] font-extrabold text-blue-600 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-400">
                8 estilos
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3.5 p-5">
              {MODELOS_INFO.map((modelo) => {
                const selected = modelo.id === formData.modeloDocumento;
                return (
                  <button
                    key={modelo.id}
                    type="button"
                    onClick={() => setModelo(modelo.id)}
                    aria-pressed={selected}
                    className={`group relative overflow-hidden rounded-2xl border-[1.5px] bg-white p-2.5 text-left transition-all duration-200 dark:bg-slate-900 ${
                      selected
                        ? "border-blue-600 shadow-[0_0_0_4px_rgba(37,99,235,.15)]"
                        : "border-slate-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg dark:border-slate-800 dark:hover:border-slate-700"
                    }`}
                  >
                    <span
                      className={`absolute right-3 top-3 z-10 grid h-6 w-6 place-items-center rounded-full bg-blue-600 text-white shadow-md transition-all duration-200 ${
                        selected ? "scale-100 opacity-100" : "scale-50 opacity-0"
                      }`}
                    >
                      <Check size={13} strokeWidth={3} />
                    </span>
                    <Thumb tpl={modelo.id} color={selected ? formData.corPrimaria : modelo.cor} />
                    <div className="px-1 pb-1 pt-2.5">
                      <div className="text-[9.5px] font-extrabold uppercase tracking-[0.08em]" style={{ color: modelo.cor }}>
                        {modelo.tag}
                      </div>
                      <div className="mt-0.5 text-[13px] font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white">
                        {modelo.nome}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                        {modelo.descricao}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="px-5 pt-5">
              <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                <span className="grid h-4 w-4 place-items-center rounded-full bg-gradient-to-br from-blue-500 via-rose-500 to-amber-400" />
                Cor da marca
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">
                Aplicada aos títulos, tabelas, totais e rodapé do documento.
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2.5 px-5 pt-4">
              {PRESET_CORES.map((preset) => {
                const active = formData.corPrimaria.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setCor(preset.hex)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl px-1 py-1.5 transition ${
                      active ? "bg-blue-50 dark:bg-blue-950/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <span
                      className={`grid h-9 w-9 place-items-center rounded-full text-white ring-offset-2 ring-offset-white transition dark:ring-offset-slate-900 ${
                        active ? "ring-2 ring-blue-500" : ""
                      }`}
                      style={{ backgroundColor: preset.hex, boxShadow: "inset 0 0 0 1px rgba(0,0,0,.08)" }}
                    >
                      {active ? <Check size={15} strokeWidth={3} /> : null}
                    </span>
                    <span className="text-center text-[10px] font-semibold leading-tight text-slate-500 dark:text-slate-400">
                      {preset.nome}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mx-5 mt-4 flex items-center gap-2.5 border-t border-slate-100 py-4 dark:border-slate-800">
              <label htmlFor="cor-personalizada" className="flex-1 text-[12px] font-bold text-slate-600 dark:text-slate-300">
                Cor personalizada (HEX)
              </label>
              <input
                id="cor-personalizada"
                type="color"
                value={formData.corPrimaria}
                onChange={(e) => setCor(e.target.value)}
                className="h-9 w-11 cursor-pointer rounded-lg border border-slate-300 bg-white p-1 dark:border-slate-700 dark:bg-slate-800"
                aria-label="Escolher cor personalizada"
              />
              <input
                type="text"
                value={hexDraft}
                onChange={(e) => setHexDraft(e.target.value)}
                onBlur={commitHex}
                onKeyDown={(e) => { if (e.key === "Enter") commitHex(); }}
                maxLength={7}
                spellCheck={false}
                className="h-9 w-[120px] rounded-lg border border-slate-300 bg-slate-50 px-3 font-mono text-[13px] font-bold uppercase tracking-wide text-slate-900 outline-none focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </section>
        </div>

        {/* ── Pré-visualização ── */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:sticky xl:top-6">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,.15)]" />
              <div>
                <h2 className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">Pré-visualização A4</h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Actualiza em tempo real · <span className="font-mono">210 × 297 mm</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-[10.5px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {formData.modeloDocumento}
              </span>
              <span
                className="rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-bold"
                style={{
                  backgroundColor: `${formData.corPrimaria}1f`,
                  borderColor: `${formData.corPrimaria}59`,
                  color: formData.corPrimaria,
                }}
              >
                {formData.corPrimaria.toUpperCase()}
              </span>
            </div>
          </div>

          <div
            className="flex justify-center p-5 sm:p-6"
            style={{
              backgroundColor: "#e9eff6",
              backgroundImage: "radial-gradient(circle at 1px 1px, rgba(100,116,139,.18) 1px, transparent 0)",
              backgroundSize: "18px 18px",
            }}
          >
            <PreviewStage tpl={formData.modeloDocumento} color={formData.corPrimaria} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>
              <b className="text-slate-700 dark:text-slate-200">Kima Financeiro</b> · modelo {modeloAtual.nome}
            </span>
            <span className="font-mono text-[10.5px]">Escala ajustada à largura</span>
          </div>
        </section>
      </div>
    </div>
  );
}
