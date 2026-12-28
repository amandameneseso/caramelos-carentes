"use client";

import Link from "next/link";
import "./globals.css";
import { bricolage, figtree } from "./fonts";
import { buttonClass, textLinkClass } from "@/lib/styles";

// Último recurso: erro no layout raiz. Substitui o layout inteiro, então
// tem o próprio <html> e <body> e não usa providers (Clerk, Convex) nem os
// componentes do site (só o Link do Next, a fonte e as classes).
export default function GlobalError({ retry, unstable_retry, reset }) {
  const tryAgain = retry ?? unstable_retry ?? reset;

  return (
    <html lang="pt-BR">
      <body
        className={`${figtree.className} ${bricolage.variable} text-ink-900 bg-white antialiased`}
      >
        <title>Algo deu errado | Caramelos Carentes</title>
        <main className="mx-auto flex max-w-[1120px] flex-col gap-4 px-5 pt-24 pb-20 md:px-8">
          <h1 className="font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em]">
            Algo deu errado
          </h1>
          <p className="max-w-[460px] text-lg">
            O site não conseguiu carregar. Tente de novo em instantes.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-7 gap-y-3">
            <button
              type="button"
              onClick={() => tryAgain()}
              className={buttonClass}
            >
              Tentar de novo
            </button>
            <Link href="/" className={textLinkClass}>
              Voltar ao início
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
