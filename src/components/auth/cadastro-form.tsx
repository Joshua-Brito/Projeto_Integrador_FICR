"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { notifyAuthChanged } from "@/lib/client-auth";
import type { UserRole } from "@/types";

export function CadastroForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTipo: UserRole =
    searchParams.get("tipo") === "ong" ? "ong" : "voluntario";

  const [tipo, setTipo] = useState<UserRole>(initialTipo);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [telefone, setTelefone] = useState("");
  const [endereco, setEndereco] = useState("");

  // Campos exclusivos de Voluntário
  const [cpf, setCpf] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");

  // Campos exclusivos de ONG
  const [cnpj, setCnpj] = useState("");
  const [descricao, setDescricao] = useState("");

  // Consentimento obrigatório LGPD (RNF03)
  const [aceiteLgpd, setAceiteLgpd] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Array<{ campo: string; mensagem: string }>
  >([]);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors([]);
    setConfirmationMessage(null);

    if (!aceiteLgpd) {
      setError(
        "Você precisa aceitar os Termos de Uso e a Política de Privacidade (LGPD) para concluir o cadastro."
      );
      setSubmitting(false);
      return;
    }

    const payload =
      tipo === "voluntario"
        ? {
            tipo: "voluntario",
            nome,
            email,
            password,
            cpf,
            data_nascimento: dataNascimento,
            telefone: telefone.trim() || null,
            endereco: endereco.trim() || null,
            aceite_lgpd: true,
          }
        : {
            tipo: "ong",
            nome,
            email,
            password,
            cnpj,
            telefone: telefone.trim() || null,
            endereco: endereco.trim() || null,
            descricao: descricao.trim() || null,
            aceite_lgpd: true,
          };

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        if (Array.isArray(data.details)) {
          setFieldErrors(data.details);
        }
        throw new Error(data.error ?? "Não foi possível concluir o cadastro.");
      }

      if (data.requiresEmailConfirmation) {
        setConfirmationMessage(
          `${data.message} Verifique sua caixa de entrada para confirmar o e-mail antes de fazer login.`
        );
        return;
      }

      notifyAuthChanged();
      router.push(tipo === "ong" ? "/ong" : "/vagas");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro inesperado ao cadastrar."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader>
        <h1 className="text-2xl font-bold tracking-tight">Criar conta</h1>
        <CardDescription>
          Escolha seu perfil abaixo para começar a participar da Rede Conecta
          Voluntários.
        </CardDescription>

        {/* Seletor acessível de perfil (Voluntário vs ONG) */}
        <div
          role="tablist"
          aria-label="Tipo de cadastro"
          className="mt-4 grid grid-cols-2 gap-2 rounded-lg border bg-muted p-1"
        >
          <button
            type="button"
            role="tab"
            id="tab-cadastro-voluntario"
            aria-selected={tipo === "voluntario"}
            onClick={() => {
              setTipo("voluntario");
              setError(null);
              setFieldErrors([]);
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors ${
              tipo === "voluntario"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-foreground hover:bg-card"
            }`}
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>Sou Voluntário</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-cadastro-ong"
            aria-selected={tipo === "ong"}
            onClick={() => {
              setTipo("ong");
              setError(null);
              setFieldErrors([]);
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-semibold transition-colors ${
              tipo === "ong"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-foreground hover:bg-card"
            }`}
          >
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>Sou ONG</span>
          </button>
        </div>
      </CardHeader>

      <CardContent>
        {confirmationMessage ? (
          <div className="space-y-4">
            <Alert variant="success" role="status">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <p>{confirmationMessage}</p>
            </Alert>
            <Link
              href="/login"
              className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Ir para o Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive" role="alert">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-medium">{error}</p>
                  {fieldErrors.length > 0 && (
                    <ul className="list-disc pl-4 text-xs">
                      {fieldErrors.map((item, idx) => (
                        <li key={`${item.campo}-${idx}`}>{item.mensagem}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="cadastro-nome">
                {tipo === "ong" ? "Nome da Instituição *" : "Nome completo *"}
              </Label>
              <Input
                id="cadastro-nome"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder={
                  tipo === "ong"
                    ? "Ex.: Instituto Mãos Solidárias"
                    : "Ex.: Ana Beatriz Silva"
                }
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cadastro-email">E-mail *</Label>
                <Input
                  id="cadastro-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contato@exemplo.com"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cadastro-password">
                  Senha (mín. 8 caracteres) *
                </Label>
                <Input
                  id="cadastro-password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Crie uma senha segura"
                />
              </div>
            </div>

            {tipo === "voluntario" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="cadastro-cpf">CPF (11 dígitos) *</Label>
                  <Input
                    id="cadastro-cpf"
                    inputMode="numeric"
                    required
                    value={cpf}
                    onChange={(e) => setCpf(e.target.value)}
                    placeholder="000.000.000-00"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cadastro-nascimento">
                    Data de nascimento *
                  </Label>
                  <Input
                    id="cadastro-nascimento"
                    type="date"
                    required
                    value={dataNascimento}
                    onChange={(e) => setDataNascimento(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="cadastro-cnpj">CNPJ (14 dígitos) *</Label>
                <Input
                  id="cadastro-cnpj"
                  inputMode="numeric"
                  required
                  value={cnpj}
                  onChange={(e) => setCnpj(e.target.value)}
                  placeholder="00.000.000/0001-00"
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cadastro-telefone">Telefone / WhatsApp</Label>
                <Input
                  id="cadastro-telefone"
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(81) 99999-0000"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cadastro-endereco">Endereço / Bairro</Label>
                <Input
                  id="cadastro-endereco"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Ex.: Boa Vista, Recife/PE"
                />
              </div>
            </div>

            {tipo === "ong" && (
              <div className="space-y-1.5">
                <Label htmlFor="cadastro-descricao">
                  Descrição da instituição
                </Label>
                <Textarea
                  id="cadastro-descricao"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Descreva a causa social e as principais atividades da ONG..."
                />
              </div>
            )}

            {/* Checkbox obrigatório de aceite dos Termos e LGPD (RNF03) */}
            <div className="rounded-lg border bg-muted/50 p-4">
              <label
                htmlFor="checkbox-aceite-lgpd"
                className="flex cursor-pointer items-start gap-3 text-sm"
              >
                <input
                  id="checkbox-aceite-lgpd"
                  type="checkbox"
                  checked={aceiteLgpd}
                  onChange={(e) => setAceiteLgpd(e.target.checked)}
                  required
                  className="mt-1 h-4 w-4 shrink-0 rounded border-input accent-primary"
                />
                <span className="leading-relaxed text-foreground">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <ShieldCheck
                      className="h-4 w-4 text-primary"
                      aria-hidden="true"
                    />
                    Aceito os Termos de Uso e a Política de Privacidade (LGPD) *
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Concordo com o uso dos meus dados exclusivamente para a
                    conexão entre voluntários e ONGs na plataforma. Para sua
                    segurança, a data, a hora e o IP deste aceite serão
                    registrados.
                  </span>
                </span>
              </label>
            </div>

            <Button
              type="submit"
              id="btn-cadastro-submit"
              disabled={submitting}
              className="w-full"
              size="lg"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>
                {submitting
                  ? "Criando conta..."
                  : tipo === "ong"
                    ? "Cadastrar ONG"
                    : "Cadastrar como Voluntário"}
              </span>
            </Button>
          </form>
        )}

        <div className="mt-6 border-t pt-4 text-center text-sm text-muted-foreground">
          Já possui uma conta?{" "}
          <Link
            href="/login"
            className="font-semibold text-primary hover:underline"
          >
            Entrar agora
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
