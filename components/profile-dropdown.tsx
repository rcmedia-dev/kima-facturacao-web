"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { User as UserIcon, Settings, LogOut, ChevronDown, Shield } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/hooks/use-permissions";
import { useToastContext } from "@/components/ui/toast";

interface ProfileDropdownProps {
  collapsed?: boolean;
  variant?: "default" | "sidebar";
}

function getInitials(name: string, email: string) {
  const source = name.trim() || email;
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return (source[0] || "K").toUpperCase();
}

export function ProfileDropdown({ collapsed = false, variant = "default" }: ProfileDropdownProps) {
  const router = useRouter();
  const { email, isOwner, loaded } = usePermissions();
  const { error } = useToastContext();

  const displayName = email?.split("@")[0] || "Utilizador";
  const initials = getInitials(displayName, email || "");

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) {
        const result = await response.json();
        error('Erro ao terminar sessão', result.error || 'Tente novamente.');
        return;
      }
    } catch {
      error('Erro ao terminar sessão', 'Não foi possível contactar o servidor.');
      return;
    }

    try {
      const { useAppStore } = await import("@/lib/store");
      useAppStore.getState().clearAllData();
    } catch (storeError) {
      console.error('[Logout] Não foi possível limpar os dados locais.', storeError);
    }

    router.replace("/login");
  };

  return (
    <MenuPrimitive.Root>
      <MenuPrimitive.Trigger
        className={cn(
          "flex items-center rounded-xl px-2 py-1.5 transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-blue-500",
          variant === "sidebar"
            ? "hover:bg-sidebar-accent"
            : "hover:bg-muted",
          collapsed ? "justify-center w-full" : "gap-2.5"
        )}
        aria-label="Menu do utilizador"
        title={collapsed ? displayName : undefined}
      >
        {/* Avatar */}
        <div className={cn(
          "flex items-center justify-center w-8 h-8 rounded-full text-[12px] font-bold shrink-0",
          variant === "sidebar" ? "bg-primary text-primary-foreground" : "bg-primary text-primary-foreground"
        )}>
          {loaded ? initials : <UserIcon size={16} />}
        </div>

        {!collapsed && (
          <>
            <span className="hidden sm:flex flex-col items-start text-left leading-tight min-w-0">
              <span className={cn(
                "text-[13px] font-semibold max-w-[140px] truncate",
                variant === "sidebar" ? "text-sidebar-foreground" : "text-foreground"
              )}>
                {displayName}
              </span>
              <span className={cn(
                "text-[10.5px] max-w-[140px] truncate",
                variant === "sidebar" ? "text-sidebar-muted" : "text-muted-foreground"
              )}>
                {isOwner ? "Administrador" : "Funcionário"}
              </span>
            </span>

            <ChevronDown
              size={14}
              className={cn(
                "hidden sm:block ml-auto",
                variant === "sidebar" ? "text-sidebar-muted" : "text-muted-foreground"
              )}
            />
          </>
        )}
      </MenuPrimitive.Trigger>

      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner side="bottom" align="end" sideOffset={8} className="isolate z-50">
          <MenuPrimitive.Popup className="relative min-w-[220px] origin-(--transform-origin) rounded-xl bg-popover text-popover-foreground border border-border shadow-xl p-1.5 animate-scale-in">
            {/* Cabeçalho do perfil */}
            <div className="flex items-center gap-3 px-3 py-3 border-b border-border mb-1">
              <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary text-primary-foreground text-[12px] font-bold shrink-0">
                {initials || <UserIcon size={16} />}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-foreground truncate">
                  {displayName}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {email || "Conta KIMA"}
                </p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Shield size={10} className={isOwner ? "text-amber-500" : "text-blue-500"} />
                  <span className={cn(
                    "text-[10px] font-semibold",
                    isOwner ? "text-amber-600 dark:text-amber-400" : "text-blue-600 dark:text-blue-400"
                  )}>
                    {isOwner ? "Administrador" : "Funcionário"}
                  </span>
                </div>
              </div>
            </div>

            {/* Configurações */}
            <MenuPrimitive.Item
              render={<Link href="/configuracoes" />}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground outline-none select-none cursor-pointer transition-colors data-highlighted:bg-muted"
            >
              <Settings size={15} className="text-muted-foreground shrink-0" />
              Configurações
            </MenuPrimitive.Item>

            <MenuPrimitive.Separator className="my-1 h-px bg-border" />

            {/* Logout */}
            <MenuPrimitive.Item
              onClick={handleLogout}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-semibold text-red-600 dark:text-red-400 outline-none select-none cursor-pointer transition-colors",
                "data-highlighted:bg-red-50 dark:data-highlighted:bg-red-950/40"
              )}
            >
              <LogOut size={15} className="shrink-0" />
              Terminar Sessão
            </MenuPrimitive.Item>
          </MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
    </MenuPrimitive.Root>
  );
}
