import { describe, expect, it } from "vitest";

import {
  computeServiceNextDue,
  computeServiceReminders,
  SERVICE_PRESETS,
} from "./service";

describe("computeServiceNextDue", () => {
  it("menambah bulan", () => {
    expect(computeServiceNextDue("2026-01-15", 3)).toBe("2026-04-15");
    expect(computeServiceNextDue("2026-06-10", 24)).toBe("2028-06-10");
  });

  it("menjepit ke akhir bulan", () => {
    expect(computeServiceNextDue("2026-08-31", 6)).toBe("2027-02-28");
    expect(computeServiceNextDue("2027-08-31", 6)).toBe("2028-02-29");
  });
});

describe("SERVICE_PRESETS", () => {
  it("punya nama unik dan interval valid per jenis", () => {
    for (const presets of Object.values(SERVICE_PRESETS)) {
      const names = presets.map((preset) => preset.name.toLowerCase());
      expect(new Set(names).size).toBe(names.length);
      for (const preset of presets) {
        expect(preset.intervalMonths).toBeGreaterThanOrEqual(1);
        expect(preset.intervalMonths).toBeLessThanOrEqual(120);
        expect(preset.name.length).toBeLessThanOrEqual(60);
      }
    }
  });
});

describe("computeServiceReminders", () => {
  const vehicles = [
    { id: "v1", garage_id: "g1", active: true },
    { id: "v2", garage_id: "g1", active: false },
  ];
  const members = [
    { garage_id: "g1", user_id: "u1" },
    { garage_id: "g1", user_id: "u2" },
    { garage_id: "g2", user_id: "u3" },
  ];

  it("membuat H-14 dan H-1 untuk semua anggota garasi", () => {
    const items = [{ id: "s1", vehicle_id: "v1", next_due: "2026-12-24" }];
    const h14 = computeServiceReminders(items, vehicles, members, "2026-12-10");
    expect(h14.map((r) => `${r.user_id}:${r.offset_days}`)).toEqual([
      "u1:14",
      "u2:14",
    ]);
    const h1 = computeServiceReminders(items, vehicles, members, "2026-12-23");
    expect(h1.map((r) => r.offset_days)).toEqual([1, 1]);
    expect(h1[0].service_item_id).toBe("s1");
  });

  it("catch-up 3 hari, tidak lebih", () => {
    const items = [{ id: "s1", vehicle_id: "v1", next_due: "2026-12-24" }];
    expect(
      computeServiceReminders(items, vehicles, members, "2026-12-13"),
    ).toHaveLength(2);
    expect(
      computeServiceReminders(items, vehicles, members, "2026-12-14"),
    ).toHaveLength(0);
  });

  it("melewati yang terlambat dan kendaraan nonaktif", () => {
    const late = [{ id: "s1", vehicle_id: "v1", next_due: "2026-12-01" }];
    expect(
      computeServiceReminders(late, vehicles, members, "2026-12-10"),
    ).toHaveLength(0);
    const inactive = [{ id: "s2", vehicle_id: "v2", next_due: "2026-12-24" }];
    expect(
      computeServiceReminders(inactive, vehicles, members, "2026-12-10"),
    ).toHaveLength(0);
  });
});
