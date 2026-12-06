import type { Metadata } from "next";
import { VagaForm } from "@/components/ong/vaga-form";

export const metadata: Metadata = {
  title: "Nova Vaga",
  description: "Publique uma nova vaga parametrizada de voluntariado.",
};

export default function NovaVagaPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <VagaForm mode="create" />
    </div>
  );
}
