import { addDays, format, parseISO } from "date-fns";
import { describe, expect, it } from "vitest";

import {
  computeDueReminders,
  computeUpcomingReminders,
  type ReminderMember,
  type ReminderVehicle,
} from "./reminders";

const TODAY = "2026-10-17";

function dueIn(days: number): string {
  return format(addDays(parseISO(TODAY), days), "yyyy-MM-dd");
}

function makeVehicle(
  overrides: Partial<ReminderVehicle> = {},
): ReminderVehicle {
  return {
    id: "veh-1",
    garage_id: "gar-1",
    tax_1y_due: dueIn(200),
    stnk_5y_due: null,
    active: true,
    ...overrides,
  };
}

const members: ReminderMember[] = [{ garage_id: "gar-1", user_id: "user-1" }];

describe("computeDueReminders", () => {
  it("membuat pengingat tepat H-30", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(30) })],
      members,
      TODAY,
    );
    expect(result).toEqual([
      {
        user_id: "user-1",
        vehicle_id: "veh-1",
        kind: "tax_1y",
        offset_days: 30,
        due_date: dueIn(30),
      },
    ]);
  });

  it("membuat pengingat tepat H-7", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(7) })],
      members,
      TODAY,
    );
    expect(result.map((r) => r.offset_days)).toEqual([7]);
  });

  it("membuat pengingat tepat H-1", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(1) })],
      members,
      TODAY,
    );
    expect(result.map((r) => r.offset_days)).toEqual([1]);
  });

  it("mengejar H-30 dalam toleransi 3 hari (H-27)", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(27) })],
      members,
      TODAY,
    );
    expect(result.map((r) => r.offset_days)).toEqual([30]);
  });

  it("mengejar H-7 dalam toleransi 3 hari (H-4)", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(4) })],
      members,
      TODAY,
    );
    expect(result.map((r) => r.offset_days)).toEqual([7]);
  });

  it("mengejar H-1 yang terlewat pada hari-H", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(0) })],
      members,
      TODAY,
    );
    expect(result.map((r) => r.offset_days)).toEqual([1]);
  });

  it("tidak membuat pengingat di luar toleransi catch-up (H-3)", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(3) })],
      members,
      TODAY,
    );
    expect(result).toEqual([]);
  });

  it("tidak membuat pengingat bila sudah lewat", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(-1) })],
      members,
      TODAY,
    );
    expect(result).toEqual([]);
  });

  it("melewati kendaraan nonaktif", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(30), active: false })],
      members,
      TODAY,
    );
    expect(result).toEqual([]);
  });

  it("membuat pengingat untuk dua jatuh tempo berbeda", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(30), stnk_5y_due: dueIn(7) })],
      members,
      TODAY,
    );
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.kind).sort()).toEqual(["stnk_5y", "tax_1y"]);
  });

  it("membuat pengingat terpisah untuk jenis berbeda pada tanggal sama", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(30), stnk_5y_due: dueIn(30) })],
      members,
      TODAY,
    );
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.kind).sort()).toEqual(["stnk_5y", "tax_1y"]);
    expect(result.every((r) => r.offset_days === 30)).toBe(true);
  });

  it("idempoten: hasil sama bila dipanggil dua kali", () => {
    const vehicles = [
      makeVehicle({ tax_1y_due: dueIn(30), stnk_5y_due: dueIn(7) }),
    ];
    const first = computeDueReminders(vehicles, members, TODAY);
    const second = computeDueReminders(vehicles, members, TODAY);
    expect(second).toEqual(first);
  });

  it("melewati stnk_5y_due yang kosong", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(200), stnk_5y_due: null })],
      members,
      TODAY,
    );
    expect(result).toEqual([]);
  });

  it("membuat satu pengingat per anggota garasi", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(30) })],
      [
        { garage_id: "gar-1", user_id: "user-1" },
        { garage_id: "gar-1", user_id: "user-2" },
      ],
      TODAY,
    );
    expect(result.map((r) => r.user_id).sort()).toEqual(["user-1", "user-2"]);
  });

  it("melewati kendaraan yang garasinya tanpa anggota", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(30) })],
      [{ garage_id: "gar-lain", user_id: "user-1" }],
      TODAY,
    );
    expect(result).toEqual([]);
  });

  it("tidak menduplikasi pengingat bila anggota ganda", () => {
    const result = computeDueReminders(
      [makeVehicle({ tax_1y_due: dueIn(30) })],
      [
        { garage_id: "gar-1", user_id: "user-1" },
        { garage_id: "gar-1", user_id: "user-1" },
      ],
      TODAY,
    );
    expect(result).toHaveLength(1);
  });
});

describe("computeUpcomingReminders", () => {
  const taxDue = (id: string, days: number) => ({
    vehicle_id: id,
    kind: "tax_1y" as const,
    due_date: dueIn(days),
  });

  it("menampilkan H-30, H-7, dan H-1 untuk jatuh tempo 30 hari lagi", () => {
    const result = computeUpcomingReminders([taxDue("veh-1", 30)], TODAY);
    expect(result.map((r) => r.offset_days)).toEqual([30, 7, 1]);
    expect(result.map((r) => r.remind_on)).toEqual([
      dueIn(0),
      dueIn(23),
      dueIn(29),
    ]);
  });

  it("melewati tanggal pengingat yang sudah lewat", () => {
    const result = computeUpcomingReminders([taxDue("veh-1", 5)], TODAY);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ offset_days: 1, remind_on: dueIn(4) });
  });

  it("tidak menampilkan apa pun bila jatuh tempo hari ini", () => {
    expect(computeUpcomingReminders([taxDue("veh-1", 0)], TODAY)).toEqual([]);
  });

  it("mengurutkan dari tanggal pengingat terdekat", () => {
    const result = computeUpcomingReminders(
      [taxDue("veh-jauh", 30), taxDue("veh-dekat", 20)],
      TODAY,
    );
    expect(result.map((r) => [r.vehicle_id, r.offset_days, r.remind_on])).toEqual([
      ["veh-jauh", 30, dueIn(0)],
      ["veh-dekat", 7, dueIn(13)],
      ["veh-dekat", 1, dueIn(19)],
      ["veh-jauh", 7, dueIn(23)],
      ["veh-jauh", 1, dueIn(29)],
    ]);
  });

  it("membatasi jumlah baris", () => {
    const result = computeUpcomingReminders(
      [taxDue("veh-1", 40), taxDue("veh-2", 40), taxDue("veh-3", 40)],
      TODAY,
      4,
    );
    expect(result).toHaveLength(4);
  });

  it("memakai tanggal yang sama untuk STNK", () => {
    const result = computeUpcomingReminders(
      [{ vehicle_id: "veh-1", kind: "stnk_5y", due_date: dueIn(7) }],
      TODAY,
    );
    expect(result).toEqual([
      {
        vehicle_id: "veh-1",
        kind: "stnk_5y",
        due_date: dueIn(7),
        offset_days: 7,
        remind_on: dueIn(0),
      },
      {
        vehicle_id: "veh-1",
        kind: "stnk_5y",
        due_date: dueIn(7),
        offset_days: 1,
        remind_on: dueIn(6),
      },
    ]);
  });
});
