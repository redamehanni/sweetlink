import {
  Bricolage_Grotesque,
  Caveat,
  Cormorant_Garamond,
  Courier_Prime,
  DM_Sans,
  Fraunces,
  Instrument_Serif,
  Nunito_Sans,
  Playfair_Display,
  Work_Sans,
  Young_Serif,
} from "next/font/google";

// Identité Scrap Cooking : chargées sur chaque page.
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const nunitoSans = Nunito_Sans({ subsets: ["latin"], weight: "variable", variable: "--font-nunito", display: "swap" });

const caveat = Caveat({ subsets: ["latin"], weight: "variable", variable: "--font-caveat", display: "swap" });

// Ticket de caisse : police d'imprimerie, chiffres à chasse fixe.
const courierPrime = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-courier", display: "swap" });

// Polices des thèmes en réserve : chargées à la demande.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
  preload: false,
});

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: "variable",
  axes: ["SOFT", "WONK", "opsz"],
  variable: "--font-fraunces",
  display: "swap",
  preload: false,
});

const dmSans = DM_Sans({ subsets: ["latin"], weight: "variable", variable: "--font-dm", display: "swap", preload: false });

const youngSerif = Young_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-young",
  display: "swap",
  preload: false,
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-bricolage",
  display: "swap",
  preload: false,
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument",
  display: "swap",
  preload: false,
});

const workSans = Work_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-work",
  display: "swap",
  preload: false,
});

export const variablesDePolices = [
  playfair,
  nunitoSans,
  caveat,
  courierPrime,
  cormorant,
  fraunces,
  dmSans,
  youngSerif,
  bricolage,
  instrumentSerif,
  workSans,
]
  .map((police) => police.variable)
  .join(" ");
