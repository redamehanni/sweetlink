export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { lireEnvironnementServeur } = await import("@/lib/env/server");
    lireEnvironnementServeur();
  }
}
