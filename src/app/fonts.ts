import {
  Bricolage_Grotesque,
  Cormorant_Garamond,
  DM_Sans,
  Fraunces,
  Instrument_Sans,
  Instrument_Serif,
  Nunito_Sans,
  Playfair_Display,
  Work_Sans,
  Young_Serif,
} from "next/font/google";

// Identité Maison : chargées sur chaque page.
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-instrument-sans",
  display: "swap",
});

// Polices des thèmes en réserve : chargées à la demande.
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
  preload: false,
});

const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-nunito",
  display: "swap",
  preload: false,
});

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

const workSans = Work_Sans({
  subsets: ["latin"],
  weight: "variable",
  variable: "--font-work",
  display: "swap",
  preload: false,
});

export const variablesDePolices = [
  instrumentSerif,
  instrumentSans,
  playfair,
  nunitoSans,
  cormorant,
  fraunces,
  dmSans,
  youngSerif,
  bricolage,
  workSans,
]
  .map((police) => police.variable)
  .join(" ");
