"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "kima-theme";

/**
 * Alterna entre o modo claro e o modo escuro do FaturaAO.
 * A preferência é persistida em localStorage e aplicada pela
 * classe `.dark` no elemento <html> (ver script em layout.tsx).
 * Os ícones são alternados por CSS, sem estado React.
 */
export function ThemeToggle({
  collapsed = false,
  className,
}: {
  collapsed?: boolean;
  className?: string;
}) {
  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // localStorage indisponível (modo privado) — ignora
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      title="Alternar tema claro/escuro"
      aria-label="Alternar tema claro/escuro"
      className={cn(
        "flex items-center gap-2 rounded-lg text-[12.5px] font-medium",
        "text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        "transition-colors duration-150",
        collapsed ? "justify-center w-full h-9" : "h-9 px-3",
        className
      )}
    >
      <Moon size={16} className="shrink-0 dark:hidden" />
      <Sun size={16} className="shrink-0 hidden dark:block" />
      {!collapsed && (
        <>
          <span className="dark:hidden">Modo escuro</span>
          <span className="hidden dark:inline">Modo claro</span>
        </>
      )}
    </button>
  );
}
