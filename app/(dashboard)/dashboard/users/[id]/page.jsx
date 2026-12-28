"use client";

import { useQuery } from "convex/react";
import { ArrowLeft, User } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { figtree } from "@/app/fonts";
import LoadingSpinner from "@/components/loading-spinner";
import { PetTileSkeleton } from "@/components/pet-tile";
import StatusPetTile from "@/components/status-pet-tile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { api } from "@/convex/_generated/api";
import { buttonClass, textLinkClass } from "@/lib/styles";

const pageClass = `${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`;
const wrapClass =
  "mx-auto flex max-w-[1120px] flex-col px-5 pt-4 pb-20 md:px-8";
const titleClass =
  "font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.08] font-bold tracking-[-0.02em] text-balance break-words";
const petGridClass =
  "grid grid-cols-1 gap-x-7 gap-y-10 min-[480px]:grid-cols-2 lg:grid-cols-3";

function ProfileHeader({ user, firstName, adoptedCount }) {
  // "novembro de 2025"
  const memberSince = new Date(user.createdAt).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  return (
    <section
      aria-label="Perfil"
      className="flex flex-col items-start gap-x-8 gap-y-5 sm:flex-row"
    >
      <Avatar className="size-24 sm:size-32">
        <AvatarImage src={user.profileImage} alt="" className="object-cover" />
        <AvatarFallback className="bg-primary-200">
          <User className="size-12" aria-hidden="true" />
        </AvatarFallback>
      </Avatar>
      <div className="flex w-full min-w-0 flex-1 flex-col gap-3.5">
        <div>
          <h1 className={titleClass}>{user.name}</h1>
          <p className="text-ink-600 mt-1.5 text-[17px]">
            {user.location
              ? `${user.location}, no site desde ${memberSince}`
              : `No site desde ${memberSince}`}
          </p>
        </div>
        {user.bio && (
          <p className="max-w-[620px] text-[17px] leading-relaxed break-words whitespace-pre-line">
            {user.bio}
          </p>
        )}
        {adoptedCount > 0 && (
          <p className="font-semibold">
            {adoptedCount === 1
              ? "1 pet já encontrou um lar"
              : `${adoptedCount} pets já encontraram um lar`}{" "}
            com a ajuda de {firstName}.
          </p>
        )}
      </div>
    </section>
  );
}

// Perfil público: abre também para visitantes sem login. Email e telefone
// nunca aparecem aqui (convex/users.js, getUserById).
export default function UserProfilePage() {
  const { id } = useParams();
  const router = useRouter();

  const currentUser = useQuery(api.users.getCurrentUser);
  const profileUser = useQuery(api.users.getUserById, { id });
  const pets = useQuery(api.pets.getPetsByOwner, { ownerId: id });

  // undefined = ainda carregando; null = perfil não existe (ou visitante,
  // no caso do currentUser)
  if (currentUser === undefined || profileUser === undefined) {
    return <LoadingSpinner />;
  }

  if (!profileUser) {
    return (
      <div className={pageClass}>
        <div className={`${wrapClass} items-start gap-4 pt-16`}>
          <h1 className={titleClass}>Perfil indisponível</h1>
          <p className="text-lg">Esta conta não existe mais no site.</p>
          <Link href="/dashboard/discover" className={`${buttonClass} mt-2`}>
            Ver pets para adoção
          </Link>
        </div>
      </div>
    );
  }

  // quem abriu o link direto não tem para onde voltar
  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push("/dashboard/discover");
  };

  const isOwnProfile = currentUser?._id === profileUser._id;
  const firstName = profileUser.name.trim().split(/\s+/)[0];
  const availablePets = pets?.filter((pet) => pet.isAvailable);
  const adoptedCount =
    pets?.filter((pet) => pet.adoptionState === "adotado").length ?? 0;

  return (
    <div className={pageClass}>
      <div className={wrapClass}>
        {isOwnProfile ? (
          <div className="bg-secondary-100 mt-2 mb-7 flex flex-wrap items-center justify-between gap-x-6 rounded-[10px] px-6 py-2.5">
            <p>É assim que as outras pessoas veem o seu perfil.</p>
            <Link href="/dashboard/profile" className={textLinkClass}>
              Ir para Meu perfil
            </Link>
          </div>
        ) : (
          <button
            type="button"
            onClick={goBack}
            className={`${textLinkClass} text-primary-700 hover:text-ink-900 mb-4 gap-1.5 self-start`}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar
          </button>
        )}

        <ProfileHeader
          user={profileUser}
          firstName={firstName}
          adoptedCount={adoptedCount}
        />

        <section className="mt-14 flex flex-col gap-6 md:mt-16">
          <h2 className="font-heading text-[26px] leading-tight font-bold md:text-[28px]">
            Pets para adoção
          </h2>
          {availablePets?.length === 0 ? (
            <div className="flex flex-col items-start gap-5">
              <p className="text-[17px]">
                {isOwnProfile
                  ? "Você não tem nenhum pet para adoção no momento."
                  : `${firstName} não tem nenhum pet para adoção no momento.`}
              </p>
              {!isOwnProfile && (
                <Link href="/dashboard/discover" className={buttonClass}>
                  Ver outros pets
                </Link>
              )}
            </div>
          ) : (
            <div className={petGridClass}>
              {/* sem currentUserId: no próprio perfil, o card sai como os
                  outros veem, sem o selo "Seu pet" */}
              {availablePets
                ? availablePets.map((pet) => (
                    <StatusPetTile key={pet._id} pet={pet} />
                  ))
                : [1, 2, 3].map((n) => <PetTileSkeleton key={n} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
