import { cn } from "@/lib/utils";

export type Tom = "neutro" | "positivo" | "negativo" | "aviso";

const TOM_VALOR: Record<Tom, string> = {
  neutro: "text-slate-900 dark:text-white",
  positivo: "text-emerald-600 dark:text-emerald-400",
  negativo: "text-rose-600 dark:text-rose-400",
  aviso: "text-amber-600 dark:text-amber-400",
};

export function FichaHero({
  icon,
  eyebrow,
  titulo,
  meta,
  estado,
  estadoAtivo = true,
  estadoTom,
  circular = false,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  titulo: string;
  meta: string[];
  estado: string;
  estadoAtivo?: boolean;
  estadoTom?: Tom;
  circular?: boolean;
}) {
  const tom: Tom = estadoTom ?? (estadoAtivo ? "positivo" : "negativo");
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start gap-3 sm:gap-4">
        <div
          className={cn(
            "flex h-14 w-14 shrink-0 items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-600 sm:h-16 sm:w-16 dark:from-blue-500/15 dark:to-indigo-500/10 dark:text-blue-400",
            circular ? "rounded-full text-[16px] font-extrabold sm:text-[18px]" : "rounded-2xl"
          )}
        >
          {icon}
        </div>
        <div className="order-3 w-full min-w-0 sm:order-none sm:w-auto sm:flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.8px] text-slate-500 dark:text-slate-400">
            {eyebrow}
          </p>
          <h2 className="mt-1 break-words text-[20px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[23px] dark:text-white">
            {titulo}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {meta.filter(Boolean).map((item, index) => (
              <span
                key={`${item}-${index}`}
                className="flex items-center gap-2.5 text-[11.5px] text-slate-500 dark:text-slate-400"
              >
                {index > 0 && (
                  <span className="hidden h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600 sm:block" />
                )}
                {item}
              </span>
            ))}
          </div>
        </div>
        <span
          className={cn(
            "ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[10.5px] font-bold sm:ml-0",
            tom === "positivo" && "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300",
            tom === "negativo" && "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300",
            tom === "aviso" && "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300",
            tom === "neutro" && "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {estado}
        </span>
      </div>
    </div>
  );
}

export function KpiCard({
  label,
  value,
  detail,
  tom = "neutro",
}: {
  label: string;
  value: string;
  detail?: string;
  tom?: Tom;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className={cn("mt-1.5 text-[20px] font-extrabold leading-tight tracking-tight", TOM_VALOR[tom])}>
        {value}
      </p>
      {detail && (
        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{detail}</p>
      )}
    </div>
  );
}

export function KpiGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
}

export function PainelFicha({
  titulo,
  acao,
  children,
}: {
  titulo: string;
  acao?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-[13px] font-semibold text-slate-900 dark:text-white">{titulo}</h3>
        {acao && <div className="text-[11px] font-semibold">{acao}</div>}
      </div>
      {children}
    </section>
  );
}

export function GrelhaDetalhe({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 gap-x-8 gap-y-3.5 sm:grid-cols-2">{children}</div>;
}

export function ItemDetalhe({
  label,
  value,
  mono,
  completo,
}: {
  label: string;
  value: string;
  mono?: boolean;
  completo?: boolean;
}) {
  return (
    <div className={cn("min-w-0", completo && "sm:col-span-2")}>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p
        className={cn(
          "mt-0.5 break-words text-[12.5px] font-semibold text-slate-900 dark:text-white",
          mono && "font-mono tabular-nums"
        )}
      >
        {value}
      </p>
    </div>
  );
}

export function LinhaResumo({
  label,
  value,
  mono,
  tom = "neutro",
}: {
  label: string;
  value: string;
  mono?: boolean;
  tom?: Tom;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 py-2 last:border-b-0 dark:border-slate-800/70">
      <span className="text-[11.5px] text-slate-500 dark:text-slate-400">{label}</span>
      <span
        className={cn(
          "text-right text-[12px] font-semibold",
          TOM_VALOR[tom],
          mono && "font-mono tabular-nums"
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function iniciais(nome: string): string {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function diferencaEmMeses(desde: string | Date): number {
  const inicio = new Date(desde);
  if (isNaN(inicio.getTime())) return 0;
  const agora = new Date();
  return Math.max(
    0,
    (agora.getFullYear() - inicio.getFullYear()) * 12 + (agora.getMonth() - inicio.getMonth())
  );
}

export function diferencaEmDias(desde: string | Date): number {
  const inicio = new Date(desde);
  if (isNaN(inicio.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - inicio.getTime()) / 86400000));
}

/** Antiguidade legível: “2 anos e 3 m.”, “5 meses” ou “3 dias”. */
export function antiguidadeDesde(desde: string | Date): string {
  const meses = diferencaEmMeses(desde);
  if (meses >= 12) {
    const anos = Math.floor(meses / 12);
    return `${anos} ano${anos === 1 ? "" : "s"}${meses % 12 ? ` e ${meses % 12} m.` : ""}`;
  }
  if (meses > 0) return `${meses} ${meses === 1 ? "mês" : "meses"}`;
  const dias = diferencaEmDias(desde);
  return `${dias} ${dias === 1 ? "dia" : "dias"}`;
}
