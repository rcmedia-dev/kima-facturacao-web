"use client";

import { useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import {
  ChartColumn,
  Building2,
  Check,
  CircleCheck,
  Clock3,
  Copy,
  Info,
  LayoutDashboard,
  Link2,
  LoaderCircle,
  Mail,
  Package,
  Settings,
  ShieldCheck,
  Truck,
  User,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useToastContext } from "@/components/ui/toast";
import type { UtilizadorData } from "../types";
import { PERMISSION_GROUPS, PERMISSION_LABELS } from "@/lib/permissions";
import type { Permission } from "@/lib/types";

interface UtilizadorFormModalProps {
  utilizador?: UtilizadorData;
  onClose: () => void;
  onSave: () => void;
  onInviteUrl?: (url: string, invitationId: string) => void;
}

const GROUP_META: Record<
  string,
  { description: string; icon: typeof LayoutDashboard }
> = {
  Dashboard: { description: "Visão geral", icon: LayoutDashboard },
  Faturas: { description: "Documentos fiscais", icon: Building2 },
  Clientes: { description: "Carteira comercial", icon: Users },
  Fornecedores: { description: "Compras e aprovisionamento", icon: Truck },
  Artigos: { description: "Produtos e serviços", icon: Package },
  Despesas: { description: "Custos operacionais", icon: Wallet },
  Relatórios: { description: "Análise e exportação", icon: ChartColumn },
  Sistema: { description: "Configurações sensíveis", icon: Settings },
};

const TOTAL_PERMISSIONS = PERMISSION_GROUPS.reduce(
  (total, group) => total + group.permissions.length,
  0
);

function formatDate(value: string | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("pt-PT");
}

export function UtilizadorFormModal({
  utilizador,
  onClose,
  onSave,
  onInviteUrl,
}: UtilizadorFormModalProps) {
  const [email, setEmail] = useState(utilizador?.email || "");
  const [fullName, setFullName] = useState(utilizador?.fullName || "");
  const [permissions, setPermissions] = useState<Permission[]>(["dashboard.view"]);
  const [isSaving, setIsSaving] = useState(false);
  const [invite, setInvite] = useState<{
    url: string;
    expiresAt?: string;
    email: string;
    fullName: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const { success, error } = useToastContext();

  const isEditing = !!utilizador;
  const selectedCount = permissions.length;

  const togglePermission = (permission: Permission) => {
    setPermissions((current) =>
      current.includes(permission)
        ? current.filter((value) => value !== permission)
        : [...current, permission]
    );
  };

  const toggleGroup = (groupPermissions: Permission[]) => {
    const allSelected = groupPermissions.every((permission) =>
      permissions.includes(permission)
    );
    setPermissions((current) =>
      allSelected
        ? current.filter((permission) => !groupPermissions.includes(permission))
        : Array.from(new Set([...current, ...groupPermissions]))
    );
  };

  const selectAll = () =>
    setPermissions(PERMISSION_GROUPS.flatMap((group) => group.permissions));

  const clearAll = () => setPermissions([]);

  const copyLink = async (url: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        throw new Error("Clipboard indisponível.");
      }
      setCopied(true);
      success("Link copiado", "Partilhe-o com o funcionário.");
      return true;
    } catch {
      error(
        "Não foi possível copiar",
        "Selecione e copie o link apresentado na modal."
      );
      return false;
    }
  };

  const handleClose = () => {
    if (invite) {
      onSave();
      return;
    }
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      error("Erro", "Email é obrigatório.");
      return;
    }

    setIsSaving(true);

    try {
      if (isEditing) {
        const res = await fetch("/api/utilizadores", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: utilizador.id,
            email: email.trim(),
            fullName: fullName.trim() || undefined,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          error("Erro", data.error || "Erro ao atualizar.");
          return;
        }
        success("Sucesso", "Utilizador atualizado com sucesso.");
        onSave();
      } else {
        const res = await fetch("/api/utilizadores", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            fullName: fullName.trim() || undefined,
            permissions,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          error("Erro", data.error || "Erro ao criar.");
          return;
        }
        if (
          typeof data.inviteUrl !== "string" ||
          typeof data.invitationId !== "string"
        ) {
          throw new Error("O servidor não devolveu o link do convite.");
        }
        onInviteUrl?.(data.inviteUrl, data.invitationId);
        setInvite({
          url: data.inviteUrl,
          expiresAt: typeof data.expiresAt === "string" ? data.expiresAt : undefined,
          email: email.trim(),
          fullName: fullName.trim(),
        });
        success("Convite criado", "Partilhe o link com o funcionário.");
      }
    } catch (e) {
      error("Erro", `Falha ao guardar: ${(e as Error).message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && handleClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm" />
        <DialogPrimitive.Popup
          className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-xl border border-border bg-card text-foreground shadow-2xl outline-none
            sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,780px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl"
        >
          {invite ? (
            <>
              <header className="flex items-start gap-3.5 px-5 pt-5 sm:px-6 sm:pt-6">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <CircleCheck className="size-5" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Convite criado
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                    Partilhe o link com o funcionário para concluir o primeiro
                    acesso.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Fechar"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <X className="size-4" />
                </button>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-6 text-center sm:px-6 sm:pb-6">
                <div className="relative mx-auto mb-4 grid size-16 place-items-center rounded-full bg-emerald-500/10 text-emerald-600 after:absolute after:-inset-1.5 after:rounded-full after:border after:border-emerald-600/20 dark:text-emerald-400">
                  <CircleCheck className="size-7" />
                </div>
                <h3 className="text-lg font-semibold tracking-tight text-foreground">
                  Convite pronto a enviar
                </h3>
                <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
                  O acesso de{" "}
                  <b className="font-semibold text-foreground">
                    {invite.fullName || invite.email}
                  </b>{" "}
                  foi preparado com as permissões selecionadas. Envie o link para
                  que defina a palavra-passe.
                </p>

                <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-secondary px-3 py-1.5 text-[13px] font-medium text-secondary-foreground">
                  <Mail className="size-3.5 text-muted-foreground" />
                  {invite.email}
                </span>

                <div className="mt-5 text-left">
                  <div className="mb-2 flex items-center justify-between text-[13px] font-medium text-foreground">
                    Link de convite
                    {invite.expiresAt && (
                      <span className="text-xs font-normal text-muted-foreground">
                        Válido até {formatDate(invite.expiresAt)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-lg border border-input bg-muted/40 px-3 text-muted-foreground">
                      <Link2 className="size-3.5 shrink-0" />
                      <code className="min-w-0 flex-1 truncate font-mono text-xs">
                        {invite.url}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyLink(invite.url)}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-transparent px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      {copied ? (
                        <>
                          <Check className="size-4" /> Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="size-4" /> Copiar link
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                    <Clock3 className="size-3" />
                    O convite pode ser copiado novamente enquanto estiver
                    pendente.
                  </p>
                </div>

                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    Fechar
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await copyLink(invite.url);
                      handleClose();
                    }}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    <Copy className="size-4" />
                    Copiar link e fechar
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <header className="flex items-start gap-3.5 px-5 pt-5 sm:px-6 sm:pt-6">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <UserPlus className="size-5" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    {isEditing ? "Editar funcionário" : "Convidar funcionário"}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                    {isEditing
                      ? "Atualize os dados do funcionário."
                      : "Defina os dados e as áreas a que o novo membro da equipa terá acesso."}
                  </p>
                  {!isEditing && (
                    <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-[11px] font-medium text-secondary-foreground">
                      <ShieldCheck className="size-3 text-emerald-600 dark:text-emerald-400" />
                      O funcionário define a palavra-passe no primeiro acesso
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Fechar"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <X className="size-4" />
                </button>
              </header>

              <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
                  <section>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold tracking-tight text-foreground">
                        Dados do funcionário
                      </h3>
                      <span className="text-xs text-muted-foreground">
                        Obrigatório
                      </span>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="flex flex-col gap-2">
                        <label
                          htmlFor="util-name"
                          className="text-sm font-medium leading-none text-foreground"
                        >
                          Nome completo
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-1/2 size-[15px] -translate-y-1/2 text-muted-foreground" />
                          <input
                            id="util-name"
                            type="text"
                            value={fullName}
                            onChange={(event) => setFullName(event.target.value)}
                            required={!isEditing}
                            minLength={isEditing ? undefined : 2}
                            maxLength={120}
                            placeholder="Ex.: Ana Manuel"
                            className="h-10 w-full rounded-lg border border-input bg-transparent pl-9 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/60 focus:ring-2 focus:ring-ring/30"
                          />
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <label
                          htmlFor="util-email"
                          className="text-sm font-medium leading-none text-foreground"
                        >
                          Email
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3 top-1/2 size-[15px] -translate-y-1/2 text-muted-foreground" />
                          <input
                            id="util-email"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            disabled={isEditing}
                            required
                            maxLength={254}
                            placeholder="nome@empresa.co.ao"
                            className="h-10 w-full rounded-lg border border-input bg-transparent pl-9 pr-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-primary/60 focus:ring-2 focus:ring-ring/30 disabled:pointer-events-none disabled:opacity-60"
                          />
                        </div>
                      </div>
                    </div>
                  </section>

                  {!isEditing && (
                    <section className="mt-6">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-sm font-semibold tracking-tight text-foreground">
                          Permissões de acesso
                        </h3>
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex h-6 items-center gap-1 rounded-full border border-border bg-secondary px-2.5 text-[11px] font-semibold tabular-nums text-secondary-foreground">
                            {selectedCount} de {TOTAL_PERMISSIONS}
                          </span>
                          <button
                            type="button"
                            onClick={selectAll}
                            className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          >
                            Selecionar tudo
                          </button>
                          <button
                            type="button"
                            onClick={clearAll}
                            className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                          >
                            Limpar
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {PERMISSION_GROUPS.map((group) => {
                          const meta = GROUP_META[group.label];
                          const Icon = meta?.icon ?? ShieldCheck;
                          const groupSelected = group.permissions.filter(
                            (permission) => permissions.includes(permission)
                          ).length;
                          const allSelected =
                            groupSelected === group.permissions.length;
                          return (
                            <fieldset
                              key={group.label}
                              className={`min-w-0 rounded-lg border p-3 transition-colors ${
                                groupSelected > 0
                                  ? "border-primary/40"
                                  : "border-border"
                              }`}
                            >
                              <legend className="sr-only">{group.label}</legend>
                              <div className="mb-2.5 flex items-center gap-2">
                                <span
                                  className={`flex size-7 shrink-0 items-center justify-center rounded-md transition-colors ${
                                    groupSelected > 0
                                      ? "bg-primary text-primary-foreground"
                                      : "bg-secondary text-secondary-foreground"
                                  }`}
                                >
                                  <Icon className="size-3.5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <b className="block text-[13px] font-medium text-foreground">
                                    {group.label}
                                  </b>
                                  <span className="block text-[11px] text-muted-foreground">
                                    {meta?.description}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleGroup(group.permissions)}
                                  className="whitespace-nowrap rounded-md px-1.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                >
                                  {allSelected ? "Limpar" : "Selecionar"}
                                </button>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {group.permissions.map((permission) => {
                                  const on = permissions.includes(permission);
                                  return (
                                    <button
                                      key={permission}
                                      type="button"
                                      aria-pressed={on}
                                      onClick={() => togglePermission(permission)}
                                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                        on
                                          ? "border-primary bg-primary text-primary-foreground"
                                          : "border-border bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground"
                                      }`}
                                    >
                                      <span
                                        className={`grid size-3.5 shrink-0 place-items-center rounded-[3px] border transition-colors ${
                                          on
                                            ? "border-primary-foreground bg-primary-foreground text-primary"
                                            : "border-border"
                                        }`}
                                      >
                                        <Check
                                          className={`size-2.5 ${on ? "opacity-100" : "opacity-0"}`}
                                          strokeWidth={4}
                                        />
                                      </span>
                                      {PERMISSION_LABELS[permission]}
                                    </button>
                                  );
                                })}
                              </div>
                            </fieldset>
                          );
                        })}
                      </div>

                      <div className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                        <Info className="mt-px size-[15px] shrink-0 text-foreground" />
                        <div>
                          O funcionário terá acesso{" "}
                          <b className="font-medium text-foreground">
                            apenas às áreas selecionadas
                          </b>
                          . O link de convite é único e válido durante{" "}
                          <b className="font-medium text-foreground">7 dias</b>.
                        </div>
                      </div>
                    </section>
                  )}
                </div>

                <footer className="flex flex-col-reverse items-stretch gap-3 border-t border-border bg-muted/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  {!isEditing ? (
                    <span className="text-center text-[13px] text-muted-foreground sm:text-left">
                      <b className="font-semibold tabular-nums text-foreground">
                        {selectedCount}
                      </b>{" "}
                      {selectedCount === 1
                        ? "permissão selecionada"
                        : "permissões selecionadas"}
                    </span>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="inline-flex h-10 flex-1 items-center justify-center rounded-lg border border-border bg-transparent px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground sm:flex-none"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving || !email.trim()}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50 sm:flex-none"
                    >
                      {isSaving ? (
                        <>
                          <LoaderCircle className="size-4 animate-spin" /> A guardar...
                        </>
                      ) : isEditing ? (
                        <>
                          <Check className="size-4" /> Guardar
                        </>
                      ) : (
                        <>
                          <UserPlus className="size-4" /> Gerar convite
                        </>
                      )}
                    </button>
                  </div>
                </footer>
              </form>
            </>
          )}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
