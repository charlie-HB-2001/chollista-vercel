import { test, expect, type Page, type BrowserContext } from "@playwright/test";
const P = "/herramientas/amigo-invisible/papelito#";
const enc = (a: string, b: string) => Buffer.from(JSON.stringify([a, b, "Hasta 20 €", ""])).toString("base64url");
const slips = [["Ana", "Luis"], ["Luis", "Marta"], ["Marta", "Pablo"], ["Pablo", "Ana"], ["Eva", "Juan"], ["Juan", "Eva"]];
test.describe.configure({ timeout: 60000 });
async function run(context: BrowserContext, name: string, open: (p: Page) => Promise<unknown>) {
  let hung = 0;
  const notes: string[] = [];
  for (const [a, b] of slips) {
    const slip = await context.newPage();
    const nav: string[] = [];
    slip.on("request", (r) => r.isNavigationRequest() && nav.push(`req ${new URL(r.url()).pathname}`));
    slip.on("framenavigated", (f) => nav.push(`nav ${f.url().includes("#")}`));
    slip.on("domcontentloaded", () => nav.push("dcl"));
    slip.on("load", () => nav.push("load"));
    await open(slip).catch(() => null);
    await slip.goto(P + enc(a, b)).catch(() => null);
    if (name === "idle") await slip.waitForLoadState("networkidle");
    await expect(slip.getByText(`Hola, ${a}`)).toBeVisible();
    const button = slip.getByRole("button", { name: "Ver a quién regalo" });
    let ok = true;
    if (name === "dispatch") await button.dispatchEvent("click");
    else ok = await button.click({ timeout: 4000 }).then(() => true, () => false);
    // Aunque la pulsación «se cuelgue», ¿la página respondió?
    const shown = await slip.locator("p.text-title").innerText({ timeout: 2000 }).catch(() => "NADA");
    if (!ok) hung++;
    notes.push(`${ok ? "bien" : "COLGADA"} muestra=${shown === b} url#=${await slip.evaluate(() => location.hash.length > 1)} [${nav.join(", ")}]`);
    await slip.close();
  }
  console.log(`\n== ${name}: ${hung}/${slips.length} colgadas\n${notes.join("\n")}`);
}
const none = async () => null;
test("normal", ({ context }) => run(context, "normal", none));
test("idle", ({ context }) => run(context, "idle", none));
test("dispatch", ({ context }) => run(context, "dispatch", none));
test("otra pagina con almohadilla", async ({ context }) => {
  let hung = 0;
  for (let i = 0; i < 6; i++) {
    const p = await context.newPage();
    await p.goto(`/guias/irrigador-dental#x${i}`);
    const ok = await p.getByRole("button", { name: /Compartir/ }).first().click({ timeout: 4000 }).then(() => true, (e) => String(e).includes("navigation to finish") ? false : (console.log(String(e).slice(0, 300)), true));
    if (!ok) hung++;
    await p.close();
  }
  console.log(`\n== guia con #: ${hung}/6 colgadas`);
});
test("sin almohadilla", async ({ context }) => {
  let hung = 0;
  for (let i = 0; i < 6; i++) {
    const p = await context.newPage();
    await p.goto(`/guias/irrigador-dental`);
    const ok = await p.getByRole("button", { name: /Compartir/ }).first().click({ timeout: 4000 }).then(() => true, () => false);
    if (!ok) hung++;
    await p.close();
  }
  console.log(`\n== guia sin #: ${hung}/6 colgadas`);
});
