import { cn } from "@/lib/utils";

/**
 * Selo de certificação AGT — elemento de marca "carimbo".
 * Usa o vermelho de selo (--danger) apenas neste selo e em estados negativos.
 */
export function AgtSeal({
  size = 64,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-label="Certificado AGT"
      className={cn(
        "inline-flex flex-col items-center justify-center rounded-full border-2 border-dashed border-danger text-danger select-none shrink-0",
        className
      )}
      style={{
        width: size,
        height: size,
        transform: "rotate(-8deg)",
      }}
    >
      <span
        className="font-display font-extrabold leading-none"
        style={{ fontSize: size * 0.28, letterSpacing: "0.02em" }}
      >
        AGT
      </span>
      <span
        className="font-semibold uppercase leading-none"
        style={{
          marginTop: size * 0.06,
          fontSize: Math.max(7, size * 0.115),
          letterSpacing: "0.08em",
        }}
      >
        Certificado
      </span>
    </span>
  );
}
