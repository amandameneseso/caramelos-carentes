"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, PawPrint } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { figtree } from "@/app/fonts";
import LoadingSpinner from "@/components/loading-spinner";
import { api } from "@/convex/_generated/api";
import { LIMITS } from "@/convex/lib/limits";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const pageClass = `${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`;
const wrapClass = "mx-auto max-w-[1120px] px-5 pt-4 pb-20 md:px-8";
const titleClass =
  "font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em] text-balance break-words";
const linkClass = `${textLinkClass} text-primary-700 hover:text-ink-900`;
const errorClass = "font-semibold text-red-700";

// Os valores são os aceitos pelo servidor (convex/lib/validators.js).
const QUESTIONS = [
  {
    field: "experience",
    title: "Qual é a sua experiência com bichinhos?",
    options: [
      { value: "first-time", label: "É a primeira vez" },
      { value: "some", label: "Pouca experiência" },
      { value: "experienced", label: "Muita experiência" },
      { value: "professional", label: "Sou profissional da área" },
    ],
  },
  {
    field: "livingSpace",
    title: "Como é a sua casa?",
    options: [
      { value: "apartment", label: "Apartamento" },
      { value: "house-no-yard", label: "Casa sem quintal" },
      { value: "house-small-yard", label: "Casa com quintal pequeno" },
      { value: "house-large-yard", label: "Casa com quintal grande" },
      { value: "farm", label: "Propriedade rural" },
    ],
  },
  {
    field: "otherPets",
    title: "Já tem outros bichinhos em casa?",
    options: [
      { value: "none", label: "Nenhum" },
      { value: "dogs", label: "Cachorros" },
      { value: "cats", label: "Gatos" },
      { value: "both", label: "Cachorros e gatos" },
      { value: "other", label: "Outros animais" },
    ],
  },
];

const REQUIRED_FIELDS = [...QUESTIONS.map(({ field }) => field), "reason"];

// só a primeira letra maiúscula, como na página do pet
const displayName = (name) => name.charAt(0).toUpperCase() + name.slice(1);

function ChoiceQuestion({ question, value, onChange, showError }) {
  const { field, title, options } = question;
  const errorId = `${field}-erro`;

  return (
    <fieldset
      className="min-w-0"
      aria-describedby={showError ? errorId : undefined}
    >
      <legend className="mb-3 text-[17px] font-semibold">{title}</legend>
      <div className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex min-h-13 cursor-pointer items-center gap-3 rounded-[10px] border px-4 py-2 leading-snug transition-colors",
              value === option.value
                ? "border-ink-900 bg-primary-100 font-semibold"
                : "border-ink-300 hover:border-ink-900",
            )}
          >
            <input
              type="radio"
              name={field}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="accent-primary-700 size-5 shrink-0 cursor-pointer"
            />
            {option.label}
          </label>
        ))}
      </div>
      {showError && (
        <p id={errorId} className={`${errorClass} mt-1.5`}>
          Escolha uma opção.
        </p>
      )}
    </fieldset>
  );
}

function TextQuestion({
  field,
  title,
  hint,
  value,
  onChange,
  optional = false,
  showError = false,
}) {
  const hintId = `${field}-dica`;
  const errorId = `${field}-erro`;

  return (
    <div>
      <label htmlFor={field} className="text-[17px] font-semibold">
        {title}
        {optional && (
          <span className="text-ink-600 font-normal"> (opcional)</span>
        )}
      </label>
      <p id={hintId} className="text-ink-600">
        {hint}
      </p>
      <textarea
        id={field}
        name={field}
        rows={4}
        maxLength={LIMITS.applicationText}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={showError ? `${hintId} ${errorId}` : hintId}
        aria-invalid={showError}
        className="border-ink-300 focus-visible:border-ink-900 mt-2.5 block w-full rounded-[10px] border bg-white px-4 py-3 leading-relaxed"
      />
      <div className="mt-1.5 flex justify-between gap-4">
        <p id={errorId} className={errorClass}>
          {showError && "Escreva o seu motivo."}
        </p>
        <p className="text-ink-600 shrink-0 text-[15px]">
          {value.length} de {LIMITS.applicationText}
        </p>
      </div>
    </div>
  );
}

// O que o doador recebe se aprovar (getApplicantContact).
function ContactBox({ user, className }) {
  return (
    <section
      className={cn(
        "bg-secondary-100 flex flex-col items-start gap-3 rounded-[10px] p-6",
        className,
      )}
    >
      <h2 className="font-heading text-xl leading-tight font-bold">
        Seu contato
      </h2>
      <p>Se a solicitação for aprovada, o doador vai receber o seu contato:</p>
      <div className="w-full font-semibold break-words">
        <p>{user.email || "Email não cadastrado"}</p>
        <p>{user.phone || "Telefone não cadastrado"}</p>
      </div>
      {/* nova aba, para não perder o que já foi preenchido; o contato muda
          aqui assim que for salvo */}
      <Link
        href="/dashboard/settings"
        target="_blank"
        className={textLinkClass}
      >
        {user.phone ? "Atualizar contato" : "Cadastrar telefone"}
      </Link>
    </section>
  );
}

// Tela curta, sem formulário: pet removido, não disponível etc.
function Notice({ title, text, href, linkText }) {
  return (
    <div className={pageClass}>
      <div className={`${wrapClass} flex flex-col items-start gap-4 pt-16`}>
        <h1 className={titleClass}>{title}</h1>
        <p className="text-lg">{text}</p>
        <Link href={href} className={`${buttonClass} mt-2`}>
          {linkText}
        </Link>
      </div>
    </div>
  );
}

function ApplicationSent({ applicationId, pet, petName }) {
  const headingRef = useRef(null);

  // o formulário some: volta ao topo e avisa quem usa leitor de tela
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className={pageClass}>
      <div
        className={`${wrapClass} flex flex-col gap-12 pt-12 md:flex-row md:items-center md:gap-20 md:pt-16`}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className={`${titleClass} outline-none`}
          >
            Solicitação enviada!
          </h1>
          <p className="max-w-[460px] text-lg">
            Agora é com quem está doando {petName}. A resposta chega nas suas
            notificações.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link
              href={`/dashboard/applications/${applicationId}`}
              className={buttonClass}
            >
              Acompanhar solicitação
            </Link>
            <Link href="/dashboard/discover" className={textLinkClass}>
              Ver outros pets
            </Link>
          </div>
        </div>
        {pet.images?.[0] && (
          <div className="bg-background-100 relative h-[320px] w-full max-w-[360px] overflow-hidden rounded-t-full md:h-[380px] md:w-[36%]">
            <Image
              src={pet.images[0]}
              alt={displayName(pet.name)}
              fill
              sizes="360px"
              className="object-cover"
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdoptPage() {
  const { id } = useParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [sentId, setSentId] = useState(null); // solicitação recém-enviada
  const [formData, setFormData] = useState({
    experience: "",
    livingSpace: "",
    otherPets: "",
    reason: "",
    references: "",
    additionalInfo: "",
  });

  const currentUser = useQuery(api.users.getCurrentUser);
  const pet = useQuery(api.pets.getPetById, { id });
  const application = useQuery(
    api.applications.getApplicationByPetAndApplicant,
    currentUser && pet ? { petId: pet._id } : "skip",
  );
  const createApplication = useMutation(api.applications.createApplication);

  if (pet === null) {
    return (
      <Notice
        title="Pet indisponível"
        text="Este pet foi removido do site pelo doador."
        href="/dashboard/discover"
        linkText="Ver outros pets"
      />
    );
  }
  if (!pet || !currentUser || application === undefined) {
    return <LoadingSpinner />;
  }

  const article = pet.gender === "Fêmea" ? "a" : "o";
  // espaço fixo: o artigo não fica sozinho no fim da linha
  const petName = `${article}\u00a0${displayName(pet.name)}`;
  const petHref = `/dashboard/pets/${pet._id}`;

  if (sentId) {
    return (
      <ApplicationSent applicationId={sentId} pet={pet} petName={petName} />
    );
  }

  // As mesmas regras do servidor (createApplication), para ninguém preencher
  // tudo e só então descobrir que não pode enviar. Durante o envio não vale:
  // a solicitação nova chega aqui antes da tela de confirmação.
  if (!isSubmitting) {
    if (pet.ownerId === currentUser._id) {
      return (
        <Notice
          title="Este pet é seu"
          text="Você não pode adotar um pet que você mesmo está doando."
          href={petHref}
          linkText="Voltar para o pet"
        />
      );
    }
    if (
      application &&
      !["cancelada", "encerrada"].includes(application.status)
    ) {
      return (
        <Notice
          title="Você já enviou uma solicitação"
          text={`Veja nela a resposta de quem está doando ${petName}.`}
          href={`/dashboard/applications/${application._id}`}
          linkText="Ver solicitação"
        />
      );
    }
    if (!pet.isAvailable) {
      return (
        <Notice
          title="Adoção indisponível"
          text="No momento, este pet não está disponível para adoção."
          href="/dashboard/discover"
          linkText="Ver outros pets"
        />
      );
    }
  }

  // Experiência e tipo de casa também são perguntados nas Configurações:
  // quem já respondeu lá encontra essas opções marcadas (e pode trocar).
  const saved = currentUser.preferences ?? {};
  const answers = {
    ...formData,
    experience: formData.experience || saved.experience || "",
    livingSpace: formData.livingSpace || saved.livingSpace || "",
  };
  const usedSaved = Boolean(saved.experience || saved.livingSpace);

  const setField = (field, value) =>
    setFormData((prev) => ({ ...prev, [field]: value }));
  const isMissing = (field) => !answers[field].trim();
  const hasErrors = showErrors && REQUIRED_FIELDS.some(isMissing);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const firstMissing = REQUIRED_FIELDS.find(isMissing);
    if (firstMissing) {
      setShowErrors(true);
      // leva até a primeira pergunta sem resposta
      const control = e.currentTarget.elements[firstMissing];
      const target = control instanceof RadioNodeList ? control[0] : control;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "center" });
      return;
    }

    setIsSubmitting(true);
    try {
      // o servidor define solicitante e dono, e notifica o dono
      const applicationId = await createApplication({
        petId: pet._id,
        applicationData: answers,
      });
      setSentId(applicationId);
    } catch (error) {
      console.error("Erro ao enviar a solicitação.", error);
      toast.error(
        error instanceof ConvexError
          ? error.data
          : "Falha ao enviar a solicitação. Tente novamente.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={pageClass}>
      <div className={wrapClass}>
        <Link href={petHref} className={`${linkClass} mb-4 gap-1.5`}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar para {petName}
        </Link>

        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-20">
          <form
            onSubmit={handleSubmit}
            noValidate
            aria-label="Solicitação de adoção"
            className="flex min-w-0 flex-col gap-10"
          >
            <div className="flex flex-col gap-3">
              <h1 className={titleClass}>Quero adotar {petName}</h1>
              <p className="max-w-[520px] text-[17px]">
                Conte um pouco sobre você e a sua casa. Quem está doando irá ler
                suas respostas.
                {usedSaved &&
                  " Já marcamos o que você respondeu nas Configurações."}
              </p>
            </div>

            {QUESTIONS.map((question) => (
              <ChoiceQuestion
                key={question.field}
                question={question}
                value={answers[question.field]}
                onChange={(value) => setField(question.field, value)}
                showError={showErrors && isMissing(question.field)}
              />
            ))}

            <TextQuestion
              field="reason"
              title={`Por que você quer adotar ${petName}?`}
              hint="O que chamou sua atenção e como seria a rotina de vocês."
              value={formData.reason}
              onChange={(value) => setField("reason", value)}
              showError={showErrors && isMissing("reason")}
            />
            <TextQuestion
              field="references"
              title="Referências"
              hint="Um veterinário ou alguém que já viu você cuidar de um pet."
              value={formData.references}
              onChange={(value) => setField("references", value)}
              optional
            />
            <TextQuestion
              field="additionalInfo"
              title="Mais alguma coisa?"
              hint="O que mais você quiser contar."
              value={formData.additionalInfo}
              onChange={(value) => setField("additionalInfo", value)}
              optional
            />

            {/* no computador, o contato fica na coluna ao lado */}
            <ContactBox user={currentUser} className="lg:hidden" />

            <div className="flex flex-col gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className={cn(buttonClass, "w-full disabled:opacity-60")}
              >
                {isSubmitting ? "Enviando..." : "Enviar solicitação"}
              </button>
              <p role="alert" className={errorClass}>
                {hasErrors && "Falta responder às perguntas marcadas acima."}
              </p>
            </div>
          </form>

          <aside aria-label="Resumo" className="hidden flex-col gap-8 lg:flex">
            <div className="flex flex-col gap-4">
              <div className="bg-background-100 relative aspect-square overflow-hidden rounded-[10px]">
                {pet.images?.[0] ? (
                  <Image
                    src={pet.images[0]}
                    alt={displayName(pet.name)}
                    fill
                    sizes="300px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center">
                    <PawPrint
                      className="size-14 text-neutral-300"
                      aria-hidden="true"
                    />
                  </div>
                )}
              </div>
              <div className="text-ink-600">
                <p className="font-heading text-ink-900 text-[22px] leading-snug font-bold break-words">
                  {displayName(pet.name)}
                </p>
                <p className="first-letter:uppercase">
                  {pet.breed}, {pet.age} {pet.age === 1 ? "ano" : "anos"}, porte{" "}
                  {pet.size.toLowerCase()}
                </p>
                <p>{pet.location}</p>
              </div>
            </div>
            <ContactBox user={currentUser} />
          </aside>
        </div>
      </div>
    </div>
  );
}
