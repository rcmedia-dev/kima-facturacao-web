"use client";

import Link from "next/link";
import {
  BarChart3,
  FileText,
  Moon,
  ShieldCheck,
  Sun,
  Users,
} from "lucide-react";

import styles from "./auth-shell.module.css";

const THEME_STORAGE_KEY = "kima-theme";

function toggleTheme() {
  const next = !document.documentElement.classList.contains("dark");
  document.documentElement.classList.toggle("dark", next);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
  } catch {
    // localStorage indisponível
  }
}

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.shell}>
      <aside className={styles.brand}>
        <div className={`${styles.orb} ${styles.orbA}`} />
        <div className={`${styles.orb} ${styles.orbB}`} />
        <div className={`${styles.orb} ${styles.orbC}`} />

        <Link className={styles.logo} href="/login">
          <span className={styles.logoMark}>K</span>
          <span className={styles.logoText}>
            <b>
              Kima <em>Factura</em>
            </b>
            <small>Facturação certificada · AGT</small>
          </span>
        </Link>

        <div className={styles.brandMain}>
          <span className={styles.eyebrow}>
            <span className={styles.eyebrowDot} />
            Plataforma de facturação
          </span>
          <h1>
            Facturação simples.
            <br />
            <span>Gestão completa.</span>
          </h1>
          <p>
            Emita documentos fiscais conformes, acompanhe as suas vendas e tenha
            toda a empresa a funcionar num só lugar.
          </p>

          <ul className={styles.features}>
            <li>
              <span className={styles.fi}>
                <FileText className={styles.icon} />
              </span>
              <div>
                <strong>Documentos conformes com a AGT</strong>
                <small>Faturas, faturas-recibo e notas com validade fiscal.</small>
              </div>
            </li>
            <li>
              <span className={styles.fi}>
                <Users className={styles.icon} />
              </span>
              <div>
                <strong>Toda a equipa a trabalhar junta</strong>
                <small>Convide colaboradores e defina acessos por função.</small>
              </div>
            </li>
            <li>
              <span className={styles.fi}>
                <BarChart3 className={styles.icon} />
              </span>
              <div>
                <strong>Visão clara do negócio</strong>
                <small>Facturação, pendentes e IVA em tempo real.</small>
              </div>
            </li>
          </ul>

          <div className={styles.invoiceWrap}>
            <div className={styles.invoice}>
              <div className={styles.invChip}>
                <ShieldCheck className={styles.icon} /> Certificado AGT
              </div>
              <div className={styles.invHead}>
                <div className={styles.invBrand}>
                  <span className={styles.invLogo}>K</span>
                  <div>
                    <b>KIMA SOLUÇÕES, LDA</b>
                    <span>NIF 5417082910</span>
                  </div>
                </div>
                <span className={styles.invBadge}>PAGA</span>
              </div>
              <div className={styles.invMeta}>
                <div>
                  DOCUMENTO<b>FT 2026/000001</b>
                </div>
                <div>
                  EMISSÃO<b>09/09/2026</b>
                </div>
                <div>
                  TOTAL<b>1.197.000,00 Kz</b>
                </div>
              </div>
              <div className={styles.invRow}>
                <span>Consultoria em Gestão Financeira</span>
                <b>450.000,00 Kz</b>
              </div>
              <div className={styles.invRow}>
                <span>Licenciamento Anual — Kima Factura</span>
                <b>180.000,00 Kz</b>
              </div>
              <div className={styles.invRow}>
                <span>Formação de Utilizadores</span>
                <b>150.000,00 Kz</b>
              </div>
              <div className={styles.invTotal}>
                <span>Total a pagar</span>
                <b>1.197.000,00 Kz</b>
              </div>
              <div className={styles.invBar} />
            </div>
          </div>
        </div>

        <div className={styles.brandFoot}>
          <span className={styles.cert}>
            <ShieldCheck className={styles.icon} /> Certificado AGT
          </span>
          <span>© 2026 KIMA SaaS · RC Media</span>
        </div>
      </aside>

      <main className={styles.panel}>
        <div className={styles.panelTop}>
          <Link className={styles.mobileLogo} href="/login">
            <span className={styles.logoMark}>K</span>
            <span>
              <b>Kima Factura</b>
              <small>Facturação certificada · AGT</small>
            </span>
          </Link>
          <button
            className={styles.themeToggle}
            type="button"
            onClick={toggleTheme}
            aria-label="Alternar modo claro e escuro"
          >
            <Sun className={`${styles.icon} ${styles.sun}`} />
            <Moon className={`${styles.icon} ${styles.moon}`} />
          </button>
        </div>

        <div className={styles.formWrap}>
          <div className={styles.card}>{children}</div>
        </div>

        <footer className={styles.panelFoot}>
          <ShieldCheck className={styles.icon} />
          Ligação segura · Dados encriptados · Kima Faturas
        </footer>
      </main>
    </div>
  );
}
