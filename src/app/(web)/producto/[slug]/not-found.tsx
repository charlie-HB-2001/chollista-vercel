import { NotFoundState } from "@/components/states";

/** Los enlaces que da el bot en Telegram siguen ahí aunque el producto se retire. */
export default function ProductNotFound() {
  return <NotFoundState title="Este producto no está en Chollista" text="Puede que lo hayamos retirado o que el enlace esté incompleto. Búscalo por su nombre arriba o mira lo que hay ahora." />;
}
