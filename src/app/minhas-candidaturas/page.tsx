import type { Metadata } from "next";
import { MinhasCandidaturasClient } from "@/components/voluntario/minhas-candidaturas-client";

export const metadata: Metadata = {
  title: "Minhas Candidaturas",
  description:
    "Acompanhe o status das suas candidaturas de voluntariado e histórico de avisos.",
};

export default function MinhasCandidaturasPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <MinhasCandidaturasClient />
    </div>
  );
}
