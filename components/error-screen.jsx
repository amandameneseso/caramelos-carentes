import Image from "next/image";
import Link from "next/link";
import { figtree } from "@/app/fonts";
import LandingLogo from "@/components/landing/landing-logo";
import { buttonClass, textLinkClass } from "@/lib/styles";

// Visual comum das páginas de erro e 404 (app/not-found.jsx, app/error.jsx
// e app/(dashboard)/dashboard/error.jsx).
// - showLogo: fora do painel, onde não há cabeçalho
// - image: foto opcional ao lado do texto
// - children: os próximos passos
export default function ErrorScreen({
  code,
  title,
  description,
  image,
  imageAlt = "",
  showLogo = false,
  children,
}) {
  return (
    <div
      className={`${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`}
    >
      {showLogo && (
        <header className="mx-auto max-w-7xl px-5 py-4 md:px-8">
          <LandingLogo />
        </header>
      )}
      <div className="mx-auto flex max-w-[1120px] flex-col gap-12 px-5 pt-12 pb-20 md:flex-row md:items-center md:gap-20 md:px-8 md:pt-16">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {code && <p className="text-ink-600 font-semibold">{code}</p>}
          <h1 className="font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
            {title}
          </h1>
          <p className="max-w-[460px] text-lg">{description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-7 gap-y-3">
            {children}
          </div>
        </div>
        {image && (
          <div className="bg-background-100 relative h-[340px] w-full max-w-[360px] overflow-hidden rounded-t-[180px] rounded-b-[10px] md:h-[440px] md:w-[36%]">
            <Image
              src={image}
              alt={imageAlt}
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

export function RetryButton({ onClick }) {
  return (
    <button type="button" onClick={onClick} className={buttonClass}>
      Tentar de novo
    </button>
  );
}

export function HomeLink() {
  return (
    <Link href="/" className={textLinkClass}>
      Voltar ao início
    </Link>
  );
}

// isMain: o caminho principal da tela, como botão
export function PetsLink({ isMain = false }) {
  return (
    <Link
      href="/dashboard/discover"
      className={isMain ? buttonClass : textLinkClass}
    >
      Ver pets para adoção
    </Link>
  );
}
