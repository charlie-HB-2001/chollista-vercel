/** Cantidades con su unidad («190 g», «2,4 GHz») y nombres de conector («USB-C 1»). */
const TOGETHER = /(\d[\d.,]* (?:mAh|kWh|Wh|W|V|A|mm|cm|m|kg|g|ml|l|dB|GHz|GB|°C|%|€)(?!\p{L})|USB-[AC](?: \d)?)/u;

/** Un texto en el que una cantidad y su unidad no se separan al cambiar de línea. */
export function Units({ children }: { children: string }) {
  return children.split(TOGETHER).map((part, i) =>
    i % 2 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
