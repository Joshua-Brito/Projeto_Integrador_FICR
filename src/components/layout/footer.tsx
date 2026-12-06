import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          <strong className="text-foreground">Rede Conecta Voluntários</strong>{" "}
          — Projeto Integrador de ADS (FICR). Comunicação transparente entre
          ONGs e voluntários locais.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/vagas" className="hover:text-foreground hover:underline">
            Vagas abertas
          </Link>
          <Link
            href="/cadastro?tipo=ong"
            className="hover:text-foreground hover:underline"
          >
            Cadastrar ONG
          </Link>
          <Link href="/login" className="hover:text-foreground hover:underline">
            Acessar conta
          </Link>
        </div>
      </div>
    </footer>
  );
}
