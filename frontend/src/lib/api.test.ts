import { afterEach, describe, expect, it, vi } from "vitest";

import { api, tokenStore } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("api client", () => {
  it("unwraps API envelope data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: [{ id: 1, name: "Clinic" }], timestamp: "now" }),
      }),
    );

    await expect(api.get<Array<{ id: number; name: string }>>("/hospitals", false)).resolves.toEqual([
      { id: 1, name: "Clinic" },
    ]);
  });

  it("attaches bearer token for authenticated requests", async () => {
    tokenStore.set({ access_token: "access-token", refresh_token: "refresh-token" });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [], timestamp: "now" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await api.get("/appointments");

    const headers = fetchMock.mock.calls[0][1].headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer access-token");
  });
});
