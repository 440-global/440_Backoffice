import { PricingSource } from "@/types/types";

export const truncateText = (str: string, words: number) => {
  return str.slice(0, words) + "...";
};

export const fmt = (n: number | undefined | null) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(n ?? 0);

export const fmtDateTime = (iso: string | undefined) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

export const getInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export function getSourceLabel(
  source: PricingSource,
  categoryNames: Map<number, string>,
  subcategoryNames: Map<number, string>,
): string {
  if (source === "GLOBAL") return "Global";
  if (source === "DEFAULT") return "Default";

  const id = Number(source.split(":")[1]);
  const names = source.startsWith("CATEGORY:") ? categoryNames : subcategoryNames;

  return names.get(id) ?? source;
}