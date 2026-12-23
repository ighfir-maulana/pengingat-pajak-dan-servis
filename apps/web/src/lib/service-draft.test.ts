import { todayJakarta } from "@garage/shared";
import { describe, expect, it } from "vitest";

import { remapServicesForKind } from "./service-draft";
import {
  MAX_INITIAL_SERVICES,
  serviceDraftListSchema,
  type ServiceDraft,
} from "./validators/service";
import { vehicleCreateSchema } from "./validators/vehicle";

function draft(over: Partial<ServiceDraft> = {}): ServiceDraft {
  return {
    presetKey: "oli_mesin",
    name: "Ganti oli mesin",
    intervalMonths: 3,
    lastDone: "2026-01-10",
    ...over,
  };
}

describe("remapServicesForKind", () => {
  it("menyesuaikan interval bawaan dengan jenis baru", () => {
    expect(remapServicesForKind([draft()], "motor", "mobil")).toEqual([
      draft({ intervalMonths: 6 }),
    ]);
  });

  it("mempertahankan interval yang diubah pengguna", () => {
    const item = draft({ intervalMonths: 4 });
    expect(remapServicesForKind([item], "motor", "mobil")).toEqual([item]);
  });

  it("membuang saran yang tidak berlaku, servis sendiri tetap", () => {
    const custom = draft({ presetKey: null, name: "Ganti kampas" });
    const gardan = draft({ presetKey: "oli_gardan", name: "Ganti oli gardan" });
    expect(remapServicesForKind([gardan, custom], "motor", "mobil")).toEqual([
      custom,
    ]);
  });
});

describe("serviceDraftListSchema", () => {
  const ok = (items: unknown) => serviceDraftListSchema.safeParse(items).success;

  it("menerima daftar kosong dan servis hari ini", () => {
    expect(ok([])).toBe(true);
    expect(ok([draft({ lastDone: todayJakarta() })])).toBe(true);
  });

  it("menolak nama kembar tanpa membedakan huruf besar", () => {
    expect(ok([draft(), draft({ name: " ganti OLI mesin " })])).toBe(false);
  });

  it.each([0, 121, 1.5, Number.NaN])("menolak interval %s", (months) => {
    expect(ok([draft({ intervalMonths: months })])).toBe(false);
  });

  it.each(["", "2026-02-31", "9999-01-01"])("menolak tanggal %j", (date) => {
    expect(ok([draft({ lastDone: date })])).toBe(false);
  });

  it("membatasi jumlah servis", () => {
    const many = Array.from({ length: MAX_INITIAL_SERVICES + 1 }, (_, i) =>
      draft({ presetKey: null, name: `Servis ${i}` }),
    );
    expect(ok(many)).toBe(false);
  });
});

describe("vehicleCreateSchema", () => {
  it("menerima kendaraan tanpa servis", () => {
    const result = vehicleCreateSchema.safeParse({
      kind: "motor",
      label: "Motor uji",
      plat: "B 1234 XYZ",
      ownerName: "",
      taxDue: "2027-01-10",
      stnkDue: "",
      services: [],
    });
    expect(result.success).toBe(true);
  });
});
