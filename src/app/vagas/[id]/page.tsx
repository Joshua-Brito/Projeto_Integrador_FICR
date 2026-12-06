import type { Metadata } from "next";
import { VagaDetalheClient } from "@/components/vagas/vaga-detalhe-client";

export const metadata: Metadata = {
  title: "Detalhes da Vaga",
  description:
    "Confira competências, horários e confirme sua candidatura na Rede Conecta Voluntários.",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function VagaDetalhePage({ params }: PageProps) {
  const { id } = await params;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <VagaDetalheClient vagaId={id} />
    </div>
  );
}
