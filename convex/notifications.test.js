import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import {
  createUser,
  setupTest,
  validApplication,
  validPet,
} from "./test.setup";

// Cada solicitação gera uma notificação para a dona do pet (Ana).
async function seed(requests = 2) {
  const t = setupTest();
  const ana = await createUser(t, "ana");
  const bia = await createUser(t, "bia");
  for (let i = 0; i < requests; i++) {
    const petId = await ana.as.mutation(
      api.pets.createPet,
      validPet({ name: `Pet ${i}` }),
    );
    await bia.as.mutation(api.applications.createApplication, {
      petId,
      applicationData: validApplication,
    });
  }
  return { t, ana, bia };
}

describe("notificações", () => {
  test("cada usuário só vê as próprias", async () => {
    const { ana, bia } = await seed();
    expect(
      await ana.as.query(api.notifications.getUnreadNotifications, {}),
    ).toHaveLength(2);
    expect(
      await bia.as.query(api.notifications.getUnreadNotifications, {}),
    ).toHaveLength(0);
    expect(await ana.as.query(api.notifications.getUnreadCount, {})).toBe(2);
  });

  test("lidas vêm em páginas, só as próprias e sem as não lidas", async () => {
    const { t, ana, bia } = await seed(1); // 1 não lida da Ana
    await t.run(async (ctx) => {
      for (let i = 0; i < 25; i++) {
        await ctx.db.insert("notifications", {
          userId: ana.id,
          type: "application_approved",
          title: `Lida ${i}`,
          message: "m",
          isRead: true,
          createdAt: i,
        });
      }
    });
    const read = (user, cursor = null) =>
      user.as.query(api.notifications.getReadNotifications, {
        paginationOpts: { numItems: 20, cursor },
      });

    const first = await read(ana);
    expect(first.page).toHaveLength(20);
    expect(first.page[0].title).toBe("Lida 24"); // mais recente primeiro
    expect(first.isDone).toBe(false);

    const second = await read(ana, first.continueCursor);
    expect(second.page).toHaveLength(5);
    expect(second.page.at(-1).title).toBe("Lida 0");

    expect((await read(bia)).page).toHaveLength(0);
    expect((await read({ as: t })).page).toHaveLength(0); // sem login
    expect(
      await ana.as.query(api.notifications.getUnreadNotifications, {}),
    ).toHaveLength(1);
  });

  test("contagem de não lidas tem teto de 100", async () => {
    const t = setupTest();
    const ana = await createUser(t, "ana");
    await t.run(async (ctx) => {
      for (let i = 0; i < 105; i++) {
        await ctx.db.insert("notifications", {
          userId: ana.id,
          type: "application_approved",
          title: "t",
          message: "m",
          isRead: false,
          createdAt: i,
        });
      }
    });
    expect(await ana.as.query(api.notifications.getUnreadCount, {})).toBe(100);

    const unread = await ana.as.query(
      api.notifications.getUnreadNotifications,
      {},
    );
    expect(unread).toHaveLength(100);
    expect(unread[0].createdAt).toBe(104); // as mais recentes
  });

  test("marcar como lida: só a destinatária", async () => {
    const { ana, bia } = await seed(1);
    const [notif] = await ana.as.query(
      api.notifications.getUnreadNotifications,
      {},
    );

    await expect(
      bia.as.mutation(api.notifications.markAsRead, { id: notif._id }),
    ).rejects.toThrow("Sem permissão");

    await ana.as.mutation(api.notifications.markAsRead, { id: notif._id });
    expect(await ana.as.query(api.notifications.getUnreadCount, {})).toBe(0);
  });

  test("marcar todas como lidas devolve quantas foram", async () => {
    const { ana, bia } = await seed(3);

    expect(await bia.as.mutation(api.notifications.markAllAsRead, {})).toBe(0);
    expect(await ana.as.mutation(api.notifications.markAllAsRead, {})).toBe(3);
    expect(await ana.as.query(api.notifications.getUnreadCount, {})).toBe(0);
  });

  test("excluir: só a destinatária", async () => {
    const { ana, bia } = await seed(1);
    const [notif] = await ana.as.query(
      api.notifications.getUnreadNotifications,
      {},
    );

    await expect(
      bia.as.mutation(api.notifications.deleteNotification, { id: notif._id }),
    ).rejects.toThrow("Sem permissão");

    await ana.as.mutation(api.notifications.deleteNotification, {
      id: notif._id,
    });
    expect(
      await ana.as.query(api.notifications.getUnreadNotifications, {}),
    ).toHaveLength(0);
  });
});
