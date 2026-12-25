import { guideBySlug, guides } from "@/data/guides";
import { guideImage } from "@/lib/social-image";

/** Con dirección fija, y no como opengraph-image.tsx, para poder citarla también en los datos estructurados. */
export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const guide = guideBySlug((await params).slug);
  return guide ? guideImage(guide) : new Response(null, { status: 404 });
}
