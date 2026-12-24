import { notFound } from "next/navigation";
import { getProductDetail, productSlugs } from "@/lib/product-detail";
import { productImage, socialImageSize } from "@/lib/social-image";

export const alt = "Producto en Chollista";
export const size = socialImageSize;
export const contentType = "image/png";

export async function generateStaticParams() {
  return (await productSlugs()).map((slug) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const detail = await getProductDetail((await params).slug);
  if (!detail) notFound();
  return productImage(detail.product, detail.category.name);
}
