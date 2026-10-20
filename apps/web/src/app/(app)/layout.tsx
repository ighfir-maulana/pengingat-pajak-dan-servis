import Link from "next/link";
import { redirect } from "next/navigation";

import { AccountMenu } from "@/components/app/account-menu";
import { GarageSwitcher } from "@/components/app/garage-switcher";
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
      <header className="bg-background sticky top-0 z-40 h-14 border-b">
        <div className="mx-auto flex h-full max-w-3xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/garages" className="truncate text-sm font-semibold">
            Garasi Keluarga
          </Link>
          <div className="flex shrink-0 items-center gap-1">
            <GarageSwitcher garages={garages ?? []} />
            <AccountMenu displayName={displayName} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
