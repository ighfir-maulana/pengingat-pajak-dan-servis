import { SERVICE_PRESETS, type VehicleKind } from "@garage/shared";

import type { ServiceDraft } from "@/lib/validators/service";

// Saran servis berbeda antara motor dan mobil. Saat jenis kendaraan diganti,
// saran yang tidak berlaku dibuang; interval mengikuti jenis baru kecuali sudah
// diubah pengguna. Servis buatan sendiri tidak disentuh.
export function remapServicesForKind(
  items: readonly ServiceDraft[],
  from: VehicleKind,
  to: VehicleKind,
): ServiceDraft[] {
  return items.flatMap((item) => {
    if (item.presetKey === null) {
      return [item];
    }
    const next = SERVICE_PRESETS[to].find((p) => p.key === item.presetKey);
    if (!next) {
      return [];
    }
    const previous = SERVICE_PRESETS[from].find((p) => p.key === item.presetKey);
    const untouched = item.intervalMonths === previous?.intervalMonths;
    return [
      untouched ? { ...item, intervalMonths: next.intervalMonths } : item,
    ];
  });
}
