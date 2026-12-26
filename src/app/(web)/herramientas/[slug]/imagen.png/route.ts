import { toolBySlug, tools } from "@/data/tools";
import { toolImage } from "@/lib/social-image";

/** Con dirección fija, como la de las guías. */
export function generateStaticParams() {
  return tools.map((t) => ({ slug: t.slug }));
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const tool = toolBySlug((await params).slug);
  return tool ? toolImage(tool) : new Response(null, { status: 404 });
}
