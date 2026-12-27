"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { LIMITS } from "@/convex/lib/limits";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const primaryClass = cn(
  buttonClass,
  "min-h-12 w-full px-5 text-center disabled:opacity-60",
);
const dangerClass = cn(primaryClass, "bg-red-800 hover:bg-red-900");
const outlineClass =
  "border-ink-900 hover:bg-background-100 min-h-12 w-full rounded-[10px] border bg-white px-5 font-semibold transition-colors disabled:opacity-60";
const linkButtonClass = `${textLinkClass} text-primary-700 hover:text-ink-900 self-start disabled:opacity-60`;

// Título e texto do quadro, por situação e por lado.
function panelText(application, pet, isOwner) {
  const { status, closedReason, rejectionReason } = application;

  if (isOwner) {
    switch (status) {
      case "pendente":
        if (pet.adoptionState === "em_processo")
          return {
            title: "Em espera",
            text: "Você já aprovou outra solicitação para este pet. Se a outra adoção não der certo, você pode aprovar esta.",
          };
        if (pet.adoptionState === "adotado")
          return {
            title: "Este pet já foi adotado",
            text: "Não dá mais para aprovar esta solicitação, mas você pode rejeitá-la para avisar a pessoa.",
          };
        return {
          title: "Sua resposta",
          text: "Ao aprovar, você recebe o email e o telefone desta pessoa para combinar a adoção.",
        };
      case "aprovada":
        return {
          title: "Combine a adoção",
          text: "Entre em contato com esta pessoa:",
        };
      case "concluida":
        return {
          title: "Adoção concluída!",
          text: "Obrigado por dar uma nova chance a este pet.",
        };
      case "rejeitada":
        return {
          title: "Você rejeitou esta solicitação",
          text: rejectionReason
            ? `Motivo informado: “${rejectionReason}”`
            : "Você não informou um motivo.",
        };
      case "cancelada":
        return {
          title: "Solicitação cancelada",
          text: "A pessoa desistiu desta solicitação.",
        };
      default:
        return {
          title: "Solicitação encerrada",
          text:
            closedReason === "nao_deu_certo"
              ? "Você informou que a adoção não deu certo."
              : "O pet foi adotado por outra pessoa.",
        };
    }
  }

  switch (status) {
    case "pendente":
      return {
        title: "Aguardando resposta",
        text: "Quem está doando ainda não respondeu. Você recebe uma notificação quando isso acontecer.",
      };
    case "aprovada":
      return {
        title: "Sua solicitação foi aprovada!",
        text: "O doador vai entrar em contato com você pelo email ou telefone do seu cadastro.",
      };
    case "concluida":
      return {
        title: "Adoção concluída!",
        text: "Parabéns pelo novo amigo.",
      };
    case "rejeitada":
      return {
        title: "Não foi dessa vez",
        text: rejectionReason
          ? `O doador explicou: “${rejectionReason}”`
          : "Há muitos outros pets esperando por um lar.",
      };
    case "cancelada":
      return {
        title: "Solicitação cancelada",
        text: "Você cancelou esta solicitação.",
      };
    default:
      return {
        title: "Solicitação encerrada",
        text:
          closedReason === "adotado_por_outro"
            ? "Este pet foi adotado por outra pessoa."
            : closedReason === "nao_deu_certo"
              ? "O doador informou que a adoção não deu certo."
              : "O pet foi removido do site.",
      };
  }
}

function Panel({ title, text, children }) {
  return (
    <div className="flex flex-col gap-3.5">
      <h2 className="font-heading text-[22px] leading-tight font-bold">
        {title}
      </h2>
      {text && <p className="break-words whitespace-pre-line">{text}</p>}
      {children}
    </div>
  );
}

// Dicas para os dois lados, enquanto combinam a adoção
function SafetyTips() {
  return (
    <div className="border-secondary-300 flex flex-col gap-1.5 border-t pt-3.5">
      <h3 className="font-semibold">Para uma adoção segura</h3>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        <li>Faça o primeiro encontro em um lugar seguro.</li>
        <li>Combine as vacinas e a castração do pet.</li>
      </ul>
    </div>
  );
}

// Quadro da solicitação: o que está acontecendo e o que dá para fazer agora.
// contact (email e telefone do adotante) só vem para o doador, depois de
// aprovada (getApplicantContact).
export default function ApplicationStatusPanel({
  application,
  pet,
  isOwner,
  contact,
}) {
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(null); // "reject" | "confirm"
  const [reason, setReason] = useState("");

  const approve = useMutation(api.applications.approveApplication);
  const reject = useMutation(api.applications.rejectApplication);
  const complete = useMutation(api.applications.completeAdoption);
  const reportFailed = useMutation(api.applications.reportAdoptionFailed);
  const cancel = useMutation(api.applications.cancelApplication);

  const run = async (action, successMessage, args = {}) => {
    setBusy(true);
    try {
      await action({ id: application._id, ...args });
      toast.success(successMessage);
      setStep(null);
    } catch (error) {
      console.error("Erro ao atualizar a solicitação", error);
      toast.error(
        error instanceof ConvexError
          ? error.data
          : "Algo deu errado. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  };

  const { status } = application;
  const isPending = status === "pendente";
  const isApproved = status === "aprovada";
  const { title, text } = panelText(application, pet, isOwner);

  const backButton = (
    <button
      type="button"
      onClick={() => setStep(null)}
      disabled={busy}
      className={outlineClass}
    >
      Voltar
    </button>
  );

  // doador: rejeitar com motivo opcional
  if (isOwner && isPending && step === "reject") {
    return (
      <Panel title="Rejeitar solicitação">
        <div>
          <label htmlFor="motivo" className="font-semibold">
            Motivo (opcional)
          </label>
          <p id="motivo-dica">A pessoa vai ler o que você escrever.</p>
          <textarea
            id="motivo"
            rows={4}
            maxLength={LIMITS.rejectionReason} // o mesmo do servidor
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-describedby="motivo-dica"
            className="border-ink-300 focus-visible:border-ink-900 mt-2 block w-full rounded-[10px] border bg-white px-3.5 py-2.5 leading-relaxed"
          />
        </div>
        <button
          type="button"
          onClick={() => run(reject, "Solicitação rejeitada.", { reason })}
          disabled={busy}
          className={dangerClass}
        >
          Confirmar rejeição
        </button>
        {backButton}
      </Panel>
    );
  }

  // doador: a adoção não deu certo
  if (isOwner && isApproved && step === "confirm") {
    return (
      <Panel
        title="Encerrar esta adoção?"
        text="A pessoa será avisada e o pet volta a ficar disponível."
      >
        <button
          type="button"
          onClick={() =>
            run(
              reportFailed,
              "Adoção encerrada. O pet voltou a ficar disponível.",
            )
          }
          disabled={busy}
          className={dangerClass}
        >
          Sim, não deu certo
        </button>
        {backButton}
      </Panel>
    );
  }

  // adotante: desistir enquanto estiver em aberto
  if (!isOwner && (isPending || isApproved) && step === "confirm") {
    return (
      <Panel
        title="Cancelar sua solicitação?"
        text="O doador será avisado e você não poderá desfazer."
      >
        <button
          type="button"
          onClick={() => run(cancel, "Solicitação cancelada.")}
          disabled={busy}
          className={dangerClass}
        >
          Sim, cancelar
        </button>
        {backButton}
      </Panel>
    );
  }

  return (
    <Panel title={title} text={text}>
      {isOwner && isPending && (
        <>
          {/* com outra aprovada, fica desativado; adotado, não aprova mais */}
          {pet.adoptionState !== "adotado" && (
            <button
              type="button"
              onClick={() =>
                run(
                  approve,
                  "Solicitação aprovada. Agora entre em contato com a pessoa.",
                )
              }
              disabled={busy || pet.adoptionState === "em_processo"}
              className={primaryClass}
            >
              Aprovar solicitação
            </button>
          )}
          <button
            type="button"
            onClick={() => setStep("reject")}
            disabled={busy}
            className={outlineClass}
          >
            Rejeitar
          </button>
        </>
      )}

      {contact && (
        <div className="text-[17px] font-semibold break-words">
          <p>
            <a
              href={`mailto:${contact.email}`}
              className="underline underline-offset-4"
            >
              {contact.email}
            </a>
          </p>
          <p>{contact.phone ?? "Telefone não cadastrado"}</p>
        </div>
      )}

      {isOwner && isApproved && (
        <>
          <p>Quando o pet for entregue, confirme aqui.</p>
          <button
            type="button"
            onClick={() => run(complete, "Adoção confirmada!")}
            disabled={busy}
            className={primaryClass}
          >
            Confirmar adoção
          </button>
          <button
            type="button"
            onClick={() => setStep("confirm")}
            disabled={busy}
            className={linkButtonClass}
          >
            A adoção não deu certo
          </button>
        </>
      )}

      {isApproved && <SafetyTips />}

      {!isOwner && (isPending || isApproved) && (
        <button
          type="button"
          onClick={() => setStep("confirm")}
          disabled={busy}
          className={linkButtonClass}
        >
          Cancelar solicitação
        </button>
      )}

      {!isOwner && ["rejeitada", "cancelada", "encerrada"].includes(status) && (
        <Link href="/dashboard/discover" className={primaryClass}>
          Ver outros pets
        </Link>
      )}
    </Panel>
  );
}
