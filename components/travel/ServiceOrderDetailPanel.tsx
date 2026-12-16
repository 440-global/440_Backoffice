"use client";

import { usePatchServiceOrderStatus, useServiceOrder } from "@/api/travel";
import { Badge, Button } from "@/components/ui";
import { cn } from "@/components/ui/utils";
import { useToast } from "@/components/ui/toast/ToastContext";
import type {
  PatchServiceOrderStatusBody,
  ServiceOrderStatus,
} from "@/types/travel";
import { ORDER_STATUS_TRANSITIONS } from "@/types/travel";
import { useEffect, useMemo, useState } from "react";
import {
  RiCloseLine,
  RiErrorWarningFill,
  RiLoader5Line,
} from "react-icons/ri";
import { fmtDate } from "@/lib/format";

type Props = {
  orderId: string | null;
};

type Row = [label: string, value: React.ReactNode];

/* ---------- helpers ---------- */

function isServiceOrderStatus(s: string): s is ServiceOrderStatus {
  return (
    s === "pending" ||
    s === "accepted" ||
    s === "processing" ||
    s === "rejected" ||
    s === "canceled" ||
    s === "complete" ||
    s === "close"
  );
}

function displayScalar(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (
    typeof v === "string" ||
    typeof v === "number" ||
    typeof v === "boolean"
  ) {
    return String(v);
  }
  return "—";
}

function statusBadgeVariant(
  status: string,
): "primary" | "secondary" | "warning" | "success" | "danger" {
  switch (status) {
    case "pending":
      return "warning";
    case "accepted":
    case "processing":
      return "primary";
    case "complete":
      return "success";
    case "rejected":
    case "canceled":
      return "danger";
    default:
      return "secondary";
  }
}

const isDestructive = (s: string) => s === "rejected" || s === "canceled";

/* ---------- presentational pieces ---------- */

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-(--table-border) last:border-0">
      <span className="text-sm text-(--muted)">{label}</span>
      <span className="text-sm font-medium text-right break-all">{value}</span>
    </div>
  );
}

function DetailRows({ rows }: { rows: Row[] }) {
  return (
    <>
      {rows.map(([label, value], i) => (
        <DetailRow key={`${label}-${i}`} label={label} value={value} />
      ))}
    </>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-(--surface) border border-(--table-border) rounded-lg p-4">
      <h3 className="text-sm font-semibold mb-1">{title}</h3>
      {description && (
        <p className="text-xs text-(--muted) mb-2">{description}</p>
      )}
      <div>{children}</div>
    </div>
  );
}

/* ---------- component ---------- */

export default function ServiceOrderDetailPanel({ orderId }: Props) {
  const { toast } = useToast();
  const { data: order, isPending, isError } = useServiceOrder(orderId);
  const patchMut = usePatchServiceOrderStatus();

  const [selection, setSelection] = useState<{
    orderId: string | null;
    status: PatchServiceOrderStatusBody["status"] | "";
  }>({ orderId: null, status: "" });

  // A selection only counts for the order it was made on.
  const selectedStatus = selection.orderId === orderId ? selection.status : "";
  const setSelectedStatus = (
    status: PatchServiceOrderStatusBody["status"] | "",
  ) => setSelection({ orderId, status });

  // useEffect(() => {
  //   if (!orderId) return;
  //   const onKey = (e: KeyboardEvent) => {
  //     if (e.key === "Escape") onClose();
  //   };
  //   window.addEventListener("keydown", onKey);
  //   return () => window.removeEventListener("keydown", onKey);
  // }, [orderId, onClose]);

  useEffect(() => {
    if (!orderId) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [orderId]);

  const currentStatus: ServiceOrderStatus = useMemo(() => {
    if (!order || typeof order.status !== "string") return "pending";
    return isServiceOrderStatus(order.status) ? order.status : "pending";
  }, [order]);

  const allowedNext = ORDER_STATUS_TRANSITIONS[currentStatus];

  const applyStatus = async () => {
    if (!orderId || !selectedStatus) return;
    try {
      await patchMut.mutateAsync({
        orderId,
        body: { status: selectedStatus },
      });
      toast({
        title: "Status updated",
        description: "",
        variant: "success",
      });
      setSelectedStatus("");
    } catch {
      toast({
        title: "Status update failed",
        description: "The server may reject invalid transitions.",
        variant: "danger",
      });
    }
  };

  if (!orderId) return null;

  const user =
    order?.user && typeof order.user === "object" && order.user !== null
      ? (order.user as Record<string, unknown>)
      : null;
  const service =
    order?.service &&
    typeof order.service === "object" &&
    order.service !== null
      ? (order.service as Record<string, unknown>)
      : null;
  const txHistory = order?.transactionHistory;
  const txRows = Array.isArray(txHistory) ? txHistory : [];

  const hasBooking =
    !!order &&
    (order.checkinDate != null ||
      order.checkoutDate != null ||
      order.destination != null ||
      order.phone != null);

  return (
    <>
      <aside>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isPending ? (
            <div className="h-full flex justify-center items-center">
              <RiLoader5Line
                className="animate-spin text-(--primary)"
                size={60}
              />
            </div>
          ) : isError || !order ? (
            <div className="h-full flex flex-col gap-2 justify-center items-center">
              <RiErrorWarningFill className="text-red-500" size={60} />
              <p>Could not load this order. Try again from the list.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-(--table-border)">
                <div className="min-w-0">
                  <p className="text-xs text-(--muted)">Order</p>
                  <h2 className="text-lg font-bold break-all">
                    {typeof order.referenceCode === "string" &&
                    order.referenceCode
                      ? order.referenceCode
                      : orderId}
                  </h2>
                  <p className="mt-0.5 font-mono text-xs text-(--muted) break-all">
                    {orderId}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <Badge
                    variant={statusBadgeVariant(currentStatus)}
                    className="lowercase"
                  >
                    {currentStatus}
                  </Badge>
                  <span className="text-lg font-bold">
                    {displayScalar(order.amount)}{" "}
                    {displayScalar(order.currency)}
                  </span>
                </div>
              </div>

              {/* Update status */}
              <Section
                title="Update status"
                description={
                  allowedNext.length > 0
                    ? "Choose the next status for this order."
                    : undefined
                }
              >
                {allowedNext.length > 0 ? (
                  <div className="mt-2 space-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-(--muted)">Current</span>
                      <Badge
                        variant={statusBadgeVariant(currentStatus)}
                        className="lowercase"
                      >
                        {currentStatus}
                      </Badge>
                      {selectedStatus && (
                        <>
                          <span className="text-(--muted)">→</span>
                          <Badge
                            variant={statusBadgeVariant(selectedStatus)}
                            className="lowercase"
                          >
                            {selectedStatus}
                          </Badge>
                        </>
                      )}
                    </div>

                    <div
                      role="radiogroup"
                      aria-label="New status"
                      className="flex flex-wrap gap-2"
                    >
                      {allowedNext.map((s) => {
                        const value = s as PatchServiceOrderStatusBody["status"];
                        const selected = selectedStatus === value;
                        return (
                          <button
                            key={s}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            disabled={patchMut.isPending}
                            onClick={() =>
                              setSelectedStatus(selected ? "" : value)
                            }
                            className={cn(
                              "rounded-full border px-3.5 py-1.5 text-sm capitalize transition-colors disabled:opacity-50",
                              selected
                                ? isDestructive(s)
                                  ? "border-red-500 bg-red-500/10 text-red-600 font-medium"
                                  : "border-(--primary) bg-(--primary)/10 text-(--primary) font-medium"
                                : "border-(--table-border) bg-(--card) hover:bg-(--background)",
                            )}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>

                    {selectedStatus && isDestructive(selectedStatus) && (
                      <p className="text-xs text-red-600">
                        Marking an order as {selectedStatus} may not be
                        reversible.
                      </p>
                    )}

                    <Button
                      primary
                      type="button"
                      isFullWidth
                      className="rounded-xl!"
                      onClick={applyStatus}
                      disabled={!selectedStatus}
                      isLoading={patchMut.isPending}
                    >
                      {selectedStatus
                        ? `Update to ${selectedStatus}`
                        : "Select a status"}
                    </Button>
                  </div>
                ) : (
                  <p className="py-2 text-sm text-(--muted)">
                    This order is {currentStatus}. No further status changes
                    are available.
                  </p>
                )}
              </Section>

              <div className="grid grid-cols-1 gap-4">
                {/* Summary */}
                <Section title="Summary">
                  <DetailRows
                    rows={[
                      [
                        "Amount",
                        `${displayScalar(order.amount)} ${displayScalar(order.currency)}`,
                      ],
                      ["Service type", displayScalar(order.serviceType)],
                      ["Created", fmtDate(order.createdAt)],
                      ["Updated", fmtDate(order.updatedAt)],
                    ]}
                  />
                </Section>

                {/* Booking */}
                {hasBooking && (
                  <Section title="Booking">
                    <DetailRows
                      rows={[
                        ["Check-in", fmtDate(order.checkinDate)],
                        ["Check-out", fmtDate(order.checkoutDate)],
                        ["Destination", displayScalar(order.destination)],
                        ["Phone", displayScalar(order.phone)],
                      ]}
                    />
                  </Section>
                )}

                {/* Customer */}
                {user && (
                  <Section title="Customer">
                    <DetailRows
                      rows={[
                        ["Name", displayScalar(user.name)],
                        ["Email", displayScalar(user.email)],
                        ["Shop", displayScalar(user.shop_name)],
                        ["Phone", displayScalar(user.phone)],
                      ]}
                    />
                  </Section>
                )}

                {/* Catalog service */}
                {service && (
                  <Section title="Catalog service">
                    <DetailRows
                      rows={[
                        ["Name", displayScalar(service.name)],
                        ["Type", displayScalar(service.type)],
                        [
                          "Price",
                          `${displayScalar(service.price)} ${displayScalar(service.currency)}`,
                        ],
                        ...(service.address != null
                          ? ([
                              ["Address", displayScalar(service.address)],
                            ] as Row[])
                          : []),
                        ...(Array.isArray(service.contactPersons) &&
                        service.contactPersons.length > 0
                          ? ([
                              [
                                "Contacts",
                                <ul
                                  key="contacts"
                                  className="space-y-1 text-right"
                                >
                                  {service.contactPersons.map((cp, i) => {
                                    const c =
                                      cp &&
                                      typeof cp === "object" &&
                                      cp !== null
                                        ? (cp as Record<string, unknown>)
                                        : null;
                                    if (!c) return null;
                                    const nm = displayScalar(c.name);
                                    const ph = displayScalar(c.phone);
                                    return (
                                      <li key={String(c.id ?? i)}>
                                        {nm}
                                        {ph !== "—" ? ` · ${ph}` : ""}
                                      </li>
                                    );
                                  })}
                                </ul>,
                              ],
                            ] as Row[])
                          : []),
                      ]}
                    />
                  </Section>
                )}
              </div>

              {/* Notes */}
              {(order.description != null || order.notes != null) && (
                <Section title="Notes">
                  <DetailRows
                    rows={[
                      ...(order.description != null
                        ? ([
                            ["Description", displayScalar(order.description)],
                          ] as Row[])
                        : []),
                      ...(order.notes != null
                        ? ([["Notes", displayScalar(order.notes)]] as Row[])
                        : []),
                    ]}
                  />
                </Section>
              )}

              {/* Images */}
              {Array.isArray(order.images) && order.images.length > 0 && (
                <Section title="Images">
                  <div className="mt-2 grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {order.images.map((img, i) => {
                      const src =
                        typeof img === "string"
                          ? img
                          : img &&
                              typeof img === "object" &&
                              img !== null &&
                              "url" in img &&
                              typeof (img as { url?: unknown }).url ===
                                "string"
                            ? (img as { url: string }).url
                            : null;
                      if (!src) return null;
                      return (
                        <a
                          key={i}
                          href={src}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block aspect-square rounded-md overflow-hidden border border-(--table-border)"
                        >
                          <img
                            src={src}
                            alt={`Order image ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </a>
                      );
                    })}
                  </div>
                </Section>
              )}

              {/* Transactions */}
              {txRows.length > 0 && (
                <Section title="Transactions">
                  <div className="mt-2 overflow-x-auto rounded-md border border-(--table-border)">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-(--background) text-(--muted)">
                        <tr>
                          <th className="p-2 font-medium">When</th>
                          <th className="p-2 font-medium">Amount</th>
                          <th className="p-2 font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {txRows.map((row, i) => {
                          const r =
                            row && typeof row === "object" && row !== null
                              ? (row as Record<string, unknown>)
                              : {};
                          return (
                            <tr
                              key={String(r.id ?? i)}
                              className="border-t border-(--table-border)"
                            >
                              <td className="p-2 align-top">
                                {fmtDate(r.createdAt)}
                              </td>
                              <td className="p-2 align-top">
                                {displayScalar(r.amount)}{" "}
                                {displayScalar(r.currency)}
                              </td>
                              <td className="p-2 align-top lowercase">
                                {displayScalar(r.status)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </Section>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}