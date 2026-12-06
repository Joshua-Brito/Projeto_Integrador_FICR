import type { Metadata } from "next";
import { PainelOngClient } from "@/components/ong/painel-ong-client";

export const metadata: Metadata = {
  title: "Painel da ONG",
  description:
    "Gerencie suas vagas de voluntariado e acompanhe candidaturas e prazos de SLA.",
};

export default function PainelOngPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PainelOngClient />
    </div>
  );
}
