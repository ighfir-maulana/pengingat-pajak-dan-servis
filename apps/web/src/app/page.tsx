import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Garasi Keluarga</CardTitle>
          <CardDescription>Pengingat pajak &amp; servis kendaraan.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-3">
          <Badge variant="secondary">Tema mengikuti sistem</Badge>
          <Button>Tambah kendaraan</Button>
        </CardContent>
      </Card>
    </main>
  );
}
