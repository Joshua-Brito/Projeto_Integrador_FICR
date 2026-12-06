import { Suspense } from "react";
import type { Metadata } from "next";
import { TriagemCandidaturasClient } from "@/components/ong/triagem-candidaturas-client";

export const metadata: Metadata = {
  title: "Triagem de Candidaturas",
  description:
    "Analise voluntários inscritos nas suas vagas com botões rápidos e alertas de SLA.",
};

export default function TriagemCandidaturasPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-lg border bg-card" />
        }
      >
        <TriagemCandidaturasClient />
      </Suspense>
    </div>
  );
}
