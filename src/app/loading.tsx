import { Skeleton } from "@/components/ui/skeleton";

export default function Chargement() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-10">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-40 w-full" />
    </main>
  );
}
