"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Calendar,
  Clock,
  Filter,
  Search,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusVagaBadge } from "@/components/vagas/status-badge";
import { formatDatePtBr } from "@/lib/client-auth";
import type { Competencia, VagaDetalhada } from "@/types";

export function VagasCatalogo() {
  const [vagas, setVagas] = useState<VagaDetalhada[]>([]);
  const [competencias, setCompetencias] = useState<Competencia[]>([]);
  const [busca, setBusca] = useState("");
  const [competenciaId, setCompetenciaId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadCompetencias() {
      try {
        const res = await fetch("/api/competencias");
        if (res.ok) {
          const data = await res.json();
          setCompetencias(data.competencias ?? []);
        }
      } catch {
        // Silencioso: filtro por competência continua opcional
      }
    }
    void loadCompetencias();
  }, []);

  const loadVagas = useCallback(async (q: string, compId: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (compId) params.set("competencia_id", compId);

      const url = params.toString()
        ? `/api/vagas?${params.toString()}`
        : "/api/vagas";
      const response = await fetch(url, { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "Não foi possível carregar as vagas.");
      }

      setVagas(data.vagas ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Erro ao consultar vagas disponíveis."
      );
      setVagas([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadVagas(busca, competenciaId);
    }, 220);
    return () => clearTimeout(timer);
  }, [busca, competenciaId, loadVagas]);

  function handleClearFilters() {
    setBusca("");
    setCompetenciaId("");
  }

  return (
    <section aria-labelledby="titulo-catalogo-vagas" className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="titulo-catalogo-vagas"
            className="text-xl font-bold tracking-tight sm:text-2xl"
          >
            Vagas abertas de voluntariado
          </h2>
          <p className="text-sm text-muted-foreground">
            Escolha uma oportunidade, confira os detalhes e confirme sua
            inscrição em até 3 cliques.
          </p>
        </div>
        {!loading && !error && (
          <p className="text-sm font-medium text-muted-foreground">
            {vagas.length}{" "}
            {vagas.length === 1 ? "vaga disponível" : "vagas disponíveis"}
          </p>
        )}
      </div>

      {/* Filtros leves mobile-first */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadVagas(busca, competenciaId);
        }}
        className="grid gap-4 rounded-lg border bg-card p-4 shadow-xs sm:grid-cols-12"
      >
        <div className="space-y-1.5 sm:col-span-6">
          <Label htmlFor="filtro-busca-vagas">Buscar por palavra-chave</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="filtro-busca-vagas"
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Ex.: cozinha, reforço escolar, logística..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="space-y-1.5 sm:col-span-4">
          <Label htmlFor="filtro-competencia-vagas">
            Filtrar por competência
          </Label>
          <div className="relative">
            <Filter
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <select
              id="filtro-competencia-vagas"
              value={competenciaId}
              onChange={(e) => setCompetenciaId(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Todas as competências</option>
              {competencias.map((comp) => (
                <option key={comp.id_competencia} value={comp.id_competencia}>
                  {comp.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-end sm:col-span-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClearFilters}
            disabled={!busca && !competenciaId}
            className="w-full"
          >
            Limpar
          </Button>
        </div>
      </form>

      {/* Estados de carregamento, erro e vazio */}
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">Não foi possível carregar as vagas</p>
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
        </Alert>
      )}

      {loading ? (
        <div
          aria-busy="true"
          aria-label="Carregando vagas disponíveis"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-64 animate-pulse rounded-lg border bg-card p-6"
            />
          ))}
        </div>
      ) : vagas.length === 0 && !error ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Search
              className="mb-3 h-8 w-8 text-muted-foreground"
              aria-hidden="true"
            />
            <h3 className="text-base font-semibold">
              Nenhuma vaga encontrada com esses filtros
            </h3>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Tente limpar a busca ou escolher outra competência para explorar
              todas as oportunidades abertas.
            </p>
            {(busca || competenciaId) && (
              <Button
                variant="outline"
                onClick={handleClearFilters}
                className="mt-4"
              >
                Ver todas as vagas abertas
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {vagas.map((vaga) => {
            const preenchidas = vaga.vagas_preenchidas ?? 0;
            const restantes = Math.max(0, vaga.quantidade_vagas - preenchidas);

            return (
              <Card
                key={vaga.id_vaga}
                className="flex flex-col transition-shadow hover:shadow-md"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <StatusVagaBadge status={vaga.status_vaga} />
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {restantes}{" "}
                      {restantes === 1 ? "vaga restante" : "vagas restantes"}
                    </span>
                  </div>
                  <CardTitle className="pt-2">{vaga.titulo}</CardTitle>
                  <CardDescription className="flex items-center gap-1.5">
                    <Building2
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {vaga.ong?.nome ?? "ONG parceira"}
                    </span>
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex-1 space-y-4">
                  <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {vaga.descricao}
                  </p>

                  <dl className="space-y-1.5 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                      <dt className="sr-only">Horário e carga horária</dt>
                      <dd>
                        {vaga.horario} ({vaga.carga_horaria})
                      </dd>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                      <dt className="sr-only">Encerramento</dt>
                      <dd>
                        Inscrições até {formatDatePtBr(vaga.data_encerramento)}
                      </dd>
                    </div>
                  </dl>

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

                <CardFooter className="border-t pt-4">
                  <Link
                    href={`/vagas/${vaga.id_vaga}`}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    <span>Ver detalhes e candidatar-se</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
