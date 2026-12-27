"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { figtree } from "@/app/fonts";
import LoadingSpinner from "@/components/loading-spinner";
import PetForm from "@/components/pet-form";
import SuccessScreen from "@/components/success-screen";
import { api } from "@/convex/_generated/api";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { displayName } from "@/lib/utils";

// Cidade do perfil, só se estiver no formato da lista ("Teresina - PI").
const cityOrEmpty = (location) =>
  / - [A-Z]{2}$/.test(location ?? "") ? location : "";

export default function AddPetPage() {
  const currentUser = useQuery(api.users.getCurrentUser);
  const createPet = useMutation(api.pets.createPet);
  const [created, setCreated] = useState(null); // pet recém-cadastrado

  const handleSubmit = async (data) => {
    const id = await createPet(data);
    setCreated({ ...data, id });
  };

  if (!currentUser) return <LoadingSpinner />;

  if (created) {
    const name = displayName(created.name.trim());
    return (
      <SuccessScreen
        title={`${name} já pode ser adotad${created.gender === "Fêmea" ? "a" : "o"}!`}
        text="Você recebe uma notificação quando alguém enviar uma solicitação."
        image={created.images[0]}
        alt={name}
      >
        <Link href={`/dashboard/pets/${created.id}`} className={buttonClass}>
          Ver página do pet
        </Link>
        <button
          type="button"
          onClick={() => {
            setCreated(null);
            window.scrollTo({ top: 0, behavior: "instant" });
          }}
          className={textLinkClass}
        >
          Cadastrar outro pet
        </button>
      </SuccessScreen>
    );
  }

  return (
    <div
      className={`${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`}
    >
      <div className="mx-auto max-w-[1120px] px-5 pt-10 pb-20 md:px-8 md:pt-12">
        <PetForm
          header={
            <div className="flex flex-col gap-3">
              <h1 className="font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
                Encontre um lar para o seu pet
              </h1>
              <p className="max-w-[520px] text-[17px]">
                Conte como ele é. Quanto mais a pessoa souber, mais fácil
                acertar na adoção.
              </p>
            </div>
          }
          initialValues={{ location: cityOrEmpty(currentUser.location) }}
          onSubmit={handleSubmit}
          submitLabel="Cadastrar pet"
          submittingLabel="Cadastrando..."
          errorMessage="Não foi possível cadastrar o pet. Tente novamente."
          cancelHref="/dashboard/profile"
        />
      </div>
    </div>
  );
}
