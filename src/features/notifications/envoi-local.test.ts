import { describe, expect, it } from "vitest";
import { expedierNotifications } from "./envoyer";

const actif = process.env.TEST_ENVOI_MAIL === "1";

describe.skipIf(!actif)("envoi local des e-mails de commande", () => {
  it("livre les notifications en attente dans Mailpit", async () => {
    await expedierNotifications();
    const reponse = await fetch("http://127.0.0.1:54324/api/v1/messages");
    expect(reponse.ok).toBe(true);
    const corps = (await reponse.json()) as { total?: number; messages?: { Subject: string }[] };
    const sujets = (corps.messages ?? []).map((message) => message.Subject);
    expect(sujets.some((sujet) => sujet.includes("BOU-"))).toBe(true);
    expect(corps.total ?? sujets.length).toBeGreaterThan(0);
  });
});
