"use client";

import { useQuery, useMutation } from "convex/react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import { figtree } from "@/app/fonts";
import LoadingSpinner from "@/components/loading-spinner";
import PetForm, { petToFormValues } from "@/components/pet-form";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { displayName } from "@/lib/utils";

const pageClass = `${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`;
const wrapClass = "mx-auto max-w-[1120px] px-5 pt-4 pb-20 md:px-8";
const titleClass =
  "font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em] text-balance break-words";

export default function EditPetPage() {
  const { id } = useParams();
  const router = useRouter();

  const currentUser = useQuery(api.users.getCurrentUser);
  const pet = useQuery(api.pets.getPetById, { id: id });
  const updatePet = useMutation(api.pets.updatePet);
  const deletePet = useMutation(api.pets.deletePet);

  const handleSubmit = async (data) => {
    await updatePet({ id: pet._id, ...data });
    toast.success("Pet atualizado.");
    router.push(`/dashboard/pets/${pet._id}`);
  };

  const handleDelete = async () => {
    if (
      !confirm(
        "Tem certeza de que deseja excluir este pet? Esta ação não pode ser desfeita.",
      )
    ) {
      return;
    }

    try {
      await deletePet({ id: pet._id });
      toast.success("Pet excluído.");
      router.push("/dashboard/profile");
    } catch (error) {
      console.error("Erro ao excluir o pet.", error);
      toast.error("Não foi possível excluir o pet. Tente novamente.");
    }
  };

  if (!currentUser || !pet) return <LoadingSpinner />;

  if (pet.ownerId !== currentUser._id) {
    return (
      <div className={pageClass}>
        <div className={`${wrapClass} flex flex-col items-start gap-4 pt-16`}>
          <h1 className={titleClass}>Este pet não é seu</h1>
          <p className="text-lg">Você só pode editar os seus próprios pets.</p>
          <Link href="/dashboard/profile" className={`${buttonClass} mt-2`}>
            Ir para o perfil
          </Link>
        </div>
      </div>
    );
  }

  // espaço fixo: o artigo não fica sozinho no fim da linha
  const petName = `${pet.gender === "Fêmea" ? "a" : "o"}\u00a0${displayName(pet.name)}`;

  return (
    <div className={pageClass}>
      <div className={wrapClass}>
        <Link
          href={`/dashboard/pets/${pet._id}`}
          className={`${textLinkClass} text-primary-700 hover:text-ink-900 mb-4 gap-1.5`}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar para {petName}
        </Link>

        {/* key: o formulário nasce preenchido com os dados deste pet;
            atualizações posteriores do Convex não apagam o que está sendo
            digitado */}
        <PetForm
          key={pet._id}
          header={<h1 className={titleClass}>Editar os dados d{petName}</h1>}
          initialValues={petToFormValues(pet)}
          onSubmit={handleSubmit}
          submitLabel="Salvar alterações"
          submittingLabel="Salvando..."
          errorMessage="Não foi possível salvar as alterações. Tente novamente."
          cancelHref="/dashboard/profile"
          showAvailability
          onDelete={handleDelete}
        />
      </div>
    </div>
  );
}
