"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { figtree } from "@/app/fonts";
import {
  ReceivedApplications,
  SentApplications,
} from "@/components/application-list";
import { APPLICATION_STATUS } from "@/components/application-status-badge";
import { api } from "@/convex/_generated/api";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const labelClass = "mb-1.5 block font-semibold";
const fieldClass =
  "border-ink-300 focus-visible:border-ink-900 h-12 w-full rounded-[10px] border bg-white px-4";

const EMPTY = {
  sent: {
    text: "Você ainda não enviou nenhuma solicitação. Escolha um pet e conte por que quer adotar.",
    href: "/dashboard/discover",
    linkText: "Ver pets",
  },
  received: {
    text: "Você ainda não recebeu solicitações. Quando alguém quiser adotar um pet seu, a solicitação aparece aqui.",
    href: "/dashboard/add-pet",
    linkText: "Doar pet",
  },
};

function LoadingList() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      {Array.from({ length: 3 }, (_, i) => (
        <div
          key={i}
          className="bg-background-100 h-26 animate-pulse rounded-[10px]"
        />
      ))}
    </div>
  );
}

export default function ApplicationsPage() {
  // "Ver todas" do perfil abre direto na aba certa (?tab=received)
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(
    searchParams.get("tab") === "received" ? "received" : "sent",
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const currentUser = useQuery(api.users.getCurrentUser);
  const sent = useQuery(
    api.applications.getApplicationsByApplicant,
    currentUser ? {} : "skip",
  );
  const received = useQuery(
    api.applications.getApplicationsByOwner,
    currentUser ? {} : "skip",
  );

  const tabs = [
    { value: "sent", label: "Enviadas", applications: sent },
    { value: "received", label: "Recebidas", applications: received },
  ];
  const all = activeTab === "sent" ? sent : received;

  // busca pelo nome do pet
  const term = searchTerm.trim().toLowerCase();
  const filtered = all?.filter(
    (app) =>
      (!statusFilter || app.status === statusFilter) &&
      (!term || app.pet?.name.toLowerCase().includes(term)),
  );

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("");
  };

  const renderList = () => {
    if (!all) return <LoadingList />;
    if (all.length === 0) {
      const empty = EMPTY[activeTab];
      return (
        <div className="flex flex-col items-start gap-5">
          <p className="max-w-[520px] text-lg">{empty.text}</p>
          <Link href={empty.href} className={buttonClass}>
            {empty.linkText}
          </Link>
        </div>
      );
    }
    if (filtered.length === 0) {
      return (
        <div className="flex flex-col items-start gap-1">
          <p className="text-lg">Nenhuma solicitação com esses filtros.</p>
          <button
            type="button"
            onClick={clearFilters}
            className={`${textLinkClass} text-primary-700 hover:text-ink-900`}
          >
            Limpar filtros
          </button>
        </div>
      );
    }
    return activeTab === "sent" ? (
      <SentApplications applications={filtered} />
    ) : (
      <ReceivedApplications applications={filtered} all={all} />
    );
  };

  return (
    <div
      className={`${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`}
    >
      <div className="mx-auto flex max-w-[1120px] flex-col gap-8 px-5 pt-10 pb-20 md:px-8">
        <h1 className="font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em]">
          Solicitações
        </h1>

        <div
          role="group"
          aria-label="Tipo de solicitação"
          className="border-ink-300 flex gap-8 border-b"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTab(tab.value)}
                className={cn(
                  "-mb-px flex min-h-12 items-center gap-2 border-b-3 text-lg font-semibold transition-colors",
                  isActive
                    ? "border-ink-900"
                    : "text-ink-600 hover:text-ink-900 border-transparent",
                )}
              >
                {tab.label}
                {tab.applications && (
                  <span className="text-ink-600 font-medium">
                    {tab.applications.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* sem nenhuma solicitação, não há o que filtrar */}
        {all?.length !== 0 && (
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <div className="min-w-0">
              <label htmlFor="busca" className={labelClass}>
                Nome do pet
              </label>
              <input
                id="busca"
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="situacao" className={labelClass}>
                Situação
              </label>
              <div className="relative">
                <select
                  id="situacao"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={cn(
                    fieldClass,
                    "cursor-pointer appearance-none truncate pr-10",
                  )}
                >
                  <option value="">Todas</option>
                  {Object.entries(APPLICATION_STATUS).map(([value, meta]) => (
                    <option key={value} value={value}>
                      {meta.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        )}

        {renderList()}
      </div>
    </div>
  );
}
