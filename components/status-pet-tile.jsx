import PetTile from "./pet-tile";

// Situação do pedido de quem está vendo, mostrada sobre a foto. Pedidos
// cancelados ou encerrados não aparecem: a pessoa pode pedir de novo.
const APPLICATION_BADGES = {
  pendente: "Aguardando resposta",
  aprovada: "Pedido aprovado",
  concluida: "Adoção concluída",
  rejeitada: "Pedido recusado",
};

// PetTile com o selo da situação, para as listas que já trazem myApplication
// (convex/lib/petCards.js): Feed e Adotar.
export default function StatusPetTile({ pet, currentUserId }) {
  if (currentUserId && pet.ownerId === currentUserId) {
    return <PetTile pet={pet} badge="Seu pet" linkText="Ver detalhes" />;
  }

  const application = pet.myApplication;
  const badge =
    APPLICATION_BADGES[application?.status] ??
    (pet.adoptionState === "em_processo" ? "Em processo de adoção" : null);

  // pedido aprovado ou concluído: o que interessa é a solicitação
  if (
    application?.status === "aprovada" ||
    application?.status === "concluida"
  ) {
    return (
      <PetTile
        pet={pet}
        badge={badge}
        href={`/dashboard/applications/${application._id}`}
        linkText="Ver solicitação"
      />
    );
  }
  return <PetTile pet={pet} badge={badge} />;
}
