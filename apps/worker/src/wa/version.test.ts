import type { WAVersion } from "@whiskeysockets/baileys";
import { describe, expect, it, vi } from "vitest";

import { resolveWaVersion } from "./version";

const STALE: WAVersion = [2, 3000, 1];
const LIVE: WAVersion = [2, 3000, 9];

describe("resolveWaVersion", () => {
  it("memakai sumber pertama yang berhasil", async () => {
    const second = vi.fn();
    const version = await resolveWaVersion({
      sources: [
        { name: "web", fetch: () => Promise.resolve({ version: LIVE }) },
        { name: "github", fetch: second },
      ],
    });

    expect(version).toEqual(LIVE);
    expect(second).not.toHaveBeenCalled();
  });

  it("mengabaikan versi bawaan yang datang bersama error", async () => {
    const onSourceFailed = vi.fn();
    const version = await resolveWaVersion({
      sources: [
        {
          name: "web",
          fetch: () =>
            Promise.resolve({ version: STALE, error: new Error("429") }),
        },
        { name: "github", fetch: () => Promise.resolve({ version: LIVE }) },
      ],
      onSourceFailed,
    });

    expect(version).toEqual(LIVE);
    expect(onSourceFailed).toHaveBeenCalledExactlyOnceWith("web");
  });

  it("melewati sumber yang menggantung atau melempar galat", async () => {
    const onSourceFailed = vi.fn();
    const version = await resolveWaVersion({
      sources: [
        { name: "web", fetch: () => new Promise(() => undefined) },
        { name: "github", fetch: () => Promise.reject(new Error("dns")) },
      ],
      onSourceFailed,
      timeoutMs: 10,
    });

    expect(version).toBeUndefined();
    expect(onSourceFailed.mock.calls).toEqual([["web"], ["github"]]);
  });
});
