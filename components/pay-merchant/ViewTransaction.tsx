"use client";
import React from "react";
import { RiErrorWarningFill, RiLoader5Line } from "react-icons/ri";
import { useGetTransaction } from "@/api/pay-merchant";
import { transactionStatusPillClass } from "@/lib/order-badges";
import { formatCompactNgn } from "@/lib/dashboard-ui"; // adjust to wherever this actually lives
import { fmtDate, fmtNgn } from "@/lib/format";
import { cn } from "../ui/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
} from "../ui/table/TableWrapper";

type Props = {
  transactionId: number;
};

type Row = [label: string, value: React.ReactNode];

/* ---------- helpers ---------- */

const humanize = (key: string) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/^./, (c) => c.toUpperCase());

const formatValue = (value: unknown): string => {
  if (Array.isArray(value)) {
    return value
      .map((v) =>
        typeof v === "object" && v !== null ? JSON.stringify(v) : String(v),
      )
      .join(", ");
  }
  return String(value);
};

// Recursively flattens { alipay: { id: "x" } } -> [["Alipay Id", "x"]]
const flattenDetails = (value: unknown, prefix = ""): [string, string][] => {
  if (value === null || value === undefined || value === "") return [];
  if (typeof value !== "object" || Array.isArray(value)) {
    return [[prefix, formatValue(value)]];
  }
  return Object.entries(value as Record<string, unknown>).flatMap(
    ([key, val]) =>
      flattenDetails(val, prefix ? `${prefix} ${humanize(key)}` : humanize(key)),
  );
};

/* ---------- presentational pieces ---------- */

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-(--table-border) last:border-0">
      <span className="text-sm text-(--muted)">{label}</span>
      <span className="text-sm font-medium text-right break-all">{value}</span>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-(--surface) border border-(--table-border) rounded-lg p-4">
      <h3 className="text-sm font-semibold mb-1">{title}</h3>
      <div>{children}</div>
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

function StatusPill({ status }: { status?: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs",
        transactionStatusPillClass(status),
      )}
    >
      {(status ?? "none").replace(/_/g, " ")}
    </span>
  );
}

/* ---------- component ---------- */

const ViewTransaction = ({ transactionId }: Props) => {
  const { data, isPending, error } = useGetTransaction(transactionId);

  if (isPending) {
    return (
      <div className="h-full flex justify-center items-center">
        <RiLoader5Line className="animate-spin text-(--primary)" size={60} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="h-full flex flex-col gap-2 justify-center items-center">
        <RiErrorWarningFill className="text-red-500" size={60} />
        <p>Error occurred while fetching transaction data.</p>
      </div>
    );
  }

  const { supplier, fx, wallet } = data;

  // Everything on the supplier except the fields rendered explicitly
  const { name: _name, channel: _channel, ...channelDetails } = supplier;
  const channelRows = flattenDetails(channelDetails);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-(--table-border)">
        <div>
          <p className="text-xs text-(--muted)">Transaction</p>
          <h2 className="text-lg font-bold">{data.reference ?? data.id}</h2>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <StatusPill status={data.status} />
          <span className="text-lg font-bold">
            {formatCompactNgn(Number(data.totalPayableNaira))}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {/* General */}
        <Section title="General">
          <DetailRows
            rows={[
              ["Reference No", data.reference],
              ["Merchant ID", data.merchantId],
              ["Funding source", data.fundingSource],
              ["Currency", data.currency],
              ["Amount foreign", data.amountForeign],
              ["Amount naira", fmtNgn(data.amountNaira)],
              ["Total payable", fmtNgn(data.totalPayableNaira)],
            ]}
          />
        </Section>

        {/* FX */}
        <Section title="Exchange rate">
          <DetailRows
            rows={[
              ["Rate used", fx.rateUsed],
              ["Fee", fmtNgn(fx.feeNaira)],
              ["Locked at", fmtDate(fx.lockedAt)],
            ]}
          />
        </Section>

        {/* Supplier */}
        <Section title="Supplier">
          <DetailRows
            rows={[
              ["Name", supplier.name],
              ["Channel", supplier.channel],
              ...channelRows,
            ]}
          />
        </Section>

        {/* Wallet */}
        <Section title="Wallet">
          <DetailRows
            rows={[
              ["Debit txn ID", wallet.debitTxnId],
              ["Refund txn ID", wallet.refundTxnId ?? "—"],
              ["Finance record ID", wallet.financeRecordId],
            ]}
          />
        </Section>

        {/* Other */}
        <Section title="Record">
          <DetailRows
            rows={[
              ["Execution", data.execution ?? "—"],
              ["Created", fmtDate(data.createdAt)],
              ["Updated", fmtDate(data.updatedAt)],
            ]}
          />
        </Section>
      </div>

      {/* Risk flags */}
      {data.riskFlags.length > 0 && (
        <Section title="Risk flags">
          {data.riskFlags.map((flag, i) => (
            <DetailRow
              key={`${flag.code}-${i}`}
              label={`Code ${flag.code}`}
              value={`Severity ${flag.severity}${flag.note ? ` · ${flag.note}` : ""}`}
            />
          ))}
        </Section>
      )}

      {/* Admin notes */}
      <Section title="Admin notes">
        <p className="text-sm">{data.adminNotes || "No notes available"}</p>
      </Section>

      {/* Attachments */}
      {data.attachments.length > 0 && (
        <Section title="Attachments">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {data.attachments.map((attachment, i) => (
              <a
                key={attachment.url}
                href={attachment.url}
                target="_blank"
                rel="noreferrer"
                referrerPolicy="no-referrer"
                className="block aspect-square rounded-md overflow-hidden border border-(--table-border)"
              >
                <img
                  src={attachment.url}
                  alt={`Attachment ${i + 1}`}
                  className="w-full h-full object-cover"
                />
              </a>
            ))}
          </div>
        </Section>
      )}

      {/* History */}
      <Section title="Status update history">
        <div className="overflow-x-auto">
          <Table aria-label="Status Update History" className="mt-2">
            <TableHeader>
              <TableRow>
                <TableColumn>From</TableColumn>
                <TableColumn>To</TableColumn>
                <TableColumn>Actor Type</TableColumn>
                <TableColumn>Date</TableColumn>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.history.map((entry, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <StatusPill status={entry.from} />
                  </TableCell>
                  <TableCell>
                    <StatusPill status={entry.to} />
                  </TableCell>
                  <TableCell>{entry.actorType}</TableCell>
                  <TableCell>{fmtDate(entry.at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Section>
    </div>
  );
};

export default ViewTransaction;