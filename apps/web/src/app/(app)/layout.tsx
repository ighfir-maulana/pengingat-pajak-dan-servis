import { redirect } from "next/navigation";

import { AccountMenu } from "@/components/app/account-menu";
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

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  const displayName = profile?.display_name ?? user.email ?? "Akun";

  return (
    <div className="min-h-dvh bg-background">
      <header className="bg-background sticky top-0 z-40 h-14 border-b">
        <div className="mx-auto flex h-full max-w-3xl items-center justify-between px-4 sm:px-6">
          <span className="text-sm font-semibold">Garasi Keluarga</span>
          <AccountMenu displayName={displayName} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
