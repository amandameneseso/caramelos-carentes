import { Bricolage_Grotesque, Figtree } from "next/font/google";

// Fonte dos textos da página inicial e das telas de entrar e de cadastro.
export const figtree = Figtree({ subsets: ["latin"] });

// Fonte dos títulos (classe font-heading). Usada no layout principal e em
// app/global-error.jsx, que substitui o layout.
export const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});
