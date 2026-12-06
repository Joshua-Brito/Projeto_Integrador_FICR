"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bell,
  Building2,
  Calendar,
  Clock,
  Search,
  Trash2,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  StatusCandidaturaBadge,
  StatusVagaBadge,
} from "@/components/vagas/status-badge";
import { formatDateTimePtBr } from "@/lib/client-auth";
import type {
  Notificacao,
  OngResumoPublico,
  StatusRegistro,
  StatusVaga,
} from "@/types";

interface MinhaCandidaturaItem {
  id_candidatura: number;
  data_inscricao: string;
  data_ultima_atualizacao: string;
  observacao: string | null;
  status: StatusRegistro | null;
  vaga: {
    id_vaga: number;
    titulo: string;
    horario: string;
    carga_horaria: string;
    status_vaga: StatusVaga;
    ong: OngResumoPublico | null;
  } | null;
  notificacoes: Notificacao[];
}

export function MinhasCandidaturasClient() {
  const [candidaturas, setCandidaturas] = useState<MinhaCandidaturaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelingId, setCancelingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadCandidaturas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/candidaturas", { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Não foi possível carregar suas candidaturas."
        );
      }

      setCandidaturas(data.candidaturas ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao consultar suas candidaturas."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCandidaturas();
  }, [loadCandidaturas]);

  async function handleCancelar(id: number, tituloVaga: string) {
    const confirmed = window.confirm(
      `Deseja cancelar sua candidatura para "${tituloVaga}"?`
    );
    if (!confirmed) return;

    setCancelingId(id);
    setFeedback(null);
    setError(null);

    try {
      const response = await fetch(`/api/candidaturas/${id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Não foi possível cancelar.");
      }

      setCandidaturas((prev) =>
        prev.filter((item) => item.id_candidatura !== id)
      );
      setFeedback("Candidatura cancelada com sucesso.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao cancelar candidatura."
      );
    } finally {
      setCancelingId(null);
    }
  }

  const totalEmAnalise = candidaturas.filter(
    (c) => c.status?.descricao === "Em análise"
  ).length;
  const totalAprovadas = candidaturas.filter(
    (c) => c.status?.descricao === "Aprovada"
  ).length;
  const totalFila = candidaturas.filter(
    (c) => c.status?.descricao === "Fila de espera"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Minhas Candidaturas
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Acompanhe o status em tempo real e o histórico de notificações das
            suas inscrições.
          </p>
        </div>

        <Link
          href="/vagas"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          <span>Explorar mais vagas</span>
        </Link>
      </div>

      {/* Resumo rápido */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <dt className="text-xs text-muted-foreground">Total</dt>
          <dd className="mt-1 text-2xl font-bold">{candidaturas.length}</dd>
        </Card>
        <Card className="p-4">
          <dt className="text-xs text-muted-foreground">Em análise</dt>
          <dd className="mt-1 text-2xl font-bold">{totalEmAnalise}</dd>
        </Card>
        <Card className="p-4">
          <dt className="text-xs text-muted-foreground">Aprovadas</dt>
          <dd className="mt-1 text-2xl font-bold text-success">
            {totalAprovadas}
          </dd>
        </Card>
        <Card className="p-4">
          <dt className="text-xs text-muted-foreground">Fila de espera</dt>
          <dd className="mt-1 text-2xl font-bold text-warning">{totalFila}</dd>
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

      {loading ? (
        <div
          aria-busy="true"
          aria-label="Carregando candidaturas"
          className="space-y-4"
        >
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-44 animate-pulse rounded-lg border bg-card"
            />
          ))}
        </div>
      ) : candidaturas.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <h2 className="text-lg font-semibold">
              Você ainda não possui candidaturas
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Explore o catálogo de vagas abertas e encontre uma causa local
              para apoiar.
            </p>
            <Link
              href="/vagas"
              className="mt-4 inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Ver vagas abertas
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {candidaturas.map((item) => (
            <Card key={item.id_candidatura}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusCandidaturaBadge
                        status={item.status?.descricao ?? "Em análise"}
                      />
                      {item.vaga && (
                        <StatusVagaBadge status={item.vaga.status_vaga} />
                      )}
                    </div>
                    <CardTitle className="pt-1">
                      {item.vaga ? (
                        <Link
                          href={`/vagas/${item.vaga.id_vaga}`}
                          className="hover:underline"
                        >
                          {item.vaga.titulo}
                        </Link>
                      ) : (
                        `Candidatura #${item.id_candidatura}`
                      )}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.vaga?.ong?.nome ?? "ONG parceira"}</span>
                    </CardDescription>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={cancelingId === item.id_candidatura}
                    onClick={() =>
                      handleCancelar(
                        item.id_candidatura,
                        item.vaga?.titulo ?? "esta vaga"
                      )
                    }
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {cancelingId === item.id_candidatura
                        ? "Cancelando..."
                        : "Cancelar"}
                    </span>
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
                  {item.vaga && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.vaga.horario} ({item.vaga.carga_horaria})
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Inscrito em {formatDateTimePtBr(item.data_inscricao)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Última atualização:{" "}
                    {formatDateTimePtBr(item.data_ultima_atualizacao)}
                  </span>
                </div>

                {item.observacao && (
                  <div className="rounded-md border bg-muted/50 p-3 text-sm">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Observação registrada:
                    </p>
                    <p className="mt-1 text-foreground">{item.observacao}</p>
                  </div>
                )}

                {item.notificacoes.length > 0 && (
                  <div className="space-y-2 border-t pt-3">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                      <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Histórico de avisos ({item.notificacoes.length})</span>
                    </p>
                    <ul className="space-y-1.5 text-xs">
                      {item.notificacoes.map((notif) => (
                        <li
                          key={notif.id_notificacao}
                          className="rounded-md bg-muted/60 px-3 py-2 text-foreground"
                        >
                          <p>{notif.mensagem}</p>
                          <span className="mt-1 block text-[11px] text-muted-foreground">
                            {formatDateTimePtBr(notif.data_envio)} •{" "}
                            {notif.status_envio}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
