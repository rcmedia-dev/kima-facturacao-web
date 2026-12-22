"use client";

import { useMemo } from "react";
import { useAppStore } from "@/lib/store";
import { formatMoedaAOA } from "@/lib/formatters";
import { ChartColumn } from "lucide-react";

const MESES_ABREV = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export function DashboardGraficoFaturacao() {
  const documentos = useAppStore((s) => s.documentos);

  const dados = useMemo(() => {
    const agora = new Date();
    const meses: { label: string; total: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
      const inicio = new Date(d.getFullYear(), d.getMonth(), 1);
      const fim = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);

      const totalMes = documentos
        .filter((doc) => {
          if (doc.status === "Cancelado") return false;
          if (doc.tipo !== "Fatura" && doc.tipo !== "FaturaRecibo") return false;
          const data = new Date(doc.dataEmissao);
          return data >= inicio && data <= fim;
        })
        .reduce((sum, doc) => sum + (doc.total || 0), 0);

      meses.push({
        label: MESES_ABREV[d.getMonth()],
        total: totalMes,
      });
    }

    return meses;
  }, [documentos]);

  const maximo = Math.max(...dados.map((d) => d.total), 1);

  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="panel-title">Evolução da faturação</h3>
          <p className="text-[11.5px] text-muted-foreground mt-0.5">Últimos 6 meses</p>
        </div>
        <span className="w-7 h-7 rounded-md bg-muted text-muted-foreground flex items-center justify-center">
          <ChartColumn size={14} />
        </span>
      </div>

      <div className="flex items-end gap-2.5 h-32">
        {dados.map((mes, i) => {
          const altura = maximo > 0 ? (mes.total / maximo) * 100 : 0;
          const isAtual = i === dados.length - 1;

          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
              {mes.total > 0 && (
                <span className="num text-[9.5px] text-muted-foreground whitespace-nowrap">
                  {formatMoedaAOA(mes.total)}
                </span>
              )}
              <div className="w-full flex items-end justify-center h-16">
                <div
                  className={`w-full max-w-[34px] rounded-t-[3px] transition-colors duration-300 ${
                    isAtual ? "bg-primary" : "bg-primary/30 hover:bg-primary/50"
                  }`}
                  style={{ height: `${Math.max(altura, mes.total > 0 ? 6 : 2)}%` }}
                />
              </div>
              <span
                className={`text-[10px] font-semibold ${
                  isAtual ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                {mes.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
