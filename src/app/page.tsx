import { CheckCircle2, HeartHandshake, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-12 sm:px-6">
      <section className="rounded-lg border bg-card p-6 shadow-xs sm:p-8">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          <HeartHandshake className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Etapa 1 — Setup Base Concluído</span>
        </div>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Rede Conecta Voluntários
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Estrutura inicial configurada com Next.js 15 LTS (App Router),
          TypeScript, Tailwind CSS, shadcn/ui e integração base com Supabase SSR.
        </p>

        <ul className="mt-6 space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>Arquitetura modular preparada para equipe de 8 pessoas</span>
          </li>
          <li className="flex items-center gap-2">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              Middleware de sessão Supabase pronto para RBAC + RLS nas próximas
              etapas
            </span>
          </li>
        </ul>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button disabled>Catálogo de Vagas (Etapa 4)</Button>
          <Button variant="outline" disabled>
            Painel da ONG (Etapa 4)
          </Button>
        </div>
      </section>
    </main>
  );
}
