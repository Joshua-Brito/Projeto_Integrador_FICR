"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ClipboardList,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AUTH_CHANGED_EVENT, notifyAuthChanged } from "@/lib/client-auth";
import type { UserRole } from "@/types";

interface AuthMeState {
  role: UserRole;
  nome: string;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [auth, setAuth] = useState<AuthMeState | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const loadAuth = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (!response.ok) {
        setAuth(null);
        return;
      }
      const data = await response.json();
      setAuth({
        role: data.role,
        nome: data.perfil?.nome ?? data.user?.email ?? "Usuário",
      });
    } catch {
      setAuth(null);
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    void loadAuth();
    const handler = () => void loadAuth();
    window.addEventListener(AUTH_CHANGED_EVENT, handler);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, handler);
  }, [loadAuth]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuth(null);
    notifyAuthChanged();
    router.push("/");
    router.refresh();
  }

  const navLinkClass = (href: string) =>
    `inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      pathname === href || (href !== "/" && pathname.startsWith(`${href}/`))
        ? "bg-accent text-accent-foreground"
        : "text-foreground hover:bg-muted"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-foreground sm:text-lg"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <HeartHandshake className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>Conecta Voluntários</span>
        </Link>

        {/* Navegação Desktop */}
        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-1 md:flex"
        >
          <Link href="/vagas" className={navLinkClass("/vagas")}>
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Vagas</span>
          </Link>

          {auth?.role === "voluntario" && (
            <Link
              href="/minhas-candidaturas"
              className={navLinkClass("/minhas-candidaturas")}
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              <span>Minhas Candidaturas</span>
            </Link>
          )}

          {auth?.role === "ong" && (
            <>
              <Link href="/ong" className={navLinkClass("/ong")}>
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Painel ONG</span>
              </Link>
              <Link
                href="/ong/candidaturas"
                className={navLinkClass("/ong/candidaturas")}
              >
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                <span>Triagem</span>
              </Link>
              <Link
                href="/ong/vagas/nova"
                className={navLinkClass("/ong/vagas/nova")}
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Nova Vaga</span>
              </Link>
            </>
          )}
        </nav>

        {/* Ações de sessão Desktop */}
        <div className="hidden items-center gap-2 md:flex">
          {loadingAuth ? (
            <span className="h-9 w-28 animate-pulse rounded-md bg-muted" />
          ) : auth ? (
            <>
              <span className="max-w-44 truncate text-sm text-muted-foreground">
                Olá, <strong className="text-foreground">{auth.nome}</strong>
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                id="btn-logout-desktop"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sair</span>
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-card px-3 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
              >
                Entrar
              </Link>
              <Link
                href="/cadastro"
                className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-3.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Cadastrar
              </Link>
            </>
          )}
        </div>

        {/* Botão Menu Mobile */}
        <button
          type="button"
          id="btn-mobile-menu"
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border md:hidden"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Menu Mobile */}
      {menuOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Menu móvel"
          className="border-t bg-card px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            <Link href="/vagas" className={navLinkClass("/vagas")}>
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Explorar Vagas</span>
            </Link>

            {auth?.role === "voluntario" && (
              <Link
                href="/minhas-candidaturas"
                className={navLinkClass("/minhas-candidaturas")}
              >
                <ClipboardList className="h-4 w-4" aria-hidden="true" />
                <span>Minhas Candidaturas</span>
              </Link>
            )}

            {auth?.role === "ong" && (
              <>
                <Link href="/ong" className={navLinkClass("/ong")}>
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  <span>Painel da ONG</span>
                </Link>
                <Link
                  href="/ong/candidaturas"
                  className={navLinkClass("/ong/candidaturas")}
                >
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                  <span>Triagem de Candidaturas</span>
                </Link>
                <Link
                  href="/ong/vagas/nova"
                  className={navLinkClass("/ong/vagas/nova")}
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Publicar Nova Vaga</span>
                </Link>
              </>
            )}

            <div className="mt-2 flex flex-col gap-2 border-t pt-3">
              {auth ? (
                <>
                  <p className="px-3 text-xs text-muted-foreground">
                    Conectado como <strong>{auth.nome}</strong> (
                    {auth.role === "ong" ? "ONG" : "Voluntário"})
                  </p>
                  <Button
                    variant="outline"
                    onClick={handleLogout}
                    className="justify-start"
                    id="btn-logout-mobile"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sair da conta</span>
                  </Button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-card px-3 text-sm font-medium hover:bg-accent"
                  >
                    Entrar
                  </Link>
                  <Link
                    href="/cadastro"
                    className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    Cadastrar
                  </Link>
                </div>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
