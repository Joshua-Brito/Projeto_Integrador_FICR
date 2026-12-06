import { Suspense } from "react";
import type { Metadata } from "next";
import { CadastroForm } from "@/components/auth/cadastro-form";

export const metadata: Metadata = {
  title: "Cadastro",
  description:
    "Cadastre-se como Voluntário ou ONG na Rede Conecta Voluntários com segurança e transparência LGPD.",
};

export default function CadastroPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <div className="mx-auto h-96 max-w-xl animate-pulse rounded-lg border bg-card" />
        }
      >
        <CadastroForm />
      </Suspense>
    </div>
  );
}
