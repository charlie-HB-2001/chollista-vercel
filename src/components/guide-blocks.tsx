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
  const { caption, head, rows } = block.table;
  return (
    // En móvil la tabla se desplaza dentro de su marco: tabIndex permite moverla también con el teclado.
    <div role="region" aria-label={caption} tabIndex={0} className="overflow-x-auto rounded-field border border-line">
      <table className="w-full min-w-md text-left text-label">
        <caption className="border-b border-line px-3.5 py-2.5 text-left text-caption text-muted">{caption}</caption>
        <thead className="bg-subtle text-ink">
          <tr>
            {head.map((h, i) =>
              // La esquina de una comparativa no tiene título.
              h ? (
                <th key={i} scope="col" className="px-3.5 py-2.5 font-semibold">
                  {h}
                </th>
              ) : (
                <td key={i} />
              ),
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row) => (
            <tr key={row[0]} className="align-top">
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="px-3.5 py-2.5 font-medium text-ink">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="px-3.5 py-2.5">
                    {cell}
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
