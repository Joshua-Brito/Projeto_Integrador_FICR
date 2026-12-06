import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Entrar",
  description:
    "Acesse sua conta de voluntário ou ONG na Rede Conecta Voluntários.",
};

export default function LoginPage() {
  return (
    <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-lg border bg-card" />
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
