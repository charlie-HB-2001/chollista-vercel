"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { ClipboardPaste, Copy } from "lucide-react";
import { prepareLinks, publishLinks, type LinkState, type PreparedLink, type PublishedLink, type PublishedState } from "@/app/admin/_acciones/enlaces";
import type { Tone } from "@/lib/admin/labels";
import { buttonClass } from "../button";
import { ActionForm, CheckField, FormMessage, keepOnFailure, SelectField, SubmitButton, TextField, type Option } from "./form";
import { Badge, Section } from "./ui";

/** Lo pegado se conserva aquí: en el móvil la pestaña puede recargarse al volver de la aplicación de Amazon. */
const DRAFT = "chollista.preparar";

const states: Record<LinkState, { label: string; tone: Tone }> = {
  new: { label: "Nuevo", tone: "positive" },
  listed: { label: "En el catálogo, no en Favoritos", tone: "neutral" },
  published: { label: "Ya está en Favoritos", tone: "neutral" },
  blocked: { label: "Retirado o sin comprobar", tone: "warning" },
};

const CANNOT_COPY = "El navegador no deja copiar. Selecciona el enlace y cópialo a mano.";

export function LinkPreparer({ categories, initial = "", prepareNow = false }: { categories: Option[]; /** Texto que llega de «Compartir» o de otra pantalla. */ initial?: string; /** Prepararlo al llegar, sin pulsar el botón. */ prepareNow?: boolean }) {
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  const [notice, setNotice] = useState("");
  const [state, dispatch, pending] = useActionState(keepOnFailure(prepareLinks), null);
  // Cada lista preparada empieza de cero: sin esto heredaría los nombres de la anterior.
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!box.current) return;
    if (!box.current.value) box.current.value = sessionStorage.getItem(DRAFT) ?? "";
    if (!initial) return;
    if (!box.current.value.includes(initial)) {
      const before = box.current.value.trimEnd();
      box.current.value = `${before ? `${before}\n` : ""}${initial}\n`;
      sessionStorage.setItem(DRAFT, box.current.value);
    }
    // Sin esto, al recargar volvería a añadirse aunque se hubiera vaciado el cuadro.
    window.history.replaceState(null, "", window.location.pathname);
    if (!prepareNow) return;
    const data = new FormData();
    data.set("text", box.current.value);
    startTransition(() => dispatch(data));
  }, [initial, prepareNow, dispatch]);

  const save = () => sessionStorage.setItem(DRAFT, box.current!.value);
  /** Añade una línea al final, sin borrar lo que hubiera. */
  const append = (text: string) => {
    const before = box.current!.value.trimEnd();
    box.current!.value = `${before ? `${before}\n` : ""}${text.trim()}\n`;
    save();
  };
  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) append(text);
      setNotice(text.trim() ? "Pegado al final." : "No hay ningún texto copiado.");
    } catch {
      setNotice("El navegador no deja leer lo copiado. Pégalo a mano en el cuadro.");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <Section title="Tus enlaces" description="Largos o cortos, con texto o sin él, hasta 50 cada vez.">
        <form
          noValidate
          action={dispatch}
          onSubmit={(e) => {
            // Sin esto React vacía el cuadro al terminar la acción.
            e.preventDefault();
            if (pending) return;
            const data = new FormData(e.currentTarget);
            setNotice("");
            setRound(round + 1);
            startTransition(() => dispatch(data));
          }}
          className="flex flex-col gap-3"
        >
          <label htmlFor={id} className="text-label font-medium">
            Enlaces de Amazon
          </label>
          <textarea
            ref={box}
            id={id}
            name="text"
            rows={8}
            aria-describedby={`${id}-ayuda`}
            onChange={save}
            onDrop={(e) => {
              const link = e.dataTransfer.getData("text/uri-list");
              if (!link) return; // un texto se suelta donde esté el cursor, como siempre
              e.preventDefault();
              append(link);
            }}
            className="block w-full rounded-control border border-line-field bg-panel px-3 py-2 text-base text-ink md:text-label"
          />
          <p id={`${id}-ayuda`} className="text-caption text-muted">
            En el ordenador, arrastra aquí cada producto desde la página de Amazon. En el móvil, copia el enlace desde «Compartir» y pulsa «Pegar». No se borra al cambiar de aplicación.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={pending} className={buttonClass()}>
              {pending ? "Preparando…" : "Preparar enlaces"}
            </button>
            <button type="button" onClick={paste} className={buttonClass({ variant: "outline" })}>
              <ClipboardPaste size={16} strokeWidth={1.75} aria-hidden />
              Pegar
            </button>
            <button
              type="button"
              onClick={() => {
                box.current!.value = "";
                sessionStorage.removeItem(DRAFT);
                setNotice("");
                box.current!.focus();
              }}
              className={buttonClass({ variant: "ghost" })}
            >
              Vaciar
            </button>
            <span role="status" className="text-label text-muted">
              {notice}
            </span>
          </div>
          <FormMessage state={state} />
        </form>
      </Section>
      {!pending && state?.unknown && state.unknown.length > 0 && (
        <Section title="Enlaces que no valen" description="No llevan a la ficha de un producto de Amazon España, o no se ha podido averiguar. Abre el producto y copia su enlace.">
          <ul className="space-y-1 text-label">
            {state.unknown.map((link) => (
              <li key={link} className="break-all">{link}</li>
            ))}
          </ul>
        </Section>
      )}
      {!pending && state?.items && state.items.length > 0 && <PreparedLinks key={round} items={state.items} categories={categories} />}
    </div>
  );
}

function PreparedLinks({ items, categories }: { items: PreparedLink[]; categories: Option[] }) {
  const [published, setPublished] = useState<Record<string, PublishedLink>>({});
  const [copied, setCopied] = useState("");
  const copy = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(message);
    } catch {
      setCopied(CANNOT_COPY);
    }
  };
  const publish = async (previous: PublishedState | null, form: FormData) => {
    const result = await publishLinks(previous, form);
    if (result.published?.length) setPublished((all) => ({ ...all, ...Object.fromEntries(result.published!.map((p) => [p.asin, p])) }));
    return result;
  };
  const canPublish = (item: PreparedLink) => !published[item.asin] && (item.state === "new" || item.state === "listed");
  const pendingItems = items.filter(canPublish);

  const done = Object.values(published);

  const top = useRef<HTMLDivElement>(null);
  // En el móvil el resultado queda por debajo de lo que se ve.
  useEffect(() => {
    // Con llaves: en los navegadores nuevos devuelve una promesa, y React la tomaría por la función de limpieza.
    void top.current?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <div ref={top} className="scroll-mt-20">
      <Section title={items.length === 1 ? "1 producto" : `${items.length} productos`} description="Los enlaces se muestran como texto: abrirlos contaría como una visita de afiliado.">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => copy(items.map((i) => i.url).join("\n"), items.length === 1 ? "Enlace copiado." : `${items.length} enlaces copiados.`)} className={buttonClass({ variant: "soft" })}>
            <Copy size={16} strokeWidth={1.75} aria-hidden />
            Copiar todos los enlaces
          </button>
          <span role="status" className="text-label text-muted">
            {copied}
          </span>
        </div>
        <ActionForm action={publish} hidden={{ asins: pendingItems.map((i) => i.asin).join(",") }} label="Publicar en Favoritos">
          <ul aria-label="Productos" className="divide-y divide-line border-y border-line">
            {items.map((item) => {
              const { asin, url, name, state, productId } = item;
              return (
                <li key={asin} className="flex flex-col gap-3 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 break-all text-label">{url}</span>
                    <button type="button" onClick={() => copy(url, `Copiado el enlace de ${name || asin}.`)} className={buttonClass({ size: "sm", variant: "outline" })}>
                      Copiar<span className="sr-only"> el enlace de {name || asin}</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-label">
                    {published[asin] ? <Badge label="Publicado" tone="positive" /> : <Badge {...states[state]} />}
                    {published[asin] && <Link href={published[asin].path} className="font-medium text-accent-strong underline">Ver en la web<span className="sr-only"> {name || asin}</span></Link>}
                    {state !== "new" && productId && <Link href={`/admin/productos/${productId}`} className="font-medium text-accent-strong underline">{name}</Link>}
                  </div>
                  {canPublish(item) && (
                    <>
                      {state === "new" && (
                        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
                          <TextField name={`name_${asin}`} label="Nombre" defaultValue={name} hint={name ? undefined : "El enlace no lo trae: escríbelo para publicarlo."} />
                          <TextField name={`brand_${asin}`} label="Marca" defaultValue={item.brand} />
                          <SelectField name={`category_${asin}`} label="Categoría" options={categories} defaultValue={item.categoryId} />
                        </div>
                      )}
                      {item.alike && (
                        <p className="text-label text-warning">
                          Se parece a{" "}
                          {item.alike.productId ? <Link href={`/admin/productos/${item.alike.productId}`} target="_blank" className="font-medium underline">{item.alike.name}<span className="sr-only"> (se abre en otra pestaña)</span></Link> : <strong>{item.alike.name}</strong>}
                          {item.alike.productId ? ", que ya está en el catálogo." : ", de esta misma lista."} Si es el mismo, quita la marca de «Publicar».
                        </p>
                      )}
                      <CheckField name={`publish_${asin}`} label={`Publicar ${name || asin}`} defaultChecked={name !== ""} />
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          {pendingItems.length > 0 && (
            <>
              <p className="text-caption text-muted">Se publican los marcados, sin precio ni foto. Se ven en la web al momento.</p>
              <SubmitButton busy="Publicando…">Publicar en Favoritos</SubmitButton>
            </>
          )}
        </ActionForm>
        {done.length > 0 && (
          <div className="mt-5 rounded-card bg-subtle px-4 py-3">
            <p className="mb-2 text-label text-ink-soft">{done.length === 1 ? "Para terminar con el que acabas de publicar:" : `Para terminar con los ${done.length} que acabas de publicar:`}</p>
            <div className="flex flex-wrap gap-2">
              <Link href={`/admin/productos/varios?productos=${done.map((p) => p.productId).join(",")}`} className={buttonClass({ variant: "soft" })}>{done.length === 1 ? "Completar su ficha" : "Completar sus fichas"}</Link>
              <Link href={`/admin/mensaje?favoritos=${done.map((p) => p.favoriteId).join(",")}`} className={buttonClass({ variant: "outline" })}>Preparar un mensaje</Link>
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}
