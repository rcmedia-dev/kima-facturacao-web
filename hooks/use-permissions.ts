/**
 * Hook cliente para permissões.
 *
 * Busca permissões do utilizador via API /api/auth/permissions
 * e fornece funções de verificação.
 *
 * O estado é partilhado entre todas as instâncias do hook (Sidebar,
 * ProfileDropdown, ProtectedRoute, páginas): existe um único pedido em
 * curso, o último resultado com sucesso fica em cache e uma falha de
 * rede nunca apaga permissões já conhecidas — caso contrário a sidebar
 * e os separadores desapareciam até à próxima recarga.
 */

"use client";

import { useEffect, useCallback, useSyncExternalStore } from "react";
import type { Permission, UserPermissions } from "@/lib/types";
import { can, canAccessRoute, ALL_PERMISSIONS } from "@/lib/permissions";

interface UsePermissionsReturn {
  /** Permissões do utilizador (null = ainda a carregar) */
  permissions: Permission[] | null;
  /** true se é admin (owner) */
  isOwner: boolean;
  /** userId da sessão */
  userId: string | null;
  /** companyId da sessão */
  companyId: string | null;
  /** Email da sessão */
  email: string | null;
  /** true se terminou de carregar */
  loaded: boolean;
  /** true se não tem sessão */
  unauthenticated: boolean;
  /** Verifica se tem uma permissão */
  can: (permission: Permission) => boolean;
  /** Verifica se tem acesso a uma rota */
  canAccess: (pathname: string) => boolean;
  /** Recarrega permissões */
  reload: () => void;
}

// ─── Estado partilhado (fora do React) ──────────────────────────────────────
interface PermissionsSnapshot {
  data: UserPermissions | null;
  loaded: boolean;
  unauthenticated: boolean;
}

const INITIAL: PermissionsSnapshot = {
  data: null,
  loaded: false,
  unauthenticated: false,
};

let snapshot: PermissionsSnapshot = INITIAL;
let inflight: Promise<void> | null = null;

const listeners = new Set<() => void>();

function emit(next: PermissionsSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): PermissionsSnapshot {
  return snapshot;
}

/**
 * O estado inicial do SSR é sempre "a carregar" — a cache só é aplicada
 * no cliente, para não partilhar permissões entre pedidos no servidor.
 */
function getServerSnapshot(): PermissionsSnapshot {
  return INITIAL;
}

async function loadPermissions(force = false): Promise<void> {
  if (inflight) return inflight;
  // Sem sessão, tentamos sempre de novo: um login posterior (o logout limpa
  // o estado e volta a /login) tem de voltar a carregar as permissões.
  if (snapshot.loaded && !force && !snapshot.unauthenticated) return;

  inflight = (async () => {
    try {
      const response = await fetch("/api/auth/permissions", {
        cache: "no-store",
      });

      if (response.status === 401) {
        emit({ data: null, loaded: true, unauthenticated: true });
        return;
      }

      const result = (await response.json()) as {
        userId?: unknown;
        companyId?: unknown;
        isOwner?: unknown;
        email?: unknown;
        permissions?: unknown;
        error?: unknown;
      };

      if (!response.ok || !Array.isArray(result.permissions)) {
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "Não foi possível carregar as permissões."
        );
      }

      const validPermissions = new Set<string>(ALL_PERMISSIONS);

      emit({
        data: {
          userId: typeof result.userId === "string" ? result.userId : "",
          companyId: typeof result.companyId === "string" ? result.companyId : "",
          isOwner: result.isOwner === true,
          email: typeof result.email === "string" ? result.email : undefined,
          permissions: result.permissions.filter(
            (permission: unknown): permission is Permission =>
              typeof permission === "string" && validPermissions.has(permission)
          ),
        },
        loaded: true,
        unauthenticated: false,
      });
    } catch (error) {
      console.error("[usePermissions]", error);
      // Mantém as permissões anteriores (se existirem) e marca como
      // carregado para não bloquear a interface indefinidamente.
      emit({
        data: snapshot.data,
        loaded: true,
        unauthenticated: false,
      });
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

export function usePermissions(): UsePermissionsReturn {
  const state = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const { data, loaded, unauthenticated } = state;

  // Dispara o pedido partilhado (um só, independentemente do nº de componentes)
  useEffect(() => {
    void loadPermissions();
  }, []);

  const fetchPermissions = useCallback(() => {
    void loadPermissions(true);
  }, []);

  const canCheck = useCallback(
    (permission: Permission): boolean => {
      if (!data) return false;
      return can(data.permissions, permission);
    },
    [data]
  );

  const canAccess = useCallback(
    (pathname: string): boolean => {
      if (!data) return false;
      return canAccessRoute(data.permissions, pathname);
    },
    [data]
  );

  return {
    permissions: data?.permissions ?? null,
    isOwner: data?.isOwner ?? false,
    userId: data?.userId ?? null,
    companyId: data?.companyId ?? null,
    email: data?.email ?? null,
    loaded,
    unauthenticated,
    can: canCheck,
    canAccess,
    reload: fetchPermissions,
  };
}
