import type { Metadata } from "next";
import { VagaForm } from "@/components/ong/vaga-form";

export const metadata: Metadata = {
  title: "Editar Vaga",
  description: "Atualize os dados e competências da sua vaga de voluntariado.",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditarVagaPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <VagaForm mode="edit" vagaId={id} />
    </div>
  );
}
