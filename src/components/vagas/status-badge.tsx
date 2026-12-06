import {
  CheckCircle2,
  Clock,
  Hourglass,
  Lock,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { StatusCandidatura, StatusVaga } from "@/types";

export function StatusVagaBadge({ status }: { status: StatusVaga }) {
  if (status === "Aberta") {
    return (
      <Badge variant="success">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        <span>Aberta</span>
      </Badge>
    );
  }

  if (status === "Preenchida") {
    return (
      <Badge variant="warning">
        <Lock className="h-3 w-3" aria-hidden="true" />
        <span>Preenchida</span>
      </Badge>
    );
  }

  return (
    <Badge variant="secondary">
      <XCircle className="h-3 w-3" aria-hidden="true" />
      <span>Encerrada</span>
    </Badge>
  );
}

export function StatusCandidaturaBadge({
  status,
}: {
  status: StatusCandidatura | string;
}) {
  switch (status) {
    case "Aprovada":
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          <span>Aprovada</span>
        </Badge>
      );
    case "Rejeitada":
      return (
        <Badge variant="destructive">
          <XCircle className="h-3 w-3" aria-hidden="true" />
          <span>Rejeitada</span>
        </Badge>
      );
    case "Fila de espera":
      return (
        <Badge variant="warning">
          <Hourglass className="h-3 w-3" aria-hidden="true" />
          <span>Fila de espera</span>
        </Badge>
      );
    default:
      return (
        <Badge variant="secondary">
          <Clock className="h-3 w-3" aria-hidden="true" />
          <span>Em análise</span>
        </Badge>
      );
  }
}
