import {
  BellRing,
  CalendarClock,
  CirclePlay,
  Gem,
  Heart,
  Images,
  LockKeyhole,
  MessageCircle,
  Recycle,
  Store,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type EntreeMenu = { titre: string; description: string; href: string; icone: LucideIcon; mention?: string };
export type RubriqueNavigation = { libelle: string; href?: string; entrees?: EntreeMenu[] };

export const NAVIGATION: RubriqueNavigation[] = [
  {
    libelle: "Fonctionnalités",
    entrees: [
      { titre: "Une boutique à votre image", description: "Catalogue, photos, horaires", href: "#fonctionnalite-boutique", icone: Store },
      { titre: "Créneaux de retrait", description: "Plages et places par créneau", href: "#fonctionnalite-creneaux", icone: CalendarClock },
      { titre: "Commandes du jour", description: "Une file claire, une alerte sonore", href: "#fonctionnalite-commandes", icone: BellRing },
      { titre: "Stories prêtes à publier", description: "Un visuel pour chaque offre", href: "#fonctionnalite-stories", icone: Images },
    ],
  },
  {
    libelle: "Cartes marketing",
    entrees: [
      { titre: "Premiers servis", description: "Un prix pour les premières commandes", href: "#carte-premiers-servis", icone: Gem },
      { titre: "Offre flash", description: "Un prix doux le temps d’un créneau", href: "#carte-offre-flash", icone: Zap },
      { titre: "Anti-gaspillage", description: "Les invendus du jour, à prix doux", href: "#carte-anti-gaspillage", icone: Recycle },
      { titre: "Fidélité", description: "Récompenser les habitués", href: "#carte-fidelite", icone: Heart, mention: "Bientôt" },
    ],
  },
  { libelle: "Tarifs", href: "#tarifs" },
  {
    libelle: "Ressources",
    entrees: [
      { titre: "Comment ça marche", description: "Le parcours, de la story au retrait", href: "#demo", icone: CirclePlay },
      { titre: "Questions fréquentes", description: "Paiement, inscription, clients", href: "#questions", icone: MessageCircle },
      { titre: "Espace commerçant", description: "Se connecter à son compte", href: "/connexion", icone: LockKeyhole },
    ],
  },
  { libelle: "À propos", href: "#a-propos" },
];
