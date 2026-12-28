"use client";

import { useEffect } from "react";
import ErrorScreen, { HomeLink, RetryButton } from "@/components/error-screen";

// Erro inesperado numa página fora do painel (o painel tem o próprio:
// app/(dashboard)/dashboard/error.jsx). Erros no layout raiz caem no
// app/global-error.jsx.
export default function Error({ error, retry, unstable_retry, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const tryAgain = retry ?? unstable_retry ?? reset;

  return (
    <main className="min-h-screen bg-white">
      <ErrorScreen
        title="Algo deu errado"
        description="Não foi possível carregar esta página. Tente de novo em instantes."
        showLogo
      >
        <RetryButton onClick={() => tryAgain()} />
        <HomeLink />
      </ErrorScreen>
    </main>
  );
}
