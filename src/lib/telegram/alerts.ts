/**
 * Avisos privados a quien administra el grupo cuando el bot tiene una avería. Se encienden en
 * /admin/fuentes y vienen apagados: ver docs/GRUPO.md.
 *
 * No se guarda a quién se avisa: se pregunta a Telegram en cada envío quién administra los grupos.
 */
import { site } from "../site";
import { explainDatabaseError } from "./diagnosis";

export interface AlertState {
  enabled: boolean;
  /** Grupos autorizados: a sus administradores se avisa. */
  groupIds: number[];
  /** Mensajes de canales que llevan media hora sin analizar o que han fallado del todo. */
  stuck: number;
  /** Enlaces no reconocidos desde el último aviso, en 24 horas como máximo. */
  unknownLinks: number;
}

/** Notas que caducan solas y sobreviven a un corte de la base de datos. */
export interface Memory {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown, seconds: number): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface Delivery {
  /** Personas que administran un grupo, sin los bots. Vacío si Telegram no lo dice. */
  admins(chatId: number): Promise<number[]>;
  /** false si esa persona no ha abierto nunca el chat del bot, o lo ha bloqueado. */
  send(userId: number, text: string): Promise<boolean>;
}

export interface AlertDeps extends Delivery {
  memory: Memory;
  state(): Promise<AlertState>;
  /** Reserva el envío; false si ya se ha avisado hace poco de lo mismo. */
  claim(problems: string): Promise<boolean>;
  /** Qué le pasa a la conexión con Telegram; null si nada. */
  connectionProblem(): Promise<string | null>;
  log(message: string): Promise<void>;
  /** Espera antes de repetir una comprobación fallida. */
  pause(): Promise<void>;
}

const CHECKED = "revisado";
const LAST_STATE = "ultimo-estado";
const DOWN = "sin-base-de-datos";
const MINUTE = 60;
const DAY = 24 * 3600;
const MIN_UNKNOWN_LINKS = 3;
const MAX_RECIPIENTS = 20;

const list = (problems: string[]) =>
  `El bot de Chollista tiene ${problems.length === 1 ? "un problema" : "varios problemas"}:\n${problems.map((p) => `• ${p}`).join("\n")}\n\nMíralo en ${site.url}/admin/fuentes\n\nEste aviso les llega a quienes administran el grupo. Se apaga en esa misma página.`;
export const TEST_TEXT = "Así te avisaré si el bot de Chollista tiene una avería. Ahora mismo no pasa nada.\n\nEstos avisos les llegan a quienes administran el grupo, agrupados y sin repetirse. Se apagan en el panel, en Creadores y canales.";

/** Envía un mensaje privado a cada administrador, uno por persona aunque lleve varios grupos. Devuelve cuántos lo han recibido. */
export async function deliver(groupIds: number[], text: string, { admins, send }: Delivery): Promise<number> {
  const people = [...new Set((await Promise.all(groupIds.map(admins))).flat())].slice(0, MAX_RECIPIENTS);
  return (await Promise.all(people.map((id) => send(id, text)))).filter(Boolean).length;
}

/** Sin base de datos no se sabe si los avisos están encendidos: vale lo último que se leyó. */
async function databaseDown(first: unknown, deps: AlertDeps): Promise<void> {
  // Falta la migración 0009: los avisos no existen todavía.
  if ((first as { code?: string }).code === "42883") return;
  // Un corte de un momento no es una avería.
  await deps.pause();
  let problem: string;
  try {
    await deps.state();
    return;
  } catch (e) {
    problem = explainDatabaseError(e);
  }
  const last = (await deps.memory.get(LAST_STATE)) as Pick<AlertState, "enabled" | "groupIds"> | null | undefined;
  if (!last?.enabled || (await deps.memory.get(DOWN))) return;
  await deps.memory.set(DOWN, true, DAY / 2);
  await deliver(last.groupIds, list([`No puede guardar los mensajes que llegan. ${problem}. Telegram los conserva 24 horas.`]), deps);
}

/**
 * Comprueba si todo va bien, como mucho cada 10 minutos, y avisa si no. Se llama después de
 * atender a Telegram y una vez al día. `prepare` se ejecuta antes, con el mismo límite.
 */
export async function checkBot(deps: AlertDeps, prepare?: () => Promise<void>): Promise<void> {
  if (await deps.memory.get(CHECKED)) return;
  await deps.memory.set(CHECKED, true, 10 * MINUTE);
  await prepare?.();

  let state: AlertState;
  try {
    state = await deps.state();
  } catch (e) {
    return databaseDown(e, deps);
  }
  await deps.memory.set(LAST_STATE, { enabled: state.enabled, groupIds: state.groupIds }, 30 * DAY);
  await deps.memory.delete(DOWN);
  if (!state.enabled) return;

  const connection = await deps.connectionProblem();
  const found = [
    connection && { code: "conexion", text: connection },
    state.stuck > 0 && { code: "cola", text: `${state.stuck === 1 ? "Un mensaje de un canal no se ha podido" : `${state.stuck} mensajes de canales no se han podido`} procesar` },
    state.unknownLinks >= MIN_UNKNOWN_LINKS && { code: "enlaces", text: `No ha reconocido ${state.unknownLinks} enlaces que parecían de Amazon. En Automatizaciones se ve de qué servidor eran` },
  ].filter((p) => !!p);
  if (found.length === 0 || !(await deps.claim(found.map((p) => p.code).join(",")))) return;
  const received = await deliver(state.groupIds, list(found.map((p) => p.text)), deps);
  if (received === 0) await deps.log("Un aviso de avería no ha llegado a nadie: quien administra el grupo tiene que abrir el chat del bot y pulsar Iniciar");
}

/** Al cambiar el ajuste en el panel: lo que se recordaba ya no vale. */
export const forgetAlertState = (memory: Memory) => Promise.all([memory.delete(LAST_STATE), memory.delete(CHECKED)]);
