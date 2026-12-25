import { listImage, socialImageSize } from "@/lib/social-image";

export const alt = "Lista de productos compartida en Chollista";
export const size = socialImageSize;
export const contentType = "image/png";

export default function Image() {
  return listImage();
}
