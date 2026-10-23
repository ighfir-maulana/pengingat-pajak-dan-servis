import { describe, expect, it } from "vitest";

import { reconnectDelayMs } from "./backoff";

describe("reconnectDelayMs", () => {
  it("menggandakan jeda tiap percobaan", () => {
    expect(reconnectDelayMs(0)).toBe(1000);
    expect(reconnectDelayMs(1)).toBe(2000);
    expect(reconnectDelayMs(2)).toBe(4000);
    expect(reconnectDelayMs(3)).toBe(8000);
  });

  it("dibatasi lima menit", () => {
    expect(reconnectDelayMs(8)).toBe(256000);
    expect(reconnectDelayMs(9)).toBe(300000);
    expect(reconnectDelayMs(100)).toBe(300000);
  });

  it("aman untuk angka negatif", () => {
    expect(reconnectDelayMs(-1)).toBe(1000);
  });
});
