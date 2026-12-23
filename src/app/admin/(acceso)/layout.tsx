import { Logo } from "@/components/logo";

export default function AccessLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <header>
        <Logo />
      </header>
      <main id="contenido" tabIndex={-1} className="mt-5 w-full max-w-sm rounded-panel border border-line bg-panel p-6 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
