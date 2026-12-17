"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, PackagePlus, Boxes, Box, Wrench, Check, Loader2, ChevronDown, Info } from "lucide-react";
import { Artigo, TipoArtigo, UnidadeMedida } from "@/lib/types";
import { artigoSchemaInput, ArtigoFormInput } from "@/lib/schemas";
import { useState } from "react";
import { useToastContext } from "@/components/ui/toast";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface ArtigoFormModalProps {
  artigo?: Artigo;
  onClose: () => void;
  onSave: () => void;
  inline?: boolean;
}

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

const PRODUTO_UNIDADES: UnidadeMedida[] = ["UN", "KG", "M", "M2", "L"];
const SERVICO_UNIDADES: UnidadeMedida[] = ["UN", "H", "DIA", "MES"];

const CATEGORIAS_PRODUTO = [
  "Geral",
  "Alimentos e Bebidas",
  "Electrónica",
  "Vestuário",
  "Material de Escritório",
  "Consumíveis",
  "Construção e Ferramentas",
  "Saúde e Higiene",
  "Automóvel",
  "Combustíveis",
  "Matérias-Primas",
  "Tecnologia",
  "Personalizado",
];

const CATEGORIAS_SERVICO = [
  "Geral",
  "Consultoria",
  "Manutenção",
  "Transporte",
  "Formação",
  "Serviços Profissionais",
  "Telecomunicações",
  "Serviços Gerais",
  "Personalizado",
];

function InlineSection({
  numero,
  titulo,
  descricao,
  badge,
  children,
}: {
  numero: number;
  titulo: string;
  descricao?: string;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-slate-200 p-6 last:border-b-0 dark:border-slate-800">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[7px] border border-slate-200 bg-slate-50 text-[11px] font-extrabold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {numero}
          </span>
          <div>
            <h3 className="text-[13.5px] font-bold text-slate-900 dark:text-white">{titulo}</h3>
            {descricao && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{descricao}</p>
            )}
          </div>
        </div>
        {badge && (
          <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10.5px] font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {badge}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

function parsePreco(texto: string): number {
  const normalizado = texto.replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
  const valor = parseFloat(normalizado);
  return isNaN(valor) ? 0 : valor;
}

function formatarPrecoInput(raw: string): string {
  const [int, dec] = raw.split(",");
  const intLimpo = (int || "").replace(/\D/g, "");
  const intFormatado = intLimpo.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (!raw.includes(",")) return intFormatado;
  const decLimpo = (dec || "").replace(/\D/g, "").slice(0, 2);
  return `${intFormatado},${decLimpo}`;
}

function posCaretPosDigitos(formatado: string, numDigitos: number): number {
  let count = 0;
  for (let i = 0; i < formatado.length; i++) {
    if (/\d/.test(formatado[i])) {
      count++;
      if (count === numDigitos) return i + 1;
    }
  }
  return formatado.length;
}

export function ArtigoFormModal({
  artigo,
  onClose,
  onSave,
  inline = false,
}: ArtigoFormModalProps) {
  const store = useAppStore();
  const [isSaving, setIsSaving] = useState(false);
  const { success, error } = useToastContext();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<ArtigoFormInput>({
    resolver: zodResolver(artigoSchemaInput),
    defaultValues: artigo
      ? {
          tipo: artigo.tipo ?? "Produto",
          descricao: artigo.descricao,
          preco: artigo.preco,
          taxaIVA: String(artigo.taxaIVA) as "0" | "7" | "14",
          categoria: artigo.categoria || "Geral",
          unidadeMedida: artigo.unidadeMedida || "UN",
          stock: artigo.stock || 0,
          stockMinimo: artigo.stockMinimo || 0,
          ativo: artigo.ativo ?? true,
          desconto: artigo.desconto ?? 0,
          retencao: artigo.retencao ?? 0,
          motivoIsencao: artigo.motivoIsencao ?? "",
        }
      : {
          tipo: "Produto" as const,
          preco: 0,
          taxaIVA: "14" as const,
          categoria: "Geral",
          unidadeMedida: "UN" as const,
          stock: 0,
          stockMinimo: 0,
          ativo: true,
          desconto: 0,
          retencao: 0,
          motivoIsencao: "",
        },
  });

  const tipo = watch("tipo") ?? "Produto";
  const taxaIVA = watch("taxaIVA") ?? "14";
  const unidadeMedida = watch("unidadeMedida") ?? "UN";
  const descricaoValor = watch("descricao") ?? "";
  const preco = watch("preco");
  const [precoTexto, setPrecoTexto] = useState<string>(() =>
    preco && preco > 0 ? formatarPrecoInput(String(preco).replace(".", ",")) : ""
  );
  const [stockTexto, setStockTexto] = useState<string>(() =>
    String(artigo?.stock ?? 0)
  );
  const [stockMinimoTexto, setStockMinimoTexto] = useState<string>(() =>
    String(artigo?.stockMinimo ?? 0)
  );
  const [descontoTexto, setDescontoTexto] = useState<string>(() =>
    String(artigo?.desconto ?? 0)
  );
  const [retencaoTexto, setRetencaoTexto] = useState<string>(() =>
    String(artigo?.retencao ?? 0)
  );
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const ativoValor = watch("ativo") ?? true;

  // Total a pagar por unidade: preço − desconto + IVA − retenção na fonte
  const precoNum = parsePreco(precoTexto) || 0;
  const descontoNum = Math.min(100, parsePreco(descontoTexto) || 0);
  const retencaoNum = Math.min(100, parsePreco(retencaoTexto) || 0);
  const totalLiquido = precoNum * (1 - descontoNum / 100);
  const totalComIVA = totalLiquido * (1 + Number(taxaIVA) / 100);
  const totalAPagar = totalComIVA * (1 - retencaoNum / 100);
  const [categoriaPersonalizada, setCategoriaPersonalizada] = useState<string>(() => {
    const cat = artigo?.categoria || "Geral";
    const cats = (artigo?.tipo ?? "Produto") === "Serviço" ? CATEGORIAS_SERVICO : CATEGORIAS_PRODUTO;
    return cats.includes(cat) ? "" : cat;
  });

  const isEditing = !!artigo;
  const titulo = `${isEditing ? "Editar" : "Novo"} ${tipo}`;
  const subtitulo = `Preencha os dados abaixo para ${isEditing ? "atualizar" : "registar"} o ${tipo.toLowerCase()}.`;

  const unidadesDisponiveis = tipo === "Serviço" ? SERVICO_UNIDADES : PRODUTO_UNIDADES;
  const categoriasDisponiveis = tipo === "Serviço" ? CATEGORIAS_SERVICO : CATEGORIAS_PRODUTO;

  const categoriaAtual = watch("categoria") ?? "Geral";
  const isPersonalizado = categoriaAtual === "Personalizado";

  const mudarTipo = (novoTipo: TipoArtigo) => {
    if (novoTipo === tipo) return;
    setValue("tipo", novoTipo, { shouldValidate: false });
    if (novoTipo === "Serviço" && !SERVICO_UNIDADES.includes(unidadeMedida)) {
      setValue("unidadeMedida", "MES");
    }
    if (novoTipo === "Produto" && !PRODUTO_UNIDADES.includes(unidadeMedida)) {
      setValue("unidadeMedida", "UN");
    }
    const cats = novoTipo === "Serviço" ? CATEGORIAS_SERVICO : CATEGORIAS_PRODUTO;
    if (!cats.includes(categoriaAtual)) {
      setValue("categoria", "Geral");
      setCategoriaPersonalizada("");
    }
  };

  const onPrecoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.target;
    const cursorAntes = el.selectionStart ?? el.value.length;
    const textoAntesCursor = el.value.slice(0, cursorAntes);
    const digitosAntesCursor = textoAntesCursor.replace(/\D/g, "");
    const raw = el.value.replace(/[^\d,]/g, "");
    const formatado = formatarPrecoInput(raw);
    setPrecoTexto(formatado);
    setValue("preco", parsePreco(formatado), { shouldValidate: true });
    requestAnimationFrame(() => {
      const novoCursor = posCaretPosDigitos(formatado, digitosAntesCursor.length);
      el.setSelectionRange(novoCursor, novoCursor);
    });
  };

  const onPercentagemChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    campo: "desconto" | "retencao"
  ) => {
    const raw = e.target.value.replace(/[^\d,.]/g, "").replace(".", ",");
    const valor = Math.min(100, parsePreco(raw));
    if (campo === "desconto") {
      setDescontoTexto(raw);
      setValue("desconto", valor, { shouldValidate: true });
    } else {
      setRetencaoTexto(raw);
      setValue("retencao", valor, { shouldValidate: true });
    }
  };

  const onStockChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    campo: "stock" | "stockMinimo"
  ) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (campo === "stock") {
      setStockTexto(raw);
      setValue("stock", raw === "" ? 0 : parseInt(raw, 10), { shouldValidate: true });
    } else {
      setStockMinimoTexto(raw);
      setValue("stockMinimo", raw === "" ? 0 : parseInt(raw, 10), { shouldValidate: true });
    }
  };

  const onSubmit = async (data: ArtigoFormInput) => {
    setIsSaving(true);
    const artigoData = {
      tipo: data.tipo ?? "Produto",
      descricao: data.descricao,
      preco:
        data.preco ?? (precoTexto === "" ? 0 : parsePreco(precoTexto)),
      taxaIVA: parseInt(data.taxaIVA) as 0 | 7 | 14,
      categoria: (data.categoria === "Personalizado" && categoriaPersonalizada) ? categoriaPersonalizada : (data.categoria ?? "Geral"),
      unidadeMedida: (data.unidadeMedida ?? "UN") as UnidadeMedida,
      stock: stockTexto === "" ? 0 : parseInt(stockTexto, 10) || 0,
      stockMinimo: stockMinimoTexto === "" ? 0 : parseInt(stockMinimoTexto, 10) || 0,
      ativo: data.ativo ?? true,
      desconto: Math.min(100, parsePreco(descontoTexto) || 0),
      retencao: Math.min(100, parsePreco(retencaoTexto) || 0),
      motivoIsencao: data.motivoIsencao?.trim() || undefined,
      codigo: (artigo?.codigo && artigo.codigo.trim()) || "",
    };
    try {
      if (artigo) {
        await store.updateArtigo(artigo.id, artigoData);
        success("Sucesso", `${tipo} atualizado com sucesso.`);
      } else {
        await store.addArtigo(artigoData);
        success("Sucesso", `${tipo} criado com sucesso.`);
      }
      onSave();
    } catch (e) {
      error("Erro", `Falha ao salvar ${tipo.toLowerCase()}: ${(e as Error).message}`);
    } finally {
        setIsSaving(false);
    }
  };

  const CardHeader = ({ numero, label }: { numero: number; label: string }) => (
    <div className="flex items-center gap-2.5 border-b border-slate-200 bg-slate-50/60 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40">
      <span className="flex h-[22px] w-[22px] items-center justify-center rounded-[7px] border border-slate-200 bg-slate-50 text-[11px] font-extrabold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
        {numero}
      </span>
      <span className="text-[12.5px] font-bold text-slate-700 dark:text-slate-200">{label}</span>
    </div>
  );

  const Label = ({ children, required }: { children: React.ReactNode; required?: boolean }) => (
    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
      {children}
      {required && <span className="text-red-500"> *</span>}
    </label>
  );

  const desktopInner = (
    <>
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
                {isEditing ? (
                  <Boxes size={18} className="text-slate-600 dark:text-slate-300" />
                ) : (
                  <PackagePlus size={18} className="text-slate-600 dark:text-slate-300" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold text-slate-900 dark:text-white">{titulo}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{subtitulo}</p>
              </div>
            </div>
            <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Fechar">
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Abas Produto / Serviço */}
          <div className="border-b border-slate-200 dark:border-slate-800 px-6 pt-4 pb-0">
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => mudarTipo("Produto")}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-bold transition-all",
                  tipo === "Produto"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                )}
              >
                <Box size={15} /> Produto
              </button>
              <button
                type="button"
                onClick={() => mudarTipo("Serviço")}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-bold transition-all",
                  tipo === "Serviço"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                )}
              >
                <Wrench size={15} /> Serviço
              </button>
            </div>
          </div>

          {/* Corpo scrollável */}
          <form id="artigo-form" onSubmit={handleSubmit(onSubmit)} className="flex-1 overflow-y-auto p-6 space-y-3.5">
            {/* Identificação */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
              <CardHeader numero={1} label="Identificação" />
              <div className="grid grid-cols-2 gap-4 p-4">
                <div className="space-y-1.5 col-span-2">
                  <Label required>Unidade</Label>
                  <Select
                    value={unidadeMedida}
                    onValueChange={(value) => setValue("unidadeMedida", value as UnidadeMedida)}
                  >
                    <SelectTrigger className="h-[38px] border-slate-300 bg-white text-slate-900 shadow-sm hover:border-slate-400 focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {unidadesDisponiveis.map((u) => (
                        <SelectItem key={u} value={u}>
                          {UNIDADE_MEDIDA_LABEL[u]} ({u})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5 col-span-2">
                  <Label required>Descrição</Label>
                  <Input
                    {...register("descricao")}
                    placeholder="Descrição do artigo ou serviço"
                    className="h-[38px] border-slate-300 bg-white focus-visible:ring-2 focus-visible:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
                  />
                  {errors.descricao && (
                    <p className="text-red-500 text-sm mt-1">{errors.descricao.message}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Preço & IVA */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
              <CardHeader numero={2} label="Preço & IVA" />
              <div className="space-y-4 p-4">
                <div className="space-y-1.5">
                  <Label required>Categoria</Label>
                  <Select
                    value={isPersonalizado ? "Personalizado" : categoriaAtual}
                    onValueChange={(value) => {
                      if (!value) return;
                      if (value === "Personalizado") {
                        setValue("categoria", categoriaPersonalizada || "Personalizado");
                      } else {
                        setValue("categoria", value);
                        setCategoriaPersonalizada("");
                      }
                    }}
                  >
                    <SelectTrigger className="h-[38px] w-full border-slate-300 bg-white text-slate-900 shadow-sm hover:border-slate-400 focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                      <SelectValue placeholder="Selecionar categoria" />
                    </SelectTrigger>
                    <SelectContent side="bottom" align="start">
                      {categoriasDisponiveis.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {isPersonalizado && (
                    <Input
                      value={categoriaPersonalizada}
                      onChange={(e) => {
                        setCategoriaPersonalizada(e.target.value);
                      }}
                      placeholder="Digite a categoria"
                      className="h-[38px] mt-2 border-slate-300 bg-white focus-visible:ring-2 focus-visible:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label required>Preço (AOA)</Label>
                    <Input
                      inputMode="decimal"
                      value={precoTexto}
                      onChange={onPrecoChange}
                      placeholder="Ex: 185.000 ou 185.000,50"
                      className="h-[38px] border-slate-300 bg-white text-right font-mono focus-visible:ring-2 focus-visible:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
                    />
                    {errors.preco && (
                      <p className="text-red-500 text-sm mt-1">{errors.preco.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label required>Taxa de IVA</Label>
                    <Select
                      value={taxaIVA}
                      onValueChange={(value) => {
                        if (!value) return;
                        setValue("taxaIVA", value as "0" | "7" | "14");
                      }}
                    >
                      <SelectTrigger className="h-[38px] border-slate-300 bg-white text-slate-900 shadow-sm hover:border-slate-400 focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent side="bottom" align="start">
                        <SelectItem value="0">0% (Isento)</SelectItem>
                        <SelectItem value="7">7%</SelectItem>
                        <SelectItem value="14">14%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {taxaIVA === "0" && (
                  <div className="space-y-1.5">
                    <Label>Motivo de isenção / exclusão</Label>
                    <Input
                      {...register("motivoIsencao")}
                      placeholder="ex: Isento ao abrigo do Art. 12.º do CIVA"
                      className="h-[38px] border-slate-300 bg-white focus-visible:ring-2 focus-visible:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Desconto (%)</Label>
                    <Input
                      inputMode="decimal"
                      value={descontoTexto}
                      onChange={(e) => onPercentagemChange(e, "desconto")}
                      placeholder="0"
                      className="h-[38px] border-slate-300 bg-white text-right font-mono focus-visible:ring-2 focus-visible:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Retenção na fonte (%)</Label>
                    <Input
                      inputMode="decimal"
                      value={retencaoTexto}
                      onChange={(e) => onPercentagemChange(e, "retencao")}
                      placeholder="0"
                      className="h-[38px] border-slate-300 bg-white text-right font-mono focus-visible:ring-2 focus-visible:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-slate-900 px-3.5 py-2.5 text-white dark:bg-slate-800">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-slate-300">
                    Total a pagar (por unidade)
                  </span>
                  <span className="font-mono text-sm font-bold">
                    {new Intl.NumberFormat("pt-AO", { minimumFractionDigits: 2 }).format(totalAPagar)} Kz
                  </span>
                </div>
              </div>
            </div>

            {/* Stock */}
            {tipo === "Produto" ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                <CardHeader numero={3} label="Stock" />
                <div className="grid grid-cols-2 gap-4 p-4">
                  <div className="space-y-1.5">
                    <Label>Stock Atual</Label>
                    <Input
                      inputMode="numeric"
                      value={stockTexto}
                      onChange={(e) => onStockChange(e, "stock")}
                      className="h-[38px] border-slate-300 bg-white focus-visible:ring-2 focus-visible:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Stock Mínimo</Label>
                    <Input
                      inputMode="numeric"
                      value={stockMinimoTexto}
                      onChange={(e) => onStockChange(e, "stockMinimo")}
                      className="h-[38px] border-slate-300 bg-white focus-visible:ring-2 focus-visible:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
                <Wrench size={15} className="shrink-0 text-teal-600 dark:text-teal-400" />
                Serviços não controlam stock — apenas produtos possuem controlo de inventário.
              </div>
            )}
          </form>

          {/* Desktop Footer */}
          <footer className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 px-6 py-4">
            <Button disabled={isSaving} variant="outline" type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button disabled={isSaving} type="submit" form="artigo-form" className="bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200">
              {isSaving ? "A guardar..." : isEditing ? "Guardar alterações" : "Guardar"}
            </Button>
          </footer>
    </>
  );

  const fmt = (valor: number) =>
    new Intl.NumberFormat("pt-AO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(valor);

  const baseValor = precoNum;
  const descontoValor = precoNum - totalLiquido;
  const ivaValor = totalComIVA - totalLiquido;
  const retencaoValor = totalComIVA - totalAPagar;

  const fieldLabel = "text-[12.5px] font-medium text-slate-700 dark:text-slate-300";
  const hintClass = "text-[11.5px] text-slate-500 dark:text-slate-400 leading-snug";
  const controlClass =
    "h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-300";
  const selectTriggerClass =
    "h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-900 shadow-none hover:border-slate-400 focus:ring-2 focus:ring-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

  if (inline) {
    return (
      <div className="animate-slide-up">
        {/* Cabeçalho: título + segmented Produto/Serviço */}
        <div className="mb-7 flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[.09em] text-slate-500 dark:text-slate-400">
              Cadastro
            </p>
            <h1 className="text-2xl font-bold leading-tight tracking-tight text-slate-900 dark:text-white">
              {titulo}
            </h1>
            <p className="mt-1 text-[13.5px] text-slate-500 dark:text-slate-400">
              Preenche o essencial — o resto é opcional.
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Tipo de artigo"
            className="inline-flex items-center gap-0.5 rounded-xl border border-slate-200 bg-slate-100 p-[3px] dark:border-slate-700 dark:bg-slate-800"
          >
            {([
              { valor: "Produto" as const, label: "Produto", icon: <Box size={14} /> },
              { valor: "Serviço" as const, label: "Serviço", icon: <Wrench size={14} /> },
            ]).map((t) => (
              <button
                key={t.valor}
                type="button"
                role="tab"
                aria-selected={tipo === t.valor}
                onClick={() => mudarTipo(t.valor)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                  tipo === t.valor
                    ? "bg-primary font-semibold text-primary-foreground shadow-sm"
                    : "text-slate-600 hover:text-primary dark:text-slate-300 dark:hover:text-white"
                )}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Cartão do formulário */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <form id="artigo-form" onSubmit={handleSubmit(onSubmit)}>
              {/* Identificação */}
              <InlineSection numero={1} titulo="Identificação" descricao="Descrição e categoria." badge="Obrigatório">
                <div className="mb-4 flex flex-col gap-1.5">
                  <label className={fieldLabel}>
                    Descrição <span className="text-[12px] text-red-500">*</span>
                  </label>
                  <Input
                    {...register("descricao")}
                    placeholder="Ex.: Computador Portátil Dell Inspiron 15"
                    className={controlClass}
                  />
                  <span className={hintClass}>Nome que aparecerá nas faturas e no catálogo.</span>
                  {errors.descricao && (
                    <p className="text-xs text-red-500">{errors.descricao.message}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className={fieldLabel}>Categoria</label>
                    <Select
                      value={isPersonalizado ? "Personalizado" : categoriaAtual}
                      onValueChange={(value) => {
                        if (!value) return;
                        if (value === "Personalizado") {
                          setValue("categoria", categoriaPersonalizada || "Personalizado");
                        } else {
                          setValue("categoria", value);
                          setCategoriaPersonalizada("");
                        }
                      }}
                    >
                      <SelectTrigger className={selectTriggerClass}>
                        <SelectValue placeholder="Selecionar categoria">
                          {isPersonalizado ? "Personalizado" : categoriaAtual}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent side="bottom" align="start">
                        {categoriasDisponiveis.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={fieldLabel}>Unidade</label>
                    <Select
                      value={unidadeMedida}
                      onValueChange={(value) => setValue("unidadeMedida", value as UnidadeMedida)}
                    >
                      <SelectTrigger className={selectTriggerClass}>
                        <SelectValue>
                          {UNIDADE_MEDIDA_LABEL[unidadeMedida]} ({unidadeMedida})
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent side="bottom" align="start">
                        {unidadesDisponiveis.map((u) => (
                          <SelectItem key={u} value={u}>
                            {UNIDADE_MEDIDA_LABEL[u]} ({u})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {isPersonalizado && (
                  <div className="mt-4 flex flex-col gap-1.5">
                    <label className={fieldLabel}>Nome da categoria</label>
                    <Input
                      value={categoriaPersonalizada}
                      onChange={(e) => setCategoriaPersonalizada(e.target.value)}
                      placeholder="Digite a categoria"
                      className={controlClass}
                    />
                  </div>
                )}
              </InlineSection>

              {/* Preço & imposto */}
              <InlineSection numero={2} titulo="Preço & imposto" descricao="Valores aplicados por omissão.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1.5fr_1fr_1fr]">
                  <div className="flex flex-col gap-1.5">
                    <label className={fieldLabel}>
                      Preço de venda <span className="text-[12px] text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Input
                        inputMode="decimal"
                        value={precoTexto}
                        onChange={onPrecoChange}
                        placeholder="0,00"
                        className={cn(controlClass, "pr-14 text-right tabular-nums")}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded bg-slate-100 px-1.5 py-0.5 text-[12px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        AOA
                      </span>
                    </div>
                    {errors.preco && (
                      <p className="text-xs text-red-500">{errors.preco.message}</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={fieldLabel}>Taxa de IVA</label>
                    <Select
                      value={taxaIVA}
                      onValueChange={(value) => {
                        if (!value) return;
                        setValue("taxaIVA", value as "0" | "7" | "14");
                      }}
                    >
                      <SelectTrigger className={selectTriggerClass}>
                        <SelectValue>
                          {taxaIVA === "0" ? "0% (Isento)" : `${taxaIVA}%`}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent side="bottom" align="start">
                        <SelectItem value="0">0% (Isento)</SelectItem>
                        <SelectItem value="7">7%</SelectItem>
                        <SelectItem value="14">14%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={fieldLabel}>Desconto</label>
                    <div className="relative">
                      <Input
                        inputMode="decimal"
                        value={descontoTexto}
                        onChange={(e) => onPercentagemChange(e, "desconto")}
                        placeholder="0"
                        className={cn(controlClass, "pr-10 text-right tabular-nums")}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-slate-500 dark:text-slate-400">
                        %
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-1.5">
                  <label className={fieldLabel}>Estado</label>
                  <Select
                    value={ativoValor ? "ativo" : "inativo"}
                    onValueChange={(value) => setValue("ativo", value === "ativo")}
                  >
                    <SelectTrigger className={selectTriggerClass}>
                      <SelectValue>
                        {ativoValor ? "Ativo — disponível para faturar" : "Inativo"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent side="bottom" align="start">
                      <SelectItem value="ativo">Ativo — disponível para faturar</SelectItem>
                      <SelectItem value="inativo">Inativo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </InlineSection>

              {/* Inventário */}
              <InlineSection numero={3} titulo="Inventário" descricao="Controlo de stock do produto.">
                {tipo === "Produto" ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label className={fieldLabel}>Stock atual</label>
                      <Input
                        inputMode="numeric"
                        value={stockTexto}
                        onChange={(e) => onStockChange(e, "stock")}
                        className={controlClass}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={fieldLabel}>Stock mínimo</label>
                      <Input
                        inputMode="numeric"
                        value={stockMinimoTexto}
                        onChange={(e) => onStockChange(e, "stockMinimo")}
                        className={controlClass}
                      />
                      <span className={hintClass}>Avisamos-te quando descer deste valor.</span>
                    </div>
                  </div>
                ) : (
                  <p className={hintClass}>
                    Serviços não controlam stock — apenas produtos possuem controlo de inventário.
                  </p>
                )}
              </InlineSection>

              {/* Opções avançadas */}
              <div className="border-b border-slate-200 p-6 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((v) => !v)}
                  aria-expanded={advancedOpen}
                  aria-controls="artigo-advanced"
                  className="flex w-full items-center justify-between text-[13px] font-medium text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  <span>Opções avançadas (retenção, isenção)</span>
                  <ChevronDown
                    size={16}
                    className={cn("transition-transform", advancedOpen && "rotate-180")}
                  />
                </button>
                {advancedOpen && (
                  <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2 dark:border-slate-800">
                    <div className="flex flex-col gap-1.5">
                      <label className={fieldLabel}>Retenção na fonte</label>
                      <div className="relative">
                        <Input
                          inputMode="decimal"
                          value={retencaoTexto}
                          onChange={(e) => onPercentagemChange(e, "retencao")}
                          placeholder="0"
                          className={cn(controlClass, "pr-10 text-right tabular-nums")}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-slate-500 dark:text-slate-400">
                          %
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={fieldLabel}>Motivo de isenção / exclusão</label>
                      <Input
                        {...register("motivoIsencao")}
                        placeholder="Só para IVA 0%"
                        className={controlClass}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 px-6 py-4 dark:border-slate-800 dark:bg-slate-800/20">
                <Button type="button" variant="outline" onClick={onClose} disabled={isSaving} className="min-w-[110px]">
                  Cancelar
                </Button>
                <Button type="submit" disabled={isSaving} className="min-w-[110px] bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200">
                  {isSaving ? "A guardar..." : isEditing ? "Guardar alterações" : "Guardar artigo"}
                </Button>
              </div>
            </form>
          </div>

          {/* Coluna de resumo */}
          <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-[10.5px] font-semibold uppercase tracking-[.06em] text-slate-500 dark:text-slate-400">
                  Preço final ao cliente
                </p>
                <p className="mt-1.5 block font-mono text-[26px] font-bold leading-none tracking-tight tabular-nums text-slate-900 dark:text-white">
                  {fmt(totalAPagar)} Kz
                </p>
                <p className="mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">por unidade · IVA incluído</p>
              </div>
              <div className="px-5 py-4">
                {[
                  { label: "Preço base", valor: `${fmt(baseValor)} Kz` },
                  {
                    label: `Desconto (${descontoNum}%)`,
                    valor: descontoValor > 0 ? `− ${fmt(descontoValor)} Kz` : "—",
                  },
                  {
                    label: `IVA (${taxaIVA}%)`,
                    valor: ivaValor > 0 ? `+ ${fmt(ivaValor)} Kz` : "—",
                  },
                  {
                    label: `Retenção (${retencaoNum}%)`,
                    valor: retencaoValor > 0 ? `− ${fmt(retencaoValor)} Kz` : "—",
                  },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between py-1.5 text-[13px] text-slate-500 dark:text-slate-400">
                    <span>{row.label}</span>
                    <span className="font-medium tabular-nums text-slate-900 dark:text-slate-100">{row.valor}</span>
                  </div>
                ))}
                <div className="mt-2 flex justify-between border-t border-slate-200 pt-3 text-[13px] font-semibold text-slate-900 dark:border-slate-800 dark:text-white">
                  <span>Total</span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                    {fmt(totalAPagar)} Kz
                  </span>
                </div>
                <p className="mt-3 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Este valor é o que o cliente paga por uma unidade, já com imposto.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              <Info size={16} className="mt-px shrink-0 text-slate-400" />
              <span>
                <strong className="font-semibold text-slate-900 dark:text-white">Ficheiro em 2 passos:</strong>{" "}
                descreve, define o preço, guarda. As opções fiscais raras estão recolhidas.
              </span>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <DialogPrimitive.Root open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
          onClick={onClose}
        />
        {/* ═══ MOBILE: V2 BOTTOM SHEET ═══ */}
        <DialogPrimitive.Popup
          className="fixed inset-x-0 bottom-0 top-auto z-50 flex flex-col bg-white dark:bg-slate-900 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_16px_rgba(0,0,0,0.3)] outline-none translate-y-full data-open:translate-y-0 data-closed:translate-y-full transition-transform duration-300 ease-out rounded-t-[16px] max-h-[92vh]
            sm:hidden"
          aria-label={titulo}
        >
          {/* Handle + Header + Segmented — all inside the sheet header */}
          <div className="shrink-0 bg-white dark:bg-slate-900 rounded-t-[16px] px-4 pt-3 pb-0">
            {/* Handle */}
            <div className="w-9 h-1 rounded-[2px] bg-slate-300 dark:bg-slate-600 mx-auto mb-3" />

            {/* Title row */}
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-[17px] font-extrabold text-slate-900 dark:text-white">{titulo}</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">{subtitulo}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center border-0 cursor-pointer"
              >
                <X size={14} className="text-slate-500 dark:text-slate-400" />
              </button>
            </div>

            {/* Segmented Tabs */}
            <div className="flex gap-1.5 mb-4">
              <button
                type="button"
                onClick={() => mudarTipo("Produto")}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-[10px] py-2.5 px-2 text-[12px] font-bold border-[1.5px] transition-all font-[inherit]",
                  tipo === "Produto"
                    ? "bg-blue-600 text-white border-blue-600 shadow-[0_2px_8px_rgba(59,130,246,0.25)]"
                    : "bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                )}
              >
                <Box size={13} /> Produto
              </button>
              <button
                type="button"
                onClick={() => mudarTipo("Serviço")}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-[10px] py-2.5 px-2 text-[12px] font-bold border-[1.5px] transition-all font-[inherit]",
                  tipo === "Serviço"
                    ? "bg-blue-600 text-white border-blue-600 shadow-[0_2px_8px_rgba(59,130,246,0.25)]"
                    : "bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                )}
              >
                <Wrench size={13} /> Serviço
              </button>
            </div>
          </div>

          {/* Scrollable content */}
          <form id="artigo-form-mobile" onSubmit={handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-4 pt-1 pb-4">
            {/* Price Hero Card — exactly as V2: gradient, no section wrapper */}
            <div className="rounded-[16px] p-5 mb-3.5 text-white" style={{ background: "linear-gradient(135deg, #3b82f6, #6366f1)", boxShadow: "0 4px 16px rgba(59,130,246,0.3)" }}>
              <p className="text-[10px] font-semibold uppercase tracking-[1px] opacity-70 mb-1">Preço de Venda</p>
              <div className="flex items-baseline gap-1">
                <span className="text-[32px] font-black tracking-tight leading-none">{precoTexto || "0"}</span>
                <span className="text-[13px] font-semibold opacity-70">AOA</span>
              </div>
              <div className="flex gap-2 mt-2.5">
                <span className="bg-white/20 px-2.5 py-1 rounded-md text-[11px] font-semibold">IVA {taxaIVA}%</span>
                <span className="bg-white/20 px-2.5 py-1 rounded-md text-[11px] font-semibold">{tipo}</span>
              </div>
              {errors.preco && (
                <p className="text-[11px] text-red-200 mt-1.5">{errors.preco.message}</p>
              )}
            </div>

            {/* All fields — ONE flat iOS card, no section headers */}
            <div className="bg-white dark:bg-slate-900 rounded-[16px] shadow-[0_1px_3px_rgba(0,0,0,0.06)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.3)] overflow-hidden mb-3">
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
                <label className="text-[14px] text-slate-900 dark:text-slate-100 font-medium">Unidade</label>
                <select
                  value={unidadeMedida}
                  onChange={(e) => setValue("unidadeMedida", e.target.value as UnidadeMedida)}
                  className="w-auto border-0 outline-none text-[14px] text-slate-500 dark:text-slate-400 bg-transparent p-0 text-right font-[inherit] appearance-none cursor-pointer"
                >
                  {unidadesDisponiveis.map((u) => (
                    <option key={u} value={u}>{UNIDADE_MEDIDA_LABEL[u]} ({u})</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
                <label className="text-[14px] text-slate-900 dark:text-slate-100 font-medium shrink-0">Descrição</label>
                <Input
                  value={descricaoValor}
                  onChange={(e) => setValue("descricao", e.target.value, { shouldValidate: true, shouldDirty: true })}
                  placeholder="Descrição do artigo"
                  className="w-auto max-w-[200px] border-0 bg-transparent p-0 h-auto text-[14px] text-slate-500 dark:text-slate-400 shadow-none focus:ring-0 text-right font-[inherit]"
                />
              </div>
              {errors.descricao && (
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800/80">
                  <p className="text-red-500 text-[11px] text-right">{errors.descricao.message}</p>
                </div>
              )}
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
                <label className="text-[14px] text-slate-900 dark:text-slate-100 font-medium">Categoria</label>
                <select
                  value={isPersonalizado ? "Personalizado" : categoriaAtual}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (!value) return;
                    if (value === "Personalizado") {
                      setValue("categoria", categoriaPersonalizada || "Personalizado");
                    } else {
                      setValue("categoria", value);
                      setCategoriaPersonalizada("");
                    }
                  }}
                  className="w-auto border-0 outline-none text-[14px] text-slate-500 dark:text-slate-400 bg-transparent p-0 text-right font-[inherit] appearance-none cursor-pointer max-w-[140px] truncate"
                >
                  {categoriasDisponiveis.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              {isPersonalizado && (
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/80">
                  <Input
                    value={categoriaPersonalizada}
                    onChange={(e) => setCategoriaPersonalizada(e.target.value)}
                    placeholder="Digite a categoria"
                    className="h-11 border border-slate-300 dark:border-slate-700 rounded-lg text-[13px] bg-white dark:bg-slate-900 px-3 focus-visible:ring-2 focus-visible:ring-slate-900/10"
                  />
                </div>
              )}
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
                <label className="text-[14px] text-slate-900 dark:text-slate-100 font-medium">Preço (AOA)</label>
                <input
                  inputMode="decimal"
                  value={precoTexto}
                  onChange={onPrecoChange}
                  placeholder="0"
                  className="w-auto border-0 outline-none text-[14px] font-semibold text-slate-500 dark:text-slate-400 bg-transparent p-0 text-right font-mono"
                />
              </div>
              <div className="flex items-center justify-between px-4 py-3.5 min-h-[48px]">
                <label className="text-[14px] text-slate-900 dark:text-slate-100 font-medium">Taxa IVA</label>
                <select
                  value={taxaIVA}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (!value) return;
                    setValue("taxaIVA", value as "0" | "7" | "14");
                  }}
                  className="w-auto border-0 outline-none text-[14px] text-slate-500 dark:text-slate-400 bg-transparent p-0 text-right font-[inherit] appearance-none cursor-pointer"
                >
                  <option value="0">0%</option>
                  <option value="7">7%</option>
                  <option value="14">14%</option>
                </select>
              </div>
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
                <label className="text-[14px] text-slate-900 dark:text-slate-100 font-medium">Desconto (%)</label>
                <input
                  inputMode="decimal"
                  value={descontoTexto}
                  onChange={(e) => onPercentagemChange(e, "desconto")}
                  placeholder="0"
                  className="w-[60px] border-0 outline-none text-[14px] font-semibold text-slate-500 dark:text-slate-400 bg-transparent p-0 text-right font-mono"
                />
              </div>
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
                <label className="text-[14px] text-slate-900 dark:text-slate-100 font-medium">Retenção (%)</label>
                <input
                  inputMode="decimal"
                  value={retencaoTexto}
                  onChange={(e) => onPercentagemChange(e, "retencao")}
                  placeholder="0"
                  className="w-[60px] border-0 outline-none text-[14px] font-semibold text-slate-500 dark:text-slate-400 bg-transparent p-0 text-right font-mono"
                />
              </div>
              {taxaIVA === "0" && (
                <div className="px-4 py-3 min-h-[48px]">
                  <label className="block text-[12px] text-slate-500 dark:text-slate-400 mb-1">Motivo de isenção / exclusão</label>
                  <Input
                    {...register("motivoIsencao")}
                    placeholder="ex: Isento ao abrigo do Art. 12.º do CIVA"
                    className="h-10 border border-slate-300 dark:border-slate-700 rounded-lg text-[13px] bg-white dark:bg-slate-900 px-3 focus-visible:ring-2 focus-visible:ring-slate-900/10"
                  />
                </div>
              )}
              <div className="flex items-center justify-between px-4 py-3.5 min-h-[48px] bg-slate-50 dark:bg-slate-800/40">
                <label className="text-[13px] font-semibold text-slate-700 dark:text-slate-300">Total a pagar</label>
                <span className="text-[14px] font-bold font-mono text-slate-900 dark:text-white">
                  {new Intl.NumberFormat("pt-AO", { minimumFractionDigits: 2 }).format(totalAPagar)} Kz
                </span>
              </div>
            </div>

            {/* Stock — separate iOS card, only for Produto */}
            {tipo === "Produto" ? (
              <div className="bg-white dark:bg-slate-900 rounded-[16px] shadow-[0_1px_3px_rgba(0,0,0,0.06)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.3)] overflow-hidden mb-3">
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 min-h-[48px]">
                  <label className="text-[14px] text-slate-900 dark:text-slate-100 font-medium">Stock Atual</label>
                  <input
                    inputMode="numeric"
                    value={stockTexto}
                    onChange={(e) => onStockChange(e, "stock")}
                    className="w-[60px] border-0 outline-none text-[14px] font-semibold text-slate-500 dark:text-slate-400 bg-transparent p-0 text-right"
                  />
                </div>
                <div className="flex items-center justify-between px-4 py-3.5 min-h-[48px]">
                  <label className="text-[14px] text-slate-900 dark:text-slate-100 font-medium">Stock Mínimo</label>
                  <input
                    inputMode="numeric"
                    value={stockMinimoTexto}
                    onChange={(e) => onStockChange(e, "stockMinimo")}
                    className="w-[60px] border-0 outline-none text-[14px] font-semibold text-slate-500 dark:text-slate-400 bg-transparent p-0 text-right"
                  />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-[16px] border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400 mb-3">
                <Wrench size={15} className="shrink-0 text-teal-600 dark:text-teal-400" />
                Serviços não controlam stock.
              </div>
            )}
          </div>

            {/* Fixed bottom button inside form */}
            <div className="shrink-0 px-4 pt-3 pb-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full py-3.5 rounded-[14px] bg-blue-600 hover:bg-blue-700 text-white text-[14px] font-bold border-0 cursor-pointer shadow-[0_4px_12px_rgba(59,130,246,0.3)] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 font-[inherit]"
              >
                {isSaving ? (
                  <><Loader2 size={16} className="animate-spin" /> A guardar...</>
                ) : (
                  <><Check size={16} strokeWidth={2.5} /> Guardar {tipo}</>
                )}
              </button>
            </div>
          </form>
        </DialogPrimitive.Popup>

        {/* ═══ DESKTOP: EXISTING RIGHT DRAWER ═══ */}
        <DialogPrimitive.Popup
          className="hidden sm:flex fixed right-0 top-0 z-50 h-full w-full max-w-lg flex-col bg-white dark:bg-slate-900 shadow-2xl outline-none transition-transform duration-300 ease-in-out translate-x-full data-open:translate-x-0 data-closed:translate-x-full"
          aria-label={titulo}
        >
          {desktopInner}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
