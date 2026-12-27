"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { User } from "lucide-react";
import Link from "next/link";
import { figtree } from "@/app/fonts";
import LoadingSpinner from "@/components/loading-spinner";
import MyPetTile from "@/components/my-pet-tile";
import { PetTileSkeleton } from "@/components/pet-tile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { api } from "@/convex/_generated/api";
import { buttonClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const sectionTitleClass =
  "font-heading text-[26px] leading-tight font-bold md:text-[28px]";
const petGridClass =
  "grid grid-cols-1 gap-x-7 gap-y-10 min-[480px]:grid-cols-2 lg:grid-cols-3";

function ProfileHeader({ user, photo }) {
  const isIncomplete = !user.location || !user.phone || !user.bio;

  return (
    <section
      aria-label="Seus dados"
      className="grid items-start gap-9 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-18"
    >
      <div className="flex min-w-0 flex-col items-start gap-x-8 gap-y-5 sm:flex-row">
        <Avatar className="size-24 sm:size-32">
          <AvatarImage src={photo} alt="" className="object-cover" />
          <AvatarFallback className="bg-primary-200">
            <User className="size-12" aria-hidden="true" />
          </AvatarFallback>
        </Avatar>
        <div className="flex w-full min-w-0 flex-1 flex-col items-start gap-3.5">
          <div className="w-full">
            <h1 className="font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.08] font-bold tracking-[-0.02em] text-balance break-words">
              {user.name}
            </h1>
            <p className="text-ink-600 mt-1.5 text-[17px]">
              {user.location || "Cidade não cadastrada"}
            </p>
          </div>
          <p className="w-full max-w-[520px] text-[17px] leading-relaxed break-words whitespace-pre-line">
            {user.bio ||
              "Conte um pouco sobre você. Isso ajuda quem está doando a conhecer quem quer adotar."}
          </p>
          <Link
            href="/dashboard/settings"
            className="border-ink-900 hover:bg-background-100 mt-1.5 inline-flex min-h-12 items-center rounded-[10px] border bg-white px-5.5 font-semibold transition-colors"
          >
            {isIncomplete ? "Completar perfil" : "Editar perfil"}
          </Link>
        </div>
      </div>

      {/* o que o doador recebe ao aprovar (getApplicantContact) */}
      <section className="bg-secondary-100 flex min-w-0 flex-col gap-2.5 rounded-[10px] p-6">
        <h2 className="font-heading text-xl leading-tight font-bold">
          Seu contato
        </h2>
        <div className="font-semibold break-words">
          <p>{user.email || "Email não cadastrado"}</p>
          <p>{user.phone || "Telefone não cadastrado"}</p>
        </div>
        <p>O doador recebe este contato quando aprova uma solicitação sua.</p>
      </section>
    </section>
  );
}

export default function ProfilePage() {
  const { user } = useUser();

  const currentUser = useQuery(api.users.getCurrentUser);
  const pets = useQuery(
    api.pets.getPetsByOwner,
    currentUser ? { ownerId: currentUser._id } : "skip",
  );
  const receivedApplications = useQuery(
    api.applications.getApplicationsByOwner,
    currentUser ? {} : "skip",
  );

  if (!currentUser) return <LoadingSpinner />;

  // adotados ficam numa seção separada, fora de "Meus pets"
  const activePets = pets?.filter((pet) => pet.adoptionState !== "adotado");
  const adoptedPets =
    pets?.filter((pet) => pet.adoptionState === "adotado") ?? [];

  const renderTile = (pet) => (
    <MyPetTile
      key={pet._id}
      pet={pet}
      applications={(receivedApplications ?? []).filter(
        (application) => application.petId === pet._id,
      )}
    />
  );

  return (
    <div
      className={`${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`}
    >
      <div className="mx-auto flex max-w-[1120px] flex-col gap-14 px-5 pt-10 pb-20 md:gap-16 md:px-8 md:pt-12">
        <ProfileHeader user={currentUser} photo={user?.imageUrl} />

        <section className="flex flex-col gap-7">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <h2 className={sectionTitleClass}>Meus pets</h2>
            {activePets?.length > 0 && (
              <Link
                href="/dashboard/add-pet"
                className={cn(buttonClass, "min-h-12 px-5.5")}
              >
                Doar pet
              </Link>
            )}
          </div>
          {activePets?.length === 0 ? (
            <div className="flex flex-col items-start gap-5">
              <p className="max-w-[520px] text-[17px]">
                {adoptedPets.length > 0
                  ? "Você não tem nenhum pet para adoção no momento."
                  : "Você ainda não cadastrou nenhum pet para adoção."}
              </p>
              <Link href="/dashboard/add-pet" className={buttonClass}>
                Doar pet
              </Link>
            </div>
          ) : (
            <div className={petGridClass}>
              {activePets
                ? activePets.map(renderTile)
                : [1, 2, 3].map((n) => <PetTileSkeleton key={n} />)}
            </div>
          )}
        </section>

        {adoptedPets.length > 0 && (
          <section className="border-ink-100 flex flex-col gap-7 border-t pt-12">
            <h2 className={sectionTitleClass}>Já encontraram um lar</h2>
            <div className={petGridClass}>{adoptedPets.map(renderTile)}</div>
          </section>
        )}
      </div>
    </div>
  );
}
