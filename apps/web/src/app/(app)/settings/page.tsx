import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { DeleteAccountCard } from "@/components/app/delete-account-card";
import { ChangeEmailForm } from "@/components/app/change-email-form";
import { ChangePasswordForm } from "@/components/app/change-password-form";
import { EmailRemindersToggle } from "@/components/app/email-reminders-toggle";
import { ProfileForm } from "@/components/app/profile-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pengaturan · GarasiKita" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("display_name, email_reminders, wa_verified_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error("gagal memuat profil");
  }

  if (!profile) {
    redirect("/login");
  }

  const waVerified = profile.wa_verified_at != null;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p
          className="text-xs font-bold uppercase tracking-wider"
          style={{ color: "#006c4a" }}
        >
          Pengaturan Akun
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pengaturan
        </h1>
        <p className="text-sm text-slate-600">
          Kelola profil, keamanan akun, dan pengingat kamu.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profil</CardTitle>
          <CardDescription>Nama yang tampil di aplikasi.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm displayName={profile.display_name} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Email</CardTitle>
          <CardDescription>
            Email dipakai untuk masuk dan menerima pengingat.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangeEmailForm currentEmail={user.email ?? "—"} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>
            Gunakan minimal 8 karakter dan jangan pakai password yang sama di
            layanan lain.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>WhatsApp</CardTitle>
          <CardDescription>Status verifikasi nomor WhatsApp.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm">
            Status:{" "}
            <span className="font-medium">
              {waVerified ? "Terverifikasi" : "Belum terverifikasi"}
            </span>
          </p>
          <Button
            asChild
            variant={waVerified ? "outline" : "default"}
            size="sm"
            style={waVerified ? undefined : { background: "#006c4a" }}
          >
            <Link href="/verify-wa">
              {waVerified ? "Ubah nomor" : "Verifikasi sekarang"}
            </Link>
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pengingat</CardTitle>
          <CardDescription>
            Terima pengingat lewat email bila WhatsApp tidak aktif.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmailRemindersToggle enabled={profile.email_reminders} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Hapus akun</CardTitle>
          <CardDescription>
            Data pribadi dihapus permanen. Owner harus mentransfer atau
            menghapus garasinya lebih dulu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccountCard />
        </CardContent>
      </Card>

      <p className="text-muted-foreground text-sm">
        <Link href="/privacy" className="underline underline-offset-4">
          Kebijakan privasi
        </Link>
      </p>
    </div>
  );
}
