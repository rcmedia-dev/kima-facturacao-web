"use client";

import { Fragment, useState, type ComponentType } from "react";
import {
  CircleAlert,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Info,
} from "lucide-react";

import {
  passwordStrengthLabel,
  passwordStrengthScore,
} from "@/lib/password-strength";
import styles from "./auth-shell.module.css";

type IconComponent = ComponentType<{ className?: string }>;

export function AuthViewHead({
  icon: Icon,
  kicker,
  title,
  description,
}: {
  icon: IconComponent;
  kicker: string;
  title: string;
  description: React.ReactNode;
}) {
  return (
    <header className={styles.viewHead}>
      <span className={styles.kicker}>
        <Icon className={styles.icon} /> {kicker}
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
    </header>
  );
}

export function AuthAlert({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  const toneClass =
    tone === "success"
      ? styles.alertSuccess
      : tone === "info"
        ? styles.alertInfo
        : styles.alertError;
  const Icon = tone === "success" ? Check : tone === "info" ? Info : CircleAlert;

  return (
    <div className={`${styles.alert} ${toneClass}`} role="alert">
      <Icon className={styles.icon} />
      <span>{children}</span>
    </div>
  );
}

export function AuthButton({
  loading = false,
  variant = "primary",
  icon: Icon = ArrowRight,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  variant?: "primary" | "ghost";
  icon?: IconComponent;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`${styles.btn} ${
        variant === "ghost" ? styles.btnGhost : styles.btnPrimary
      }`}
    >
      {loading ? <span className={`${styles.spinner} ${styles.spinnerLight}`} /> : null}
      <span>{children}</span>
      {!loading && Icon ? <Icon className={styles.icon} /> : null}
    </button>
  );
}

export function AuthField({
  label,
  rightLabel,
  autoTag,
  icon: Icon,
  hint,
  hintTone,
  invalid = false,
  valid = false,
  readOnly = false,
  id,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  rightLabel?: React.ReactNode;
  autoTag?: boolean;
  icon: IconComponent;
  hint?: React.ReactNode;
  hintTone?: "success" | "error";
  invalid?: boolean;
  valid?: boolean;
}) {
  const hintClass =
    hintTone === "success"
      ? styles.hintSuccess
      : hintTone === "error"
        ? styles.hintError
        : "";

  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
        {autoTag ? <span className={styles.autoTag}>Automático</span> : rightLabel}
      </div>
      <div
        className={`${styles.control} ${invalid ? styles.isInvalid : ""} ${
          valid ? styles.isValid : ""
        } ${readOnly ? styles.controlReadonly : ""}`}
      >
        <Icon className={styles.icon} />
        <input {...props} id={id} readOnly={readOnly} />
      </div>
      {hint ? (
        <p className={`${styles.hint} ${hintClass}`}>
          <Info className={styles.icon} />
          <span>{hint}</span>
        </p>
      ) : null}
    </div>
  );
}

export function AuthPasswordField({
  label,
  id,
  value,
  onChange,
  autoComplete = "current-password",
  placeholder,
  invalid = false,
  readOnly = false,
  hint,
  hintTone,
  rightLabel,
  showStrength = false,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  placeholder?: string;
  invalid?: boolean;
  readOnly?: boolean;
  hint?: React.ReactNode;
  hintTone?: "success" | "error";
  rightLabel?: React.ReactNode;
  showStrength?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const hintClass =
    hintTone === "success"
      ? styles.hintSuccess
      : hintTone === "error"
        ? styles.hintError
        : "";

  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
        {rightLabel}
      </div>
      <div
        className={`${styles.control} ${invalid ? styles.isInvalid : ""} ${
          readOnly ? styles.controlReadonly : ""
        }`}
      >
        <svg
          className={styles.icon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="10" width="16" height="10" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          readOnly={readOnly}
        />
        <button
          className={styles.eye}
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
        >
          {visible ? (
            <EyeOff className={styles.icon} />
          ) : (
            <Eye className={styles.icon} />
          )}
        </button>
      </div>
      {showStrength ? <AuthStrength password={value} /> : null}
      {hint ? (
        <p className={`${styles.hint} ${hintClass}`}>
          <Info className={styles.icon} />
          <span>{hint}</span>
        </p>
      ) : null}
    </div>
  );
}

export function AuthStrength({ password }: { password: string }) {
  const score = passwordStrengthScore(password);
  return (
    <div className={styles.strength} data-level={score}>
      <div className={styles.meter}>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className={styles.strengthLabel}>
        <span>Segurança da palavra-passe</span>
        <b>{passwordStrengthLabel(score)}</b>
      </div>
    </div>
  );
}

export function AuthSuccess({
  title,
  description,
  action,
}: {
  title: string;
  description: React.ReactNode;
  action: React.ReactNode;
}) {
  return (
    <div className={styles.success}>
      <div className={styles.successIcon}>
        <Check className={styles.icon} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function AuthBanner({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.banner}>
      <Info className={styles.icon} />
      <div>{children}</div>
    </div>
  );
}

export function AuthSteps({ current }: { current: "nif" | "empresa" | "conta" }) {
  const order = ["nif", "empresa", "conta"] as const;
  const currentIndex = order.indexOf(current);

  return (
    <ol className={styles.signupSteps}>
      {order.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;
        return (
          <Fragment key={step}>
            <li className={done ? styles.isDone : active ? styles.isActive : ""}>
              <span className={styles.stepDot}>{done ? "✓" : index + 1}</span>
              {step === "nif" ? "NIF" : step === "empresa" ? "Empresa" : "Conta"}
            </li>
            {index < order.length - 1 ? (
              <li className={styles.stepLine} aria-hidden="true" />
            ) : null}
          </Fragment>
        );
      })}
    </ol>
  );
}
