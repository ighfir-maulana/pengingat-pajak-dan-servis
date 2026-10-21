// Seed data development (TASKS.md T6.3). Jalankan dari akar repo: pnpm seed
// Jangan dijalankan di produksi. Nilai sensitif hanya ditulis ke database.

import { dirname, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

import { normalizePhone } from "@garage/shared";
import { blindIndex, encrypt } from "@garage/shared/crypto";
import { createClient } from "@supabase/supabase-js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

try {
  loadEnvFile(resolve(repoRoot, "apps/web/.env.local"));
} catch {
  console.warn(
    "apps/web/.env.local tidak ditemukan; memakai environment proses.",
  );
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi.",
  );
  process.exit(1);
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const SEED_PASSWORD = "Seed12345!";
const GARAGE_NAME = "Garasi Seed";

interface SeedUser {
  email: string;
  displayName: string;
  phone: string;
}

const OWNER: SeedUser = {
  email: "seed.owner@example.com",
  displayName: "Seed Owner",
  phone: "081234567801",
};

const MEMBER: SeedUser = {
  email: "seed.member@example.com",
  displayName: "Seed Member",
  phone: "081234567802",
};

const VEHICLES = [
  { label: "Seed H+30", plat: "B1001SD", days: 30 },
  { label: "Seed H+7", plat: "B1002SD", days: 7 },
  { label: "Seed H+1", plat: "B1003SD", days: 1 },
  { label: "Seed H+4", plat: "B1004SD", days: 4 },
] as const;

function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function plusDays(base: string, days: number): string {
  const date = new Date(`${base}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function ensureUser(user: SeedUser): Promise<string> {
  const list = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (list.error) {
    throw list.error;
  }

  const existing = list.data.users.find(
    (candidate) =>
      candidate.email?.toLowerCase() === user.email.toLowerCase(),
  );
  if (existing) {
    return existing.id;
  }

  const created = await admin.auth.admin.createUser({
    email: user.email,
    password: SEED_PASSWORD,
    email_confirm: true,
    user_metadata: { display_name: user.displayName },
  });
  if (created.error) {
    throw created.error;
  }

  return created.data.user.id;
}

// Profil dibuat trigger handle_new_user; di sini kita lengkapi nomor terenkripsi
// dan simulasi verifikasi WA agar kanal WhatsApp terpilih.
async function ensureVerifiedProfile(
  userId: string,
  user: SeedUser,
): Promise<void> {
  const normalized = normalizePhone(user.phone);
  if (!normalized) {
    throw new Error("Nomor WA seed tidak valid.");
  }

  const { error } = await admin
    .from("profiles")
    .update({
      display_name: user.displayName,
      nomor_wa_enc: encrypt(normalized, "profiles.nomor_wa"),
      nomor_wa_hash: blindIndex(normalized, "wa"),
      wa_verified_at: new Date().toISOString(),
      wa_opt_out: false,
      email_reminders: true,
    })
    .eq("id", userId);

  if (error) {
    throw error;
  }
}

async function ensureGarage(ownerId: string): Promise<string> {
  const existing = await admin
    .from("garages")
    .select("id")
    .eq("name", GARAGE_NAME)
    .eq("owner_id", ownerId)
    .maybeSingle();
  if (existing.error) {
    throw existing.error;
  }
  if (existing.data) {
    return existing.data.id;
  }

  const created = await admin
    .from("garages")
    .insert({ name: GARAGE_NAME, owner_id: ownerId })
    .select("id")
    .single();
  if (created.error) {
    throw created.error;
  }

  return created.data.id;
}

async function main(): Promise<void> {
  const ownerId = await ensureUser(OWNER);
  const memberId = await ensureUser(MEMBER);

  await ensureVerifiedProfile(ownerId, OWNER);
  await ensureVerifiedProfile(memberId, MEMBER);

  const garageId = await ensureGarage(ownerId);

  const { error: memberError } = await admin.from("garage_members").upsert(
    [
      { garage_id: garageId, user_id: ownerId, role: "owner" },
      { garage_id: garageId, user_id: memberId, role: "member" },
    ],
    { onConflict: "garage_id,user_id", ignoreDuplicates: true },
  );
  if (memberError) {
    throw memberError;
  }

  const today = todayJakarta();
  const updatedAt = new Date().toISOString();

  for (const vehicle of VEHICLES) {
    const { error } = await admin.from("vehicles").upsert(
      {
        garage_id: garageId,
        kind: "mobil",
        label: vehicle.label,
        plat_enc: encrypt(vehicle.plat, "vehicles.plat"),
        plat_hash: blindIndex(vehicle.plat, "plat"),
        tax_1y_due: plusDays(today, vehicle.days),
        stnk_5y_due: null,
        active: true,
        created_by: ownerId,
        updated_at: updatedAt,
      },
      { onConflict: "garage_id,plat_hash" },
    );
    if (error) {
      throw error;
    }
  }

  console.log(`Seed selesai: ${GARAGE_NAME} (${VEHICLES.length} kendaraan).`);
  console.log(`  Owner   : ${OWNER.email}`);
  console.log(`  Member  : ${MEMBER.email}`);
  console.log(`  Password: ${SEED_PASSWORD}`);
}

main().catch((error: unknown) => {
  console.error(
    "Seed gagal:",
    error instanceof Error ? error.message : "kesalahan tidak dikenal",
  );
  process.exit(1);
});
