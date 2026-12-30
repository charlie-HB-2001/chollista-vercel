"use client";

import { useId, useState } from "react";
import { ArrowUpRight, Check, CircleAlert, CircleCheck, Link2, PackageCheck, RotateCcw, Search, Store, Tag, TriangleAlert, Truck, type LucideIcon } from "lucide-react";
import { buttonClass } from "@/components/button";
import { amazonLinkRel, amazonProductUrl, associateTag } from "@/lib/amazon";
import { assess, brandAnswer, formatRatio, LEVELS, priceRatio, readProductLink, searchWords, type Answers, type Assessment, type Verdict } from "@/lib/dropshipping";
import { Choice, inputClass, labelClass, NumberField } from "./fields";

const EXAMPLE = {
  link: "https://www.amazon.es/Generico-Cepillo-Limpieza-Electrico-Multifuncional/dp/B000000000",
  answers: { seller: "otra", shipper: "vendedor", delivery: "lento", address: "fuera", reviews: "pocas" } satisfies Answers,
  here: "29,99",
  there: "7,50",
};

const problems = {
  "not-amazon": "Ese enlace no es de Amazon. Si te ha llegado por un mensaje y dice que lo es, no lo abras.",
  "not-product": "Es de Amazon, pero no de un producto. Abre el producto y copia su enlace.",
};

type Tone = "good" | "warn" | "bad";
// Todo en gris: la diferencia la dicen el icono, el título y la puntuación.
const tones: Record<Tone, { box: string; text: string }> = {
  good: { box: "bg-accent-soft", text: "text-accent-strong" },
  warn: { box: "bg-warning-soft", text: "text-warning" },
  bad: { box: "bg-danger-soft", text: "text-danger" },
};

const verdicts: Record<Verdict, { tone: Tone; Icon: LucideIcon; title: string; text: string }> = {
  amazon: { tone: "good", Icon: PackageCheck, title: "No parece dropshipping", text: "Lo vende Amazon: es quien te atiende si algo sale mal." },
  stock: { tone: "good", Icon: PackageCheck, title: "No parece dropshipping", text: "Ya está en un almacén de Amazon, así que nadie lo pide a otro proveedor después de que pagues. Aun así, puede ser una reventa: compara el precio." },
  brand: { tone: "good", Icon: Store, title: "No parece dropshipping", text: "Lo vende la propia marca. Comprueba que el nombre del vendedor es exactamente el suyo." },
  few: { tone: "good", Icon: CircleCheck, title: "Pocas señales de dropshipping", text: "Encaja con una tienda normal que envía sus propios productos." },
  some: { tone: "warn", Icon: CircleAlert, title: "Algunas señales de dropshipping", text: "Hay cosas que no cuadran. Antes de pagar, compara el precio y mira cuánto cuesta devolverlo." },
  many: { tone: "bad", Icon: TriangleAlert, title: "Muchas señales de dropshipping", text: "Es lo que se suele ver cuando alguien vende algo que no tiene. Busca el mismo producto en otro sitio antes de pagar." },
};

export function DropshippingTool() {
  const [link, setLink] = useState("");
  const [name, setName] = useState("");
  const [answers, setAnswers] = useState<Answers>({});
  const [here, setHere] = useState("");
  const [there, setThere] = useState("");
  const [isExample, setIsExample] = useState(false);
  const linkId = useId();
  const nameId = useId();

  const read = readProductLink(link);
  const problem = !read.ok && read.problem !== "empty" ? problems[read.problem] : null;
  const answer = (value: Answers) => setAnswers((all) => ({ ...all, ...value }));
  const changeName = (value: string) => {
    setName(value);
    answer({ brand: brandAnswer(value) });
  };
  /** Otro enlace es otro producto: lo contestado ya no vale. */
  const changeLink = (value: string) => {
    const next = readProductLink(value);
    const title = next.ok ? next.name : "";
    setLink(value);
    setIsExample(false);
    setName(title);
    setAnswers({ brand: brandAnswer(title) });
    setHere("");
    setThere("");
  };
  const showExample = () => {
    changeLink(EXAMPLE.link);
    answer(EXAMPLE.answers);
    setHere(EXAMPLE.here);
    setThere(EXAMPLE.there);
    setIsExample(true);
  };

  const ratio = priceRatio(here, there);
  const result = assess(answers, name, ratio);
  const words = searchWords(name);
  const page = read.ok && !isExample ? amazonProductUrl(read.asin) : null;
  const byAmazon = answers.seller === "amazon";

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor={linkId} className="mb-1.5 block text-body font-semibold">
          Pega el enlace del producto de Amazon
        </label>
        <div className="relative">
          <Link2 size={20} strokeWidth={1.75} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input
            id={linkId}
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="https://www.amazon.es/…"
            value={link}
            onChange={(e) => changeLink(e.target.value)}
            onFocus={(e) => e.target.select()}
            aria-invalid={problem ? true : undefined}
            aria-describedby={`${linkId}-note`}
            className={`h-14 w-full rounded-field border-2 bg-panel pl-11 pr-3 text-base text-ink placeholder:text-muted ${problem ? "border-danger" : "border-accent"}`}
          />
        </div>
        <p id={`${linkId}-note`} role={problem ? "alert" : undefined} className={`mt-1.5 text-caption ${problem ? "text-danger" : "text-muted"}`}>
          {problem ?? "En la aplicación de Amazon: Compartir y Copiar enlace. Valen también los cortos, como amzn.eu."}
        </p>
        {!read.ok && (
          <button type="button" onClick={showExample} className={buttonClass({ variant: "soft", className: "mt-3" })}>
            Ver un ejemplo
          </button>
        )}
      </div>

      {read.ok && (
        <>
          {isExample && <p className="rounded-field bg-warning-soft px-3.5 py-2.5 text-label text-warning">Es un ejemplo inventado, no un producto real. Pega tu enlace para empezar con el tuyo.</p>}

          <div>
            <label htmlFor={nameId} className={labelClass}>
              Producto
            </label>
            <input id={nameId} type="text" autoComplete="off" value={name} onChange={(e) => changeName(e.target.value)} placeholder="Escribe o pega el nombre" aria-describedby={`${nameId}-note`} className={`${inputClass} border-line-field`} />
            <p id={`${nameId}-note`} className="mt-1 text-caption text-muted">
              {name ? "Lo hemos sacado del enlace. Puedes pegar el nombre completo de la ficha." : "Este enlace no lleva el nombre. Con él podemos mirar el título y ayudarte a comparar."}
            </p>
            {page && (
              <p className="mt-2.5 text-caption text-muted">
                <a href={page} target="_blank" rel={amazonLinkRel()} className="inline-flex min-h-6 items-center gap-1 text-label font-semibold text-accent-strong underline" aria-label="Abrir la ficha en Amazon (se abre en una pestaña nueva)">
                  Abrir la ficha en Amazon
                  <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden />
                </a>
                {associateTag() && <span className="ml-2">Publicidad: enlace de afiliado.</span>}
              </p>
            )}
          </div>

          <Step number={1} title="Mira quién está detrás">
            <Choice
              legend="¿Quién lo vende?"
              hint="Junto al botón de comprar: «Vendido por» o «Vendedor»."
              value={answers.seller}
              onValue={(seller) => answer({ seller })}
              options={[
                { value: "amazon", label: "Amazon", icon: <Icon of={PackageCheck} /> },
                { value: "marca", label: "La propia marca", icon: <Icon of={Tag} /> },
                { value: "otra", label: "Otra tienda", icon: <Icon of={Store} /> },
              ]}
            />
            {!byAmazon && (
              <Choice
                legend="¿Quién lo envía?"
                hint="En el mismo sitio: «Enviado por» o «Remitente»."
                value={answers.shipper}
                onValue={(shipper) => answer({ shipper })}
                options={[
                  { value: "amazon", label: "Amazon", icon: <Icon of={PackageCheck} /> },
                  { value: "vendedor", label: "El vendedor", icon: <Icon of={Truck} /> },
                ]}
              />
            )}
            {!byAmazon && answers.shipper !== "amazon" && (
              <>
                <Choice
                  legend="¿Cuánto tarda en llegar?"
                  hint="Cuenta los días desde hoy hasta la última fecha que te dan."
                  value={answers.delivery}
                  onValue={(delivery) => answer({ delivery })}
                  options={[
                    { value: "rapido", label: "Menos de 5 días" },
                    { value: "medio", label: "De 5 a 10 días" },
                    { value: "lento", label: "Más de 10 días" },
                  ]}
                />
                <Choice
                  legend="¿Dónde está el vendedor?"
                  hint="Pulsa su nombre en la ficha y baja hasta su dirección."
                  value={answers.address}
                  onValue={(address) => answer({ address })}
                  options={[
                    { value: "europa", label: "España o la UE" },
                    { value: "fuera", label: "Fuera de la UE" },
                    { value: "no-consta", label: "No aparece" },
                  ]}
                />
              </>
            )}
          </Step>

          {!byAmazon && (
            <Step number={2} title="Compara el precio">
              {words && (
                <div className="flex flex-wrap gap-2">
                  <SearchLink href={`https://es.aliexpress.com/w/wholesale-${words.replaceAll(" ", "-")}.html`} label="Buscar en AliExpress" />
                  <SearchLink href={`https://www.google.com/search?q=${encodeURIComponent(words)}`} label="Buscar en Google" />
                </div>
              )}
              <p className="text-caption text-muted">Fíjate en que sea el mismo: misma foto, medidas y piezas. Suma el envío en los dos.</p>
              <div className="grid grid-cols-2 gap-3">
                <NumberField label="En Amazon" unit="€" value={here} onValue={setHere} />
                <NumberField label="En la otra tienda" unit="€" value={there} onValue={setThere} />
              </div>
              {ratio !== null && <PriceBars here={here} there={there} ratio={ratio} />}
            </Step>
          )}

          {!byAmazon && (
            <Step number={3} title="Afina el resultado">
              <Choice
                legend="¿Conoces la marca?"
                value={answers.brand}
                onValue={(brand) => answer({ brand })}
                options={[
                  { value: "conocida", label: "Sí" },
                  { value: "desconocida", label: "No, o no tiene" },
                ]}
              />
              <Choice
                legend="¿Cómo son las opiniones?"
                hint="Sospechosas: muchas del mismo día, vagas, o casi todas de 5 y de 1 estrella."
                value={answers.reviews}
                onValue={(reviews) => answer({ reviews })}
                options={[
                  { value: "normales", label: "Normales" },
                  { value: "pocas", label: "Menos de 10" },
                  { value: "raras", label: "Sospechosas" },
                ]}
              />
              <Choice
                legend="¿Desde cuándo está a la venta?"
                hint="En los detalles del producto, si aparece la fecha."
                value={answers.since}
                onValue={(since) => answer({ since })}
                options={[
                  { value: "antiguo", label: "Más de 6 meses" },
                  { value: "reciente", label: "Menos de 6 meses" },
                ]}
              />
            </Step>
          )}

          <ResultCard result={result} />

          <button type="button" onClick={() => changeLink("")} className={buttonClass({ variant: "ghost" })}>
            <RotateCcw size={16} strokeWidth={1.75} aria-hidden />
            Comprobar otro producto
          </button>
        </>
      )}
    </div>
  );
}

const Icon = ({ of: Shape }: { of: LucideIcon }) => <Shape size={17} strokeWidth={1.75} aria-hidden />;

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4 border-t border-line pt-5">
      <p className="flex items-center gap-2.5 text-body font-semibold">
        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-label text-white">{number}</span>
        {title}
      </p>
      {children}
    </div>
  );
}

function SearchLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="nofollow noopener noreferrer" aria-label={`${label} (se abre en una pestaña nueva)`} className={buttonClass({ variant: "outline" })}>
      <Search size={16} strokeWidth={1.75} aria-hidden />
      {label}
    </a>
  );
}

function PriceBars({ here, there, ratio }: { here: string; there: string; ratio: number }) {
  const top = Math.max(1, ratio);
  const rows = [
    { label: "Amazon", price: here, width: (ratio / top) * 100, color: ratio >= 2 ? "bg-danger" : ratio >= 1.5 ? "bg-warning" : "bg-accent" },
    { label: "Otra tienda", price: there, width: (1 / top) * 100, color: "bg-line-field" },
  ];
  return (
    <div className="space-y-2 rounded-field bg-subtle p-3.5">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-2.5 text-label">
          <span className="text-ink-soft">{r.label}</span>
          <span className="h-3 overflow-hidden rounded-full bg-panel">
            <span className={`block h-full rounded-full ${r.color}`} style={{ width: `${Math.max(3, r.width)}%` }} />
          </span>
          <span className="tabular font-semibold">{r.price} €</span>
        </div>
      ))}
      <p className="text-label font-medium">{ratio >= 1.05 ? `En Amazon cuesta ${formatRatio(ratio)} veces lo que en la otra tienda.` : ratio > 0.95 ? "Cuesta casi lo mismo." : "En Amazon sale más barato."}</p>
    </div>
  );
}

const RADIUS = 80;
const ARC = Math.PI * RADIUS;
const bands = [
  { from: 0, to: LEVELS.some, color: "var(--color-line-strong)" },
  { from: LEVELS.some, to: LEVELS.many, color: "var(--color-line-field)" },
  { from: LEVELS.many, to: 100, color: "var(--color-ink)" },
];

/** Medidor de 0 a 100. El dato está también en texto, así que para los lectores de pantalla es un adorno. */
function Gauge({ score }: { score: number }) {
  return (
    <svg viewBox="0 0 200 118" className="mx-auto block w-full max-w-60" aria-hidden>
      {bands.map((b) => (
        <path key={b.from} d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke={b.color} strokeWidth={16} strokeDasharray={`${((b.to - b.from) / 100) * ARC - 2} ${ARC * 2}`} strokeDashoffset={(-b.from / 100) * ARC} />
      ))}
      <g style={{ transform: `rotate(${score * 1.8 - 90}deg)`, transformOrigin: "100px 100px" }} className="transition-transform duration-500 motion-reduce:transition-none">
        <path d="M 95.5 100 L 100 38 L 104.5 100 Z" fill="var(--color-ink)" />
      </g>
      <circle cx={100} cy={100} r={8} fill="var(--color-ink)" />
    </svg>
  );
}

function ResultCard({ result }: { result: Assessment }) {
  const { verdict, score, signals, done, total, ratio } = result;
  if (!verdict)
    return (
      <output className="block rounded-card bg-accent-soft p-4 text-body md:p-5">
        <span className="font-semibold">Aún no hay resultado.</span> Contesta las preguntas del paso 1 y lo verás aquí.
      </output>
    );
  const { tone, Icon: Shape, title, text } = verdicts[verdict];
  // Que no sea dropshipping no quita que salga caro.
  const pricey = (verdict === "stock" || verdict === "brand") && ratio !== null && ratio >= 2;
  const style = tones[pricey ? "warn" : tone];
  return (
    <div className="overflow-hidden rounded-card border border-line">
      <output className={`block p-4 md:p-6 ${style.box}`}>
        <span className="grid items-center gap-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
          <span className="block text-center">
            <Gauge score={score} />
            <span className="tabular mt-1 block text-title font-semibold leading-none">
              {score}
              <span className="text-label font-normal text-ink-soft"> de 100</span>
            </span>
          </span>
          <span className="block">
            <span className={`flex items-start gap-2 text-heading font-semibold ${style.text}`}>
              <Shape size={24} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden />
              {pricey ? "No parece dropshipping, pero sale caro" : title}
            </span>
            <span className="mt-2 block text-body text-ink">{text}</span>
            {verdict !== "amazon" && (
              <span className="mt-2 block text-label text-ink-soft">
                {done} de {total} comprobaciones hechas.{done < total && " Cuantas más hagas, más fiable es."}
              </span>
            )}
          </span>
        </span>
      </output>
      {signals.length > 0 && (
        <div className="p-4 md:p-6">
          <p className="text-label font-semibold">Por qué sale este resultado</p>
          <ul className="mt-2 divide-y divide-line">
            {signals.map((s) => (
              <li key={s.id} className="flex items-start gap-2.5 py-2.5 text-label">
                {s.points > 0 ? <CircleAlert size={18} strokeWidth={1.75} className="mt-px shrink-0 text-warning" aria-hidden /> : <Check size={18} strokeWidth={1.75} className="mt-px shrink-0 text-accent-strong" aria-hidden />}
                <span className="flex-1">{s.text}</span>
                <span className={`tabular shrink-0 font-semibold ${s.points > 0 ? "text-warning" : "text-muted"}`}>
                  {s.points > 0 ? `+${s.points}` : "0"}
                  <span className="sr-only"> puntos</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="border-t border-line p-4 text-caption text-muted md:px-6">Son indicios sacados de lo que has contestado, no una prueba contra ningún vendedor.</p>
    </div>
  );
}
