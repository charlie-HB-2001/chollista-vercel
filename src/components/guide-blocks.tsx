import Link from "next/link";
import { Info } from "lucide-react";
import type { GuideBlock } from "@/data/guides";

/** Convierte [texto](/ruta) en un enlace interno. No admite direcciones externas: van en las fuentes. */
export function GuideText({ children }: { children: string }) {
  return children.split(/(\[[^\]]+\]\(\/[^)\s]*\))/).map((part, i) => {
    const link = part.match(/^\[([^\]]+)\]\((\/[^)\s]*)\)$/);
    return link ? (
      <Link key={i} href={link[2]} className="font-medium text-accent-strong underline">
        {link[1]}
      </Link>
    ) : (
      part
    );
  });
}

export function GuideBlocks({ blocks }: { blocks: GuideBlock[] }) {
  return (
    <div className="mt-3 space-y-3.5 text-body text-ink-soft">
      {blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  );
}

function Block({ block }: { block: GuideBlock }) {
  if ("p" in block)
    return (
      <p>
        <GuideText>{block.p}</GuideText>
      </p>
    );
  if ("list" in block)
    return (
      <ul className="list-disc space-y-1.5 pl-5 marker:text-muted">
        {block.list.map((item) => (
          <li key={item}>
            <GuideText>{item}</GuideText>
          </li>
        ))}
      </ul>
    );
  if ("steps" in block)
    return (
      <ol className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-accent-strong">
        {block.steps.map((item) => (
          <li key={item} className="pl-1">
            <GuideText>{item}</GuideText>
          </li>
        ))}
      </ol>
    );
  if ("note" in block)
    return (
      <p className="flex gap-2.5 rounded-field bg-accent-softer p-4">
        <Info size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-accent-strong" aria-hidden />
        <span>
          <GuideText>{block.note}</GuideText>
        </span>
      </p>
    );
  return <GuideTable {...block.table} />;
}

/** Con tres columnas o más y frases en las celdas, la tabla no cabe en un móvil sin deslizarla. */
const needsStacking = (head: string[], rows: string[][]) => head.length > 2 && rows.some((row) => row.slice(1).some((cell) => cell.length > 20));

/** Una cantidad y su unidad, o el nombre de un conector, no se separan al cambiar de línea. */
function CellText({ children }: { children: string }) {
  return children.split(/(\d[\d.,]* (?:mAh|kWh|Wh|W|dB|V|A|mm|€)(?!\p{L})|USB-[AC](?: \d)?)/u).map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/**
 * En móvil, cada fila de una tabla con mucho texto se lee como un bloque, con el nombre de la columna
 * delante de cada dato. Los `role` hacen falta porque el navegador deja de tratarla como tabla al cambiar su `display`.
 */
function GuideTable({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  const stack = needsStacking(head, rows);
  const cellPadding = stack ? "px-3.5 py-2.5 max-sm:block max-sm:p-0" : "px-3 py-2.5 sm:px-3.5";
  return (
    // Si aun así no cabe (con la letra muy grande), se desplaza dentro de su marco: tabIndex permite moverla con el teclado.
    <div role="region" aria-label={caption} tabIndex={0} className="overflow-x-auto rounded-field border border-line">
      <table role="table" className={`w-full text-left text-label [overflow-wrap:break-word] ${stack ? "max-sm:block" : ""}`}>
        <caption className={`border-b border-line px-3.5 py-2.5 text-left text-caption text-muted ${stack ? "max-sm:block" : ""}`}>{caption}</caption>
        <thead role="rowgroup" className={`bg-subtle text-ink ${stack ? "max-sm:sr-only" : ""}`}>
          <tr role="row">
            {head.map((h, i) =>
              // La esquina de una comparativa no tiene título.
              h ? (
                <th key={i} role="columnheader" scope="col" className={`py-2.5 font-semibold ${stack ? "px-3.5" : "px-3 sm:px-3.5"}`}>
                  <CellText>{h}</CellText>
                </th>
              ) : (
                <td key={i} role="cell" />
              ),
            )}
          </tr>
        </thead>
        <tbody role="rowgroup" className={`divide-y divide-line ${stack ? "max-sm:block" : ""}`}>
          {rows.map((row) => (
            <tr key={row[0]} role="row" className={`align-top ${stack ? "max-sm:block max-sm:space-y-1.5 max-sm:px-3.5 max-sm:py-3" : ""}`}>
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} role="rowheader" scope="row" className={`${cellPadding} text-ink ${stack ? "font-medium max-sm:font-semibold" : "font-medium"}`}>
                    <CellText>{cell}</CellText>
                  </th>
                ) : (
                  <td key={i} role="cell" className={cellPadding}>
                    {stack && (
                      <span aria-hidden className="font-medium text-ink sm:hidden">
                        {head[i]}
                        {/[?!]$/.test(head[i]) ? " " : ": "}
                      </span>
                    )}
                    <CellText>{cell}</CellText>
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
