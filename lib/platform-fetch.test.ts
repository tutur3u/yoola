import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { platformFetch } from "./platform-fetch";
import { createTuturuuuClient } from "./tuturuuu-sdk";

const originalFetch = globalThis.fetch;
const originalApiKey = process.env.TUTURUUU_API_KEY;

describe("platform requests", () => {
  let calls: Array<{ headers: Headers; url: string }> = [];

  beforeEach(() => {
    calls = [];
    delete process.env.TUTURUUU_API_KEY;
    globalThis.fetch = (async (input, init) => {
      calls.push({ headers: new Headers(init?.headers), url: String(input) });
      return Response.json({ collections: [], loadingData: null });
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.TUTURUUU_API_KEY;
    } else {
      process.env.TUTURUUU_API_KEY = originalApiKey;
    }
  });

  test("names the site and keeps the other headers", async () => {
    await platformFetch("https://platform.example.com/a", { headers: { Accept: "text/plain" } });

    expect(calls[0]?.headers.get("user-agent")).toContain("yoola-site/");
    expect(calls[0]?.headers.get("accept")).toBe("text/plain");
  });

  test("keeps a User-Agent that is already set", async () => {
    await platformFetch("https://platform.example.com/a", { headers: { "User-Agent": "other" } });

    expect(calls[0]?.headers.get("user-agent")).toBe("other");
  });

  test("loads public delivery without an API key", async () => {
    const client = await createTuturuuuClient({ baseUrl: "https://platform.example.com/api/v1" });
    await client.externalProjects.getDelivery("ws-linked");

    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toContain("/ws-linked/external-projects/delivery");
    expect(calls[0]?.headers.has("authorization")).toBe(false);
    expect(calls[0]?.headers.get("user-agent")).toContain("yoola-site/");
  });
});
