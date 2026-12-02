"use client";

import { Bell, BellOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { creerClientNavigateur } from "@/lib/supabase/browser";

const CLE = "sweet-link-son";
const EVENEMENT = "sweet-link-son";

function sonEnregistre() {
  return localStorage.getItem(CLE) === "1";
}

function suivreSon(notifier: () => void) {
  window.addEventListener(EVENEMENT, notifier);
  return () => window.removeEventListener(EVENEMENT, notifier);
}

function bip(contexte: AudioContext) {
  const oscillateur = contexte.createOscillator();
  const volume = contexte.createGain();
  oscillateur.frequency.value = 880;
  volume.gain.setValueAtTime(0.0001, contexte.currentTime);
  volume.gain.exponentialRampToValueAtTime(0.08, contexte.currentTime + 0.02);
  volume.gain.exponentialRampToValueAtTime(0.0001, contexte.currentTime + 0.18);
  oscillateur.connect(volume);
  volume.connect(contexte.destination);
  oscillateur.start();
  oscillateur.stop(contexte.currentTime + 0.2);
}

/** Écoute les commandes de l'entreprise et rafraîchit l'écran. Le son part d'un geste. */
export function VeilleCommandes({ businessId }: { businessId: string }) {
  const router = useRouter();
  const son = useSyncExternalStore(suivreSon, sonEnregistre, () => false);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    const supabase = creerClientNavigateur();
    const canal = supabase
      .channel(`commandes-${businessId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `business_id=eq.${businessId}` },
        (payload) => {
          router.refresh();
          if (payload.eventType === "INSERT" && son && audio.current) bip(audio.current);
        },
      )
      .subscribe();
    const secours = window.setInterval(() => router.refresh(), 30_000);
    return () => {
      window.clearInterval(secours);
      void supabase.removeChannel(canal);
    };
  }, [businessId, router, son]);

  async function activer() {
    const contexte = audio.current ?? new AudioContext();
    audio.current = contexte;
    await contexte.resume();
    localStorage.setItem(CLE, "1");
    window.dispatchEvent(new Event(EVENEMENT));
    if ("wakeLock" in navigator) {
      await navigator.wakeLock.request("screen").catch(() => undefined);
    }
  }

  function couper() {
    localStorage.setItem(CLE, "0");
    window.dispatchEvent(new Event(EVENEMENT));
  }

  return (
    <div className="flex justify-end">
      {son ? (
        <button type="button" onClick={couper} className="inline-flex min-h-11 items-center gap-2 rounded-button px-3 text-sm font-medium text-heading">
          <Bell aria-hidden className="size-4" />
          Son activé
        </button>
      ) : (
        <button type="button" onClick={() => void activer()} className="inline-flex min-h-11 items-center gap-2 rounded-button px-3 text-sm font-medium text-heading">
          <BellOff aria-hidden className="size-4" />
          Activer le son
        </button>
      )}
    </div>
  );
}
