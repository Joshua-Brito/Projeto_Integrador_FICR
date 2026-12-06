"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Send,
  Users,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusVagaBadge } from "@/components/vagas/status-badge";
import { formatDatePtBr } from "@/lib/client-auth";
import type { UserRole, VagaDetalhada } from "@/types";

interface VagaDetalheClientProps {
  vagaId: string;
}

export function VagaDetalheClient({ vagaId }: VagaDetalheClientProps) {
  const [vaga, setVaga] = useState<VagaDetalhada | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [observacao, setObservacao] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const [vagaRes, meRes] = await Promise.all([
          fetch(`/api/vagas/${vagaId}`, { cache: "no-store" }),
          fetch("/api/auth/me", { cache: "no-store" }),
        ]);

        const vagaData = await vagaRes.json();
        if (!vagaRes.ok) {
          throw new Error(vagaData.error ?? "Vaga não encontrada.");
        }
        setVaga(vagaData.vaga);

        if (meRes.ok) {
          const meData = await meRes.json();
          setUserRole(meData.role ?? null);
        } else {
          setUserRole(null);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Erro ao carregar vaga."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadData();
  }, [vagaId]);

  async function handleCandidatar(e: React.FormEvent) {
    e.preventDefault();
    if (!vaga) return;

    setSubmitting(true);
    setFeedbackError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch("/api/candidaturas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vaga_id_vaga: vaga.id_vaga,
          observacao: observacao.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Não foi possível enviar sua candidatura.");
      }

      const avisoFallback = data.notificacao?.fallback
        ? " (Em ambiente local, a notificação foi registrada no histórico e no log do servidor.)"
        : "";
      setSuccessMessage(`${data.message}${avisoFallback}`);
      setObservacao("");
    } catch (err) {
      setFeedbackError(
        err instanceof Error
          ? err.message
          : "Erro inesperado ao enviar candidatura."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Carregando vaga">
        <div className="h-8 w-40 animate-pulse rounded-md bg-muted" />
        <div className="h-72 animate-pulse rounded-lg border bg-card" />
      </div>
    );
  }

  if (error || !vaga) {
    return (
      <div className="space-y-4">
        <Link
          href="/vagas"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para o catálogo</span>
        </Link>
        <Alert variant="destructive" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">Vaga indisponível</p>
            <p className="text-xs text-muted-foreground">
              {error ?? "Não foi possível localizar esta oportunidade."}
            </p>
          </div>
        </Alert>
      </div>
    );
  }

  const preenchidas = vaga.vagas_preenchidas ?? 0;
  const percentual = Math.min(
    100,
    Math.round((preenchidas / Math.max(1, vaga.quantidade_vagas)) * 100)
  );
  const vagaBloqueada = vaga.status_vaga !== "Aberta";

  return (
    <div className="space-y-6">
      <Link
        href="/vagas"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Voltar para o catálogo de vagas</span>
      </Link>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Detalhes principais da vaga */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusVagaBadge status={vaga.status_vaga} />
              <span className="text-xs text-muted-foreground">
                Publicada em {formatDatePtBr(vaga.data_publicacao)}
              </span>
            </div>
            <h1 className="pt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {vaga.titulo}
            </h1>
            <CardDescription className="flex items-center gap-1.5 text-sm">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{vaga.ong?.nome ?? "ONG parceira"}</span>
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Sobre a atividade
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground sm:text-base">
                {vaga.descricao}
              </p>
            </div>

            <dl className="grid gap-3 rounded-lg border bg-muted/50 p-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Horário e carga horária
                  </dt>
                  <dd className="font-medium">
                    {vaga.horario} ({vaga.carga_horaria})
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Encerramento das inscrições
                  </dt>
                  <dd className="font-medium">
                    {formatDatePtBr(vaga.data_encerramento)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 sm:col-span-2">
                <Users
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <div className="w-full">
                  <div className="flex items-center justify-between text-xs">
                    <dt className="text-muted-foreground">
                      Preenchimento das vagas
                    </dt>
                    <dd className="font-semibold text-foreground">
                      {preenchidas} de {vaga.quantidade_vagas} aprovados
                    </dd>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={percentual}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Percentual de vagas preenchidas"
                    className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-secondary"
                  >
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${percentual}%` }}
                    />
                  </div>
                </div>
              </div>

              {vaga.ong?.endereco && (
                <div className="flex items-start gap-2.5 sm:col-span-2">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs text-muted-foreground">Local</dt>
                    <dd className="font-medium">{vaga.ong.endereco}</dd>
                  </div>
                </div>
              )}
            </dl>

            {vaga.competencias.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Competências desejadas
                </h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {vaga.competencias.map((comp) => (
                    <Badge key={comp.id_competencia} variant="outline">
                      {comp.nome}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {vaga.ong?.descricao && (
              <div className="border-t pt-4">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Sobre a instituição
                </h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {vaga.ong.descricao}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cartão de ação: Candidatar-se (Passo 3 de 3 cliques — RNF01) */}
        <Card className="h-fit lg:col-span-5">
          <CardHeader>
            <CardTitle>Quero ser voluntário(a)</CardTitle>
            <CardDescription>
              Confirmação imediata por e-mail (RN01) e retorno garantido em até
              7 dias úteis (RN02).
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {vagaBloqueada ? (
              <Alert variant="warning" role="status">
                <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    Vaga {vaga.status_vaga} (Bloqueada)
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {vaga.status_vaga === "Preenchida"
                      ? "Esta oportunidade atingiu o limite de voluntários aprovados (RN03) e não recebe novas candidaturas."
                      : "Esta oportunidade foi encerrada pela instituição."}
                  </p>
                </div>
              </Alert>
            ) : successMessage ? (
              <div className="space-y-4">
                <Alert variant="success" role="status">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold">Candidatura confirmada!</p>
                    <p className="text-xs">{successMessage}</p>
                  </div>
                </Alert>
                <Link
                  href="/minhas-candidaturas"
                  className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Acompanhar em Minhas Candidaturas
                </Link>
              </div>
            ) : userRole === "voluntario" ? (
              <form onSubmit={handleCandidatar} className="space-y-4">
                {feedbackError && (
                  <Alert variant="destructive" role="alert">
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <p>{feedbackError}</p>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="observacao-candidatura">
                    Mensagem para a ONG (opcional)
                  </Label>
                  <Textarea
                    id="observacao-candidatura"
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    placeholder="Conte brevemente sua disponibilidade ou experiência..."
                    maxLength={1000}
                  />
                </div>

                <Button
                  type="submit"
                  id="btn-confirmar-candidatura"
                  disabled={submitting}
                  className="w-full"
                  size="lg"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? "Enviando candidatura..."
                      : "Confirmar Candidatura"}
                  </span>
                </Button>
              </form>
            ) : userRole === "ong" ? (
              <Alert variant="info">
                <Building2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-2">
                  <p className="font-medium">Você está conectado como ONG.</p>
                  <p className="text-xs text-muted-foreground">
                    Apenas contas de voluntários podem se inscrever em vagas.
                    Para gerenciar suas oportunidades, acesse o Painel da ONG.
                  </p>
                  <Link
                    href="/ong"
                    className="inline-flex text-xs font-semibold text-primary hover:underline"
                  >
                    Ir para o Painel da ONG
                  </Link>
                </div>
              </Alert>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Faça login como voluntário para confirmar sua inscrição com um
                  clique e acompanhar o status em tempo real.
                </p>
                <Link
                  href={`/login?redirect=/vagas/${vaga.id_vaga}`}
                  className="inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Entrar para me candidatar
                </Link>
                <Link
                  href="/cadastro?tipo=voluntario"
                  className="inline-flex h-10 w-full items-center justify-center rounded-md border border-input bg-card px-4 text-sm font-medium hover:bg-accent"
                >
                  Criar conta de voluntário
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
