"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Check, Save } from "lucide-react";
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
import type { Competencia, StatusVaga } from "@/types";

interface VagaFormProps {
  mode: "create" | "edit";
  vagaId?: string;
}

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function VagaForm({ mode, vagaId }: VagaFormProps) {
  const router = useRouter();
  const [competencias, setCompetencias] = useState<Competencia[]>([]);
  const [loadingInit, setLoadingInit] = useState(mode === "edit");

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [quantidadeVagas, setQuantidadeVagas] = useState("3");
  const [cargaHoraria, setCargaHoraria] = useState("");
  const [horario, setHorario] = useState("");
  const [dataPublicacao, setDataPublicacao] = useState(getTodayDateString());
  const [dataEncerramento, setDataEncerramento] = useState("");
  const [statusVaga, setStatusVaga] = useState<StatusVaga>("Aberta");
  const [selectedCompIds, setSelectedCompIds] = useState<number[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Array<{ campo: string; mensagem: string }>
  >([]);

  useEffect(() => {
    async function loadInitial() {
      try {
        const compRes = await fetch("/api/competencias");
        if (compRes.ok) {
          const compData = await compRes.json();
          setCompetencias(compData.competencias ?? []);
        }

        if (mode === "edit" && vagaId) {
          const vagaRes = await fetch(`/api/vagas/${vagaId}`, {
            cache: "no-store",
          });
          const vagaData = await vagaRes.json();
          if (!vagaRes.ok) {
            throw new Error(vagaData.error ?? "Vaga não encontrada.");
          }
          const v = vagaData.vaga;
          setTitulo(v.titulo ?? "");
          setDescricao(v.descricao ?? "");
          setQuantidadeVagas(String(v.quantidade_vagas ?? 1));
          setCargaHoraria(v.carga_horaria ?? "");
          setHorario(v.horario ?? "");
          setDataPublicacao(v.data_publicacao ?? getTodayDateString());
          setDataEncerramento(v.data_encerramento ?? "");
          setStatusVaga(v.status_vaga ?? "Aberta");
          setSelectedCompIds(
            (v.competencias ?? []).map((c: Competencia) => c.id_competencia)
          );
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Erro ao carregar dados do formulário."
        );
      } finally {
        setLoadingInit(false);
      }
    }

    void loadInitial();
  }, [mode, vagaId]);

  function toggleCompetencia(id: number) {
    setSelectedCompIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors([]);

    const payload = {
      titulo,
      descricao,
      quantidade_vagas: Number(quantidadeVagas),
      carga_horaria: cargaHoraria,
      horario,
      data_publicacao: dataPublicacao,
      data_encerramento: dataEncerramento,
      competencia_ids: selectedCompIds,
      ...(mode === "edit" ? { status_vaga: statusVaga } : {}),
    };

    try {
      const endpoint =
        mode === "edit" && vagaId ? `/api/vagas/${vagaId}` : "/api/vagas";
      const method = mode === "edit" ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        if (Array.isArray(data.details)) {
          setFieldErrors(data.details);
        }
        throw new Error(data.error ?? "Não foi possível salvar a vaga.");
      }

      router.push("/ong");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erro inesperado ao salvar vaga."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingInit) {
    return (
      <div
        aria-busy="true"
        className="mx-auto h-96 max-w-2xl animate-pulse rounded-lg border bg-card"
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/ong"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Voltar para o Painel da ONG</span>
      </Link>

      <Card>
        <CardHeader>
          <h1 className="text-2xl font-bold tracking-tight">
            {mode === "edit" ? "Editar Vaga" : "Publicar Nova Vaga"}
          </h1>
          <CardDescription>
            Defina competências, horários, carga horária e quantidade de
            voluntários (RF01). Quando o limite de aprovados for atingido, a
            vaga será bloqueada automaticamente como Preenchida (RN03).
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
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
              <Label htmlFor="vaga-titulo">Título da vaga *</Label>
              <Input
                id="vaga-titulo"
                required
                minLength={3}
                maxLength={120}
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex.: Apoio na Cozinha Comunitária"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="vaga-descricao">
                Descrição das atividades *
              </Label>
              <Textarea
                id="vaga-descricao"
                required
                minLength={10}
                maxLength={4000}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Explique o que o voluntário fará, perfil esperado e orientações iniciais..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="vaga-quantidade">Qtd. de vagas *</Label>
                <Input
                  id="vaga-quantidade"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={quantidadeVagas}
                  onChange={(e) => setQuantidadeVagas(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="vaga-carga-horaria">Carga horária *</Label>
                <Input
                  id="vaga-carga-horaria"
                  required
                  maxLength={50}
                  value={cargaHoraria}
                  onChange={(e) => setCargaHoraria(e.target.value)}
                  placeholder="Ex.: 4h/semana"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="vaga-horario">Horário *</Label>
                <Input
                  id="vaga-horario"
                  required
                  maxLength={100}
                  value={horario}
                  onChange={(e) => setHorario(e.target.value)}
                  placeholder="Ex.: Sábados, 08h às 12h"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="vaga-data-publicacao">
                  Data de publicação *
                </Label>
                <Input
                  id="vaga-data-publicacao"
                  type="date"
                  required
                  value={dataPublicacao}
                  onChange={(e) => setDataPublicacao(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="vaga-data-encerramento">
                  Data de encerramento *
                </Label>
                <Input
                  id="vaga-data-encerramento"
                  type="date"
                  required
                  min={dataPublicacao}
                  value={dataEncerramento}
                  onChange={(e) => setDataEncerramento(e.target.value)}
                />
              </div>
            </div>

            {mode === "edit" && (
              <div className="space-y-1.5">
                <Label htmlFor="vaga-status">Status da vaga</Label>
                <select
                  id="vaga-status"
                  value={statusVaga}
                  onChange={(e) => setStatusVaga(e.target.value as StatusVaga)}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="Aberta">Aberta</option>
                  <option value="Preenchida">Preenchida</option>
                  <option value="Encerrada">Encerrada</option>
                </select>
              </div>
            )}

            {/* Seleção acessível de competências */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-foreground">
                Competências desejadas (opcional)
              </legend>
              <p className="text-xs text-muted-foreground">
                Selecione as habilidades que ajudam na triagem dos voluntários.
              </p>

              {competencias.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Nenhuma competência cadastrada no catálogo.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 pt-1">
                  {competencias.map((comp) => {
                    const selected = selectedCompIds.includes(
                      comp.id_competencia
                    );
                    return (
                      <button
                        key={comp.id_competencia}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleCompetencia(comp.id_competencia)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-card text-foreground hover:bg-accent"
                        }`}
                      >
                        {selected && (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{comp.nome}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </fieldset>

            <div className="flex flex-wrap justify-end gap-3 border-t pt-4">
              <Link
                href="/ong"
                className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-card px-4 text-sm font-medium hover:bg-accent"
              >
                Cancelar
              </Link>
              <Button
                type="submit"
                id="btn-salvar-vaga"
                disabled={submitting}
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                <span>
                  {submitting
                    ? "Salvando..."
                    : mode === "edit"
                      ? "Salvar alterações"
                      : "Publicar vaga"}
                </span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
