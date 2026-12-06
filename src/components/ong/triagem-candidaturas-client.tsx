"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Hourglass,
  Lock,
  Mail,
  Phone,
  XCircle,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  StatusCandidaturaBadge,
  StatusVagaBadge,
} from "@/components/vagas/status-badge";
import { formatDateTimePtBr } from "@/lib/client-auth";
import type {
  StatusCandidatura,
  StatusRegistro,
  StatusVaga,
  VagaDetalhada,
} from "@/types";

interface CandidaturaTriagemItem {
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
    quantidade_vagas: number;
  } | null;
  voluntario?: {
    id_voluntario: number;
    nome: string;
    email: string;
    telefone: string | null;
    data_nascimento: string;
  } | null;
  dias_uteis_aguardando: number;
  sla_vencido: boolean;
}

export function TriagemCandidaturasClient() {
  const searchParams = useSearchParams();
  const initialVagaId = searchParams.get("vaga_id") ?? "";
  const initialStatus = searchParams.get("status") ?? "";

  const [vagas, setVagas] = useState<VagaDetalhada[]>([]);
  const [candidaturas, setCandidaturas] = useState<CandidaturaTriagemItem[]>(
    []
  );
  const [filtroVagaId, setFiltroVagaId] = useState(initialVagaId);
  const [filtroStatus, setFiltroStatus] = useState(initialStatus);
  const [observacoes, setObservacoes] = useState<Record<number, string>>({});

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    async function loadMinhasVagas() {
      try {
        const res = await fetch("/api/vagas?minhas=true", {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          setVagas(data.vagas ?? []);
        }
      } catch {
        // noop
      }
    }
    void loadMinhasVagas();
  }, []);

  const loadCandidaturas = useCallback(async (vagaId: string, status: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (vagaId) params.set("vaga_id", vagaId);
      if (status) params.set("status", status);

      const url = params.toString()
        ? `/api/candidaturas?${params.toString()}`
        : "/api/candidaturas";
      const response = await fetch(url, { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ?? "Não foi possível carregar as candidaturas."
        );
      }

      setCandidaturas(data.candidaturas ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao consultar candidaturas para triagem."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCandidaturas(filtroVagaId, filtroStatus);
  }, [filtroVagaId, filtroStatus, loadCandidaturas]);

  async function handleTriagem(
    item: CandidaturaTriagemItem,
    novoStatus: StatusCandidatura
  ) {
    setUpdatingId(item.id_candidatura);
    setError(null);
    setFeedback(null);

    try {
      const obs = observacoes[item.id_candidatura]?.trim();
      const response = await fetch(`/api/candidaturas/${item.id_candidatura}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: novoStatus,
          ...(obs ? { observacao: obs } : {}),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ?? "Não foi possível atualizar o status da candidatura."
        );
      }

      const avisoNotif = data.notificacao?.fallback
        ? " Voluntário notificado (fallback local registrado no banco)."
        : " E-mail automático enviado ao voluntário (RF03).";

      setFeedback(`${data.message}${avisoNotif}`);

      // Recarrega lista para refletir atualização de status e eventual bloqueio RN03 da vaga
      await loadCandidaturas(filtroVagaId, filtroStatus);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro ao processar triagem."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/ong"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Voltar para o Painel da ONG</span>
        </Link>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Triagem de Candidaturas
        </h1>
        <p className="text-sm text-muted-foreground">
          Aprove, coloque em fila de espera ou rejeite candidatos com um clique
          (RF02). Cada mudança dispara aviso automático ao voluntário (RF03).
        </p>
      </div>

      {/* Filtros de Triagem */}
      <div className="grid gap-4 rounded-lg border bg-card p-4 shadow-xs sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="triagem-filtro-vaga">Filtrar por vaga</Label>
          <select
            id="triagem-filtro-vaga"
            value={filtroVagaId}
            onChange={(e) => setFiltroVagaId(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Todas as minhas vagas</option>
            {vagas.map((vaga) => (
              <option key={vaga.id_vaga} value={vaga.id_vaga}>
                {vaga.titulo} ({vaga.status_vaga})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="triagem-filtro-status">Filtrar por status</Label>
          <select
            id="triagem-filtro-status"
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Todos os status</option>
            <option value="Em análise">Em análise</option>
            <option value="Aprovada">Aprovada</option>
            <option value="Fila de espera">Fila de espera</option>
            <option value="Rejeitada">Rejeitada</option>
          </select>
        </div>
      </div>

      {feedback && (
        <Alert variant="success" role="status">
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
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
        <div aria-busy="true" className="space-y-4">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-52 animate-pulse rounded-lg border bg-card"
            />
          ))}
        </div>
      ) : candidaturas.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <h2 className="text-base font-semibold">
              Nenhuma candidatura encontrada
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ajuste os filtros acima ou aguarde novas inscrições nas suas vagas
              abertas.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {candidaturas.map((item) => {
            const statusAtual = item.status?.descricao ?? "Em análise";
            const vagaPreenchida = item.vaga?.status_vaga === "Preenchida";
            const isUpdating = updatingId === item.id_candidatura;
            const bloquearAprovar =
              isUpdating || statusAtual === "Aprovada" || vagaPreenchida;

            return (
              <Card
                key={item.id_candidatura}
                className={
                  item.sla_vencido ? "border-warning" : undefined
                }
              >
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusCandidaturaBadge status={statusAtual} />
                    {item.vaga && (
                      <StatusVagaBadge status={item.vaga.status_vaga} />
                    )}

                    {/* Badge visual de alerta SLA > 7 dias úteis (RN02) */}
                    {item.sla_vencido && (
                      <Badge variant="destructive">
                        <AlertTriangle
                          className="h-3 w-3"
                          aria-hidden="true"
                        />
                        <span>
                          SLA vencido ({item.dias_uteis_aguardando} dias úteis)
                        </span>
                      </Badge>
                    )}

                    {/* Badge visual de bloqueio automático (RN03) */}
                    {vagaPreenchida && (
                      <Badge variant="warning">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>Vaga Preenchida (RN03)</span>
                      </Badge>
                    )}
                  </div>

                  <CardTitle className="pt-2">
                    {item.voluntario?.nome ??
                      `Candidatura #${item.id_candidatura}`}
                  </CardTitle>
                  <CardDescription>
                    Vaga: <strong>{item.vaga?.titulo ?? "—"}</strong>
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
                    {item.voluntario?.email && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.voluntario.email}
                      </span>
                    )}
                    {item.voluntario?.telefone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.voluntario.telefone}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Inscrito em {formatDateTimePtBr(item.data_inscricao)}
                    </span>
                  </div>

                  {item.observacao && (
                    <div className="rounded-md border bg-muted/50 p-3 text-sm">
                      <p className="text-xs font-semibold text-muted-foreground">
                        Observação atual:
                      </p>
                      <p className="mt-1">{item.observacao}</p>
                    </div>
                  )}

                  {vagaPreenchida && statusAtual !== "Aprovada" && (
                    <Alert variant="warning">
                      <Lock
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <p className="text-xs">
                        Esta vaga atingiu o limite de aprovados (RN03). Novas
                        aprovações estão bloqueadas; você pode mover o candidato
                        para <strong>Fila de espera</strong> ou{" "}
                        <strong>Rejeitar</strong>.
                      </p>
                    </Alert>
                  )}

                  {/* Campo rápido de mensagem/feedback + botões de triagem RF02 */}
                  <div className="space-y-3 border-t pt-4">
                    <div className="space-y-1">
                      <Label
                        htmlFor={`obs-triagem-${item.id_candidatura}`}
                        className="text-xs"
                      >
                        Mensagem opcional para enviar ao voluntário no aviso
                      </Label>
                      <Input
                        id={`obs-triagem-${item.id_candidatura}`}
                        value={observacoes[item.id_candidatura] ?? ""}
                        onChange={(e) =>
                          setObservacoes((prev) => ({
                            ...prev,
                            [item.id_candidatura]: e.target.value,
                          }))
                        }
                        placeholder="Ex.: Seja bem-vindo(a)! Nos encontramos sábado às 08h."
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        disabled={bloquearAprovar}
                        onClick={() => handleTriagem(item, "Aprovada")}
                        className="bg-success text-success-foreground hover:bg-success/90"
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {vagaPreenchida && statusAtual !== "Aprovada"
                            ? "Aprovar (Vaga Preenchida)"
                            : "Aprovar"}
                        </span>
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isUpdating || statusAtual === "Fila de espera"}
                        onClick={() => handleTriagem(item, "Fila de espera")}
                      >
                        <Hourglass className="h-4 w-4" aria-hidden="true" />
                        <span>Fila de Espera</span>
                      </Button>

                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={isUpdating || statusAtual === "Rejeitada"}
                        onClick={() => handleTriagem(item, "Rejeitada")}
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        <span>Rejeitar</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
