import { APPLICATION_STATUS } from "./application-status-badge";
import { cn } from "@/lib/utils";

const STATUS_COLORS = {
  pendente: "bg-amber-100 text-amber-900",
  aprovada: "bg-secondary-200 text-secondary-900",
  concluida: "bg-ink-900 text-white",
  rejeitada: "bg-primary-200 text-primary-900",
};

// Situação da solicitação (lista, página da solicitação e página do pet).
export default function ApplicationStatusLabel({ status }) {
  return (
    <span
      className={cn(
        "rounded-md px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap",
        STATUS_COLORS[status] ?? "bg-ink-100 text-ink-900",
      )}
    >
      {APPLICATION_STATUS[status]?.label ?? status}
    </span>
  );
}
