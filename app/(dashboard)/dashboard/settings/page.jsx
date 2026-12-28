"use client";

import { useState } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { figtree } from "@/app/fonts";
import CityCombobox from "@/components/city-combobox";
import {
  ChoiceField,
  fieldClass,
  focusField,
  InputField,
  TextAreaField,
} from "@/components/form-fields";
import LoadingSpinner from "@/components/loading-spinner";
import { api } from "@/convex/_generated/api";
import { LIMITS, normalizePhone } from "@/convex/lib/limits";
import { APPLICATION_QUESTIONS } from "@/lib/application-questions";
import {
  ACTIVITY_LEVELS,
  AGE_RANGES,
  PET_SIZES,
  PET_TYPES,
} from "@/lib/pet-options";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const sectionTitleClass = "font-heading text-[26px] leading-tight font-bold";

const PROFILE_FIELDS = ["name", "phone", "location", "bio"];

// preferências em que dá para marcar várias opções
const LIST_OPTIONS = { petType: PET_TYPES, size: PET_SIZES, age: AGE_RANGES };

// as mesmas perguntas da solicitação de adoção, que já vêm marcadas lá
const HOME_QUESTIONS = ["livingSpace", "experience"].map((field) =>
  APPLICATION_QUESTIONS.find((question) => question.field === field),
);

// "" = sem preferência (não é enviado: o servidor só aceita os da lista)
const ACTIVITY_OPTIONS = [
  { value: "", label: "Tanto faz" },
  ...ACTIVITY_LEVELS,
];

// O que está salvo, no formato do formulário.
function toFormValues(user) {
  const preferences = user.preferences ?? {};
  // na ordem das opções, para comparar com o que está no formulário
  const list = (field) =>
    LIST_OPTIONS[field]
      .map(({ value }) => value)
      .filter((value) => preferences[field]?.includes(value));

  return {
    name: user.name || "",
    phone: user.phone || "",
    location: user.location || "",
    bio: user.bio || "",
    petType: list("petType"),
    size: list("size"),
    age: list("age"),
    activityLevel: preferences.activityLevel || "",
    livingSpace: preferences.livingSpace || "",
    experience: preferences.experience || "",
  };
}

// Campos com regra, na ordem da página. Cada um devolve o texto do erro ou "".
const RULES = {
  name: ({ name }) => (name.trim() ? "" : "Escreva o seu nome."),
  phone: ({ phone }) =>
    !phone.trim() || normalizePhone(phone)
      ? ""
      : "Use o DDD e o número, como (86) 99999-9999.",
};

function FormSection({ title, hint, children }) {
  return (
    <section className="border-ink-100 flex flex-col gap-7 border-t pt-8">
      <div className="flex flex-col gap-1">
        <h2 className={sectionTitleClass}>{title}</h2>
        <p className="text-ink-600">{hint}</p>
      </div>
      {children}
    </section>
  );
}

function DeleteAccount({ onDelete, isDeleting }) {
  const [isAsking, setIsAsking] = useState(false);

  return (
    <section className="border-ink-100 flex flex-col items-start gap-3.5 border-t pt-8">
      {isAsking ? (
        <>
          <h2 className={sectionTitleClass}>Excluir a sua conta?</h2>
          <p className="max-w-[520px]">
            O seu perfil, os seus pets, as solicitações e as notificações serão
            apagados. Não dá para desfazer.
          </p>
          <div className="mt-1.5 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <button
              type="button"
              onClick={onDelete}
              disabled={isDeleting}
              className={cn(
                buttonClass,
                "bg-red-800 px-6 hover:bg-red-900 disabled:opacity-60",
              )}
            >
              {isDeleting ? "Excluindo..." : "Sim, excluir minha conta"}
            </button>
            <button
              type="button"
              autoFocus // o botão que abriu a pergunta sumiu
              onClick={() => setIsAsking(false)}
              disabled={isDeleting}
              className="border-ink-900 hover:bg-background-100 min-h-13 rounded-[10px] border bg-white px-6 font-semibold transition-colors disabled:opacity-60"
            >
              Voltar
            </button>
          </div>
        </>
      ) : (
        <>
          <h2 className={sectionTitleClass}>Excluir conta</h2>
          <p className="max-w-[520px]">
            Apaga o seu perfil, os seus pets, as solicitações e as notificações.
          </p>
          <button
            type="button"
            onClick={() => setIsAsking(true)}
            className={`${textLinkClass} hover:text-ink-900 text-red-800`}
          >
            Excluir minha conta
          </button>
        </>
      )}
    </section>
  );
}

export default function SettingsPage() {
  const { signOut } = useClerk();
  const { user } = useUser();
  const router = useRouter();

  const currentUser = useQuery(api.users.getCurrentUser);
  const updateUser = useMutation(api.users.updateUser);
  const deleteUser = useMutation(api.users.deleteUser);

  // Só o que a pessoa mudou; o resto vem sempre do que está salvo.
  const [edits, setEdits] = useState({});
  const [showErrors, setShowErrors] = useState(false);
  const [cityError, setCityError] = useState(false);
  const [discards, setDiscards] = useState(0);
  const [justSaved, setJustSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!currentUser) return <LoadingSpinner />;

  const saved = toFormValues(currentUser);
  const values = { ...saved, ...edits };
  const isDirty = Object.keys(edits).some(
    (field) => JSON.stringify(edits[field]) !== JSON.stringify(saved[field]),
  );

  const setField = (field, value) => {
    setEdits((prev) => ({ ...prev, [field]: value }));
    setJustSaved(false);
    if (field === "location") setCityError(false);
  };

  // value, onChange e erro de cada campo
  const bind = (field) => ({
    field,
    value: values[field],
    onChange: (value) => setField(field, value),
    error: showErrors && RULES[field]?.(values),
  });

  const handleDiscard = () => {
    setEdits({});
    setShowErrors(false);
    setCityError(false);
    setDiscards((n) => n + 1); // limpa o texto digitado no campo de cidade
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving || !isDirty) return;

    const form = e.currentTarget;
    const firstError = Object.keys(RULES).find((field) => RULES[field](values));
    // texto digitado sem escolher uma cidade: salvar apagaria a cidade
    const isCityLoose =
      !values.location && form.elements.location.value.trim() !== "";
    if (firstError || isCityLoose) {
      setShowErrors(true);
      setCityError(isCityLoose);
      focusField(form, firstError ?? "location");
      return;
    }

    setIsSaving(true);
    try {
      const profile = {};
      const preferences = {};
      for (const [field, value] of Object.entries(values)) {
        if (PROFILE_FIELDS.includes(field)) profile[field] = value;
        else if (value !== "") preferences[field] = value;
      }
      await updateUser({ ...profile, preferences });
      setEdits({});
      setShowErrors(false);
      setJustSaved(true);
      toast.success("Alterações salvas.");
    } catch (error) {
      console.error("Erro ao salvar as configurações", error);
      toast.error(
        error instanceof ConvexError
          ? error.data
          : "Não foi possível salvar as alterações. Tente novamente.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;

    setIsDeleting(true);
    // Impede o layout do dashboard de recriar o perfil enquanto a conta
    // está sendo excluída (o perfil some antes de o login ser removido).
    sessionStorage.setItem("deletingAccount", "1");

    // 1. Apaga os dados no Convex. Precisa vir primeiro: o Convex usa o
    //    token do Clerk para saber quem está pedindo a exclusão.
    try {
      await deleteUser();
    } catch (error) {
      console.error("Erro ao excluir os dados da conta", error);
      toast.error("Não foi possível excluir a conta. Tente novamente.");
      sessionStorage.removeItem("deletingAccount");
      setIsDeleting(false);
      return;
    }

    // 2. Apaga a conta de login no Clerk (isso também encerra a sessão).
    try {
      await user.delete();
      toast.success("Conta excluída.");
    } catch (error) {
      console.error("Erro ao excluir a conta no Clerk", error);
      toast.error(
        "Seus dados foram apagados, mas não foi possível remover o login. Entre em contato com o suporte.",
      );
      await signOut();
    }

    sessionStorage.removeItem("deletingAccount");
    router.push("/");
  };

  const saveButton = (
    <button
      type="submit"
      disabled={isSaving}
      className={cn(buttonClass, "w-full px-5 disabled:opacity-60")}
    >
      {isSaving ? "Salvando..." : "Salvar alterações"}
    </button>
  );
  const discardButton = (
    <button
      type="button"
      onClick={handleDiscard}
      disabled={isSaving}
      className={`${textLinkClass} hover:text-ink-600 self-center disabled:opacity-60`}
    >
      Descartar
    </button>
  );

  return (
    <div
      className={`${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`}
    >
      <form onSubmit={handleSubmit} noValidate aria-label="Configurações">
        <div className="mx-auto grid max-w-[1120px] gap-12 px-5 pt-10 pb-20 md:px-8 md:pt-12 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-20">
          <div className="flex min-w-0 flex-col gap-10">
            <h1 className="font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em]">
              Configurações
            </h1>

            <FormSection
              title="Seu perfil"
              hint="O telefone só vai para o doador quando ele aprova uma solicitação sua."
            >
              <InputField
                {...bind("name")}
                title="Nome ou instituição"
                maxLength={LIMITS.userName}
                autoComplete="name"
              />
              <div className="grid items-start gap-x-5 gap-y-7 sm:grid-cols-2">
                <InputField
                  {...bind("phone")}
                  title="Telefone com DDD"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  maxLength={20}
                  optional
                />
                {/* o próprio campo mostra o erro */}
                <InputField field="location" title="Cidade">
                  <CityCombobox
                    key={discards}
                    id="location"
                    value={values.location}
                    onChange={(city) => setField("location", city)}
                    placeholder=""
                    showError={cityError}
                    inputClassName={cn(fieldClass, "h-13 px-4 shadow-none")}
                  />
                </InputField>
              </div>
              <TextAreaField
                {...bind("bio")}
                title="Sobre você"
                maxLength={LIMITS.bio}
                optional
              />
            </FormSection>

            <FormSection
              title="O pet que você procura"
              hint="Com isso, escolhemos os pets que aparecem no seu Feed. Marque quantos quiser."
            >
              <ChoiceField
                {...bind("petType")}
                title="Espécie"
                options={PET_TYPES}
                columnsClass="sm:grid-cols-3"
                multiple
              />
              <ChoiceField
                {...bind("size")}
                title="Porte"
                options={PET_SIZES}
                columnsClass="sm:grid-cols-3"
                multiple
              />
              <ChoiceField
                {...bind("age")}
                title="Idade"
                options={AGE_RANGES}
                columnsClass="sm:grid-cols-3"
                multiple
              />
              <ChoiceField
                {...bind("activityLevel")}
                title="Nível de atividade"
                options={ACTIVITY_OPTIONS}
              />
            </FormSection>

            <FormSection
              title="Sua casa e sua experiência"
              hint="Estas respostas já vêm marcadas quando você pede para adotar um pet."
            >
              {HOME_QUESTIONS.map((question) => (
                <ChoiceField
                  key={question.field}
                  {...bind(question.field)}
                  title={question.title}
                  options={question.options}
                />
              ))}
            </FormSection>

            <DeleteAccount
              onDelete={handleDeleteAccount}
              isDeleting={isDeleting}
            />
          </div>

          <aside
            aria-label="Salvar"
            className="bg-secondary-100 hidden flex-col gap-3.5 self-start rounded-[10px] p-6 lg:sticky lg:top-24 lg:flex"
          >
            <div aria-live="polite" className="flex flex-col gap-3.5">
              <h2 className="font-heading text-xl leading-tight font-bold">
                {isDirty
                  ? "Alterações não salvas"
                  : justSaved
                    ? "Tudo salvo!"
                    : "Tudo em dia"}
              </h2>
              <p>
                {isDirty
                  ? "Salve para valer no seu perfil e no Feed."
                  : justSaved
                    ? "Suas alterações já estão valendo."
                    : "Mude o que quiser e salve aqui."}
              </p>
            </div>
            {isDirty ? (
              <>
                {saveButton}
                {discardButton}
              </>
            ) : (
              <Link
                href="/dashboard/profile"
                className={`${textLinkClass} self-start`}
              >
                Ver meu perfil
              </Link>
            )}
          </aside>
        </div>

        {/* no celular, uma barra no pé da tela, só com algo para salvar */}
        {isDirty && (
          <div className="border-ink-100 sticky bottom-0 z-20 flex items-center gap-5 border-t bg-white px-5 py-3 md:px-8 lg:hidden">
            {discardButton}
            {saveButton}
          </div>
        )}
      </form>
    </div>
  );
}
