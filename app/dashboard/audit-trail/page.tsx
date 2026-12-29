"use client";

import React, { useState } from "react";
import { LuSearchX } from "react-icons/lu";
import { RiFilterLine } from "react-icons/ri";
import { useGetAuditLogFilters, useGetAuditLogs } from "@/api/audit";
import ViewAuditLog from "@/components/audit/ViewAuditLog";
import MyModal from "@/components/dashboard/Modal";
import { Button, Input } from "@/components/ui";
import Badge from "@/components/ui/badge";
import FilterDrawer from "@/components/ui/filter_drawer";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TablePagination,
  TableRow,
} from "@/components/ui/table/TableWrapper";
import { useDraftFilters } from "@/hooks/use-draft-filters";
import { actorLines, humanize, resultLabel, sourceLabel } from "@/lib/audit";
import { getApiError } from "@/lib/api-error";
import { fmtDateTime, fromLocalInputValue } from "@/lib/format";
import type { AuditLogFilters, AuditLogItem } from "@/types/types";

const defaultFilters: AuditLogFilters = {
  adminId: "",
  action: "",
  entity: "",
  source: "",
  result: undefined,
  search: "",
  from: "",
  to: "",
};

const RESULT_OPTIONS = [
  { label: "Success", value: "success" },
  { label: "Failed or refused", value: "failed" },
];

const LIMIT = 20;

const countActive = (f: AuditLogFilters) => Object.values(f).filter(Boolean).length;

const options = (values: string[] = [], label: (value: string) => string = humanize) =>
  values.map((value) => ({ label: label(value), value }));

/** The select has no way to clear a choice, so "All" is an option of its own. */
const withAll = (all: string, items: { label: string; value: string }[]) => [{ label: all, value: "" }, ...items];

const TwoLines = ({ top, bottom }: { top: React.ReactNode; bottom?: React.ReactNode }) => (
  <div className="max-w-60">
    <p className="truncate">{top}</p>
    {bottom && <p className="truncate text-xs text-(--muted)">{bottom}</p>}
  </div>
);

const What = ({ item }: { item: AuditLogItem }) => (
  <TwoLines
    top={item.entityLabel ?? humanize(item.entity)}
    bottom={[item.entityLabel && humanize(item.entity), item.entityId !== null && `#${item.entityId}`]
      .filter(Boolean)
      .join(" ")}
  />
);

const AuditTrail = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { applied, draft, open, openDrawer, closeDrawer, apply, reset, handleChange } =
    useDraftFilters(defaultFilters);

  const { data: logs, isLoading, error } = useGetAuditLogs({
    ...applied,
    // The date boxes are in the admin's own time; the server is told the exact moment
    from: fromLocalInputValue(applied.from),
    to: fromLocalInputValue(applied.to),
    page: currentPage,
    limit: LIMIT,
  });
  const { data: filterOptions } = useGetAuditLogFilters();

  const rows = logs?.data ?? [];
  const meta = logs?.meta;
  const startIndex = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const endIndex = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;

  return (
    <>
      <h1 className="text-2xl font-bold">Audit Trail</h1>
      <p className="mb-6 mt-1 text-sm text-(--muted)">
        Everything admins do, who did it and when. Only super admins can see this page.
      </p>

      <div className="flex justify-self-end mb-2">
        <Button onClick={openDrawer} className="py-2! px-4! rounded-lg! gap-1!">
          <RiFilterLine />
          Filters{countActive(applied) > 0 && ` (${countActive(applied)})`}
        </Button>
      </div>

      {error && (
        <p role="alert" className="mb-2 text-sm text-(--danger)">
          Couldn’t load the audit trail: {getApiError(error).message}
        </p>
      )}

      <Table aria-label="Audit trail">
        <TableHeader>
          <TableRow>
            <TableColumn>When</TableColumn>
            <TableColumn>Who</TableColumn>
            <TableColumn>Action</TableColumn>
            <TableColumn>What</TableColumn>
            <TableColumn>Source</TableColumn>
            <TableColumn>IP address</TableColumn>
            <TableColumn>Result</TableColumn>
            <TableColumn>Details</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody
          isLoading={isLoading}
          emptyContent={
            <div className="min-h-50 flex justify-center items-center flex-col gap-4 text-center">
              <LuSearchX size={48} className="text-(--primary)" />
              <div className="w-3/4">
                <h2 className="text-xl font-bold">Nothing found</h2>
                <p>No actions match these filters</p>
              </div>
            </div>
          }
        >
          {rows.map((item) => {
            const actor = actorLines(item);
            return (
              <TableRow key={item.id} className="bg-(--surface)">
                <TableCell>{fmtDateTime(item.createdAt ?? undefined)}</TableCell>
                <TableCell>
                  <TwoLines top={actor.name} bottom={actor.detail} />
                </TableCell>
                <TableCell>{humanize(item.action)}</TableCell>
                <TableCell>
                  <What item={item} />
                </TableCell>
                <TableCell>{sourceLabel(item.source)}</TableCell>
                <TableCell>{item.ip ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={item.result === "success" ? "success" : "danger"}>{resultLabel(item)}</Badge>
                </TableCell>
                <TableCell>
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    aria-label={`View details of entry ${item.id}`}
                    className="cursor-pointer text-(--primary) hover:underline"
                  >
                    View
                  </button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {meta && (
        <TablePagination
          page={meta.page}
          totalPages={Math.max(meta.totalPages, 1)}
          onPageChange={setCurrentPage}
          startIndex={startIndex}
          endIndex={endIndex}
          totalItems={meta.total}
          itemLabel="actions"
        />
      )}

      <FilterDrawer
        isOpen={open}
        onClose={closeDrawer}
        onApply={() => {
          apply();
          setCurrentPage(1);
        }}
        onReset={() => {
          reset();
          setCurrentPage(1);
        }}
        activeCount={countActive(draft)}
      >
        <Input
          element="input"
          name="search"
          value={draft.search ?? ""}
          handler={handleChange}
          tag="Search"
          placeholder="Admin, email, IP address..."
          maxLength={120}
        />
        <Input
          element="select"
          name="adminId"
          value={draft.adminId ?? ""}
          handler={handleChange}
          selectOptions={withAll(
            "All admins",
            (filterOptions?.admins ?? []).map((admin) => ({
              label: `${admin.name || admin.email}${admin.deleted ? " (deleted)" : ""}`,
              value: String(admin.id),
            })),
          )}
          tag="Admin"
        />
        <Input
          element="select"
          name="action"
          value={draft.action ?? ""}
          handler={handleChange}
          selectOptions={withAll("All actions", options(filterOptions?.actions))}
          tag="Action"
        />
        <Input
          element="select"
          name="entity"
          value={draft.entity ?? ""}
          handler={handleChange}
          selectOptions={withAll("All types", options(filterOptions?.entities))}
          tag="Type"
        />
        <Input
          element="select"
          name="source"
          value={draft.source ?? ""}
          handler={handleChange}
          selectOptions={withAll("All sources", options(filterOptions?.sources, sourceLabel))}
          tag="Source"
        />
        <Input
          element="select"
          name="result"
          value={draft.result ?? ""}
          handler={handleChange}
          selectOptions={withAll("All results", RESULT_OPTIONS)}
          tag="Result"
        />
        <Input
          element="input"
          input_type="datetime-local"
          name="from"
          value={draft.from ?? ""}
          handler={handleChange}
          tag="From"
        />
        <Input
          element="input"
          input_type="datetime-local"
          name="to"
          value={draft.to ?? ""}
          handler={handleChange}
          tag="To"
        />
      </FilterDrawer>

      {selectedId !== null && (
        <MyModal title="Audit entry" isOpen onClose={() => setSelectedId(null)}>
          <ViewAuditLog auditLogId={selectedId} />
        </MyModal>
      )}
    </>
  );
};

export default AuditTrail;
