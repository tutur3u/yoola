import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { NextResponse } from "next/server";
import type { YoolaAdminSession } from "./yoola-session";

let sessionCookieValue: string | null = null;

mock.module("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (sessionCookieValue ? { name, value: sessionCookieValue } : undefined),
  }),
}));

const originalFetch = globalThis.fetch;

function createSession(): YoolaAdminSession {
  return {
    accessToken: "app-token",
    app: { name: "yoola" },
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    tokenType: "Bearer",
    user: { email: "admin@example.com", id: "user-1" },
    workspaceId: "ws-linked",
  };
}

function readSessionCookieValue(response: NextResponse) {
  const setCookie = response.headers.get("set-cookie");
  expect(setCookie).toContain("yoola_admin_session=");
  return setCookie?.split(";")[0]?.slice("yoola_admin_session=".length) ?? "";
}

describe("yoola session validation", () => {
  beforeEach(() => {
    process.env.TUTURUUU_API_BASE_URL = "https://platform.example.com/api/v1";
    process.env.TUTURUUU_YOOLA_WORKSPACE_ID = "ws-linked";
    process.env.YOOLA_SESSION_SECRET = "session-secret";
    sessionCookieValue = null;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    delete process.env.TUTURUUU_API_BASE_URL;
    delete process.env.TUTURUUU_YOOLA_WORKSPACE_ID;
    delete process.env.YOOLA_SESSION_SECRET;
    sessionCookieValue = null;
  });

  for (const status of [401, 403, 404] as const) {
    test(`rejects stored sessions when platform revalidation returns ${status}`, async () => {
      const { getYoolaSessionFromCookies, setYoolaSessionCookie } = await import("./yoola-session");
      const response = NextResponse.json({});
      setYoolaSessionCookie(response, createSession());
      sessionCookieValue = readSessionCookieValue(response);

      const calls: Array<{ init?: RequestInit; input: RequestInfo | URL }> = [];
      globalThis.fetch = (async (input, init) => {
        calls.push({ init, input });
        return Response.json({ error: "Invalid session" }, { status });
      }) as typeof fetch;

      await expect(getYoolaSessionFromCookies()).resolves.toBeNull();
      expect(calls).toHaveLength(1);
      expect(String(calls[0]?.input)).toBe(
        "https://platform.example.com/api/v1/workspaces/ws-linked/external-projects/summary",
      );
      const headers = new Headers(calls[0]?.init?.headers);
      expect(headers.get("accept")).toBe("application/json");
      expect(headers.get("authorization")).toBe("Bearer app-token");
    });
  }
});
