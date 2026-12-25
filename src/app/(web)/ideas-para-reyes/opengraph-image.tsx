import { giftImage, socialImageSize } from "@/lib/social-image";

export const alt = "Ideas para Reyes en Chollista: regalos para niños, familia, cocina, móvil y cuidado personal";
export const size = socialImageSize;
export const contentType = "image/png";

export default function Image() {
  return giftImage();
}
