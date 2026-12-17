"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, Check, Hash, Mail } from "lucide-react";

import { validarNIFAngolano } from "@/lib/utils";
import { AuthShell } from "@/components/auth/auth-shell";
import {
  AuthAlert,
  AuthBanner,
  AuthButton,
  AuthField,
  AuthSteps,
  AuthViewHead,
} from "@/components/auth/auth-ui";
import styles from "@/components/auth/auth-shell.module.css";

type SignupStep = "nif" | "validando" | "empresa" | "conta";

const STEP_TITLES: Record<SignupStep, { description: string; current: "nif" | "empresa" | "conta" }> = {
  nif: {
    description:
      "Comece por identificar a sua empresa. O nome é preenchido automaticamente a partir do NIF.",
    current: "nif",
  },
  validando: {
    description: "A consultar o registo da empresa junto do Kima Hub.",
    current: "nif",
  },
  empresa: {
    description: "Confirme os dados da empresa antes de criar a conta.",
    current: "empresa",
  },
  conta: {
    description:
      "Indique o email da empresa. O resto do registo é concluído no Kima Hub.",
    current: "conta",
  },
};

export default function SignupPage() {
  const [step, setStep] = useState<SignupStep>("nif");
  const [nif, setNif] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyFound, setCompanyFound] = useState(false);
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hubUrl =
    process.env.NEXT_PUBLIC_KIMA_HUB_URL || "https://kima-hub.vercel.app";
  const meta = STEP_TITLES[step];

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  async function lookupCompany(normalizedNif: string) {
    const response = await fetch(
      `/api/signup/lookup?nif=${encodeURIComponent(normalizedNif)}`
    );
    const result = await response.json();
    if (!response.ok) {
      throw new Error(
        result.error || "Não foi possível consultar o NIF. Tente novamente."
      );
    }
    if (result.found && result.name) {
      setCompanyFound(true);
      setCompanyName(result.name);
    } else {
      setCompanyFound(false);
      setCompanyName("");
    }
  }

  function handleNifSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    const normalized = nif.trim().toUpperCase();
    const validacao = validarNIFAngolano(normalized);
    if (!validacao.valido) {
      setErrorMsg(validacao.mensagem || "NIF inválido.");
      return;
    }

    setNif(normalized);
    setStep("validando");
    timerRef.current = setTimeout(async () => {
      try {
        await lookupCompany(normalized);
        setStep("empresa");
      } catch (error: unknown) {
        setErrorMsg(
          error instanceof Error
            ? error.message
            : "Não foi possível consultar o NIF. Tente novamente."
        );
        setStep("nif");
      }
    }, 900);
  }

  function handleCompanySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    if (companyName.trim().length < 2) {
      setErrorMsg("Indique a designação social da empresa.");
      return;
    }

    setCompanyName(companyName.trim());
    setStep("conta");
  }

  function handleAccountSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("Introduza um email válido.");
      return;
    }

    setIsLoading(true);
    const params = new URLSearchParams({
      app: "hub",
      nif,
      empresa: companyName,
      email: email.trim().toLowerCase(),
    });
    window.location.assign(`${hubUrl}/signup?${params.toString()}`);
  }

  return (
    <AuthShell>
      <AuthViewHead
        icon={Building2}
        kicker="Registo de empresa"
        title="Criar conta"
        description={meta.description}
      />

      <AuthSteps current={meta.current} />

      {step === "nif" ? (
        <form className={styles.form} onSubmit={handleNifSubmit} noValidate>
          {errorMsg ? <AuthAlert>{errorMsg}</AuthAlert> : null}

          <AuthField
            id="registoNif"
            label="NIF da empresa"
            icon={Hash}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={14}
            placeholder="Ex.: 5417082910"
            value={nif}
            onChange={(event) => setNif(event.target.value.toUpperCase())}
            hint="Introduza os 10 dígitos do NIF para consultar a empresa."
          />

          <AuthButton type="submit" disabled={nif.trim().length < 9}>
            Validar NIF
          </AuthButton>
        </form>
      ) : null}

      {step === "validando" ? (
        <div className={`${styles.signupStep} ${styles.nifCheck}`}>
          <div className={styles.scanRing}>
            <Hash className={styles.icon} />
          </div>
          <b>A validar o NIF…</b>
          <span>A consultar o registo e a situação da empresa.</span>
          <div className={styles.scanBar}>
            <i />
          </div>
        </div>
      ) : null}

      {step === "empresa" ? (
        <form className={styles.form} onSubmit={handleCompanySubmit} noValidate>
          {errorMsg ? <AuthAlert>{errorMsg}</AuthAlert> : null}

          <div className={styles.companyCard}>
            <div className={styles.companyHead}>
              <span className={styles.companyAvatar}>
                <Building2 className={styles.icon} />
              </span>
              <div className={styles.companyBody}>
                <b>{companyFound ? companyName : "Empresa nova"}</b>
                <small>
                  {companyFound
                    ? "Contribuinte validado"
                    : "NIF válido para registo"}
                </small>
              </div>
              <span className={styles.verified}>
                <Check className={styles.icon} /> NIF validado
              </span>
            </div>
            <dl className={styles.companyMeta}>
              <div>
                <dt>NIF</dt>
                <dd>{nif}</dd>
              </div>
              <div>
                <dt>Situação</dt>
                <dd>{companyFound ? "Ativa" : "Novo registo"}</dd>
              </div>
            </dl>
          </div>

          {!companyFound ? (
            <AuthField
              id="registoEmpresa"
              label="Nome da empresa"
              icon={Building2}
              type="text"
              autoComplete="organization"
              placeholder="Designação social da empresa"
              value={companyName}
              onChange={(event) => setCompanyName(event.target.value)}
              hint="Este NIF ainda não está registado. Indique a designação social."
            />
          ) : null}

          <div className={styles.companyActions}>
            <AuthButton type="submit">Confirmar empresa</AuthButton>
            <AuthButton
              type="button"
              variant="ghost"
              icon={ArrowLeft}
              onClick={() => {
                setStep("nif");
                setErrorMsg(null);
              }}
            >
              Usar outro NIF
            </AuthButton>
          </div>
        </form>
      ) : null}

      {step === "conta" ? (
        <form
          className={styles.form}
          onSubmit={handleAccountSubmit}
          noValidate
        >
          {errorMsg ? <AuthAlert>{errorMsg}</AuthAlert> : null}

          <div className={styles.companySummary}>
            <Check className={styles.icon} />
            <div>
              <b>{companyName}</b>
              <small>NIF {nif} · validado</small>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep("nif");
                setErrorMsg(null);
              }}
            >
              Alterar
            </button>
          </div>

          <AuthField
            id="registoEmail"
            label="Email da empresa"
            icon={Mail}
            type="email"
            autoComplete="email"
            placeholder="geral@empresa.co.ao"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <AuthBanner>
            A conta de administrador e a subscrição são criadas no{" "}
            <b>Kima Hub</b>. Ao continuar, será encaminhado para concluir o
            registo.
          </AuthBanner>

          <AuthButton type="submit" loading={isLoading}>
            Continuar para o Kima Hub
          </AuthButton>

          <p className={styles.legal}>
            Ao criar a conta, aceita os{" "}
            <a href={`${hubUrl}/termos`} target="_blank" rel="noreferrer">
              Termos de utilização
            </a>{" "}
            e a{" "}
            <a href={`${hubUrl}/privacidade`} target="_blank" rel="noreferrer">
              Política de privacidade
            </a>
            .
          </p>
        </form>
      ) : null}

      <p className={styles.swap}>
        Já tem conta? <Link href="/login">Entrar</Link>
      </p>
    </AuthShell>
  );
}
