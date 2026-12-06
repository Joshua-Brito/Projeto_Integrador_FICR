import Link from "next/link";
import { ArrowDown, BellRing, CheckCircle2, Clock } from "lucide-react";
import { VagasCatalogo } from "@/components/vagas/vagas-catalogo";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-12">
      {/* Cabeçalho objetivo focado na ação */}
      <section className="rounded-xl border bg-card p-6 shadow-xs sm:p-10">
        <div className="max-w-3xl space-y-4">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Voluntariado local sem silêncio após a inscrição.
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            A <strong>Rede Conecta Voluntários</strong> aproxima ONGs e pessoas
            dispostas a ajudar, garantindo confirmação imediata da candidatura e
            retorno transparente em até 7 dias úteis.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href="#catalogo"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <span>Ver vagas abertas</span>
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
            <Link
              href="/cadastro?tipo=ong"
              className="inline-flex h-11 items-center justify-center rounded-md border border-input bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              Sou ONG — Publicar vaga
            </Link>
          </div>
        </div>

        <dl className="mt-8 grid gap-4 border-t pt-6 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <dt className="text-sm font-semibold">Inscrição em 3 cliques</dt>
              <dd className="text-xs text-muted-foreground">
                Escolha a vaga, confira os horários e confirme sua candidatura.
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <BellRing
              className="mt-0.5 h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <dt className="text-sm font-semibold">Aviso automático</dt>
              <dd className="text-xs text-muted-foreground">
                Receba confirmação imediata e alertas a cada mudança de status.
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock
              className="mt-0.5 h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <div>
              <dt className="text-sm font-semibold">Compromisso de 7 dias</dt>
              <dd className="text-xs text-muted-foreground">
                Monitoramento de SLA de 7 dias úteis para evitar candidaturas sem
                resposta.
              </dd>
            </div>
          </div>
        </dl>
      </section>

      {/* Catálogo de vagas direto na página inicial */}
      <div id="catalogo" className="scroll-mt-20">
        <VagasCatalogo />
      </div>
    </div>
  );
}
