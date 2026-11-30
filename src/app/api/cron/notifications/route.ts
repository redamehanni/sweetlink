import { timingSafeEqual } from "node:crypto";
import { expedierNotifications } from "@/features/notifications/envoyer";

function secretValide(entete: string | null): boolean {
  const attendu = process.env.CRON_SECRET?.trim();
  if (!attendu || !entete?.startsWith("Bearer ")) return false;
  const recu = entete.slice("Bearer ".length);
  const a = Buffer.from(recu);
  const b = Buffer.from(attendu);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(requete: Request) {
  if (!process.env.CRON_SECRET?.trim()) {
    return Response.json({ ok: false, message: "Relance non configurée." }, { status: 503 });
  }
  if (!secretValide(requete.headers.get("authorization"))) {
    return Response.json({ ok: false }, { status: 401 });
  }
  await expedierNotifications();
  return Response.json({ ok: true });
}
