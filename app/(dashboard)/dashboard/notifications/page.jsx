"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import Link from "next/link";
import { toast } from "sonner";
import { figtree } from "@/app/fonts";
import LoadingSpinner from "@/components/loading-spinner";
import { api } from "@/convex/_generated/api";
import { buttonClass, textLinkClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20; // lidas por vez

const sectionTitleClass =
  "font-heading text-[26px] leading-tight font-bold md:text-[28px]";

// "Hoje, 10:42", "Ontem, 18:30" ou "18/12/2026, 14:07"
function formatDate(timestamp) {
  const date = new Date(timestamp);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  let day = date.toLocaleDateString("pt-BR");
  if (date.toDateString() === new Date().toDateString()) day = "Hoje";
  else if (date.toDateString() === yesterday.toDateString()) day = "Ontem";

  const time = date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day}, ${time}`;
}

// relatedId é o id da solicitação. Não há link nos avisos sem solicitação
// (ex.: a conta da outra pessoa foi excluída) nem no tipo "message", das
// notificações antigas do chat removido.
function getApplicationHref({ type, relatedId }) {
  return relatedId && type !== "message"
    ? `/dashboard/applications/${relatedId}`
    : null;
}

function NotificationItem({ notification, onOpen, onRead, onDelete }) {
  const { title, message, isRead, createdAt } = notification;
  const href = getApplicationHref(notification);

  return (
    <li className="border-ink-100 flex flex-col gap-x-8 gap-y-3 border-t pt-5 pb-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 gap-3.5">
        {!isRead && (
          <span
            aria-hidden="true"
            className="bg-primary-700 mt-2 size-2.5 shrink-0 rounded-full"
          />
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="text-[17px] font-semibold">{title}</h3>
          <p className="max-w-[620px] break-words">{message}</p>
          <p className="text-ink-600 mt-0.5">{formatDate(createdAt)}</p>
          <div className="flex flex-wrap gap-x-5.5">
            {!isRead && (
              <button
                type="button"
                onClick={onRead}
                aria-label={`Marcar como lida: ${title}`}
                className={`${textLinkClass} hover:text-ink-600`}
              >
                Marcar como lida
              </button>
            )}
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Excluir: ${title}`}
              className={`${textLinkClass} text-ink-600 hover:text-ink-900`}
            >
              Excluir
            </button>
          </div>
        </div>
      </div>
      {href && (
        <Link
          href={href}
          onClick={onOpen}
          className={cn(
            buttonClass,
            "min-h-12 shrink-0 px-5.5 max-sm:mb-2",
            isRead &&
              "border-ink-900 text-ink-900 hover:bg-background-100 border bg-white",
          )}
        >
          Ver solicitação
        </Link>
      )}
    </li>
  );
}

export default function NotificationsPage() {
  const currentUser = useQuery(api.users.getCurrentUser);
  const unread = useQuery(
    api.notifications.getUnreadNotifications,
    currentUser ? {} : "skip",
  );
  // as já lidas vêm aos poucos, pelo botão "Ver mais"
  const {
    results: read,
    status,
    loadMore,
  } = usePaginatedQuery(
    api.notifications.getReadNotifications,
    currentUser ? {} : "skip",
    { initialNumItems: PAGE_SIZE },
  );
  const markAsRead = useMutation(api.notifications.markAsRead);
  const markAllAsRead = useMutation(api.notifications.markAllAsRead);
  const deleteNotification = useMutation(api.notifications.deleteNotification);

  if (!currentUser || !unread || status === "LoadingFirstPage") {
    return <LoadingSpinner />;
  }

  const handleMarkAsRead = async (id) => {
    try {
      await markAsRead({ id });
      toast.success("Notificação marcada como lida.");
    } catch (error) {
      console.error("Erro ao marcar a notificação como lida", error);
      toast.error("Não foi possível marcar como lida. Tente novamente.");
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const count = await markAllAsRead();
      toast.success(
        count === 1
          ? "1 notificação marcada como lida."
          : `${count} notificações marcadas como lidas.`,
      );
    } catch (error) {
      console.error("Erro ao marcar todas como lidas", error);
      toast.error("Não foi possível marcar como lidas. Tente novamente.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteNotification({ id });
      toast.success("Notificação excluída.");
    } catch (error) {
      console.error("Erro ao excluir a notificação", error);
      toast.error("Não foi possível excluir a notificação. Tente novamente.");
    }
  };

  // Abrir a solicitação também marca como lida (o número do sininho cai).
  const handleOpen = (notification) => {
    if (notification.isRead) return;
    markAsRead({ id: notification._id }).catch((error) =>
      console.error("Erro ao marcar a notificação como lida", error),
    );
  };

  const renderList = (items) => (
    <ul>
      {items.map((notification) => (
        <NotificationItem
          key={notification._id}
          notification={notification}
          onOpen={() => handleOpen(notification)}
          onRead={() => handleMarkAsRead(notification._id)}
          onDelete={() => handleDelete(notification._id)}
        />
      ))}
    </ul>
  );

  return (
    <div
      className={`${figtree.className} text-ink-900 min-h-[calc(100vh-76px)] bg-white`}
    >
      <div className="mx-auto flex max-w-[1120px] flex-col gap-10 px-5 pt-10 pb-20 md:gap-12 md:px-8 md:pt-12">
        <h1 className="font-heading text-[clamp(32px,3.6vw,44px)] leading-[1.05] font-bold tracking-[-0.02em]">
          Notificações
        </h1>

        {unread.length > 0 && (
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-x-6">
              <h2 className={sectionTitleClass}>Novas</h2>
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                className={`${textLinkClass} text-primary-700 hover:text-ink-900`}
              >
                Marcar todas como lidas
              </button>
            </div>
            {renderList(unread)}
          </section>
        )}

        {read.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className={sectionTitleClass}>Anteriores</h2>
            {renderList(read)}
            {status !== "Exhausted" && (
              <button
                type="button"
                onClick={() => loadMore(PAGE_SIZE)}
                disabled={status === "LoadingMore"}
                className="border-ink-900 hover:bg-background-100 mt-4 min-h-12 self-center rounded-[10px] border bg-white px-7 font-semibold transition-colors disabled:opacity-60"
              >
                {status === "LoadingMore" ? "Carregando..." : "Ver mais"}
              </button>
            )}
          </section>
        )}

        {unread.length === 0 && read.length === 0 && (
          <div className="-mt-4 flex flex-col items-start gap-5">
            <p className="max-w-[520px] text-[17px]">
              Nenhuma notificação por enquanto. Avisamos aqui quando alguém
              quiser adotar um pet seu ou responder a uma solicitação sua.
            </p>
            <Link href="/dashboard/discover" className={buttonClass}>
              Ver pets para adoção
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
