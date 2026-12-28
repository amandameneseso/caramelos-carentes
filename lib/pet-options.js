// Opções dos campos de pet, usadas no cadastro (components/pet-form.jsx) e nas
// Configurações. Os valores são os aceitos pelo servidor
// (convex/lib/validators.js).
const toOptions = (values) => values.map((value) => ({ value, label: value }));

export const PET_TYPES = [
  { value: "cachorro", label: "Cachorro" },
  { value: "gato", label: "Gato" },
  { value: "outros", label: "Outro" },
];
export const PET_GENDERS = toOptions(["Macho", "Fêmea"]);
export const PET_SIZES = toOptions(["Pequeno", "Médio", "Grande"]);
export const ACTIVITY_LEVELS = [
  { value: "Baixo", label: "Baixo, calmo" },
  { value: "Médio", label: "Médio" },
  { value: "Alto", label: "Alto, cheio de energia" },
];
// as mesmas faixas de AGE_RANGES (convex/pets.js)
export const AGE_RANGES = [
  { value: "filhote", label: "Até 1 ano" },
  { value: "adulto", label: "De 2 a 7 anos" },
  { value: "idoso", label: "8 anos ou mais" },
];
