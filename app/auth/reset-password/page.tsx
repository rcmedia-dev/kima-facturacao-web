"use client";

/**
 * Página de destino do email de recuperação de palavra-passe do Supabase
 * ("Esqueceu-se?" no login → resetPasswordForEmail redirectTo este URL).
 * O supabase-js estabelece a sessão de recuperação a partir do URL; o evento
 * PASSWORD_RECOVERY confirma que podemos definir nova palavra-passe.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";

import { createBrowserClient } from "@/lib/supabase-ssr";
import { AuthShell } from "@/components/auth/auth-shell";
import {
  AuthAlert,
  AuthButton,
  AuthPasswordField,
  AuthViewHead,
} from "@/components/auth/auth-ui";
import styles from "@/components/auth/auth-shell.module.css";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [expired, setExpired] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setReady(true);
        setExpired(false);
      }
    });
    const timer = setTimeout(async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) setReady(true);
      else setExpired(true);
    }, 1500);
    return () => {
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);
    if (password.length < 8) {
      setErrorMsg("A palavra-passe deve ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("As palavras-passe não coincidem.");
      return;
    }
    setIsLoading(true);
    try {
      const supabase = createBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } catch {
      setErrorMsg("Não foi possível definir a nova palavra-passe. O link pode ter expirado.");
      setIsLoading(false);
    }
  }

  return (
    <AuthShell>
      <AuthViewHead
        icon={KeyRound}
        kicker="Recuperação de conta"
        title="Nova palavra-passe"
        description="Defina uma nova palavra-passe para a sua conta."
      />

      {expired && !ready ? (
        <>
          <AuthAlert>
            Este link de recuperação expirou ou é inválido. Peça um novo no
            ecrã de login.
          </AuthAlert>
          <p className={styles.swap}>
            <Link href="/login">Voltar ao login</Link>
          </p>
        </>
      ) : (
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {errorMsg ? <AuthAlert>{errorMsg}</AuthAlert> : null}

          <AuthPasswordField
            id="resetPassword"
            label="Nova palavra-passe"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
          />
          <AuthPasswordField
            id="resetPasswordConfirm"
            label="Confirmar palavra-passe"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            placeholder="Repita a palavra-passe"
          />

          <AuthButton type="submit" loading={isLoading} disabled={!ready}>
            Guardar nova palavra-passe
          </AuthButton>
        </form>
      )}
    </AuthShell>
  );
}
