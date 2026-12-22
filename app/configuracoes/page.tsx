"use client";

import { useState, useRef, useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { useToastContext } from "@/components/ui/toast";
import { usePermissions } from "@/hooks/use-permissions";
import { ConfiguracaoEmpresa, ModeloDocumento } from "@/lib/types";
import { validarNIFAngolano, mensagemErro } from "@/lib/utils";
import {
  Upload,
  CircleAlert,
  LoaderCircle,
  Settings,
  Check,
} from "lucide-react";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const MAX_LOGO_DIMENSAO = 1024;
const MAX_LOGO_BASE64_LEN = 3_000_000;

function lerImagem(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    img.src = dataUrl;
  });
}

async function otimizarLogo(dataUrl: string, tipo: string): Promise<string> {
  if (tipo === "image/svg+xml") return dataUrl;
  try {
    const img = await lerImagem(dataUrl);
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h || (w <= MAX_LOGO_DIMENSAO && h <= MAX_LOGO_DIMENSAO)) return dataUrl;

    const escala = Math.min(MAX_LOGO_DIMENSAO / w, MAX_LOGO_DIMENSAO / h);
    const nw = Math.max(1, Math.round(w * escala));
    const nh = Math.max(1, Math.round(h * escala));
    const canvas = document.createElement("canvas");
    canvas.width = nw;
    canvas.height = nh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;

    if (tipo === "image/jpeg" || tipo === "image/webp") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, nw, nh);
    }
    ctx.drawImage(img, 0, 0, nw, nh);
    return canvas.toDataURL(tipo === "image/png" ? "image/png" : "image/jpeg", 0.85);
  } catch {
    return dataUrl;
  }
}

function ConfiguracoesInner({
  empresa,
  mounted,
  saving,
  setSaving,
  errorMsg,
  setErrorMsg,
  fileInputRef,
  success,
  error,
  store,
  falhaCarregar,
}: {
  empresa: ConfiguracaoEmpresa | null | undefined;
  mounted: boolean;
  saving: boolean;
  setSaving: (saving: boolean) => void;
  errorMsg: string | null;
  setErrorMsg: (msg: string | null) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  success: (title: string, msg: string) => void;
  error: (title: string, msg: string) => void;
  store: { setEmpresa: (empresa: ConfiguracaoEmpresa) => void };
  falhaCarregar: boolean;
}) {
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

  const [initialData, setInitialData] = useState({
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

  useEffect(() => {
    if (empresa) {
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
    }
  }, [empresa]);

  const hasChanges =
    formData.nomeEmpresa !== initialData.nomeEmpresa ||
    formData.nif !== initialData.nif ||
    formData.morada !== initialData.morada ||
    formData.telefone !== initialData.telefone ||
    formData.email !== initialData.email ||
    formData.logoUrl !== initialData.logoUrl ||
    formData.modeloDocumento !== initialData.modeloDocumento ||
    formData.corPrimaria !== initialData.corPrimaria ||
    formData.contaBancaria !== initialData.contaBancaria;

  const [nifError, setNifError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "nif") {
      if (!value.trim()) {
        setNifError("NIF é obrigatório");
      } else {
        const validacao = validarNIFAngolano(value);
        setNifError(validacao.valido ? null : validacao.mensagem || "NIF inválido");
      }
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Ficheiro inválido: selecione uma imagem (PNG, JPG, SVG ou WebP).");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setErrorMsg("O tamanho do logotipo não deve exceder 2MB.");
      return;
    }
    setErrorMsg(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      try {
        const base64String = await otimizarLogo(dataUrl, file.type);
        if (base64String.length > MAX_LOGO_BASE64_LEN) {
          setErrorMsg(
            "A imagem processada do logotipo continua demasiado pesada. Use uma imagem mais pequena (recomendado: até 1024px)."
          );
          return;
        }
        setFormData((prev) => ({ ...prev, logoUrl: base64String }));
      } catch {
        setErrorMsg("Não foi possível processar a imagem do logotipo. Tente outro ficheiro.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setFormData((prev) => ({ ...prev, logoUrl: null }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSave = async () => {
    if (!formData.nomeEmpresa.trim()) {
      setErrorMsg("O nome da empresa é obrigatório.");
      return;
    }
    if (!formData.nif.trim()) {
      setNifError("NIF é obrigatório");
      setErrorMsg("Por favor insira o NIF da empresa.");
      return;
    }
    const nifValid = validarNIFAngolano(formData.nif);
    if (!nifValid.valido) {
      setNifError(nifValid.mensagem || "NIF inválido (10 dígitos para empresas)");
      setErrorMsg("Por favor insira um NIF válido antes de salvar.");
      return;
    }
    if (!formData.morada.trim()) {
      setErrorMsg("A morada é obrigatória.");
      return;
    }
    if (!formData.telefone.trim()) {
      setErrorMsg("O telefone de contacto é obrigatório.");
      return;
    }
    if (!formData.email.trim()) {
      setErrorMsg("O email institucional é obrigatório.");
      return;
    }

    setSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/company", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        const msg = json?.error || "Erro ao salvar as configurações.";
        if (msg.toLowerCase().includes("nif")) {
          setNifError(msg);
        }
        setErrorMsg(msg);
        throw new Error(msg);
      }

      const empresaAtualizada: ConfiguracaoEmpresa = {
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
      };
      store.setEmpresa(empresaAtualizada);
      setInitialData(formData);

      success("Sucesso", "Configurações guardadas com sucesso.");
    } catch (err: unknown) {
      const msg = mensagemErro(err, "Erro ao salvar as configurações.");
      if (msg.toLowerCase().includes("nif")) {
        setNifError(msg);
      }
      error("Erro", msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full sm:px-6 lg:px-8 py-0 sm:py-4 pb-24 lg:pb-0 flex flex-col gap-4 sm:gap-6 animate-slide-up max-w-7xl mx-auto">
      {/* ═══ HEADER ═══ */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30">
              <Settings size={18} className="text-blue-600 dark:text-blue-400" />
            </div>
            Configurações
          </h1>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 sm:ml-11.5">
            Identidade corporativa e dados cadastrais da empresa.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 animate-fade-in">
          <CircleAlert size={16} className="shrink-0" />
          <span className="text-sm font-medium">{errorMsg}</span>
        </div>
      )}

      {mounted && falhaCarregar && !empresa && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 animate-fade-in">
          <CircleAlert size={16} className="shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Não foi possível carregar os dados da empresa.</p>
            <p className="text-xs opacity-80 mt-0.5">
              Verifique a sessão do Kima Hub ou a variável de ambiente.
            </p>
          </div>
        </div>
      )}

        {/* ═══ DESKTOP DADOS ═══ */}
        <div className="hidden sm:block card-kima p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Dados Cadastrais</h3>
              <p className="text-xs text-slate-400">Informações oficiais que constam nos documentos fiscais emitidos</p>
            </div>
            {hasChanges && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 animate-fade-in">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Alterações pendentes
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div
              className="relative w-32 h-20 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 p-2 flex items-center justify-center overflow-hidden shrink-0 shadow-sm cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              {formData.logoUrl ? (
                <img src={formData.logoUrl} alt="Logotipo" className="w-full h-full object-contain rounded-xl" />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 gap-1">
                  <Upload size={20} />
                  <span className="text-[9px] font-medium">Logo</span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/svg+xml, image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-secondary h-9 px-4 text-xs font-medium gap-2"
                >
                  <Upload size={13} />
                  Alterar Logotipo
                </button>
                {formData.logoUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    className="text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-3 py-2 rounded-lg font-medium transition-colors"
                  >
                    Remover
                  </button>
                )}
              </div>
              <p className="text-[12px] text-slate-400 font-normal">Formatos suportados: PNG, JPG, SVG ou WebP (Máx. 2MB)</p>
            </div>
          </div>

          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="nomeEmpresa" className="label-kima">
                  Nome da Empresa <span className="text-red-500">*</span>
                </label>
                <input
                  id="nomeEmpresa"
                  name="nomeEmpresa"
                  value={formData.nomeEmpresa}
                  onChange={handleChange}
                  placeholder="Ex: RC Media"
                  className="input-kima h-10 py-2 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="nif" className="label-kima">
                  NIF <span className="text-red-500">*</span>
                </label>
                <input
                  id="nif"
                  name="nif"
                  value={formData.nif}
                  onChange={handleChange}
                  placeholder="Insira o NIF da empresa"
                  className={`input-kima h-10 py-2 text-xs ${nifError ? "border-red-500" : ""}`}
                  required
                />
                {nifError ? (
                  <p className="text-[10px] text-red-500">{nifError}</p>
                ) : (
                  <p className="text-[10px] text-slate-400">Validação Módulo 11 (PJ de 10 dígitos) ou BI (PF)</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="morada" className="label-kima">
                Morada Principal <span className="text-red-500">*</span>
              </label>
              <input
                id="morada"
                name="morada"
                value={formData.morada}
                onChange={handleChange}
                placeholder="Ex: Luanda, largo do Kinaxixi"
                className="input-kima h-10 py-2 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="telefone" className="label-kima">
                  Telefone de Contacto <span className="text-red-500">*</span>
                </label>
                <input
                  id="telefone"
                  name="telefone"
                  value={formData.telefone}
                  onChange={handleChange}
                  placeholder="Ex: 933335784"
                  className="input-kima h-10 py-2 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="email" className="label-kima">
                  Email Institucional <span className="text-red-500">*</span>
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Ex: contacto@empresa.co.ao"
                  className="input-kima h-10 py-2 text-xs"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contaBancaria" className="label-kima">
                IBAN
              </label>
              <input
                id="contaBancaria"
                name="contaBancaria"
                value={formData.contaBancaria}
                onChange={handleChange}
                placeholder="Ex: AO06 0044 0000 6768 9012 3457 6"
                className="input-kima h-10 py-2 text-xs"
              />
              <p className="text-[10px] text-slate-400">IBAN da conta bancária da empresa (aparece nos documentos emitidos)</p>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving || !hasChanges || !!nifError}
                className={`h-10 px-4 text-xs w-full font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 ${
                  saving || !hasChanges || !!nifError
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed border border-slate-200 dark:border-slate-800 opacity-60"
                    : "bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 cursor-pointer"
                }`}
              >
                {saving ? (
                  <>
                    <LoaderCircle className="w-4 h-4 animate-spin" />
                    A guardar...
                  </>
                ) : (
                  "Guardar Alterações"
                )}
              </button>
            </div>
          </form>
        </div>

        {/* ═══ MOBILE DADOS (iOS-style full-width fields) ═══ */}
        <div className="sm:hidden space-y-3">
          {/* Logo Section */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm text-center">
            <div className="w-[72px] h-[52px] rounded-xl bg-gradient-to-br from-blue-600 to-indigo-500 flex items-center justify-center text-white font-extrabold text-[22px] mx-auto shadow-lg shadow-blue-500/25">
              {formData.nomeEmpresa?.charAt(0) || "K"}
            </div>
            <p className="text-[13px] font-bold text-slate-900 dark:text-white mt-2.5">{formData.nomeEmpresa || "KIMA SOLUÇÕES, LDA"}</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">NIF: {formData.nif || "5417082910"}</p>
            <div className="flex gap-2 justify-center mt-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png, image/jpeg, image/svg+xml, image/webp"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-1.5 rounded-lg border-[1.5px] border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 text-[10px] font-bold"
              >
                Alterar Logo
              </button>
              {formData.logoUrl && (
                <button
                  type="button"
                  onClick={handleRemoveLogo}
                  className="px-3.5 py-1.5 rounded-lg border-[1.5px] border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 text-[10px] font-bold"
                >
                  Remover
                </button>
              )}
            </div>
          </div>

          {/* Full-Width iOS-style Fields */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            <div className="px-4 py-3">
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Nome da Empresa *</label>
              <input
                name="nomeEmpresa"
                value={formData.nomeEmpresa}
                onChange={handleChange}
                className="w-full border-none outline-none text-[13px] font-semibold text-slate-900 dark:text-white bg-transparent"
                required
              />
            </div>
            <div className="px-4 py-3">
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">NIF *</label>
              <input
                name="nif"
                value={formData.nif}
                onChange={handleChange}
                className={`w-full border-none outline-none text-[13px] font-semibold bg-transparent ${nifError ? "text-red-500" : "text-slate-900 dark:text-white"}`}
                required
              />
              {nifError && <p className="text-[9px] text-red-500 mt-1">{nifError}</p>}
            </div>
            <div className="px-4 py-3">
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Morada *</label>
              <input
                name="morada"
                value={formData.morada}
                onChange={handleChange}
                className="w-full border-none outline-none text-[13px] font-semibold text-slate-900 dark:text-white bg-transparent"
                required
              />
            </div>
            <div className="px-4 py-3">
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Telefone *</label>
              <input
                name="telefone"
                value={formData.telefone}
                onChange={handleChange}
                className="w-full border-none outline-none text-[13px] font-semibold text-slate-900 dark:text-white bg-transparent"
                required
              />
            </div>
            <div className="px-4 py-3">
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">Email *</label>
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full border-none outline-none text-[13px] font-semibold text-slate-900 dark:text-white bg-transparent"
                required
              />
            </div>
            <div className="px-4 py-3">
              <label className="block text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">IBAN</label>
              <input
                name="contaBancaria"
                value={formData.contaBancaria}
                onChange={handleChange}
                className="w-full border-none outline-none text-[13px] font-semibold text-slate-900 dark:text-white bg-transparent"
              />
            </div>
          </div>
        </div>

      {/* ── BARRA STICKY AÇÕES MOBILE ─────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 z-30 lg:hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button type="button" onClick={handleSave} disabled={saving || !hasChanges || !!nifError} className={`w-full h-11 px-4 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all ${saving || !hasChanges || !!nifError ? "bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 opacity-60 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 text-white shadow-md"}`}>
          {saving ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Check size={14} strokeWidth={3} />}
          Guardar Alterações
        </button>
      </div>
    </div>
  );
}

export default function ConfiguracoesPage() {
  const router = useRouter();
  const { can, loaded: permsLoaded } = usePermissions();
  const store = useAppStore();
  const { success, error } = useToastContext();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [falhaCarregar, setFalhaCarregar] = useState(false);

  // Verificar permissão
  useEffect(() => {
    if (permsLoaded && !can("settings.manage")) {
      router.replace("/acesso-negado");
    }
  }, [permsLoaded, can, router]);

  useEffect(() => {
    let ativo = true;
    if (useAppStore.getState().empresa === null) {
      fetch("/api/company")
        .then((res) => res.json())
        .then((json) => {
          if (!ativo) return;
          if (json?.success && json.data) {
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
            setFalhaCarregar(false);
          } else {
            setFalhaCarregar(true);
          }
        })
        .catch(() => {
          if (ativo) setFalhaCarregar(true);
        });
    }
    return () => {
      ativo = false;
    };
  }, []);

  if (!permsLoaded || !can("settings.manage")) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoaderCircle size={24} className="animate-spin text-blue-600" />
      </div>
    );
  }

  if (!mounted) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-6 animate-pulse max-w-7xl mx-auto">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="w-full h-96 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
      </div>
    );
  }

  return (
    <ConfiguracoesInner
      key={store.empresa?.id || "loading"}
      empresa={store.empresa}
      mounted={mounted}
      saving={saving}
      setSaving={setSaving}
      errorMsg={errorMsg}
      setErrorMsg={setErrorMsg}
      fileInputRef={fileInputRef}
      success={success}
      error={error}
      store={store}
      falhaCarregar={falhaCarregar}
    />
  );
}
