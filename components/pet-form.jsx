"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ConvexError } from "convex/values";
import { PawPrint } from "lucide-react";
import { toast } from "sonner";
import CityCombobox from "./city-combobox";
import {
  ChoiceField,
  errorClass,
  fieldClass,
  focusField,
  InputField,
  legendClass,
  TextAreaField,
} from "./form-fields";
import PetPhotosField from "./pet-photos-field";
import { LIMITS } from "@/convex/lib/limits";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { breedText, cn, displayName } from "@/lib/utils";

const EMPTY_PET = {
  name: "",
  type: "",
  breed: "",
  age: "",
  size: "",
  gender: "",
  description: "",
  images: [],
  activityLevel: "",
  goodWithKids: false,
  goodWithPets: false,
  isHouseTrained: false,
  isCastrado: false,
  medicalInfo: "",
  adoptionFee: "",
  location: "",
  isAvailable: true,
};

const toOptions = (values) => values.map((value) => ({ value, label: value }));

// valores aceitos pelo servidor (convex/lib/validators.js)
const TYPES = [
  { value: "cachorro", label: "Cachorro" },
  { value: "gato", label: "Gato" },
  { value: "outros", label: "Outro" },
];
const GENDERS = toOptions(["Macho", "Fêmea"]);
const SIZES = toOptions(["Pequeno", "Médio", "Grande"]);
const ACTIVITY_LEVELS = [
  { value: "Baixo", label: "Baixo, calmo" },
  { value: "Médio", label: "Médio" },
  { value: "Alto", label: "Alto, cheio de energia" },
];

const MAX_AGE = 30;

// Campos com regra, na ordem em que aparecem na página: o primeiro com erro
// recebe o foco. Cada um devolve o texto do erro ou "".
const RULES = {
  images: (pet) => (pet.images.length ? "" : "Adicione pelo menos uma foto."),
  type: (pet) => (pet.type ? "" : "Escolha uma opção."),
  name: (pet) => (pet.name.trim() ? "" : "Escreva o nome do pet."),
  gender: (pet) => (pet.gender ? "" : "Escolha uma opção."),
  age: (pet) =>
    /^\d+$/.test(pet.age) && Number(pet.age) <= MAX_AGE
      ? ""
      : `Escreva a idade, de 0 a ${MAX_AGE}.`,
  location: (pet) => (pet.location ? "" : "Escolha a cidade na lista."),
  size: (pet) => (pet.size ? "" : "Escolha uma opção."),
  activityLevel: (pet) => (pet.activityLevel ? "" : "Escolha uma opção."),
  description: (pet) =>
    pet.description.trim() ? "" : "Escreva uma descrição.",
  adoptionFee: (pet) =>
    Number(pet.adoptionFee) >= 0 ? "" : "A taxa não pode ser negativa.",
};

// Converte um pet do Convex para os valores do formulário.
export function petToFormValues(pet) {
  return {
    name: pet.name || "",
    type: pet.type || "",
    breed: pet.breed || "",
    age: pet.age?.toString() ?? "",
    size: pet.size || "",
    gender: pet.gender || "",
    description: pet.description || "",
    images: pet.images || [],
    activityLevel: pet.activityLevel || "",
    goodWithKids: pet.goodWithKids || false,
    goodWithPets: pet.goodWithPets || false,
    isHouseTrained: pet.isHouseTrained || false,
    isCastrado: pet.isCastrado || false,
    medicalInfo: pet.medicalInfo || "",
    adoptionFee: pet.adoptionFee ? pet.adoptionFee.toString() : "",
    location: pet.location || "",
    isAvailable: pet.isAvailable ?? true,
  };
}

function FormSection({ title, hint, children }) {
  return (
    <section className="border-ink-100 flex flex-col gap-7 border-t pt-8">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-[26px] leading-tight font-bold">
          {title}
        </h2>
        {hint && <p className="text-ink-600">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function CheckboxField({ field, label, checked, onChange }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        name={field}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-primary-700 size-5 shrink-0 cursor-pointer"
      />
      {label}
    </label>
  );
}

// O card do pet como sai na busca (components/pet-tile.jsx), sem o link.
function PetPreview({ pet }) {
  const details = [
    breedText(pet.breed),
    pet.age ? `${pet.age} ${Number(pet.age) === 1 ? "ano" : "anos"}` : "idade",
    pet.size ? `porte ${pet.size.toLowerCase()}` : "porte",
  ];

  return (
    <aside
      aria-label="Prévia"
      className="hidden flex-col gap-4 self-start lg:sticky lg:top-24 lg:flex"
    >
      <h2 className="font-heading text-xl leading-tight font-bold">
        Como vai aparecer na busca
      </h2>
      <div className="bg-background-100 relative aspect-square overflow-hidden rounded-[10px]">
        {pet.images[0] ? (
          <Image
            src={pet.images[0]}
            alt="Primeira foto do pet"
            fill
            sizes="300px"
            className="object-cover"
          />
        ) : (
          <div className="text-ink-600 flex size-full flex-col items-center justify-center gap-2">
            <PawPrint className="size-14 text-neutral-300" aria-hidden="true" />
            A primeira foto aparece aqui
          </div>
        )}
      </div>
      <div className="text-ink-600 flex flex-col gap-0.5 break-words">
        <p className="font-heading text-ink-900 text-[22px] leading-snug font-bold">
          {displayName(pet.name.trim()) || "Nome do pet"}
        </p>
        <p>{details.join(", ")}</p>
        <p>{pet.location || "Cidade"}</p>
      </div>
    </aside>
  );
}

/**
 * Formulário de pet usado para adicionar e para editar.
 *
 * - header: título da página, no topo da coluna do formulário
 * - initialValues: valores iniciais (use petToFormValues(pet) na edição)
 * - onSubmit(dados): salva; recebe os campos já convertidos (idade e taxa como
 *   número). Se lançar erro, o formulário mostra a explicação do servidor
 *   (ConvexError: limite de envios, cidade fora da lista, texto longo) ou,
 *   para outros erros, errorMessage.
 * - showAvailability: mostra o campo "Disponível para adoção" (só na edição)
 * - onDelete: se informado, mostra o botão de excluir
 */
export default function PetForm({
  header,
  initialValues,
  onSubmit,
  submitLabel,
  submittingLabel,
  errorMessage,
  cancelHref,
  showAvailability = false,
  onDelete,
}) {
  const [petData, setPetData] = useState({ ...EMPTY_PET, ...initialValues });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const setField = (field, value) =>
    setPetData((prev) => ({ ...prev, [field]: value }));

  const errorOf = (field) => (showErrors ? RULES[field](petData) : "");
  const firstError = Object.keys(RULES).find((field) => RULES[field](petData));

  // value, onChange e erro de cada campo
  const bind = (field) => ({
    field,
    value: petData[field],
    onChange: (value) => setField(field, value),
    error: RULES[field] && errorOf(field),
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (isUploading) {
      toast.warning("Espere as fotos terminarem de ser enviadas.");
      return;
    }
    if (firstError) {
      setShowErrors(true);
      focusField(e.currentTarget, firstError);
      return;
    }

    // Taxa em branco: no cadastro, o campo não é enviado. Na edição, isso
    // quer dizer "não mudar"; para tirar a taxa que existia, envia 0.
    const emptyFee = initialValues?.adoptionFee ? 0 : undefined;
    const data = {
      name: petData.name,
      type: petData.type,
      breed: petData.breed.trim(),
      age: Number(petData.age),
      size: petData.size,
      gender: petData.gender,
      description: petData.description,
      images: petData.images,
      activityLevel: petData.activityLevel,
      goodWithKids: petData.goodWithKids,
      goodWithPets: petData.goodWithPets,
      isHouseTrained: petData.isHouseTrained,
      isCastrado: petData.isCastrado,
      medicalInfo: petData.medicalInfo,
      adoptionFee: petData.adoptionFee
        ? parseFloat(petData.adoptionFee)
        : emptyFee,
      location: petData.location,
    };
    if (showAvailability) data.isAvailable = petData.isAvailable;

    setIsSubmitting(true);
    try {
      await onSubmit(data);
    } catch (error) {
      console.error(errorMessage, error);
      toast.error(error instanceof ConvexError ? error.data : errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const ending = petData.gender === "Fêmea" ? "a" : "o";

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-20">
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-label="Dados do pet"
        className="flex min-w-0 flex-col gap-10"
      >
        {header}

        <FormSection
          title="Fotos"
          hint="De 1 a 5 fotos. A primeira é a que aparece na busca."
        >
          <PetPhotosField
            images={petData.images}
            onAdd={(urls) =>
              setPetData((prev) => ({
                ...prev,
                images: [...prev.images, ...urls],
              }))
            }
            onRemove={(url) =>
              setPetData((prev) => ({
                ...prev,
                images: prev.images.filter((image) => image !== url),
              }))
            }
            isUploading={isUploading}
            onUploadingChange={setIsUploading}
            error={errorOf("images")}
          />
        </FormSection>

        <FormSection title="Sobre o pet">
          <ChoiceField
            {...bind("type")}
            title="Espécie"
            options={TYPES}
            columnsClass="sm:grid-cols-3"
          />
          <div className="grid items-start gap-x-5 gap-y-7 sm:grid-cols-2">
            <InputField
              {...bind("name")}
              title="Nome"
              maxLength={LIMITS.petName}
              autoComplete="off"
            />
            <InputField
              {...bind("breed")}
              title="Raça"
              maxLength={LIMITS.breed}
              optional
            />
          </div>
          <ChoiceField
            {...bind("gender")}
            title="Sexo"
            options={GENDERS}
            columnsClass="grid-cols-2"
          />
          <div className="grid items-start gap-x-5 gap-y-7 sm:grid-cols-2">
            <InputField
              {...bind("age")}
              title="Idade em anos"
              type="number"
              min="0"
              max={MAX_AGE}
              inputMode="numeric"
            />
            {/* só aceita cidades da lista do IBGE ("Teresina - PI"); o próprio
                campo mostra o erro */}
            <InputField field="location" title="Cidade">
              <CityCombobox
                id="location"
                value={petData.location}
                onChange={(city) => setField("location", city)}
                placeholder=""
                showError={Boolean(errorOf("location"))}
                inputClassName={cn(fieldClass, "h-13 px-4 shadow-none")}
              />
            </InputField>
          </div>
          <ChoiceField
            {...bind("size")}
            title="Porte"
            options={SIZES}
            columnsClass="sm:grid-cols-3"
          />
          <ChoiceField
            {...bind("activityLevel")}
            title="Nível de atividade"
            options={ACTIVITY_LEVELS}
            columnsClass="sm:grid-cols-3"
          />
        </FormSection>

        <FormSection title="Comportamento e saúde">
          <fieldset className="min-w-0">
            <legend className={`${legendClass} mb-1`}>
              Marque o que se aplica
            </legend>
            <div className="grid gap-x-5 sm:grid-cols-2">
              {[
                ["goodWithKids", "Sociável com crianças"],
                ["goodWithPets", "Sociável com animais"],
                ["isHouseTrained", `Adestrad${ending}`],
                ["isCastrado", `Castrad${ending}`],
              ].map(([field, label]) => (
                <CheckboxField
                  key={field}
                  field={field}
                  label={label}
                  checked={petData[field]}
                  onChange={(checked) => setField(field, checked)}
                />
              ))}
            </div>
          </fieldset>
          <TextAreaField
            {...bind("description")}
            title="Descrição"
            hint="Personalidade, rotina, do que gosta e do que tem medo."
            maxLength={LIMITS.description}
          />
          <TextAreaField
            {...bind("medicalInfo")}
            title="Saúde"
            hint="Vacinas, doenças, remédios ou cuidados especiais."
            maxLength={LIMITS.medicalInfo}
            optional
          />
          <InputField
            {...bind("adoptionFee")}
            title="Taxa de adoção"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            prefix="R$"
            optional
          />
        </FormSection>

        {showAvailability && (
          <FormSection title="Disponibilidade">
            <div>
              <CheckboxField
                field="isAvailable"
                label="Disponível para adoção"
                checked={petData.isAvailable}
                onChange={(checked) => setField("isAvailable", checked)}
              />
              <p className="text-ink-600">
                Desmarque quando o pet já tiver sido adotado. Ele deixa de
                aparecer nas buscas e não recebe novas solicitações.
              </p>
            </div>
          </FormSection>
        )}

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className={cn(buttonClass, "w-full disabled:opacity-60")}
          >
            {isSubmitting ? submittingLabel : submitLabel}
          </button>
          <p role="alert" className={errorClass}>
            {showErrors &&
              firstError &&
              "Falta preencher os campos marcados acima."}
          </p>
          <div
            className={cn(
              "flex flex-wrap gap-x-7",
              onDelete ? "justify-between" : "justify-center",
            )}
          >
            <Link href={cancelHref} className={textLinkClass}>
              Cancelar
            </Link>
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className={`${textLinkClass} hover:text-ink-900 text-red-700`}
              >
                Excluir pet
              </button>
            )}
          </div>
        </div>
      </form>

      <PetPreview pet={petData} />
    </div>
  );
}
