import Link from "next/link";
import { redirect } from "next/navigation";

import { AccountMenu } from "@/components/app/account-menu";
import { AppNav } from "@/components/app/app-nav";
import { GarageSwitcher } from "@/components/app/garage-switcher";
import { Toaster } from "@/components/ui/sonner";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Proxy juga melindungi rute ini; pemeriksaan di sini adalah lapisan kedua.
  if (!user) {
    redirect("/login");
  }

  const [{ data: profile }, { data: garages }] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("garages")
      .select("id, name")
      .order("created_at", { ascending: true }),
  ]);

  const displayName = profile?.display_name ?? user.email ?? "Akun";

  return (
    <div className="bg-background min-h-dvh">
      {/* Header sesuai DESIGN.md bagian 6.1: tinggi 56 px, garis bawah tipis. */}
      <header className="bg-hero-bg sticky top-0 z-40 h-14">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2 px-4 md:px-8 lg:px-12">
          <Link
            href="/garages"
            className="focus-visible:ring-brand flex min-w-0 items-center gap-2 truncate rounded-md text-lg font-extrabold tracking-tight text-white focus-visible:ring-2 focus-visible:outline-none"
          >
            <span aria-hidden className="bg-brand size-2.5 shrink-0 rounded-[3px]" />
            GarasiKita
          </Link>
          <AppNav />
          <div className="flex shrink-0 items-center gap-1">
            <GarageSwitcher garages={garages ?? []} />
            <AccountMenu displayName={displayName} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8 md:py-8 lg:px-12">
        {children}
      </main>
      <Toaster />
    </div>
  );
}
