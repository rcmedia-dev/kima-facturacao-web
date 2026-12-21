"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";

import { createBrowserClient } from "@/lib/supabase-ssr";
import {
  getSupabaseAuthConfig,
  type SupabaseAuthSource,
} from "@/lib/auth-source";
import { AuthShell } from "@/components/auth/auth-shell";
import {
  AuthAlert,
  AuthButton,
  AuthField,
  AuthPasswordField,
  AuthViewHead,
} from "@/components/auth/auth-ui";
import styles from "@/components/auth/auth-shell.module.css";

type Step = "credentials" | "select-company";

interface CompanyOption {
  id: string;
  name: string;
}

const AUTH_SOURCES: SupabaseAuthSource[] = ["hub", "faturas"];

export default function LoginPage() {
  const router = useRouter();

  const requestedRedirect =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("redirect")
      : null;
  const redirectTo =
    requestedRedirect?.startsWith("/") && !requestedRedirect.startsWith("//")
      ? requestedRedirect
      : "/dashboard";

  const [step, setStep] = useState<Step>("credentials");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("error") ===
      "sso_failed"
      ? "Não foi possível validar a sessão recebida do Kima Hub. Tente iniciar sessão novamente."
      : null;
  });

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [authSource, setAuthSource] = useState<SupabaseAuthSource>("hub");

  function goToCompanySelection(
    options: CompanyOption[],
    source: SupabaseAuthSource
  ) {
    setCompanies(options);
    setSelectedCompanyId(options[0]?.id || "");
    setAuthSource(source);
    setStep("select-company");
  }

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("Introduza um email válido.");
      return;
    }
    if (!password) {
      setErrorMsg("Introduza a sua palavra-passe.");
      return;
    }

    setIsLoading(true);
    let lastError = "Email ou palavra-passe inválidos.";
    let contextError = "";

    try {
      for (const source of AUTH_SOURCES) {
        let supabase;
        try {
          const { url, anonKey } = getSupabaseAuthConfig(source);
          supabase = createBrowserClient(url, anonKey);
        } catch {
          continue;
        }

        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });

        if (authError) {
          lastError = authError.message.toLowerCase().includes("email not confirmed")
            ? "Confirme o seu email antes de iniciar sessão."
            : "Email ou palavra-passe inválidos.";
          continue;
        }

        const response = await fetch("/api/auth/context", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ authSource: source }),
        });
        const result = await response.json();

        if (response.ok && result.requiresCompanySelection) {
          goToCompanySelection(result.companies || [], source);
          return;
        }

        if (response.ok && result.success) {
          router.push(redirectTo);
          router.refresh();
          return;
        }

        contextError = result.error || "Não foi possível validar o acesso.";
        await supabase.auth.signOut();
      }

      setErrorMsg(contextError || lastError);
    } catch (error: unknown) {
      setErrorMsg(
        error instanceof Error &&
          error.message.includes("não está configurada")
          ? error.message
          : "Não foi possível conectar ao servidor. Tente novamente."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleForgotPassword() {
    setErrorMsg(null);
    if (!email.trim() || !email.includes("@")) {
      setErrorMsg(
        "Introduza o email da conta para recuperar a palavra-passe."
      );
      return;
    }
    try {
      const supabase = createBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: `${window.location.origin}/auth/reset-password`,
        }
      );
      setErrorMsg(
        error
          ? "Não foi possível enviar o email de recuperação. Tente novamente."
          : "Se a conta existir, enviámos um email para redefinir a palavra-passe."
      );
    } catch {
      setErrorMsg("Não foi possível enviar o email de recuperação.");
    }
  }

  async function handleCompanySelection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    if (!selectedCompanyId) {
      setErrorMsg("Selecione uma empresa para continuar.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: selectedCompanyId,
          authSource,
        }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        setErrorMsg(result.error || "Não foi possível validar o acesso.");
        return;
      }

      router.push(redirectTo);
      router.refresh();
    } catch {
      setErrorMsg("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthShell>
      {step === "credentials" ? (
        <>
          <AuthViewHead
            icon={ShieldCheck}
            kicker="Acesso seguro"
            title="Bem-vindo de volta"
            description="Entre com o email e a palavra-passe da sua conta Kima."
          />

          <form className={styles.form} onSubmit={handleLogin} noValidate>
            {errorMsg ? <AuthAlert>{errorMsg}</AuthAlert> : null}

            <AuthField
              id="loginEmail"
              label="Email"
              icon={Mail}
              type="email"
              autoComplete="email"
              placeholder="nome@empresa.co.ao"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />

            <AuthPasswordField
              id="loginPassword"
              label="Palavra-passe"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              placeholder="Introduza a sua palavra-passe"
              rightLabel={
                <button
                  type="button"
                  className={styles.labelLink}
                  onClick={handleForgotPassword}
                >
                  Esqueceu-se?
                </button>
              }
            />

            <AuthButton type="submit" loading={isLoading}>
              Entrar
            </AuthButton>
          </form>

          <div className={styles.sep} />
          <p className={styles.inviteLine}>
            <KeyRound className={styles.icon} />
            Tem um código de convite?
            <Link href="/primeiro-acesso">Ativar conta</Link>
          </p>

          <p className={styles.swap}>
            Ainda não tem conta?{" "}
            <Link href="/signup">Criar conta da empresa</Link>
          </p>
        </>
      ) : (
        <>
          <AuthViewHead
            icon={Building2}
            kicker="Escolher empresa"
            title="Selecione a empresa"
            description="A sua conta tem acesso a mais do que uma empresa no Kima Financeiro."
          />

          <form
            className={styles.form}
            onSubmit={handleCompanySelection}
            noValidate
          >
            {errorMsg ? <AuthAlert>{errorMsg}</AuthAlert> : null}

            <div className={styles.companyPicker}>
              {companies.map((company) => {
                const selected = company.id === selectedCompanyId;
                return (
                  <button
                    key={company.id}
                    type="button"
                    onClick={() => setSelectedCompanyId(company.id)}
                    className={`${styles.companyOption} ${
                      selected ? styles.isSelected : ""
                    }`}
                  >
                    <Building2 className={styles.icon} />
                    <span>{company.name}</span>
                  </button>
                );
              })}
            </div>

            <AuthButton type="submit" loading={isLoading}>
              Continuar
            </AuthButton>

            <button
              type="button"
              className={styles.backLink}
              onClick={() => {
                setStep("credentials");
                setErrorMsg(null);
              }}
            >
              Voltar ao login
            </button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
