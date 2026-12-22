import { todayJakarta } from "@garage/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isAdminEmail } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Status sistem · GarasiKita",
};

const STATUSES = ["pending", "sending", "sent", "failed", "dead"] as const;
type OutboxStatus = (typeof STATUSES)[number];

const STATUS_LABEL: Record<OutboxStatus, string> = {
  pending: "Menunggu",
  sending: "Mengirim",
  sent: "Terkirim",
  failed: "Gagal (fallback email)",
  dead: "Mati",
};

interface WorkerHealth {
  wa: string;
  oldestPendingSec: number;
  lastSentAt: string | null;
  sentToday: number;
}

async function fetchWorkerHealth(): Promise<WorkerHealth | null> {
  const url =
    process.env.WORKER_HEALTH_URL ?? "http://localhost:8080/health";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
    });
    const data = (await response.json()) as Partial<WorkerHealth>;
    if (typeof data.wa !== "string") {
      return null;
    }
    return {
      wa: data.wa,
      oldestPendingSec:
        typeof data.oldestPendingSec === "number"
          ? data.oldestPendingSec
          : 0,
      lastSentAt:
        typeof data.lastSentAt === "string" ? data.lastSentAt : null,
      sentToday:
        typeof data.sentToday === "number" ? data.sentToday : 0,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function formatTime(iso: string | null): string {
  if (!iso) {
    return "—";
  }
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

function formatAge(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} detik`;
  }
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes} menit`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} jam ${minutes % 60} menit`;
  }
  const days = Math.floor(hours / 24);
  return `${days} hari ${hours % 24} jam`;
}

function waLabel(status: string): string {
  if (status === "open") return "Terhubung";
  if (status === "connecting") return "Menghubungkan";
  if (status === "closed") return "Terputus";
  return status;
}

export default async function AdminStatusPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  if (!isAdminEmail(user.email, process.env.ADMIN_EMAIL)) {
    redirect("/unauthorized");
  }

  const admin = createAdminClient();
  const today = todayJakarta();
  const startOfToday = new Date(`${today}T00:00:00+07:00`).toISOString();

  const [countResults, oldestResult, sentTodayResult, health] =
    await Promise.all([
      Promise.all(
        STATUSES.map((status) =>
          admin
            .from("message_outbox")
            .select("*", { count: "exact", head: true })
            .eq("status", status),
        ),
      ),
      admin
        .from("message_outbox")
        .select("created_at")
        .in("status", ["pending", "sending"])
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle(),
      admin
        .from("message_outbox")
        .select("*", { count: "exact", head: true })
        .eq("status", "sent")
        .gte("sent_at", startOfToday),
      fetchWorkerHealth(),
    ]);

  if (
    countResults.some((result) => result.error !== null) ||
    oldestResult.error ||
    sentTodayResult.error
  ) {
    throw new Error("gagal memuat status sistem");
  }

  const counts = STATUSES.reduce(
    (acc, status, index) => {
      acc[status] = countResults[index].count ?? 0;
      return acc;
    },
    {} as Record<OutboxStatus, number>,
  );

  const oldestCreatedAt = oldestResult.data?.created_at ?? null;
  const oldestAgeSec = oldestCreatedAt
    ? Math.max(
        0,
        Math.round((Date.now() - new Date(oldestCreatedAt).getTime()) / 1000),
      )
    : null;
  const sentToday = sentTodayResult.count ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <p
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--ink-warm)" }}
          >
            Status Sistem
          </p>
          <h1 className="text-2xl font-bold text-slate-900">
            Status sistem
          </h1>
          <p className="text-sm text-slate-600">
            Ringkasan antrean pesan dan koneksi WhatsApp.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/status">Muat ulang</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {STATUSES.map((status) => (
          <div key={status} className="rounded-lg border p-4">
            <p className="text-muted-foreground text-xs">
              {STATUS_LABEL[status]}
            </p>
            <p className="text-2xl font-semibold">{counts[status]}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Antrean tertua</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {oldestAgeSec === null ? (
              <span className="text-muted-foreground">
                Tidak ada pesan menunggu.
              </span>
            ) : (
              <>
                <span className="font-medium">
                  {formatAge(oldestAgeSec)}
                </span>{" "}
                <span className="text-muted-foreground">
                  (sejak {formatTime(oldestCreatedAt)})
                </span>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Terkirim hari ini</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <span className="text-2xl font-semibold">{sentToday}</span>{" "}
            <span className="text-muted-foreground">
              pesan (sejak 00:00 WIB)
            </span>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Koneksi WhatsApp (worker)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          {health === null ? (
            <p className="text-muted-foreground">
              Tidak dapat menghubungi worker. Periksa `WORKER_HEALTH_URL`.
            </p>
          ) : (
            <>
              <p>
                Status:{" "}
                <span className="font-medium">{waLabel(health.wa)}</span>
              </p>
              <p>
                Terakhir kirim:{" "}
                <span className="font-medium">
                  {formatTime(health.lastSentAt)}
                </span>
              </p>
              <p>
                Antrean tertua (worker):{" "}
                <span className="font-medium">
                  {health.oldestPendingSec} detik
                </span>
              </p>
              <p>
                Terkirim hari ini (worker):{" "}
                <span className="font-medium">{health.sentToday}</span>
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
