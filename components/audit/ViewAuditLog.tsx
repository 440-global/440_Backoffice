"use client";

import React from "react";
import { RiLoader5Fill } from "react-icons/ri";
import { useGetAuditLog } from "@/api/audit";
import Badge from "@/components/ui/badge";
import { getApiError, labelize } from "@/lib/api-error";
import { actorLines, diffValues, humanize, resultLabel, showValue, sourceLabel } from "@/lib/audit";
import { fmtDateTime } from "@/lib/format";
import type { AuditLogDetail } from "@/types/types";

const Field = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="min-w-0">
    <dt className="text-xs uppercase tracking-wide text-(--muted)">{label}</dt>
    <dd className="mt-1 text-sm font-medium wrap-break-word">{value ?? "—"}</dd>
  </div>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-lg border border-(--table-border) p-4">
    <h3 className="mb-4 text-sm font-semibold">{title}</h3>
    {children}
  </section>
);

const Values = ({ entry }: { entry: AuditLogDetail }) => {
  const rows = diffValues(entry.oldValue, entry.newValue);
  if (rows.length === 0) return <p className="text-sm text-(--muted)">No values were recorded.</p>;

  // Without a "before" (something created, or a request as it was sent) there is nothing to compare
  const compare = entry.oldValue !== null;
  const cell = "whitespace-pre-wrap wrap-break-word p-2 align-top font-mono";

  return (
    <div className="overflow-x-auto">
      <table className="w-full table-fixed text-left text-xs">
        <thead>
          <tr className="border-b border-(--table-border) text-(--muted)">
            <th scope="col" className="w-1/4 p-2 font-medium">Field</th>
            {compare && <th scope="col" className="p-2 font-medium">Before</th>}
            <th scope="col" className="p-2 font-medium">{compare ? "After" : "Value"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.field}
              className={`border-b border-(--table-border) last:border-0 ${compare && row.changed ? "bg-amber-500/10" : ""}`}
            >
              <th scope="row" className="wrap-break-word p-2 align-top font-medium">{labelize(row.field)}</th>
              {compare && <td className={cell}>{showValue(row.before)}</td>}
              <td className={cell}>{showValue(row.after)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const ViewAuditLog = ({ auditLogId }: { auditLogId: number }) => {
  const { data: entry, isLoading, error } = useGetAuditLog(auditLogId);

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <RiLoader5Fill className="animate-spin text-(--primary)" size={40} />
      </div>
    );
  }

  if (error || !entry) {
    return <p role="alert" className="text-sm text-(--danger)">{getApiError(error).message}</p>;
  }

  const actor = actorLines(entry);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">
            {humanize(entry.action)}: {humanize(entry.entity)}
          </h2>
          <Badge variant={entry.result === "success" ? "success" : "danger"}>{resultLabel(entry)}</Badge>
        </div>
        <p className="mt-1 text-sm text-(--muted)">
          {[entry.entityLabel, entry.entityId !== null && `#${entry.entityId}`].filter(Boolean).join(" ")}
        </p>
      </div>

      <Section title="Who and when">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="By" value={actor.name} />
          <Field label="Account" value={actor.detail || "—"} />
          <Field label="Email at the time" value={entry.actorLabel} />
          <Field label="Date" value={fmtDateTime(entry.createdAt ?? undefined)} />
        </dl>
      </Section>

      <Section title={entry.oldValue !== null ? "What changed" : "Details"}>
        <Values entry={entry} />
      </Section>

      <Section title="Request">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Source" value={sourceLabel(entry.source)} />
          <Field label="IP address" value={entry.ip} />
          <Field label="Request" value={entry.path && `${entry.method ?? ""} ${entry.path}`} />
          <Field label="Status code" value={entry.statusCode} />
          <Field label="Browser" value={entry.userAgent} />
          <Field label="Request ID" value={entry.requestId} />
        </dl>
      </Section>
    </div>
  );
};

export default ViewAuditLog;
