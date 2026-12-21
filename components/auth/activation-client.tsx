"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, Mail } from "lucide-react";

import { createBrowserClient } from "@/lib/supabase-ssr";
import { getSupabaseAuthConfig } from "@/lib/auth-source";
import {
  isValidInvitationCode,
  normalizeInvitationCode,
} from "@/lib/invitation-code";
import { AuthShell } from "@/components/auth/auth-shell";
import {
  AuthAlert,
  AuthBanner,
  AuthButton,
  AuthField,
  AuthPasswordField,
  AuthSuccess,
  AuthViewHead,
} from "@/components/auth/auth-ui";
import styles from "@/components/auth/auth-shell.module.css";

type AcceptanceResult = {
  success?: boolean;
  companyId?: string;
  email?: string;
  accountCreated?: boolean;
  code?: string;
  error?: string;
};

export default function ActivationClient({
  initialToken,
}: {
  initialToken: string;
}) {
  const [token] = useState(initialToken);
  const [code, setCode] = useState("");
  const [currentUserEmail, setCurrentUserEmail] = useState("");
  const [invitationEmail, setInvitationEmail] = useState("");
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activated, setActivated] = useState(false);
  const [successHref, setSuccessHref] = useState("/login");

  const hasLink = Boolean(token);
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const passwordsDiffer =
    confirmPassword.length > 0 && password !== confirmPassword;

  useEffect(() => {
    try {
      const { url, anonKey } = getSupabaseAuthConfig("faturas");
      const supabase = createBrowserClient(url, anonKey);
      void supabase.auth.getUser().then(({ data, error }) => {
        if (
          error &&
          error.status !== 401 &&
          error.name !== "AuthSessionMissingError"
        ) {
          setErrorMessage("Não foi possível verificar a sessão atual.");
          return;
        }
        if (data.user?.email) setCurrentUserEmail(data.user.email);
      });
    } catch {
      // Configuração ausente é tratada no momento da ativação.
    }
  }, []);

  async function acceptInvitation(passwordToSet?: string) {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch("/api/auth/primeiro-acesso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(token ? { token } : { code: normalizeInvitationCode(code) }),
          ...(passwordToSet ? { password: passwordToSet } : {}),
        }),
      });
      const result = (await response.json()) as AcceptanceResult;

      if (response.status === 409 && result.code === "account_exists") {
        setInvitationEmail(result.email || "");
        setMode("existing");
        setPassword("");
        setConfirmPassword("");
        setErrorMessage(result.error || "Este email já tem uma conta Kima.");
        return;
      }

      if (!response.ok || !result.success || !result.companyId) {
        setErrorMessage(result.error || "Não foi possível ativar o convite.");
        return;
      }

      const email = result.email || invitationEmail || currentUserEmail;
      if (result.accountCreated) {
        if (!passwordToSet || !email) {
          setSuccessHref("/login");
          setActivated(true);
          return;
        }

        const { url, anonKey } = getSupabaseAuthConfig("faturas");
        const supabase = createBrowserClient(url, anonKey);
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password: passwordToSet,
        });
        if (signInError) {
          setSuccessHref("/login");
          setActivated(true);
          return;
        }
      }

      const contextResponse = await fetch("/api/auth/context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: result.companyId,
          authSource: "faturas",
        }),
      });
      const contextResult = await contextResponse.json();

      setSuccessHref(
        contextResponse.ok && contextResult.success ? "/dashboard" : "/login"
      );
      setActivated(true);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error &&
          error.message.includes("não está configurada")
          ? error.message
          : "Não foi possível ligar ao servidor. Tente novamente."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleNewAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!hasLink && !isValidInvitationCode(code)) {
      setErrorMessage("Introduza um código de convite válido.");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("A palavra-passe deve ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("As palavras-passe não coincidem.");
      return;
    }

    await acceptInvitation(password);
  }

  async function handleExistingAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!invitationEmail || !currentPassword) {
      setErrorMessage("Introduza a palavra-passe da conta existente.");
      return;
    }

    setIsLoading(true);
    try {
      const { url, anonKey } = getSupabaseAuthConfig("faturas");
      const supabase = createBrowserClient(url, anonKey);
      const { error } = await supabase.auth.signInWithPassword({
        email: invitationEmail,
        password: currentPassword,
      });
      if (error) {
        setErrorMessage("Email ou palavra-passe inválidos.");
        return;
      }
      setCurrentUserEmail(invitationEmail);
      await acceptInvitation();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Não foi possível iniciar sessão."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleCodeChange(value: string) {
    const normalized = normalizeInvitationCode(value);
    setCode(normalized);
    setErrorMessage("");
  }

  if (activated) {
    return (
      <AuthShell>
        <AuthSuccess
          title="Conta ativada"
          description="O seu acesso foi ativado. Já pode entrar no Kima Financeiro com o email associado ao convite."
          action={
            <Link
              href={successHref}
              className={`${styles.btn} ${styles.btnPrimary}`}
            >
              <span>Entrar no Kima Financeiro</span>
            </Link>
          }
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <AuthViewHead
        icon={KeyRound}
        kicker="Ativação de colaborador"
        title="Ativar conta"
        description="Introduza o código de convite e defina a palavra-passe do seu acesso."
      />

      <AuthBanner>
        O código é enviado pelo <b>administrador da empresa</b>. Cada código só
        pode ser usado uma vez.
      </AuthBanner>

      <form
        className={styles.form}
        onSubmit={mode === "existing" ? handleExistingAccount : handleNewAccount}
        noValidate
      >
        {errorMessage ? <AuthAlert>{errorMessage}</AuthAlert> : null}

        {hasLink ? (
          <AuthAlert tone="info">
            Convite reconhecido pelo link. Defina a palavra-passe para continuar.
          </AuthAlert>
        ) : (
          <AuthField
            id="ativacaoCodigo"
            label="Código de convite"
            icon={KeyRound}
            type="text"
            value={code}
            onChange={(event) => handleCodeChange(event.target.value)}
            autoComplete="one-time-code"
            maxLength={14}
            spellCheck={false}
            placeholder="KIMA-XXXX-XXXX"
            hint="Formato: KIMA-XXXX-XXXX."
            style={{
              fontFamily:
                "ui-monospace, SFMono-Regular, Menlo, monospace",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          />
        )}

        {mode === "existing" ? (
          <>
            <AuthField
              id="ativacaoEmail"
              label="Email da conta"
              icon={Mail}
              type="email"
              value={invitationEmail}
              readOnly
              hint="Inicie sessão com a conta já existente para aceitar o convite."
            />
            <AuthPasswordField
              id="ativacaoCurrentPassword"
              label="Palavra-passe atual"
              value={currentPassword}
              onChange={setCurrentPassword}
              autoComplete="current-password"
              placeholder="Introduza a palavra-passe existente"
            />
          </>
        ) : (
          <>
            <AuthPasswordField
              id="ativacaoPassword"
              label="Palavra-passe"
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              showStrength
            />

            <AuthPasswordField
              id="ativacaoConfirm"
              label="Confirmar palavra-passe"
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              placeholder="Repita a palavra-passe"
              hint={
                passwordsMatch
                  ? "As palavras-passe coincidem."
                  : passwordsDiffer
                    ? "As palavras-passe não coincidem."
                    : undefined
              }
              hintTone={
                passwordsMatch ? "success" : passwordsDiffer ? "error" : undefined
              }
            />
          </>
        )}

        <AuthButton type="submit" loading={isLoading}>
          {mode === "existing" ? "Entrar e ativar" : "Ativar conta"}
        </AuthButton>
      </form>

      <p className={styles.swap}>
        <Link href="/login">
          <ArrowLeft
            className={styles.icon}
            style={{ width: 13, height: 13, verticalAlign: -2 }}
          />{" "}
          Voltar ao login
        </Link>
      </p>
    </AuthShell>
  );
}
