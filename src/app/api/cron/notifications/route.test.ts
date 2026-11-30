import { afterEach, describe, expect, it } from "vitest";
import { POST } from "./route";

describe("relance des notifications", () => {
  const precedent = process.env.CRON_SECRET;

  afterEach(() => {
    if (precedent === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = precedent;
  });

  it("reste arrêtée tant que le secret n'est pas configuré", async () => {
    delete process.env.CRON_SECRET;
    const reponse = await POST(new Request("http://localhost/api/cron/notifications", { method: "POST" }));
    expect(reponse.status).toBe(503);
  });

  it("refuse un secret incorrect", async () => {
    process.env.CRON_SECRET = "secret-de-test-assez-long";
    const reponse = await POST(
      new Request("http://localhost/api/cron/notifications", {
        method: "POST",
        headers: { authorization: "Bearer un-autre-secret" },
      }),
    );
    expect(reponse.status).toBe(401);
  });
});
