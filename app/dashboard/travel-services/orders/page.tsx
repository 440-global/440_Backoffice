"use client";

import { useServiceOrders } from "@/api/travel";
import MyModal from "@/components/dashboard/Modal";
import ServiceOrderDetailPanel from "@/components/travel/ServiceOrderDetailPanel";
import { Badge, Button, Input } from "@/components/ui";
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
import { useCanCreate, useCanUpdate, useCanView } from "@/hooks/use-can";
import { useDraftFilters } from "@/hooks/use-draft-filters";
import type { ServiceOrderStatus, TravelServiceType } from "@/types/travel";
import {
  SERVICE_ORDER_STATUSES,
  TRAVEL_SERVICE_TYPES,
} from "@/types/travel";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useMemo, useState } from "react";
import { RiFilterLine } from "react-icons/ri";

function rowId(row: Record<string, unknown>): string {
  const id = row.id;
  return typeof id === "string" ? id : String(id ?? "");
}

function rowStatus(row: Record<string, unknown>): string {
  const s = row.status;
  return typeof s === "string" ? s : "—";
}

function rowCreated(row: Record<string, unknown>): string {
  const c = row.createdAt;
  if (typeof c === "string") return c;
  return "—";
}

function rowUserName(row: Record<string, unknown>): string {
  const u = row.user;
  if (u && typeof u === "object" && u !== null) {
    const name = (u as Record<string, unknown>).name;
    if (typeof name === "string") return name;
  }
  return "—";
}

function rowServiceLabel(row: Record<string, unknown>): string {
  const s = row.service;
  if (s && typeof s === "object" && s !== null) {
    const o = s as Record<string, unknown>;
    const name = o.name;
    const type = o.type;
    if (typeof name === "string") {
      return typeof type === "string" ? `${name} (${type})` : name;
    }
  }
  return "—";
}

function rowReference(row: Record<string, unknown>): string {
  const r = row.referenceCode;
  return typeof r === "string" ? r : "—";
}

type ServiceOrderFilters = {
  type?: TravelServiceType;
  status?: ServiceOrderStatus;
  startDate?: string;
  endDate?: string;
};

const defaultFilters: ServiceOrderFilters = {
  type: undefined,
  status: undefined,
  startDate: undefined,
  endDate: undefined,
};

const countActive = (f: ServiceOrderFilters) =>
  Object.values(f).filter(Boolean).length;

function TravelServiceOrdersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const detailOrderId = searchParams.get("order");
  const [openModal, setOpenModal] = useState(false);

  const openDetail = useCallback(
    (id: string) => {
      router.replace(`${pathname}?order=${encodeURIComponent(id)}`, {
        scroll: false,
      });
    },
    [router, pathname]
  );

  const closeDetail = useCallback(() => {
    router.replace(pathname, { scroll: false });
  }, [router, pathname]);

  const [page, setPage] = useState(1);
const [limit, setLimit] = useState(20);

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

const params = useMemo(
  () => ({
    page,
    limit,
    ...(applied.type ? { type: applied.type } : {}),
    ...(applied.status ? { status: applied.status } : {}),
    ...(applied.startDate ? { startDate: applied.startDate } : {}),
    ...(applied.endDate ? { endDate: applied.endDate } : {}),
  }),
  [page, limit, applied],
);

  const { data, isPending } = useServiceOrders(params);
  const rows = data?.rows ?? [];
  const totalPages = data?.totalPages ?? 0;
  const total = data?.total ?? 0;

  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);

  // Permissions
  const canUpdate = useCanUpdate("travel");
  const canCreate = useCanCreate("travel");
  const canView = useCanView("travel");

  return (
    <>
      <div className="mb-6">
        <h2 className="text-2xl font-bold">Service orders</h2>
      </div>

      <div className="flex justify-self-end mb-2">
        <Button onClick={openDrawer} className="py-2! px-4! rounded-lg! gap-1!">
          <RiFilterLine />
          Filters{countActive(applied) > 0 && ` (${countActive(applied)})`}
        </Button>
      </div>

      <Table aria-label="Service orders">
        <TableHeader>
          <TableRow>
            <TableColumn>Reference</TableColumn>
            <TableColumn>Customer</TableColumn>
            <TableColumn>Service</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Created</TableColumn>
            <TableColumn></TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody isLoading={isPending}>
          {rows.map((row, index) => {
            const r = row as Record<string, unknown>;
            const id = rowId(r);
            return (
              <TableRow key={id || `row-${index}`} className="bg-(--card)">
                <TableCell className="font-mono text-sm">
                  {rowReference(r)}
                </TableCell>
                <TableCell>{rowUserName(r)}</TableCell>
                <TableCell className="max-w-50 truncate">
                  {rowServiceLabel(r)}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="lowercase">
                    {rowStatus(r)}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-(--muted)">
                  {rowCreated(r)}
                </TableCell>
                <TableCell>
                  {canView && id ? (
                    <button
                      type="button"
                      onClick={() => {
                        openDetail(id);
                        setOpenModal(true);
                      }}
                      className="text-sm text-sky-600 underline underline-offset-2"
                    >
                      View
                    </button>
                  ) : (
                    "—"
                  )}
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
        totalItems={total}
        itemLabel="order(s)"
        onPageSizeChange={(size) => {
          setLimit(size);
          setPage(1);
        }}
      />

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
          element="select"
          value={draft.type ?? ""}
          name="type"
          handler={handleChange}
          tag="Type"
          placeholder="All Types"
          selectOptions={TRAVEL_SERVICE_TYPES.map((t) => ({
            label: t,
            value: t,
          }))}
        />
        <Input
          element="select"
          value={draft.status ?? ""}
          name="status"
          handler={handleChange}
          tag="Status"
          placeholder="All Statuses"
          selectOptions={SERVICE_ORDER_STATUSES.map((s) => ({
            label: s.replace(/_/g, " "),
            value: s,
          }))}
        />
        <Input
          element="input"
          input_type="date"
          value={draft.startDate ?? ""}
          name="startDate"
          handler={handleChange}
          tag="From"
          placeholder="From"
        />
        <Input
          element="input"
          input_type="date"
          value={draft.endDate ?? ""}
          name="endDate"
          handler={handleChange}
          tag="To"
          placeholder="To"
        />
      </FilterDrawer>

      {
        openModal &&
        <MyModal
          isOpen={true}
          onClose={() => {
            closeDetail();
            setOpenModal(false);
          }}
          title="Order Details"
        >
          <ServiceOrderDetailPanel
            orderId={detailOrderId}
          />
        </MyModal>
      }
    </>
  );
}

export default function TravelServiceOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center text-(--muted)">
          Loading orders…
        </div>
      }
    >
      <TravelServiceOrdersContent />
    </Suspense>
  );
}
