"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  ClipboardList,
  Clock,
  Lock,
  Pencil,
  PlusCircle,
  Trash2,
  Users,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusVagaBadge } from "@/components/vagas/status-badge";
import { formatDatePtBr } from "@/lib/client-auth";
import type { Ong, VagaDetalhada } from "@/types";

interface CandidaturaResumoOng {
  id_candidatura: number;
  status: { descricao: string } | null;
  vaga: { id_vaga: number } | null;
  sla_vencido: boolean;
}

export function PainelOngClient() {
  const [ong, setOng] = useState<Ong | null>(null);
  const [vagas, setVagas] = useState<VagaDetalhada[]>([]);
  const [candidaturas, setCandidaturas] = useState<CandidaturaResumoOng[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ongRes, vagasRes, candRes] = await Promise.all([
        fetch("/api/ongs/me", { cache: "no-store" }),
        fetch("/api/vagas?minhas=true", { cache: "no-store" }),
        fetch("/api/candidaturas", { cache: "no-store" }),
      ]);

      const [ongData, vagasData, candData] = await Promise.all([
        ongRes.json(),
        vagasRes.json(),
        candRes.json(),
      ]);

      if (!ongRes.ok) {
        throw new Error(
          ongData.error ?? "Acesso restrito a instituições autenticadas."
        );
      }

      setOng(ongData.ong ?? null);
      setVagas(vagasRes.ok ? (vagasData.vagas ?? []) : []);
      setCandidaturas(candRes.ok ? (candData.candidaturas ?? []) : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao carregar o painel da ONG."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleExcluirVaga(vaga: VagaDetalhada) {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir a vaga "${vaga.titulo}"? Esta ação também remove candidaturas vinculadas.`
    );
    if (!confirmed) return;

    setDeletingId(vaga.id_vaga);
    setFeedback(null);
    setError(null);

    try {
      const response = await fetch(`/api/vagas/${vaga.id_vaga}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Não foi possível excluir a vaga.");
      }

      setVagas((prev) => prev.filter((item) => item.id_vaga !== vaga.id_vaga));
      setFeedback(`Vaga "${vaga.titulo}" removida com sucesso.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao excluir vaga.");
    } finally {
      setDeletingId(null);
    }
  }

  const vagasAbertas = vagas.filter((v) => v.status_vaga === "Aberta").length;
  const vagasPreenchidas = vagas.filter(
    (v) => v.status_vaga === "Preenchida"
  ).length;
  const candidaturasEmAnalise = candidaturas.filter(
    (c) => c.status?.descricao === "Em análise"
  ).length;
  const candidaturasSlaVencido = candidaturas.filter(
    (c) => c.sla_vencido
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Painel da ONG{ong ? ` — ${ong.nome}` : ""}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Publique oportunidades parametrizadas e realize a triagem dos
            voluntários dentro do SLA de 7 dias úteis.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/ong/candidaturas"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium hover:bg-accent"
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            <span>Triagem ({candidaturasEmAnalise})</span>
          </Link>
          <Link
            href="/ong/vagas/nova"
            id="btn-nova-vaga"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Publicar Nova Vaga</span>
          </Link>
        </div>
      </div>

      {/* Alerta visual de SLA vencido (RN02) */}
      {candidaturasSlaVencido > 0 && (
        <Alert variant="warning" role="alert">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-warning"
            aria-hidden="true"
          />
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold">
                Atenção: {candidaturasSlaVencido}{" "}
                {candidaturasSlaVencido === 1
                  ? "candidatura ultrapassou"
                  : "candidaturas ultrapassaram"}{" "}
                o prazo de 7 dias úteis (RN02).
              </p>
              <p className="text-xs text-muted-foreground">
                Atualize o status na tela de triagem para manter o voluntário
                informado.
              </p>
            </div>
            <Link
              href="/ong/candidaturas?status=Em%20an%C3%A1lise"
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-md bg-warning px-3.5 text-xs font-semibold text-warning-foreground hover:opacity-90"
            >
              Revisar agora
            </Link>
          </div>
        </Alert>
      )}

      {/* Métricas objetivas */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <dt className="text-xs text-muted-foreground">Vagas abertas</dt>
          <dd className="mt-1 text-2xl font-bold text-primary">
            {vagasAbertas}
          </dd>
        </Card>
        <Card className="p-4">
          <dt className="text-xs text-muted-foreground">
            Vagas preenchidas (RN03)
          </dt>
          <dd className="mt-1 text-2xl font-bold">{vagasPreenchidas}</dd>
        </Card>
        <Card className="p-4">
          <dt className="text-xs text-muted-foreground">
            Candidaturas em análise
          </dt>
          <dd className="mt-1 text-2xl font-bold">{candidaturasEmAnalise}</dd>
        </Card>
        <Card className="p-4">
          <dt className="text-xs text-muted-foreground">
            SLA vencido (&gt; 7 dias úteis)
          </dt>
          <dd
            className={`mt-1 text-2xl font-bold ${
              candidaturasSlaVencido > 0 ? "text-destructive" : "text-success"
            }`}
          >
            {candidaturasSlaVencido}
          </dd>
        </Card>
      </dl>

      {feedback && (
        <Alert variant="success" role="status">
          <p>{feedback}</p>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error}</p>
        </Alert>
      )}

      {/* Lista de Vagas da ONG */}
      <section aria-labelledby="titulo-minhas-vagas" className="space-y-4">
        <h2
          id="titulo-minhas-vagas"
          className="text-lg font-bold tracking-tight sm:text-xl"
        >
          Minhas Vagas ({vagas.length})
        </h2>

        {loading ? (
          <div
            aria-busy="true"
            className="grid gap-4 md:grid-cols-2"
          >
            {[1, 2].map((item) => (
              <div
                key={item}
                className="h-56 animate-pulse rounded-lg border bg-card"
              />
            ))}
          </div>
        ) : vagas.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <h3 className="text-base font-semibold">
                Nenhuma vaga publicada ainda
              </h3>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Publique sua primeira oportunidade informando competências,
                horários e quantidade de voluntários necessários.
              </p>
              <Link
                href="/ong/vagas/nova"
                className="mt-4 inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Publicar primeira vaga</span>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {vagas.map((vaga) => {
              const preenchidas = vaga.vagas_preenchidas ?? 0;
              const pendentesDaVaga = candidaturas.filter(
                (c) =>
                  c.vaga?.id_vaga === vaga.id_vaga &&
                  c.status?.descricao === "Em análise"
              ).length;

              return (
                <Card key={vaga.id_vaga} className="flex flex-col">
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusVagaBadge status={vaga.status_vaga} />
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {preenchidas} / {vaga.quantidade_vagas} aprovados
                      </span>
                    </div>
                    <CardTitle className="pt-2">{vaga.titulo}</CardTitle>
                    <CardDescription className="line-clamp-2">
                      {vaga.descricao}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex-1 space-y-3">
                    {vaga.status_vaga === "Preenchida" && (
                      <div className="flex items-center gap-2 rounded-md border border-warning bg-warning/10 px-3 py-2 text-xs font-medium text-foreground">
                        <Lock
                          className="h-3.5 w-3.5 shrink-0 text-warning"
                          aria-hidden="true"
                        />
                        <span>
                          Bloqueio automático (RN03): limite de voluntários
                          atingido.
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {vaga.horario} ({vaga.carga_horaria})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        Até {formatDatePtBr(vaga.data_encerramento)}
                      </span>
                    </div>

                    {vaga.competencias.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {vaga.competencias.map((comp) => (
                          <Badge key={comp.id_competencia} variant="outline">
                            {comp.nome}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>

                  <CardFooter className="flex flex-wrap gap-2 border-t pt-4">
                    <Link
                      href={`/ong/candidaturas?vaga_id=${vaga.id_vaga}`}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                    >
                      <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Triagem{" "}
                        {pendentesDaVaga > 0 ? `(${pendentesDaVaga})` : ""}
                      </span>
                    </Link>

                    <Link
                      href={`/ong/vagas/${vaga.id_vaga}/editar`}
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-input bg-card px-3 text-xs font-medium hover:bg-accent"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Editar</span>
                    </Link>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={deletingId === vaga.id_vaga}
                      onClick={() => handleExcluirVaga(vaga)}
                      aria-label={`Excluir vaga ${vaga.titulo}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
