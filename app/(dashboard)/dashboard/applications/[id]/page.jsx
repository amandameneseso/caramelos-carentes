"use client";

import { useQuery } from "convex/react";
import { ArrowLeft, PawPrint, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { figtree } from "@/app/fonts";
import ApplicationStatusLabel from "@/components/application-status-label";
import ApplicationStatusPanel from "@/components/application-status-panel";
import LoadingSpinner from "@/components/loading-spinner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { api } from "@/convex/_generated/api";
import { APPLICATION_QUESTIONS, answerText } from "@/lib/application-questions";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const pageClass = `${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`;
const wrapClass = "mx-auto max-w-[1120px] px-5 pt-4 pb-20 md:px-8";
const titleClass =
  "font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.08] font-bold tracking-[-0.02em] text-balance break-words";
const sectionTitleClass = "font-heading leading-tight font-bold";
const linkClass = `${textLinkClass} text-primary-700 hover:text-ink-900 self-start`;

// só a primeira letra maiúscula, como na página do pet
const displayName = (name) => name.charAt(0).toUpperCase() + name.slice(1);

function TextAnswer({ title, children }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h2 className={`${sectionTitleClass} text-[22px]`}>{title}</h2>
      <p className="max-w-[600px] text-[17px] leading-relaxed break-words whitespace-pre-line">
        {children}
      </p>
    </section>
  );
}

function Unavailable({ message }) {
  return (
    <div className={pageClass}>
      <div className={`${wrapClass} flex flex-col items-start gap-4 pt-16`}>
        <h1 className={titleClass}>Solicitação indisponível</h1>
        <p className="text-lg">{message}</p>
        <Link href="/dashboard/applications" className={`${buttonClass} mt-2`}>
          Ver minhas solicitações
        </Link>
      </div>
    </div>
  );
}

export default function ApplicationDetailsPage() {
  const { id } = useParams();

  const currentUser = useQuery(api.users.getCurrentUser);
  const application = useQuery(api.applications.getApplicationById, { id });
  const pet = useQuery(
    api.pets.getPetById,
    application?.petId ? { id: application.petId } : "skip",
  );
  // A outra pessoa da solicitação: o doador vê o adotante e o adotante vê o
  // doador (só o perfil público; o contato vem de getApplicantContact).
  const otherPersonId =
    application && currentUser
      ? application.ownerId === currentUser._id
        ? application.applicantId
        : application.ownerId
      : null;
  const person = useQuery(
    api.users.getUserById,
    otherPersonId ? { id: otherPersonId } : "skip",
  );
  // null quando não é o doador ou a solicitação não está aprovada
  const applicantContact = useQuery(
    api.applications.getApplicantContact,
    application ? { id: application._id } : "skip",
  );

  // undefined = ainda carregando; null = não existe (ou não é sua)
  if (
    currentUser === undefined ||
    application === undefined ||
    (application && (pet === undefined || person === undefined))
  ) {
    return <LoadingSpinner />;
  }

  if (!currentUser || !application) {
    return (
      <Unavailable message="Esta solicitação não existe mais ou você não tem acesso a ela." />
    );
  }
  if (!pet) {
    return (
      <Unavailable message="O pet desta solicitação foi removido do site." />
    );
  }
  if (!person) {
    return (
      <Unavailable message="O usuário desta solicitação não existe mais." />
    );
  }

  const isOwner = application.ownerId === currentUser._id;
  const { applicationData: answers, status, createdAt } = application;
  // espaço fixo: o artigo não fica sozinho no fim da linha
  const petName = `${pet.gender === "Fêmea" ? "a" : "o"}\u00a0${displayName(pet.name)}`;
  const date = new Date(createdAt).toLocaleDateString("pt-BR");

  return (
    <div className={pageClass}>
      <div className={wrapClass}>
        <Link
          href={`/dashboard/applications${isOwner ? "?tab=received" : ""}`}
          className={`${linkClass} gap-1.5`}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar para Solicitações
        </Link>

        <div className="mt-4 mb-10 flex flex-col items-start gap-3">
          <h1 className={titleClass}>
            {isOwner
              ? `${person.name} quer adotar ${petName}`
              : `Sua solicitação para adotar ${petName}`}
          </h1>
          <div
            aria-live="polite"
            className="flex flex-wrap items-center gap-x-3.5 gap-y-2"
          >
            <ApplicationStatusLabel status={status} />
            <span className="text-ink-600">
              {isOwner ? "Recebida" : "Enviada"} em {date}
            </span>
          </div>
        </div>

        {/* No celular, o doador lê as respostas antes de decidir; o adotante
            vê primeiro a situação. No computador, o quadro fica ao lado. */}
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr] lg:gap-x-18 lg:gap-y-8">
          <div className="flex min-w-0 flex-col gap-9 lg:row-span-2">
            <TextAnswer
              title={
                isOwner ? "Por que quer adotar" : "Por que você quer adotar"
              }
            >
              {answers.reason}
            </TextAnswer>

            <dl className="border-ink-100 border-t">
              {APPLICATION_QUESTIONS.map((question) => (
                <div
                  key={question.field}
                  className="border-ink-100 flex flex-wrap justify-between gap-x-6 gap-y-0.5 border-b py-3"
                >
                  <dt className="text-ink-600">{question.shortTitle}</dt>
                  <dd className="font-semibold">
                    {answerText(question, answers[question.field])}
                  </dd>
                </div>
              ))}
            </dl>

            {answers.references && (
              <TextAnswer title="Referências">{answers.references}</TextAnswer>
            )}
            {answers.additionalInfo && (
              <TextAnswer title="Mais informações">
                {answers.additionalInfo}
              </TextAnswer>
            )}
          </div>

          <section
            aria-label="Situação da solicitação"
            className={cn(
              "bg-secondary-100 min-w-0 rounded-[10px] p-6",
              !isOwner && "max-lg:order-first",
            )}
          >
            <ApplicationStatusPanel
              application={application}
              pet={pet}
              isOwner={isOwner}
              contact={applicantContact}
            />
          </section>

          <div className="flex min-w-0 flex-col gap-8">
            <section className="flex flex-col gap-3">
              <h2 className={`${sectionTitleClass} text-xl`}>
                {isOwner ? "Quem quer adotar" : "Quem está doando"}
              </h2>
              <div className="flex items-center gap-3.5">
                <Avatar className="size-14">
                  <AvatarImage
                    src={person.profileImage}
                    alt=""
                    className="object-cover"
                  />
                  <AvatarFallback className="bg-primary-200">
                    <User className="size-6" aria-hidden="true" />
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="text-[17px] font-semibold break-words">
                    {person.name}
                  </p>
                  <p className="text-ink-600">{person.location}</p>
                </div>
              </div>
              {person.bio && <p className="break-words">{person.bio}</p>}
              <Link
                href={`/dashboard/users/${person._id}`}
                className={linkClass}
              >
                Ver perfil
              </Link>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className={`${sectionTitleClass} text-xl`}>O pet</h2>
              <div className="flex items-center gap-3.5">
                <div className="bg-background-100 relative flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-[10px]">
                  {pet.images?.[0] ? (
                    <Image
                      src={pet.images[0]}
                      alt=""
                      fill
                      sizes="72px"
                      className="object-cover"
                    />
                  ) : (
                    <PawPrint
                      className="size-8 text-neutral-300"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[17px] font-semibold break-words">
                    {displayName(pet.name)}
                  </p>
                  <p className="text-ink-600 first-letter:uppercase">
                    {pet.breed}, {pet.age} {pet.age === 1 ? "ano" : "anos"}
                  </p>
                  <p className="text-ink-600">{pet.location}</p>
                </div>
              </div>
              <Link href={`/dashboard/pets/${pet._id}`} className={linkClass}>
                Ver página do pet
              </Link>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
