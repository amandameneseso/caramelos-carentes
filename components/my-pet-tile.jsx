import Link from "next/link";
import PetTile from "./pet-tile";
import { textLinkClass } from "@/lib/styles";

// Situação do pet para o dono, sobre a foto. Os adotados não têm selo: ficam
// numa seção só deles.
function getBadge(pet) {
  if (pet.adoptionState === "adotado") return null;
  if (pet.adoptionState === "em_processo") return "Em processo de adoção";
  return pet.isAvailable ? "Disponível" : "Indisponível";
}

// O link para a solicitação que interessa agora: a concluída (pet adotado),
// a aprovada (em processo) ou as que esperam resposta.
function getApplicationLink(pet, applications) {
  const withStatus = (status) =>
    applications.filter((application) => application.status === status);
  const detail = ({ _id }) => `/dashboard/applications/${_id}`;

  if (pet.adoptionState) {
    const [current] = withStatus(
      pet.adoptionState === "adotado" ? "concluida" : "aprovada",
    );
    return current && { href: detail(current), text: "Ver solicitação" };
  }

  const pending = withStatus("pendente");
  if (pending.length === 0) return null;
  return pending.length === 1
    ? { href: detail(pending[0]), text: "1 solicitação para responder" }
    : {
        href: "/dashboard/applications?tab=received",
        text: `${pending.length} solicitações para responder`,
      };
}

// Card de um pet do próprio usuário (Meu perfil). applications são as
// solicitações recebidas para este pet.
export default function MyPetTile({ pet, applications }) {
  const applicationLink = getApplicationLink(pet, applications);

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <PetTile pet={pet} badge={getBadge(pet)} linkText={null} />
      <div className="flex flex-wrap gap-x-5.5">
        {applicationLink && (
          <Link
            href={applicationLink.href}
            className={`${textLinkClass} text-primary-700 hover:text-ink-900`}
          >
            {applicationLink.text}
          </Link>
        )}
        {pet.adoptionState !== "adotado" && (
          <Link
            href={`/dashboard/pets/${pet._id}/edit`}
            aria-label={`Editar ${pet.name}`}
            className={`${textLinkClass} hover:text-ink-600`}
          >
            Editar
          </Link>
        )}
      </div>
    </div>
  );
}
