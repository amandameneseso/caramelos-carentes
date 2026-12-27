"use client";

import { useEffect, useState } from "react";
import { usePaginatedQuery, useQuery } from "convex/react";
import { ChevronDown, Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { figtree } from "@/app/fonts";
import CityCombobox from "@/components/city-combobox";
import { PetTileSkeleton } from "@/components/pet-tile";
import StatusPetTile from "@/components/status-pet-tile";
import { api } from "@/convex/_generated/api";
import { containerClass, textLinkClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

const TYPES = [
  { value: "", label: "Todos" },
  { value: "cachorro", label: "Cachorros" },
  { value: "gato", label: "Gatos" },
  { value: "outros", label: "Outros" },
];

const SIZES = [
  { value: "Pequeno", label: "Pequeno" },
  { value: "Médio", label: "Médio" },
  { value: "Grande", label: "Grande" },
];

// faixas de AGE_RANGES (convex/pets.js)
const AGES = [
  { value: "filhote", label: "Até 1 ano" },
  { value: "adulto", label: "2 a 7 anos" },
  { value: "idoso", label: "8 anos ou mais" },
];

const GENDERS = [
  { value: "Macho", label: "Macho" },
  { value: "Fêmea", label: "Fêmea" },
];

const ACTIVITY_LEVELS = [
  { value: "Baixo", label: "Baixo, calmo" },
  { value: "Médio", label: "Médio" },
  { value: "Alto", label: "Alto, cheio de energia" },
];

const TRAITS = [
  { key: "goodWithKids", label: "Sociável com crianças" },
  { key: "goodWithPets", label: "Sociável com animais" },
  { key: "isHouseTrained", label: "Adestrado" },
  { key: "isCastrado", label: "Castrado" },
];

// os que ficam atrás do botão "Mais filtros"
const EXTRA_FILTERS = ["activityLevel", ...TRAITS.map(({ key }) => key)];

// "" = sem filtro (formato que getFilteredPets recebe)
const NO_FILTERS = {
  type: "",
  breed: "",
  size: "",
  age: "",
  gender: "",
  activityLevel: "",
  goodWithKids: "",
  goodWithPets: "",
  isHouseTrained: "",
  isCastrado: "",
  location: "",
};

const labelClass = "mb-1.5 block font-semibold";
const fieldClass =
  "border-ink-300 focus-visible:border-ink-900 w-full rounded-[10px] border bg-white";
const outlineButtonClass =
  "border-ink-900 hover:bg-background-100 rounded-[10px] border bg-white font-semibold transition-colors disabled:opacity-60";
const petGridClass =
  "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-7 md:gap-y-10 lg:grid-cols-4";

function FilterSelect({ id, label, options, value, onChange }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            fieldClass,
            "h-12 cursor-pointer appearance-none truncate pr-10 pl-4",
          )}
        >
          <option value="">Qualquer</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

function PetResults({ pets, status, loadMore, currentUserId }) {
  if (status === "LoadingFirstPage") {
    return (
      <div className={petGridClass} aria-busy="true">
        {Array.from({ length: 8 }, (_, i) => (
          <PetTileSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (pets.length === 0 && status === "Exhausted") {
    return (
      <p className="max-w-[520px] text-lg">
        Nenhum pet combina com tudo isso agora. Tente tirar um filtro ou buscar
        em outra cidade.
      </p>
    );
  }

  return (
    <>
      <div className={petGridClass}>
        {pets.map((pet) => (
          <StatusPetTile
            key={pet._id}
            pet={pet}
            currentUserId={currentUserId}
          />
        ))}
      </div>
      {status !== "Exhausted" && (
        <button
          type="button"
          onClick={() => loadMore(PAGE_SIZE)}
          disabled={status === "LoadingMore"}
          className={cn(outlineButtonClass, "mt-6 min-h-13 self-center px-7")}
        >
          {status === "LoadingMore" ? "Carregando..." : "Carregar mais pets"}
        </button>
      )}
    </>
  );
}

export default function DiscoverPage() {
  // links da página inicial abrem a lista já filtrada (?tipo=cachorro)
  const typeFromUrl = useSearchParams().get("tipo");
  const [filters, setFilters] = useState(() => ({
    ...NO_FILTERS,
    type: TYPES.some(({ value }) => value === typeFromUrl) ? typeFromUrl : "",
  }));
  const [filtersVersion, setFiltersVersion] = useState(0);
  const [showExtra, setShowExtra] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  // espera a pessoa parar de digitar antes de buscar
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // null = visitante sem login (a página é pública)
  const currentUser = useQuery(api.users.getCurrentUser);
  const {
    results: pets,
    status,
    loadMore,
  } = usePaginatedQuery(
    api.pets.getFilteredPets,
    { searchTerm: debouncedSearch, filters },
    { initialNumItems: PAGE_SIZE },
  );

  const setFilter = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const clearFilters = () => {
    setFiltersVersion((v) => v + 1); // limpa também o texto da cidade
    setFilters(NO_FILTERS);
    setSearchTerm("");
    setDebouncedSearch("");
  };

  const isFiltered =
    searchTerm !== "" || Object.values(filters).some((value) => value !== "");
  const extraCount = EXTRA_FILTERS.filter((key) => filters[key]).length;

  const count = `${pets.length}${status === "Exhausted" ? "" : "+"}`;
  const resultsTitle =
    status === "LoadingFirstPage"
      ? "Buscando pets..."
      : pets.length === 0 && status === "Exhausted"
        ? "Nenhum pet encontrado"
        : `${count} ${pets.length === 1 ? "pet encontrado" : "pets encontrados"}`;

  return (
    <div
      className={`${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`}
    >
      {/* busca */}
      <section className="bg-primary-100">
        <div
          className={`${containerClass} flex flex-col gap-7 pt-10 pb-11 md:pt-12`}
        >
          <div className="flex flex-col gap-2.5">
            <h1 className="font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
              Conheça os animais
            </h1>
            <p className="text-[17px]">
              Eles também estão procurando por você.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-[3fr_1fr]">
            <div className="min-w-0">
              <label htmlFor="busca" className={labelClass}>
                Nome, raça ou descrição
              </label>
              <div className="relative">
                <Search
                  className="text-ink-600 pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="busca"
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={cn(fieldClass, "h-13 pr-4 pl-12")}
                />
              </div>
            </div>
            <div className="min-w-0">
              <label htmlFor="cidade" className={labelClass}>
                Cidade
              </label>
              {/* filtra no banco pela cidade exata da lista do IBGE */}
              <CityCombobox
                key={filtersVersion}
                id="cidade"
                value={filters.location}
                onChange={(city) => setFilter("location", city)}
                placeholder=""
                inputClassName={cn(fieldClass, "h-13 px-4 shadow-none")}
              />
            </div>
          </div>
        </div>
      </section>

      <div
        className={`${containerClass} flex flex-col gap-9 pt-8 pb-20 md:pt-9`}
      >
        <section aria-label="Filtros" className="flex flex-col gap-6">
          <div
            role="group"
            aria-label="Espécie"
            className="flex flex-wrap gap-2.5"
          >
            {TYPES.map((type) => {
              const selected = filters.type === type.value;
              return (
                <button
                  key={type.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter("type", type.value)}
                  className={cn(
                    "min-h-12 rounded-[10px] border px-4 font-semibold transition-colors sm:px-5",
                    selected
                      ? "border-ink-900 bg-ink-900 text-white"
                      : "border-ink-300 hover:border-ink-900 bg-white",
                  )}
                >
                  {type.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 items-end gap-4 md:grid-cols-[1fr_1fr_1fr_auto]">
            <FilterSelect
              id="porte"
              label="Porte"
              options={SIZES}
              value={filters.size}
              onChange={(value) => setFilter("size", value)}
            />
            <FilterSelect
              id="idade"
              label="Idade"
              options={AGES}
              value={filters.age}
              onChange={(value) => setFilter("age", value)}
            />
            <FilterSelect
              id="sexo"
              label="Sexo"
              options={GENDERS}
              value={filters.gender}
              onChange={(value) => setFilter("gender", value)}
            />
            <button
              type="button"
              onClick={() => setShowExtra(!showExtra)}
              aria-expanded={showExtra}
              aria-controls="mais-filtros"
              className={cn(outlineButtonClass, "min-h-12 px-4 md:px-5")}
            >
              {showExtra ? "Menos filtros" : "Mais filtros"}
              {extraCount > 0 && ` (${extraCount})`}
            </button>
          </div>

          <div
            id="mais-filtros"
            className={
              showExtra
                ? "flex flex-col gap-x-10 gap-y-5 md:flex-row md:items-start"
                : "hidden"
            }
          >
            <div className="md:w-60 md:shrink-0">
              <FilterSelect
                id="atividade"
                label="Nível de atividade"
                options={ACTIVITY_LEVELS}
                value={filters.activityLevel}
                onChange={(value) => setFilter("activityLevel", value)}
              />
            </div>
            <fieldset className="min-w-0">
              <legend className={labelClass}>Precisa ser</legend>
              <div className="flex flex-wrap gap-x-7">
                {TRAITS.map((trait) => (
                  <label
                    key={trait.key}
                    className="flex min-h-11 cursor-pointer items-center gap-2.5"
                  >
                    <input
                      type="checkbox"
                      checked={filters[trait.key] === "true"}
                      onChange={(e) =>
                        setFilter(trait.key, e.target.checked ? "true" : "")
                      }
                      className="accent-primary-700 size-5 shrink-0 cursor-pointer"
                    />
                    {trait.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </section>

        <section aria-label="Pets" className="flex flex-col gap-6">
          <div className="flex min-h-11 flex-wrap items-center gap-x-6 gap-y-1">
            <h2
              aria-live="polite"
              className="font-heading text-[26px] leading-tight font-bold"
            >
              {resultsTitle}
            </h2>
            {isFiltered && (
              <button
                type="button"
                onClick={clearFilters}
                className={`${textLinkClass} text-primary-700 hover:text-ink-900`}
              >
                Limpar filtros
              </button>
            )}
          </div>
          <PetResults
            pets={pets}
            status={status}
            loadMore={loadMore}
            currentUserId={currentUser?._id}
          />
        </section>
      </div>
    </div>
  );
}
