import type { Metadata } from "next";
import Link from "next/link";
import { Card, CardText, CardTitle } from "@/components/ui/card";
import { FormulaireRenvoi } from "@/features/auth/formulaires";

export const metadata: Metadata = { title: "Confirmez votre email · Sweet Link" };

export default function PageEmailEnvoye() {
  return (
    <>
      <Card className="flex flex-col gap-3">
        <CardTitle>Vérifiez votre boîte mail</CardTitle>
        <CardText>
          Si cette adresse n’est pas déjà utilisée, un lien de confirmation vient de vous être envoyé. Il est valable
          une heure. Pensez à regarder dans les courriers indésirables.
        </CardText>
        <CardText>
          Déjà un compte avec cette adresse ?{" "}
          <Link href="/connexion" className="font-medium text-heading underline underline-offset-4">
            Connectez-vous
          </Link>
          .
        </CardText>
      </Card>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium text-heading">Rien reçu ?</h2>
        <FormulaireRenvoi />
      </section>
    </>
  );
}
