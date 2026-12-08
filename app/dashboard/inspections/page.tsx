"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TablePagination,
  TableRow,
} from "@/components/ui/table/TableWrapper";
import { ActionDropdown, Button, Card, Input } from "@/components/ui";
import { inspections } from "./data";
import { useGetInspections } from "@/api/inspection";
import {
  InspectionDepth,
  InspectionParams,
  InspectionStatus,
  SingleInspection,
} from "@/types/types";
import { LuSearchX } from "react-icons/lu";
import { RiFilterLine, RiFilterOffLine } from "react-icons/ri";
import MyModal from "@/components/dashboard/Modal";
import ViewInspection from "@/components/inspections/ViewInspection";
import EditInspection from "@/components/inspections/EditInspection";
import { cn } from "@/components/ui/utils";
import { inspectionStatusPillClass } from "@/lib/order-badges";
import {
  useCanCreate,
  useCanDelete,
  useCanManage,
  useCanUpdate,
  useCanView,
} from "@/hooks/use-can";
import { useDraftFilters } from "@/hooks/use-draft-filters";
import FilterDrawer from "@/components/ui/filter_drawer";

type Props = {};

const INSPECTION_STATUS_OPTIONS = [
  "SUBMITTED",
  "SCHEDULED",
  "IN_PROGRESS",
  "REPORT_READY",
  "COMPLETED",
  "REJECTED",
  "REFUNDED",
  "CANCELLED",
];

const INSPECTION_DEPTH = ["BASIC", "STANDARD", "COMPREHENSIVE"];

type InspectionFilters = {
  depth?: InspectionDepth;
  merchantId?: number;
  status?: InspectionStatus;
};

const defaultFilters: InspectionFilters = {
  depth: "BASIC",
  merchantId: undefined,
  status: "SUBMITTED",
};

const Inspections = (props: Props) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [modalType, setModalType] = useState<"view" | "edit" | null>(null);
  const [selectedInspectionId, setSelectedInspectionId] = useState<
    number | null
  >(null);

  // Filters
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

  const {
    data: inspections,
    isLoading: isInspectionsLoading,
    error: isInspectionsError,
  } = useGetInspections(applied as InspectionParams);

  const fetchedData = inspections?.data?.rows ?? [];
  const totalPages = inspections?.data.totalPages;
  const page = inspections?.data.page;
  const totalItems = inspections?.data.count;
  const limit = inspections?.data.limit;

  const [query, setQuery] = useState("");

  const filteredData = useMemo(() => {
    if (!fetchedData.length) return [];

    let data = [...fetchedData];

    if (query) {
      const q = query.toLowerCase();

      data = data.filter(
        (item) =>
          item.reference.toLowerCase().includes(q) ||
          item.productDetails.description.toLowerCase().includes(q) ||
          item.status.toLowerCase().includes(q),
      );
    }

    return data;
  }, [query, fetchedData]);

  const startIndex = (page! - 1) * limit!;
  const endIndex = Math.min(startIndex + limit!, filteredData.length);

  const paginatedData = filteredData.slice(startIndex, endIndex);

  // Permissions
  const canView = useCanView("services");
  const canUpdate = useCanUpdate("services");

  const countActive = (f: InspectionFilters) =>
    Object.values(f).filter(Boolean).length;

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Inspections</h1>
        </div>
      </div>

      <div className="flex justify-self-end mb-2">
        <Button onClick={openDrawer} className="py-2! px-4! rounded-lg! gap-1!">
          <RiFilterLine />
          Filters{countActive(applied) > 0 && ` (${countActive(applied)})`}
        </Button>
      </div>

      <Table
        aria-label="Admin inspections"
        // pageSize={limit}
        pageSizeOptions={[10, 20, 50, 100]}
      >
        <TableHeader>
          <TableRow>
            <TableColumn>ID</TableColumn>
            <TableColumn>Reference</TableColumn>
            <TableColumn>Merchant ID</TableColumn>
            <TableColumn>Inspection Type</TableColumn>
            <TableColumn>Amount Paid</TableColumn>
            <TableColumn>Supplier Name</TableColumn>
            <TableColumn>Description</TableColumn>
            <TableColumn>Attachments</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Actions</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody
          isLoading={isInspectionsLoading}
          emptyContent={
            <div className="min-h-50 flex justify-center items-center flex-col gap-4 text-center">
              <LuSearchX size={48} className="text-(--primary)" />
              <div className="w-3/4">
                <h2 className="text-xl font-bold">No Inspections</h2>
                <p>There are currently no inspections pending</p>
              </div>
            </div>
          }
        >
          {paginatedData.map((inspection) => (
            <TableRow key={inspection.id} className="bg-(--surface)">
              <TableCell>{inspection.id}</TableCell>
              <TableCell>{inspection.reference}</TableCell>
              <TableCell>{inspection.merchantId}</TableCell>
              <TableCell>{inspection.depth}</TableCell>
              <TableCell>
                &#8358;{inspection.feePaidNaira.toLocaleString()}
              </TableCell>
              <TableCell>{inspection.supplier.name}</TableCell>
              <TableCell>{inspection.productDetails.description}</TableCell>
              <TableCell>
                <img
                  src={inspection.attachments?.[0]?.url ?? "-"}
                  alt={`Attachment for ${inspection.reference}`}
                  className="w-16 h-16 object-cover rounded"
                />
              </TableCell>
              <TableCell>
                <span
                  className={cn(
                    "inline-flex rounded-full px-2.5 py-1 text-xs",
                    inspectionStatusPillClass(inspection.status),
                  )}
                >
                  {(inspection.status ?? "—").replace(/_/g, " ")}
                </span>
              </TableCell>
              <TableCell>
                <ActionDropdown
                  actions={[
                    ...(canView
                      ? [
                          {
                            label: "View",
                            onClick: () => {
                              setSelectedInspectionId(inspection.id);
                              setModalType("view");
                            },
                          },
                        ]
                      : []),
                    ...(canUpdate
                      ? [
                          {
                            label: "Edit",
                            onClick: () => {
                              setSelectedInspectionId(inspection.id);
                              setModalType("edit");
                            },
                          },
                        ]
                      : []),
                  ]}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <TablePagination
        page={page!}
        totalPages={totalPages!}
        onPageChange={setCurrentPage}
        startIndex={startIndex}
        endIndex={endIndex}
        totalItems={totalItems}
        itemLabel="inspections"
      />

      <FilterDrawer
        isOpen={open}
        onClose={closeDrawer}
        onApply={() => {
          apply();
        }}
        onReset={() => {
          reset();
        }}
        activeCount={countActive(draft)}
      >
        <Input
          element="select"
          value={draft.depth!}
          name="depth"
          handler={handleChange}
          selectOptions={INSPECTION_DEPTH.map((val) => ({
            label: val,
            value: val,
          }))}
          tag="Inspection Type"
          placeholder="All Types"
        />
        <Input
          element="input"
          input_type="text"
          value={draft.merchantId!}
          name="merchantId"
          handler={handleChange}
          tag="Merchant ID"
          placeholder="Merchant ID"
        />
        <Input
          element="select"
          value={draft.status!}
          name="status"
          handler={handleChange}
          selectOptions={INSPECTION_STATUS_OPTIONS.map((val) => ({
            label: val.replace(/_/g, " "),
            value: val,
          }))}
          tag="Inspection Status"
          placeholder="All Statuses"
        />
      </FilterDrawer>

      {selectedInspectionId && modalType === "view" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedInspectionId(null)}
          title="Inspection Details"
        >
          <ViewInspection inspectionId={selectedInspectionId} />
        </MyModal>
      )}

      {selectedInspectionId && modalType === "edit" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedInspectionId(null)}
          title="Edit Inspection"
        >
          <EditInspection
            inspectionId={selectedInspectionId}
            onSuccess={() => setSelectedInspectionId(null)}
          />
        </MyModal>
      )}
    </>
  );
};

export default Inspections;
