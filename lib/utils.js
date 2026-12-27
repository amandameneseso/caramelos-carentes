import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// Nome do pet com a primeira letra maiúscula ("caçorro" -> "Caçorro").
export function displayName(name) {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

// A raça é opcional: em branco, mostra que o pet não tem raça definida.
export function breedText(breed) {
  return breed?.trim() || "Sem raça definida";
}
