import type { AuditLogItem } from "@/types/types";

/** `LOGIN_FAILED` -> `Login failed`, `AdminUser` -> `Admin user`. */
export const humanize = (value: string): string => {
  const spaced = value.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
};

const SOURCES: Record<string, string> = {
  admin_api: "Back office",
  telegram_bot: "Telegram bot",
  system: "System",
};

export const sourceLabel = (source: string | null): string =>
  source ? (SOURCES[source] ?? humanize(source)) : "—";

/** Who did it, as two lines. Without an account: the email that was tried, or the Telegram username. */
export const actorLines = (item: Pick<AuditLogItem, "actor" | "actorLabel">): { name: string; detail: string } => {
  if (!item.actor) return { name: item.actorLabel ?? "Unknown", detail: "No admin account" };
  const { id, name, email, deleted } = item.actor;
  return { name: name || email || `Admin #${id}`, detail: `${name ? email : ""}${deleted ? " (deleted)" : ""}`.trim() };
};

export const resultLabel = (item: Pick<AuditLogItem, "result" | "statusCode" | "action">): string => {
  if (item.result === "success") return "Success";
  if (item.action === "LOGIN_FAILED") return "Failed";
  return item.statusCode === 401 || item.statusCode === 403 ? "Refused" : "Failed";
};

export type ValueChange = { field: string; before: unknown; after: unknown; changed: boolean };

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** One row per field in either value, changed fields first. */
export const diffValues = (before: unknown, after: unknown): ValueChange[] => {
  if (!isRecord(before) && !isRecord(after)) {
    if (before == null && after == null) return [];
    return [{ field: "value", before, after, changed: JSON.stringify(before) !== JSON.stringify(after) }];
  }
  const a = isRecord(before) ? before : {};
  // An update records only the fields it was sent: one that is missing afterwards was left as it was
  const b = isRecord(after) ? { ...(isRecord(before) ? before : {}), ...after } : {};
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .map((field) => ({
      field,
      before: a[field],
      after: b[field],
      changed: JSON.stringify(a[field]) !== JSON.stringify(b[field]),
    }))
    .sort((x, y) => Number(y.changed) - Number(x.changed));
};

export const showValue = (value: unknown): string => {
  if (value === undefined || value === null || value === "") return "—";
  return typeof value === "object" ? JSON.stringify(value, null, 2) : String(value);
};
