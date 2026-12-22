"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Package,
  FileText,
  Truck,
  Wallet,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
  ChartColumn,
  UserCog,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { ThemeToggle } from "@/components/theme-toggle";
import { usePermissions } from "@/hooks/use-permissions";
import type { Permission } from "@/lib/types";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: Permission;
}

const navItems: { section: string; items: NavItem[] }[] = [
  {
    section: "Principal",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard.view" },
      { href: "/faturas",   label: "Documentos", icon: FileText, permission: "invoices.view" },
    ],
  },
  {
    section: "Gestão",
    items: [
      { href: "/clientes",      label: "Clientes",           icon: Users, permission: "customers.view" },
      { href: "/fornecedores",  label: "Fornecedores",       icon: Truck, permission: "suppliers.view" },
      { href: "/artigos",       label: "Artigos & Serviços", icon: Package, permission: "articles.view" },
    ],
  },
  {
    section: "Financeiro",
    items: [
      { href: "/despesas",    label: "Despesas",           icon: Wallet, permission: "expenses.view" },
      { href: "/relatorios",  label: "Relatórios", icon: ChartColumn, permission: "reports.view" },
    ],
  },
  {
    section: "Sistema",
    items: [
      { href: "/configuracoes", label: "Configurações", icon: Settings, permission: "settings.manage" },
      { href: "/utilizadores",  label: "Utilizadores",  icon: UserCog, permission: "users.manage" },
    ],
  },
];

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const { permissions, loaded } = usePermissions();

  // Filtrar itens por permissão
  const filteredNavItems = navItems
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        if (!item.permission) return true;
        // Enquanto as permissões não estão disponíveis mostramos o menu
        // completo (as rotas continuam a ser protegidas no servidor e no
        // ProtectedRoute). Evita que a sidebar fique vazia se o pedido
        // de permissões falhar ou demorar.
        if (!loaded || !permissions) return true;
        return permissions.includes(item.permission);
      }),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      {/* Overlay Mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm md:hidden animate-fade-in"
          onClick={onCloseMobile}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 z-50 flex flex-col",
          "bg-sidebar text-sidebar-foreground",
          "border-r border-sidebar-border",
          "sidebar-transition",
          collapsed ? "w-20" : "w-[280px] max-w-[86vw]",
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        )}
      >
        {/* ── HEADER / BRAND ─────────────────────────────── */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-sidebar-border">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 overflow-hidden transition-opacity hover:opacity-90"
            onClick={onCloseMobile}
          >
            <div className="flex items-center justify-center w-[34px] h-[34px] rounded-lg bg-blue-600 text-white font-extrabold text-[13px] shrink-0 font-display">
              K
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-[15px] font-bold tracking-tight text-sidebar-foreground truncate leading-tight font-display">
                  Kima <span className="text-blue-300">Financeiro</span>
                </span>
                <span className="text-[11px] text-sidebar-muted truncate">
                  Faturação certificada · AGT
                </span>
              </div>
            )}
          </Link>

          <button
            onClick={onCloseMobile}
            className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg text-sidebar-muted hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors shrink-0"
            aria-label="Fechar menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── BOTÃO COLAPSAR (centrado na borda direita) ─── */}
        <button
          onClick={onToggleCollapse}
          className="hidden md:flex items-center justify-center absolute top-1/2 -translate-y-1/2 right-0 translate-x-1/2 z-10 w-7 h-7 rounded-full border border-primary bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
          title={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
          aria-label={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>

        {/* ── NAVEGAÇÃO PRINCIPAL ────────────────────────── */}
        <nav className="flex-1 px-3 py-3 overflow-y-auto">
          {filteredNavItems.map((group, groupIndex) => (
            <div key={group.section} className={groupIndex > 0 ? "mt-5" : undefined}>
              {!collapsed && (
                <p className="text-[11px] font-semibold text-sidebar-muted uppercase tracking-[0.1em] px-2.5 pb-1.5">
                  {group.section}
                </p>
              )}
              {collapsed && groupIndex > 0 && (
                <div className="h-px bg-sidebar-border mx-2 mb-2" />
              )}

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/dashboard" && pathname.startsWith(item.href));

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onCloseMobile}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg text-[13.5px] transition-colors duration-150 group relative",
                        collapsed ? "justify-center px-0 h-10" : "px-2.5 py-2.5",
                        isActive
                          ? "bg-primary text-primary-foreground font-semibold"
                          : "text-sidebar-muted font-medium hover:bg-sidebar-accent hover:text-sidebar-foreground"
                      )}
                    >
                      <Icon
                        size={18}
                        className={cn(
                          "shrink-0 transition-colors",
                          isActive ? "text-primary-foreground" : "text-sidebar-muted group-hover:text-sidebar-foreground"
                        )}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* ── RODAPÉ ─────────────────────────────────────── */}
        <div className="px-3 py-3 border-t border-sidebar-border space-y-1">
          <ThemeToggle collapsed={collapsed} />
          <ProfileDropdown collapsed={collapsed} variant="sidebar" />
        </div>
      </aside>
    </>
  );
}
