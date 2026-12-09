export function json(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

/** True when the database tables haven't been created yet. */
export function isMissingSchema(error: unknown): boolean {
  return (error as { code?: string })?.code === "42P01";
}
