import { createHash } from "node:crypto";

/**
 * IPs are hashed before they are stored. The hash is salted with a server
 * secret when one exists, so the table cannot be turned back into a list of
 * addresses, and it is still stable enough to count a rate limit against.
 */
export function hashIp(ip: string, salt = process.env.IP_HASH_SALT ?? "burnline"): string {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/** First hop of the forwarded chain, falling back to a constant for local runs. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip") ?? "local";
}
