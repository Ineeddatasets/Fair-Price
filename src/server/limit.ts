import "server-only";

/**
 * Small in-memory sliding-window limiter for the AI endpoints, so one phone
 * can't run up the API bill. Per server instance; swap for Redis when scaling out.
 */
const hits = new Map<string, number[]>();

export function allow(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function deviceKey(req: Request) {
  const id = req.headers.get("x-device-id");
  if (id && /^[a-zA-Z0-9-]{16,64}$/.test(id)) return `d:${id}`;
  return `ip:${req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local"}`;
}
