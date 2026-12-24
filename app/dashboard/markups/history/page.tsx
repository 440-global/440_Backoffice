"use client";

import React, { useState } from "react";
import { LuSearchX } from "react-icons/lu";
import { RiFilterLine } from "react-icons/ri";
import { useGetMarkupHistory, useGetMarkups } from "@/api/markup";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TablePagination,
  TableRow,
} from "@/components/ui/table/TableWrapper";
import { Button, Input } from "@/components/ui";
import FilterDrawer from "@/components/ui/filter_drawer";
import { cn } from "@/components/ui/utils";
import { useDraftFilters } from "@/hooks/use-draft-filters";
import type { MarkupStatus, ScopeType, SingleMarkupHistory } from "@/types/types";

type HistoryFilters = {
  scopeType?: ScopeType;
  scopeId?: number;
};

const defaultFilters: HistoryFilters = {
  scopeType: undefined,
  scopeId: undefined,
};

const SCOPE_OPTIONS = [
  { label: "Global", value: "GLOBAL" },
  { label: "Category", value: "CATEGORY" },
  { label: "Sub-category", value: "SUBCATEGORY" },
];

const STATUS_CLASS: Record<MarkupStatus, string> = {
  RUNNING: "bg-amber-100 text-amber-800",
  DONE: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-800",
};

const LIMIT = 20;

const percent = (value: number | null) => (value === null ? "Inherit" : `${value}%`);

// A row with no old or new values is a "reprice everything" run
const isRepriceAll = (item: SingleMarkupHistory) =>
  [
    item.oldMarkupPercent,
    item.newMarkupPercent,
    item.oldOldPricePercent,
    item.newOldPricePercent,
  ].every((value) => value === null);

const MarkupHistory = () => {
  const [currentPage, setCurrentPage] = useState(1);

  const {
    applied,
    draft,
    setField,
    open,
    openDrawer,
    closeDrawer,
    apply,
    reset,
    handleChange,
  } = useDraftFilters(defaultFilters);

  const { data: history, isLoading, error } = useGetMarkupHistory({
    ...applied,
    page: currentPage,
    limit: LIMIT,
  });
  const { data: markups } = useGetMarkups();

  // The server already paginates, so render these rows as they come
  const rows = history?.data ?? [];
  const meta = history?.meta;
  const startIndex = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const endIndex = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;

  const categories = markups?.data.categories ?? [];
  const subcategories = markups?.data.subcategories ?? [];
  const listFor = (scopeType?: ScopeType) =>
    scopeType === "CATEGORY" ? categories : scopeType === "SUBCATEGORY" ? subcategories : [];

  const levelName = (item: SingleMarkupHistory) => {
    if (isRepriceAll(item)) return "Reprice all";
    if (item.scopeType === "GLOBAL") return "Global";
    return (
      listFor(item.scopeType).find((level) => level.id === item.scopeId)?.name ??
      `${item.scopeType} #${item.scopeId}`
    );
  };

  const countActive = (f: HistoryFilters) => Object.values(f).filter(Boolean).length;

  return (
    <>
      <h1 className="text-2xl font-bold mb-6">Markup History</h1>

      <div className="flex justify-self-end mb-2">
        <Button onClick={openDrawer} className="py-2! px-4! rounded-lg! gap-1!">
          <RiFilterLine />
          Filters{countActive(applied) > 0 && ` (${countActive(applied)})`}
        </Button>
      </div>

      {error && (
        <p role="alert" className="mb-2 text-sm text-(--danger)">
          Couldn’t load markup history. Refresh the page to try again.
        </p>
      )}

      <Table aria-label="Markup history">
        <TableHeader>
          <TableRow>
            <TableColumn>Date</TableColumn>
            <TableColumn>Level</TableColumn>
            <TableColumn>Markup</TableColumn>
            <TableColumn>Old price</TableColumn>
            <TableColumn>Repriced</TableColumn>
            <TableColumn>Changed by</TableColumn>
            <TableColumn>Status</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody
          isLoading={isLoading}
          emptyContent={
            <div className="min-h-50 flex justify-center items-center flex-col gap-4 text-center">
              <LuSearchX size={48} className="text-(--primary)" />
              <div className="w-3/4">
                <h2 className="text-xl font-bold">No history</h2>
                <p>No markup changes match these filters</p>
              </div>
            </div>
          }
        >
          {rows.map((item) => (
            <TableRow key={item.id} className="bg-(--surface)">
              <TableCell>{new Date(item.createdAt).toLocaleString("en-NG")}</TableCell>
              <TableCell>{levelName(item)}</TableCell>
              <TableCell>
                {isRepriceAll(item)
                  ? "—"
                  : `${percent(item.oldMarkupPercent)} → ${percent(item.newMarkupPercent)}`}
              </TableCell>
              <TableCell>
                {isRepriceAll(item)
                  ? "—"
                  : `${percent(item.oldOldPricePercent)} → ${percent(item.newOldPricePercent)}`}
              </TableCell>
              <TableCell>
                {item.repricedProducts} of {item.affectedProducts}
              </TableCell>
              <TableCell>Admin #{item.adminId}</TableCell>
              <TableCell>
                <span
                  className={cn(
                    "inline-flex rounded-full px-2.5 py-1 text-xs",
                    STATUS_CLASS[item.status],
                  )}
                >
                  {item.status}
                </span>
                {item.error && <p className="mt-1 text-xs text-(--danger)">{item.error}</p>}
              </TableCell>
            </TableRow>
          ))}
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
          itemLabel="changes"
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
          element="select"
          value={draft.scopeType ?? ""}
          name="scopeType"
          handler={(e) => {
            handleChange(e);
            // An ID from the previous scope would no longer match
            setField("scopeId", undefined);
          }}
          selectOptions={SCOPE_OPTIONS}
          tag="Level"
          placeholder="All levels"
        />
        {listFor(draft.scopeType).length > 0 && (
          <Input
            element="select"
            value={draft.scopeId ?? ""}
            name="scopeId"
            handler={handleChange}
            selectOptions={listFor(draft.scopeType).map((level) => ({
              label: level.name,
              value: level.id,
            }))}
            tag="Name"
            placeholder="All"
          />
        )}
      </FilterDrawer>
    </>
  );
};

export default MarkupHistory;