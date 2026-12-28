import ErrorScreen, { HomeLink, PetsLink } from "@/components/error-screen";

export const metadata = {
  title: "Página não encontrada",
};

// Endereço que não existe no site (ou notFound() chamado numa página).
export default function NotFound() {
  return (
    <main className="min-h-screen bg-white">
      <ErrorScreen
        code="Erro 404"
        title="Esta página não existe"
        description="O endereço pode estar errado, ou a página foi removida."
        image="/images/hero-cats.jpg"
        imageAlt="Dois gatos deitados na grama"
        showLogo
      >
        <PetsLink isMain />
        <HomeLink />
      </ErrorScreen>
    </main>
  );
}
