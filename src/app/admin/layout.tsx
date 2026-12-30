import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel de Chollista" },
  description: null,
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  openGraph: null,
  twitter: null,
  // El panel se instala aparte de la web y aparece en «Compartir» del móvil. Va en public/ porque /admin exige sesión.
  manifest: "/panel.webmanifest",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="estados-con-color">{children}</div>;
}
