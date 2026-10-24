import { Skeleton } from "@/components/ui/skeleton";

export default function InviteLoading() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4 py-10">
      <Skeleton className="h-7 w-44" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-10 w-40" />
    </main>
  );
}
