/**
 * npm run check:supabase
 * Prueba los permisos de un proyecto de Supabase a través de su API, con sesiones reales:
 * público, persona sin permiso, editor y propietario. Solo para el proyecto de prueba.
 * Crea un producto sin publicar y lo borra al acabar; queda anotado en la auditoría.
 * Da de alta el segundo factor de cada cuenta de prueba y lo quita al terminar.
 * Las variables se leen del entorno o de .env.local (ver docs/SUPABASE.md).
 */
import { createHmac } from "node:crypto";
import { deals } from "@/data/deals";
import { favorites } from "@/data/favorites";
import { productById } from "@/data/products";

function env(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Falta la variable ${name}`);
  return value;
}

type Session = string | null; // testigo de acceso, o null para el público
interface Reply { status: number; body: unknown }

/** Código de 6 cifras de una aplicación de autenticación (RFC 6238, 30 segundos, SHA-1). */
function totp(secret: string): string {
  const bits = [...secret.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)))).update(counter).digest();
  return String((hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

const TEST = "p-prueba-de-permisos";
let failures = 0;
function check(label: string, ok: boolean, detail: unknown = "") {
  if (!ok) failures++;
  // La respuesta se recorta: un fallo de permisos no debe volcar en los registros lo que ha quedado abierto.
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok ? "" : `  ${(JSON.stringify(detail) ?? "").slice(0, 120)}`}`);
}

async function main() {
  const base = env("NEXT_PUBLIC_SUPABASE_URL").replace(/\/$/, "");
  const key = env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  if (key.startsWith("sb_secret_")) throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY contiene la clave secreta. Cámbiala por la «publishable» y revoca la secreta");

  const call = async (method: string, path: string, session: Session = null, body?: unknown): Promise<Reply> => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: { apikey: key, "Content-Type": "application/json", Prefer: "return=representation", ...(session ? { Authorization: `Bearer ${session}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const text = await res.text();
    try {
      return { status: res.status, body: text ? JSON.parse(text) : null };
    } catch {
      return { status: res.status, body: text };
    }
  };
  const rows = (r: Reply) => (r.status < 300 && Array.isArray(r.body) ? (r.body as Record<string, unknown>[]) : null);
  const code = (r: Reply) => (r.body as { code?: string } | null)?.code;
  /** La base de datos lo rechaza por permisos (42501), o la API ni siquiera encuentra la función. */
  const denied = async (label: string, r: Promise<Reply>) => {
    const reply = await r;
    check(label, reply.status >= 400 && ["42501", "PGRST202"].includes(code(reply) ?? ""), reply);
  };
  const noRows = async (label: string, r: Promise<Reply>) => {
    const reply = await r;
    check(label, rows(reply)?.length === 0, reply);
  };
  const factors: { session: string; id: string }[] = [];
  /** Alta y uso del segundo factor: devuelve una sesión aal2. */
  const secondFactor = async (role: string, password: string) => {
    const enrolled = (await call("POST", "/auth/v1/factors", password, { factor_type: "totp", friendly_name: "check:supabase" })).body as { id?: string; totp?: { secret: string } } | null;
    if (!enrolled?.id || !enrolled.totp) throw new Error(`No se ha podido dar de alta el segundo factor de ${role}. Usa cuentas de prueba que no tengan ninguno`);
    const challenge = (await call("POST", `/auth/v1/factors/${enrolled.id}/challenge`, password, {})).body as { id?: string } | null;
    const verified = (await call("POST", `/auth/v1/factors/${enrolled.id}/verify`, password, { challenge_id: challenge?.id, code: totp(enrolled.totp.secret) })).body as { access_token?: string } | null;
    if (!verified?.access_token) throw new Error(`No se ha podido verificar el segundo factor de ${role}`);
    factors.push({ session: verified.access_token, id: enrolled.id });
    return verified.access_token;
  };
  const login = async (role: string) => {
    const r = await call("POST", "/auth/v1/token?grant_type=password", null, { email: env(`PRUEBA_${role}_EMAIL`), password: env(`PRUEBA_${role}_PASSWORD`) });
    const token = (r.body as { access_token?: string } | null)?.access_token;
    if (!token) throw new Error(`No se ha podido iniciar sesión como ${role} (${r.status})`);
    return token;
  };

  console.log("\nPúblico");
  const settings = await call("GET", "/auth/v1/settings");
  check("el registro público está desactivado", (settings.body as { disable_signup?: boolean } | null)?.disable_signup === true);
  const now = Date.now();
  const active = (id: string) => productById[id].status === "active";
  const expected = {
    favorites: favorites.filter((f) => f.status === "published" && active(f.productId)).map((f) => f.id),
    deals: deals.filter((d) => d.status === "published" && active(d.productId) && (!d.validUntil || Date.parse(d.validUntil) > now)).map((d) => d.id),
    products: [...new Set([...favorites.filter((f) => f.status === "published"), ...deals.filter((d) => ["published", "expired", "unavailable"].includes(d.status))].map((x) => x.productId))].filter(active),
  };
  for (const [table, ids] of Object.entries(expected)) {
    const got = rows(await call("GET", `/rest/v1/${table}?select=app_id`));
    check(`ve los ${ids.length} registros publicados de ${table}, y ninguno más`, JSON.stringify(got?.map((r) => r.app_id).sort()) === JSON.stringify([...ids].sort()), got?.length);
  }
  const asins = rows(await call("GET", "/rest/v1/products?select=app_id,asin"));
  check("cada ASIN es el de la web", !!asins?.length && asins.every((p) => productById[String(p.app_id)]?.asin === p.asin));
  for (const [table, column] of [["products", "review_notes"], ["products", "source_reference"], ["products", "source_url"], ["deals", "source_reference"], ["deals", "source_post_id"]])
    await denied(`no lee ${table}.${column}`, call("GET", `/rest/v1/${table}?select=${column}`));
  for (const table of ["deal_prices", "affiliate_links", "admin_users", "creators", "sources", "source_posts", "source_events", "automation_logs", "audit_log"])
    await denied(`no lee ${table}`, call("GET", `/rest/v1/${table}?select=id`));
  await denied("no crea categorías", call("POST", "/rest/v1/categories", null, { id: "prueba", name: "Prueba" }));
  await denied("no ejecuta la automatización", call("POST", "/rest/v1/rpc/claim_source_posts", null, { p_limit: 1 }));
  const post = "00000000-0000-0000-0000-000000000000";
  const approval = { p_id: post, p_revision: 1, p_product_id: post, p_category_id: "otros", p_headline: "Prueba", p_summary: null, p_valid_until: null, p_publish: true };
  const dismissal = { p_id: post, p_revision: 1, p_removed: false, p_note: null };
  const noPanel = async (session: Session) => {
    await denied("no aprueba mensajes", call("POST", "/rest/v1/rpc/approve_source_post", session, approval));
    await denied("no rechaza mensajes", call("POST", "/rest/v1/rpc/dismiss_source_post", session, dismissal));
    await denied("no ve las cuentas", call("POST", "/rest/v1/rpc/panel_users", session, {}));
  };
  await denied("no ejecuta las funciones del panel", call("POST", "/rest/v1/rpc/is_owner", null, {}));
  await noPanel(null);

  console.log("\nPropietario que solo ha puesto la contraseña");
  const passwords = [await login("SIN_PERMISO"), await login("EDITOR"), await login("PROPIETARIO")];
  check("todavía no es propietario", (await call("POST", "/rest/v1/rpc/is_owner", passwords[2], {})).body === false);
  for (const table of ["products", "admin_users", "audit_log", "creators"]) await noRows(`no ve ${table}`, call("GET", `/rest/v1/${table}?select=id`, passwords[2]));
  await denied("no crea productos", call("POST", "/rest/v1/products", passwords[2], { slug: "prueba", name: "Prueba", description: "Prueba", category_id: "otros" }));
  await noPanel(passwords[2]);

  const removeFactors = async () => {
    for (const f of factors) await call("DELETE", `/auth/v1/factors/${f.id}`, f.session);
  };
  const sessions: string[] = [];
  try {
    for (const [i, role] of ["SIN_PERMISO", "EDITOR", "PROPIETARIO"].entries()) sessions.push(await secondFactor(role, passwords[i]));
  } catch (e) {
    await removeFactors();
    throw e;
  }
  const [nobody, editor, owner] = sessions;
  const removeTest = () => call("DELETE", `/rest/v1/products?app_id=eq.${TEST}`, owner);
  await removeTest(); // por si una ejecución anterior se cortó
  const test = { app_id: TEST, slug: "prueba-de-permisos", name: "Prueba de permisos", description: "Se borra sola.", category_id: "otros" };
  const edit = { name: "Prueba de permisos, corregida" };
  const byTest = `/rest/v1/products?app_id=eq.${TEST}`;

  try {
    console.log("\nEditor");
    const total = rows(await call("GET", "/rest/v1/products?select=id,review_notes", editor));
    check("ve todos los productos, con sus notas", (total?.length ?? 0) >= expected.products.length, total?.length);
    check("no es propietario", (await call("POST", "/rest/v1/rpc/is_owner", editor, {})).body === false);
    check("crea un producto", rows(await call("POST", "/rest/v1/products", editor, test))?.length === 1);
    check("lo corrige", rows(await call("PATCH", byTest, editor, edit))?.length === 1);
    await noRows("no lo borra", call("DELETE", byTest, editor));
    await denied("no cambia su identificador", call("PATCH", byTest, editor, { app_id: "p-otro" }));
    await denied("no crea categorías", call("POST", "/rest/v1/categories", editor, { id: "prueba", name: "Prueba" }));
    await denied("no crea canales", call("POST", "/rest/v1/sources", editor, { external_chat_id: 1 }));
    await denied("no crea creadores", call("POST", "/rest/v1/creators", editor, { name: "Prueba" }));
    await denied("no da accesos", call("POST", "/rest/v1/admin_users", editor, { auth_user_id: "00000000-0000-0000-0000-000000000000", role: "owner" }));
    await denied("no crea enlaces de afiliado", call("POST", "/rest/v1/affiliate_links", editor, { product_id: total?.[0]?.id, associates_tag: "prueba-21", url: "x" }));
    for (const table of ["creators", "admin_users", "audit_log"]) await noRows(`no ve ${table}`, call("GET", `/rest/v1/${table}?select=id`, editor));
    await denied("no ve las cuentas", call("POST", "/rest/v1/rpc/panel_users", editor, {}));

    console.log("\nLo que está sin publicar, visto desde fuera");
    await noRows("el público no ve el producto", call("GET", `${byTest}&select=id`));
    await denied("ni lo cambia", call("PATCH", `${byTest}&select=id`, null, edit));
    await denied("ni lo borra", call("DELETE", `${byTest}&select=id`));

    console.log("\nPersona con sesión y sin permiso");
    for (const table of ["products", "deals", "creators", "source_posts", "admin_users"]) await noRows(`no ve ${table}`, call("GET", `/rest/v1/${table}?select=id`, nobody));
    await noRows("no cambia el producto", call("PATCH", byTest, nobody, edit));
    await denied("no crea productos", call("POST", "/rest/v1/products", nobody, { ...test, app_id: `${TEST}-2`, slug: "prueba-de-permisos-2" }));
    await denied("no se da acceso", call("POST", "/rest/v1/admin_users", nobody, { auth_user_id: "00000000-0000-0000-0000-000000000000", role: "owner" }));
    await noPanel(nobody);

    console.log("\nPropietario");
    check("es propietario", (await call("POST", "/rest/v1/rpc/is_owner", owner, {})).body === true);
    check("ve los accesos", (rows(await call("GET", "/rest/v1/admin_users?select=id", owner))?.length ?? 0) >= 2);
    check("ve las cuentas", (rows(await call("POST", "/rest/v1/rpc/panel_users", owner, {}))?.length ?? 0) >= 2);
    check("ve los creadores", rows(await call("GET", "/rest/v1/creators?select=id", owner)) !== null);
    const audit = rows(await call("GET", "/rest/v1/audit_log?select=actor,action,changes&table_name=eq.products&order=id.desc&limit=2", owner));
    check("ve en la auditoría quién hizo el cambio", audit?.[0]?.action === "update" && audit[0].actor !== null && "name" in (audit[0].changes as object), audit);
    await denied("ni siquiera él borra la auditoría", call("DELETE", "/rest/v1/audit_log?id=eq.0", owner));
  } finally {
    const removed = await removeTest();
    await removeFactors();
    check("borra el producto de prueba", rows(removed)?.length === 1, removed);
  }
  console.log(failures ? `\n${failures} comprobaciones han fallado` : "\nTodo correcto");
  if (failures) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
