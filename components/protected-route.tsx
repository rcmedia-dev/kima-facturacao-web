/**
 * ProtectedRoute — Componente de protecção client-side.
 *
 * Se o utilizador não tem sessão → redireciona para /login.
 * Se o utilizador não tem permissão → redireciona para /acesso-negado.
 * Se tudo OK → renderiza os children.
 */

"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { usePermissions } from "@/hooks/use-permissions";

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Se especificado, verifica esta permissão antes de renderizar */
  requiredPermission?: string;
}

export function ProtectedRoute({ children, requiredPermission }: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { loaded, unauthenticated, permissions, can, canAccess } =
    usePermissions();

  // Só bloqueia depois de conhecer as permissões: uma falha no pedido deixa
  // `permissions` a null e não deve expulsar o utilizador da página (o
  // servidor continua a validar todas as operações).
  const semPermissaoRota =
    loaded &&
    !unauthenticated &&
    permissions !== null &&
    !canAccess(pathname);
  const semPermissaoExplicita =
    loaded && requiredPermission !== undefined && !can(requiredPermission as any);
  const bloqueado =
    semPermissaoRota || (requiredPermission !== undefined && semPermissaoExplicita);

  useEffect(() => {
    if (!loaded) return;

    // Sem sessão → login
    if (unauthenticated) {
      const loginUrl = `/login?redirect=${encodeURIComponent(pathname)}`;
      router.replace(loginUrl);
      return;
    }

    // Sem permissão para a rota → acesso negado
    if (bloqueado) {
      router.replace("/acesso-negado");
    }
  }, [loaded, unauthenticated, bloqueado, pathname, router]);

  // Ainda a carregar
  if (!loaded) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <LoaderCircle size={24} className="animate-spin text-blue-600" />
      </div>
    );
  }

  // Sem sessão — não renderiza (vai redirecionar)
  if (unauthenticated) {
    return null;
  }

  // Sem permissão — não renderiza (vai redirecionar)
  if (bloqueado) {
    return null;
  }

  return <>{children}</>;
}
