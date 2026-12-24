/** Fechas de fin propuestas para un chollo, como las entiende el campo del panel: hora de Madrid. */
import { normalize } from "../format";
import { fromLocalInput, toLocalInput } from "./forms";

const DAY = 24 * 60 * 60 * 1000;

/** Las 23:59 del día de Madrid en que cae `from`, más los días que se indiquen. */
export function endOfDay(from: number, days: number, time = "23:59"): string {
  // Se cuenta desde el mediodía para que el cambio de hora no salte un día.
  const noon = Date.parse(`${toLocalInput(new Date(from).toISOString()).slice(0, 10)}T12:00:00Z`);
  return `${new Date(noon + days * DAY).toISOString().slice(0, 10)}T${time}`;
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const START = String.raw`\b(?:hasta|termina|acaba|finaliza|valid[oa] hasta)\s+(?:el\s+)?(?:(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s*,?\s*)?(?:dia\s+)?`;
const RELATIVE = new RegExp(String.raw`(?:${START}|\bsolo\s+)(hoy|manana)\b(?!\s+por\s+la)`);
const NUMERIC = new RegExp(String.raw`${START}(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d{2}))?(?!\d)`);
const NAMED = new RegExp(String.raw`${START}(\d{1,2})\s+(?:de\s+)?(${MONTHS.map((m) => `${m.slice(0, 3)}(?:${m.slice(3)})?`).join("|")})\b(?:\s+(?:de\s+|del\s+)?(\d{4}))?`);
const TIME = /^\s*,?\s*a\s+las\s+(\d{1,2})(?:[:.](\d{2}))?(?!\d)/;

/**
 * Lee «hasta el 26/12», «termina el 3 de enero a las 22:00» o «solo hoy» en un mensaje.
 * Es una propuesta para que la confirme quien revisa: null si no lo dice claro o si ya ha pasado.
 */
export function endFromText(message: string, sentAt: string): string | null {
  const text = normalize(message);
  const sent = Date.parse(sentAt);
  const today = endOfDay(sent, 0).slice(0, 10);
  const relative = RELATIVE.exec(text);
  const numeric = NUMERIC.exec(text);
  const named = NAMED.exec(text);
  const found = relative ?? numeric ?? named;
  if (!found) return null;

  const clock = TIME.exec(text.slice(found.index + found[0].length));
  const time = clock ? `${clock[1].padStart(2, "0")}:${clock[2] ?? "00"}` : "23:59";
  let day: string;
  if (relative) {
    day = endOfDay(sent, relative[1] === "hoy" ? 0 : 1).slice(0, 10);
  } else {
    const month = numeric ? Number(numeric[2]) : MONTHS.findIndex((m) => m.startsWith(named![2].slice(0, 3))) + 1;
    const rest = `-${String(month).padStart(2, "0")}-${found[1].padStart(2, "0")}`;
    const year = found[3] && Number(found[3].length === 2 ? `20${found[3]}` : found[3]);
    // Sin año, el de envío; o el siguiente si en diciembre se habla de enero o febrero.
    const next = today.slice(5, 7) === "12" && month <= 2 ? 1 : 0;
    day = `${year || Number(today.slice(0, 4)) + next}${rest}`;
  }
  const value = `${day}T${time}`;
  const parsed = fromLocalInput(value);
  return parsed.ok && Date.parse(parsed.value) > sent ? value : null;
}
