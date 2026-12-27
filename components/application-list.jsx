import Image from "next/image";
import Link from "next/link";
import { PawPrint } from "lucide-react";
import { APPLICATION_STATUS } from "./application-status-badge";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const linkClass = `${textLinkClass} text-primary-700 hover:text-ink-900 shrink-0`;

const STATUS_COLORS = {
  pendente: "bg-amber-100 text-amber-900",
  aprovada: "bg-secondary-200 text-secondary-900",
  concluida: "bg-ink-900 text-white",
  rejeitada: "bg-primary-200 text-primary-900",
};

const formatDate = (timestamp) =>
  new Date(timestamp).toLocaleDateString("pt-BR");

function StatusLabel({ status }) {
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

function PetPhoto({ pet, className }) {
  return (
    <div
      className={cn(
        "bg-background-100 relative shrink-0 overflow-hidden rounded-[10px]",
        className,
      )}
    >
      {pet?.image ? (
        // o nome do pet vem escrito ao lado
        <Image
          src={pet.image}
          alt=""
          fill
          sizes="104px"
          className="object-cover"
        />
      ) : (
        <div className="flex size-full items-center justify-center">
          <PawPrint className="size-8 text-neutral-300" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

// O que acontece agora, para quem enviou.
function sentText({ status, rejectionReason, closedReason }) {
  switch (status) {
    case "pendente":
      return "Quem está doando ainda não respondeu.";
    case "aprovada":
      return "O doador vai entrar em contato com você pelo email ou telefone do seu cadastro.";
    case "concluida":
      return "Parabéns pelo novo amigo!";
    case "rejeitada":
      return rejectionReason
        ? `O doador explicou: “${rejectionReason}”`
        : "Não foi dessa vez.";
    case "cancelada":
      return "Você cancelou esta solicitação.";
    case "encerrada":
      if (closedReason === "adotado_por_outro")
        return "Este pet foi adotado por outra pessoa.";
      if (closedReason === "nao_deu_certo")
        return "O doador informou que a adoção não deu certo.";
      return "O pet foi removido do site.";
    default:
      return null;
  }
}

export function SentApplications({ applications }) {
  return (
    <ul aria-label="Solicitações enviadas" className="-mt-2">
      {applications.map((application) => (
        <li
          key={application._id}
          className="border-ink-100 flex items-start gap-4 border-b py-6 sm:items-center sm:gap-6"
        >
          <PetPhoto pet={application.pet} className="size-18 sm:size-26" />
          <div className="flex min-w-0 flex-1 flex-col gap-x-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
                <h2 className="font-heading min-w-0 text-[22px] leading-snug font-bold break-words first-letter:uppercase">
                  {application.pet?.name ?? "Pet removido"}
                </h2>
                <StatusLabel status={application.status} />
              </div>
              <p className="line-clamp-3 max-w-[560px] break-words">
                {sentText(application)}
              </p>
              <p className="text-ink-600 text-[15px]">
                Enviada em {formatDate(application.createdAt)}
              </p>
            </div>
            <Link
              href={`/dashboard/applications/${application._id}`}
              className={`${linkClass} self-start sm:self-auto`}
            >
              Ver solicitação
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

// Dentro de cada pet: a aprovada, depois as que esperam resposta, depois as
// já encerradas. Em cada uma, a ordem do servidor (mais recentes primeiro).
const RECEIVED_ORDER = { aprovada: 0, pendente: 1 };
const receivedRank = ({ status }) => RECEIVED_ORDER[status] ?? 2;

// Junta as recebidas por pet. `all` são todas, sem filtro: os totais e o
// "em espera" não podem depender do que está filtrado na tela.
function groupByPet(applications, all) {
  const groups = new Map();
  for (const application of applications) {
    const { petId, pet } = application;
    if (!groups.has(petId)) {
      const ofPet = all.filter((app) => app.petId === petId);
      // com uma aprovada, as outras pendentes ficam em espera (a adoção pode
      // não dar certo)
      const hasApproved = ofPet.some((app) => app.status === "aprovada");
      groups.set(petId, {
        petId,
        pet,
        hasApproved,
        total: ofPet.length,
        waitingReply: hasApproved
          ? 0
          : ofPet.filter((app) => app.status === "pendente").length,
        applications: [],
      });
    }
    groups.get(petId).applications.push(application);
  }
  return [...groups.values()].map((group) => ({
    ...group,
    applications: group.applications.toSorted(
      (a, b) => receivedRank(a) - receivedRank(b),
    ),
  }));
}

function ReceivedItem({ application, hasApproved }) {
  const { _id, status, applicant, applicationData, createdAt } = application;
  const onHold = status === "pendente" && hasApproved;
  const needsReply = status === "pendente" && !hasApproved;
  const name = applicant?.name ?? "Pessoa removida";

  return (
    <li className="border-ink-100 flex flex-col items-start gap-x-8 gap-y-3 border-t py-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-auto">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
          <h3 className="min-w-0 text-lg font-semibold break-words">{name}</h3>
          <StatusLabel status={status} />
        </div>
        <p className="line-clamp-2 max-w-[640px] break-words">
          {onHold
            ? "Em espera: você já aprovou outra solicitação para este pet."
            : status === "aprovada"
              ? "Combine a entrega com esta pessoa e depois confirme a adoção."
              : `“${applicationData.reason.trim()}”`}
        </p>
        <p className="text-ink-600 text-[15px]">
          Recebida em {formatDate(createdAt)}
        </p>
      </div>
      <Link
        href={`/dashboard/applications/${_id}`}
        className={
          needsReply ? cn(buttonClass, "min-h-11 shrink-0 px-5") : linkClass
        }
      >
        {needsReply ? "Ler e responder" : "Ver solicitação"}
      </Link>
    </li>
  );
}

export function ReceivedApplications({ applications, all }) {
  return (
    <div className="flex flex-col gap-12">
      {groupByPet(applications, all).map((group) => (
        <section key={group.petId} className="flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <PetPhoto pet={group.pet} className="size-18 sm:size-20" />
            <div className="min-w-0">
              <h2 className="font-heading text-[26px] leading-tight font-bold break-words first-letter:uppercase">
                {group.pet?.name ?? "Pet removido"}
              </h2>
              <p className="text-ink-600">
                {group.total}{" "}
                {group.total === 1 ? "solicitação" : "solicitações"}
                {group.waitingReply > 0 &&
                  `, ${group.waitingReply} esperando sua resposta`}
              </p>
            </div>
          </div>
          <ul className="border-ink-100 border-b">
            {group.applications.map((application) => (
              <ReceivedItem
                key={application._id}
                application={application}
                hasApproved={group.hasApproved}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
