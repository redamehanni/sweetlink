import "server-only";
import { validerEnvironnement } from "./validate";

export function lireEnvironnementServeur() {
  return validerEnvironnement(process.env);
}
