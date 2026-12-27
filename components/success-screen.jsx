"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { figtree } from "@/app/fonts";

// Tela que entra no lugar do formulário depois que deu certo. children são
// os próximos passos (links ou botões).
export default function SuccessScreen({ title, text, image, alt, children }) {
  const headingRef = useRef(null);

  // o formulário some: volta ao topo e avisa quem usa leitor de tela
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className={`${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`}
    >
      <div className="mx-auto flex max-w-[1120px] flex-col gap-12 px-5 pt-12 pb-20 md:flex-row md:items-center md:gap-20 md:px-8 md:pt-16">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em] text-balance break-words outline-none"
          >
            {title}
          </h1>
          <p className="max-w-[460px] text-lg">{text}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-7 gap-y-3">
            {children}
          </div>
        </div>
        {image && (
          <div className="bg-background-100 relative h-[320px] w-full max-w-[360px] overflow-hidden rounded-t-full md:h-[380px] md:w-[36%]">
            <Image
              src={image}
              alt={alt}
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
