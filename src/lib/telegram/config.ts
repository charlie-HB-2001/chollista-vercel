/**
 * Claves de Telegram. Solo existen en el servidor (Vercel) y nunca se enseñan:
 * ni en el panel, ni en los registros, ni en los mensajes de error.
 */
import "server-only";

const read = (value: string | undefined) => value?.trim() || null;

export interface TelegramConfig {
  botToken: string | null;
  /** Telegram lo repite en cada aviso: así se sabe que lo envía él. */
  webhookSecret: string | null;
  /** Conexión de la automatización, con un usuario que solo puede ejecutar sus funciones. */
  databaseUrl: string | null;
}

export function telegramConfig(): TelegramConfig {
  const secret = read(process.env.TELEGRAM_WEBHOOK_SECRET);
  return {
    botToken: read(process.env.TELEGRAM_BOT_TOKEN),
    // Telegram solo admite estos caracteres. Se piden 32 como mínimo para que no se pueda adivinar.
    webhookSecret: secret && /^[A-Za-z0-9_-]{32,256}$/.test(secret) ? secret : null,
    databaseUrl: read(process.env.AUTOMATION_DATABASE_URL),
  };
}

export const WEBHOOK_PATH = "/api/telegram";
