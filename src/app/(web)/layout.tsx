import { PublicShell } from "@/components/public-shell";

export default function WebLayout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
