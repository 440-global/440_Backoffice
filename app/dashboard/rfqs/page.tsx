"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionDropdown, Button, Input } from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TablePagination,
  TableRow,
} from "@/components/ui/table/TableWrapper";
import FilterDrawer from "@/components/ui/filter_drawer";
import { useGetAdminRfqs, useGetAdminRfqSummary } from "@/api/rfqs";
import type { RfqWorkflowState } from "@/types/types";
import {
  RFQ_WORKFLOW_CLASS,
  fmtRfqMoney,
  fmtRfqSubmissionDate,
  rfqContact,
  rfqCurrency,
  rfqDisplayId,
  rfqProductLineCount,
  rfqStatusLabel,
  rfqWorkflow,
} from "@/lib/rfq-display";
import { RiEdit2Line, RiEye2Line, RiFilterLine } from "react-icons/ri";
import MyModal from "@/components/dashboard/Modal";
import EditRfq from "@/components/rfqs/EditRfq";
import { useCanUpdate, useCanView } from "@/hooks/use-can";
import { useDraftFilters } from "@/hooks/use-draft-filters";

const WORKFLOW_OPTIONS: RfqWorkflowState[] = [
  "PENDING",
  "REVIEWING",
  "QUOTED",
  "APPROVED",
  "AWAITING_PAYMENT",
  "PAID",
  "CONVERTED",
  "CANCELLED",
];

// Label is for people, value is what the API receives.
const WORKFLOW_SELECT_OPTIONS = WORKFLOW_OPTIONS.map((s) => ({
  label: s.replace(/_/g, " "),
  value: s,
}));

type RfqDrawerFilters = {
  workflow: RfqWorkflowState | "";
  search: string;
  fromDate: string;
  toDate: string;
};

// Keep this at module level: the hook's reset() depends on its identity.
const defaultFilters: RfqDrawerFilters = {
  workflow: "",
  search: "",
  fromDate: "",
  toDate: "",
};

const countActive = (f: RfqDrawerFilters) =>
  Object.values(f).filter((v) => v.trim() !== "").length;

/** KPI + table shell from `Quotations/Lists.tsx`, wired to admin RFQ APIs */
export default function RfqsPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [editRfqId, setEditRfqId] = useState<number | null>(null);

  // Filters
  const {
    applied,
    draft,
    open,
    openDrawer,
    closeDrawer,
    apply,
    reset,
    handleChange,
  } = useDraftFilters(defaultFilters);

  const queryParams = useMemo(
    () => ({
      ...(applied.workflow ? { workflow: applied.workflow } : {}),
      ...(applied.search.trim() ? { search: applied.search.trim() } : {}),
      ...(applied.fromDate
        ? { fromDate: `${applied.fromDate}T00:00:00.000Z` }
        : {}),
      ...(applied.toDate ? { toDate: `${applied.toDate}T23:59:59.999Z` } : {}),
      page,
      limit,
    }),
    [applied, page, limit],
  );

  const { data: summary, isPending: summaryPending } = useGetAdminRfqSummary();
  const { data, isPending, isError, error } = useGetAdminRfqs(queryParams);

  const rows = data?.rows ?? [];
  const totalPages = data?.totalPages ?? 1;
  const totalItems = data?.total ?? 0;
  const startIndex = totalItems === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, totalItems);
  const activeFilters = countActive(applied);

  const handlePageSizeChange = (size: number) => {
    setLimit(size);
    setPage(1);
  };

  // Permissions
  const canView = useCanView("rfq");
  const canUpdate = useCanUpdate("rfq");

  const pageSizeOptions = [
    { label: "10", value: 10 },
    { label: "20", value: 20 },
    { label: "50", value: 50 },
    { label: "100", value: 100 }
  ]

  return (
    <div className="flex min-h-min flex-col">
      <main className="grow">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-(--text)">
              Request for Quotation (RFQ) Dashboard
            </h2>
            <p className="mt-1 text-sm text-(--muted)">
              Manage and track all RFQs efficiently.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <div
              className={`rounded-xl border border-(--table-border) p-6 shadow-sm ${
                summaryPending
                  ? "bg-(--elevated) animate-pulse"
                  : "bg-(--primary) text-white"
              }`}
            >
              <p
                className={`text-sm font-medium ${
                  summaryPending ? "text-(--muted)" : "text-white/90"
                }`}
              >
                Total Requests
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums">
                {summaryPending ? "—" : (summary?.total ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-(--table-border) bg-(--card) p-6 shadow-sm">
              <p className="text-sm font-medium text-(--muted)">
                Pending Requests
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-(--text)">
                {summaryPending
                  ? "—"
                  : (summary?.pending ?? 0).toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-(--table-border) bg-(--card) p-6 shadow-sm">
              <p className="text-sm font-medium text-(--muted)">
                Completed Requests
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-(--text)">
                {summaryPending
                  ? "—"
                  : (summary?.completed ?? 0).toLocaleString()}
              </p>
            </div>
          </div>

          {!summaryPending && summary != null && (
            <p className="text-xs text-(--muted) mb-4">
              Cancelled (excluded from pending):{" "}
              <span className="font-semibold text-(--text)">
                {(summary.cancelled ?? 0).toLocaleString()}
              </span>
            </p>
          )}

          {isError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 p-4 text-sm">
              {(
                (error as { message?: string } | undefined)?.message ??
                "Could not fetch RFQs."
              ).toString()}
            </div>
          )}

          <div className="flex justify-self-end mb-4">
            <Button
              onClick={openDrawer}
              className="py-2! px-4! rounded-lg! gap-1!"
            >
              <RiFilterLine />
              Filters{activeFilters > 0 && ` (${activeFilters})`}
            </Button>
          </div>

          <Table aria-label="RFQ orders">
            <TableHeader>
              <TableRow>
                <TableColumn>RFQ ID</TableColumn>
                <TableColumn>Client Name</TableColumn>
                <TableColumn>Submission Date</TableColumn>
                <TableColumn>Status</TableColumn>
                <TableColumn>Lines</TableColumn>
                <TableColumn>Quoted</TableColumn>
                <TableColumn className="text-right">Actions</TableColumn>
              </TableRow>
            </TableHeader>
            <TableBody
              isLoading={isPending && !data}
              emptyContent={
                <p className="py-10 text-(--muted)">
                  {activeFilters > 0
                    ? "No RFQ orders match these filters."
                    : "No RFQ orders yet."}
                </p>
              }
            >
              {rows.map((row) => {
                const contact = rfqContact(row);
                const wf = rfqWorkflow(row);
                const lineCount = rfqProductLineCount(row);
                return (
                  <TableRow key={row.id} className="bg-(--card)">
                    <TableCell className="whitespace-nowrap text-sm font-mono font-medium text-(--text)">
                      {rfqDisplayId(row)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-(--medium-grey)">
                      {contact.name}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-(--muted)">
                      {new Date(
                        fmtRfqSubmissionDate(row.createdAt),
                      ).toDateString()}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium lowercase ${
                          RFQ_WORKFLOW_CLASS[wf] ??
                          "bg-(--elevated) text-(--text) border border-(--table-border)"
                        }`}
                      >
                        {rfqStatusLabel(row)}
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-(--medium-grey) tabular-nums">
                      {lineCount}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-(--medium-grey)">
                      {row.quotedAmount != null
                        ? fmtRfqMoney(row.quotedAmount, rfqCurrency(row))
                        : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-sm font-medium">
                      <ActionDropdown
                        actions={[
                          ...(canView
                            ? [
                                {
                                  label: "View",
                                  icon: <RiEye2Line />,
                                  onClick: () =>
                                    router.push(
                                      `/dashboard/rfqs/detail?id=${row.id}`,
                                    ),
                                  primary: true,
                                },
                              ]
                            : []),
                          ...(canUpdate
                            ? [
                                {
                                  label: "Edit",
                                  icon: <RiEdit2Line />,
                                  onClick: () => setEditRfqId(row.id),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <TablePagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            startIndex={startIndex}
            endIndex={endIndex}
            totalItems={totalItems}
            itemLabel="rfq orders"
            pageSize={limit}
            pageSizeOptions={pageSizeOptions}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </main>

      <FilterDrawer
        isOpen={open}
        onClose={closeDrawer}
        onApply={() => {
          apply();
          setPage(1);
        }}
        onReset={() => {
          reset();
          setPage(1);
        }}
        activeCount={countActive(draft)}
      >
        <Input
          element="input"
          name="search"
          value={draft.search}
          handler={handleChange}
          tag="Search"
          placeholder="Search by ID, client or date"
        />
        <Input
          element="select"
          name="workflow"
          value={draft.workflow}
          handler={handleChange}
          tag="Status"
          selectOptions={WORKFLOW_SELECT_OPTIONS}
          placeholder="All workflow states"
        />
        <Input
          element="input"
          input_type="date"
          name="fromDate"
          value={draft.fromDate}
          handler={handleChange}
          tag="From date"
        />
        <Input
          element="input"
          input_type="date"
          name="toDate"
          value={draft.toDate}
          handler={handleChange}
          tag="To date"
        />
      </FilterDrawer>

      {editRfqId && (
        <MyModal
          isOpen={true}
          onClose={() => setEditRfqId(null)}
          title="Edit RFQ"
        >
          <EditRfq rfqOrderId={editRfqId} onClose={() => setEditRfqId(null)} />
        </MyModal>
      )}
    </div>
  );
}
