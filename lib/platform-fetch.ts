const SERVER_USER_AGENT = "Mozilla/5.0 (compatible; yoola-site/1.0)";

/**
 * Sends a request to the platform and names this site as the caller.
 *
 * Workers send no User-Agent on their own. Browsers always send one, and setting it there would
 * only add a CORS preflight, so requests from the browser stay unchanged.
 */
export function platformFetch(input: string | URL | Request, init?: RequestInit) {
  if (typeof window !== "undefined") {
    return fetch(input, init);
  }

  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined),
  );

  if (!headers.has("user-agent")) {
    headers.set("user-agent", SERVER_USER_AGENT);
  }

  return fetch(input, { ...init, headers });
}
