import type { Metadata } from "next";
import { VagasCatalogo } from "@/components/vagas/vagas-catalogo";

export const metadata: Metadata = {
  title: "Vagas Abertas",
  description:
    "Explore oportunidades abertas de voluntariado local filtrando por competência ou palavra-chave.",
};

export default function VagasPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Catálogo de Vagas
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Encontre ações sociais na sua região e acompanhe o retorno da ONG com
          transparência.
        </p>
      </div>
      <VagasCatalogo />
    </div>
  );
}
