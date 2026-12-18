/** Only allow post-login redirects to our own card pages or dashboard. */
export function safeNext(v: unknown): string {
  return typeof v === "string" && /^\/(c\/[A-Za-z0-9_-]{4,64}|dashboard[A-Za-z0-9/_-]*)$/.test(v) ? v : "/dashboard";
}
