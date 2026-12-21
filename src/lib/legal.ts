/**
 * Datos del titular para el aviso legal y la privacidad.
 *
 * Se leen de variables de entorno (en Vercel) y no se guardan en el código,
 * porque el repositorio es público. Mientras falte alguno,
 * las páginas no muestran el apartado del titular.
 */
const read = (v: string | undefined) => v?.trim() || null;

export const owner = {
  name: read(process.env.LEGAL_OWNER_NAME),
  nif: read(process.env.LEGAL_OWNER_NIF),
  address: read(process.env.LEGAL_OWNER_ADDRESS),
  email: read(process.env.LEGAL_CONTACT_EMAIL),
};

export const ownerComplete = Object.values(owner).every((v) => v !== null);
