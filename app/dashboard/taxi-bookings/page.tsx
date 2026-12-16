"use client";
import { useGetTaxiBookings } from "@/api/taxi-booking";
import { TaxiBookingParams, TaxiBookingStatus } from "@/types/types";
import { ActionDropdown, Button, Card, Input } from "@/components/ui";
import React, { useEffect, useMemo, useState } from "react";
import { RiFilterLine, RiFilterOffLine } from "react-icons/ri";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TablePagination,
  TableRow,
} from "@/components/ui/table/TableWrapper";
import { LuSearchX } from "react-icons/lu";
import MyModal from "@/components/dashboard/Modal";
import ViewBooking from "@/components/taxi-booking/ViewBooking";
import EditBooking from "@/components/taxi-booking/EditBooking";
import { taxiBookingStatusPillClass } from "@/lib/order-badges";
import { cn } from "@/components/ui/utils";
import { useCanUpdate, useCanView } from "@/hooks/use-can";
import { useDraftFilters } from "@/hooks/use-draft-filters";
import FilterDrawer from "@/components/ui/filter_drawer";

const TAXI_BOOKING_PLAN_OPTIONS = [
  "SUBMITTED",
  "AVAILABILITY_CHECK",
  "CONFIRMED",
  "DRIVER_ASSIGNED",
  "IN_TRANSIT",
  "COMPLETED",
  "CANCELLED",
  "DECLINED",
  "REFUND_PENDING",
];

const CITIES = ["GUANGZHOU", "FOSHAN", "DONGGUAN"];

type TaxiBookingFilters = {
  status?: TaxiBookingStatus;
  city?: (typeof CITIES)[number];
  plan?: "A" | "B";
  merchantId?: number;
  assignedAdminId?: number;
};

const defaultFilters: TaxiBookingFilters = {
  status: "SUBMITTED",
  city: "GUANGZHOU",
  plan: "A",
  merchantId: undefined,
  assignedAdminId: undefined,
};

const TaxiBookingsPage = () => {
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
  const [modalType, setModalType] = useState<"view" | "edit" | "update" | null>(
    null,
  );
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(
    null,
  );

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const queryParams = useMemo(
    () =>
      ({
        ...(applied.status ? { status: applied.status } : {}),
        ...(applied.city ? { city: applied.city } : {}),
        ...(applied.plan ? { plan: applied.plan } : {}),
        ...(applied.merchantId ? { merchantId: applied.merchantId } : {}),
        page,
        limit,
      }) as TaxiBookingParams,
    [applied, page, limit],
  );

  const {
    data: taxiBookingsData,
    isPending: isTaxiBookingsPending,
    error: isTaxiBookingsError,
  } = useGetTaxiBookings(queryParams);

  const fetchedData = taxiBookingsData?.data?.rows ?? [];
  const totalPages = taxiBookingsData?.data?.totalPages ?? 1;
  const totalItems = taxiBookingsData?.data?.count ?? 0;

  const startIndex = totalItems === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, totalItems);

  // Permissions
  const canView = useCanView("services");
  const canUpdate = useCanUpdate("services");

  const countActive = (f: TaxiBookingFilters) =>
    Object.values(f).filter(Boolean).length;

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Taxi Bookings</h1>
        </div>
      </div>

      <div className="flex justify-self-end mb-2">
        <Button onClick={openDrawer} className="py-2! px-4! rounded-lg! gap-1!">
          <RiFilterLine />
          Filters{countActive(applied) > 0 && ` (${countActive(applied)})`}
        </Button>
      </div>

      <Table
        aria-label="Admin verifications"
        // pageSize={limit}
        pageSizeOptions={[10, 20, 50, 100]}
      >
        <TableHeader>
          <TableRow>
            <TableColumn>ID</TableColumn>
            <TableColumn>Reference</TableColumn>
            <TableColumn>Merchant ID</TableColumn>
            <TableColumn>City</TableColumn>
            <TableColumn>Plan</TableColumn>
            <TableColumn>Location</TableColumn>
            <TableColumn>Passenger Count</TableColumn>
            <TableColumn>Fare (Yuan)</TableColumn>
            <TableColumn>Fare (Naira)</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Actions</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody
          isLoading={isTaxiBookingsPending}
          emptyContent={
            <div className="min-h-50 flex justify-center items-center flex-col gap-4 text-center">
              <LuSearchX size={48} className="text-(--primary)" />
              <div className="w-3/4">
                <h2 className="text-xl font-bold">No Taxi Bookings</h2>
                <p>There are currently no taxi bookings available</p>
              </div>
            </div>
          }
        >
          {fetchedData.map((booking) => (
            <TableRow key={booking.id} className="bg-(--surface)">
              <TableCell>{booking.id}</TableCell>
              <TableCell>{booking.reference}</TableCell>
              <TableCell>{booking.merchantId}</TableCell>
              <TableCell>{booking.city}</TableCell>
              <TableCell>{booking.plan}</TableCell>
              <TableCell>{booking?.locations?.[0]?.address || "N/A"}</TableCell>
              <TableCell>{booking.passengerCount}</TableCell>
              <TableCell>&yen;{booking.fareYuan.toLocaleString()}</TableCell>
              <TableCell>&#8358;{booking.fareNaira.toLocaleString()}</TableCell>
              <TableCell>
                <span
                  className={cn(
                    "inline-flex rounded-full px-2.5 py-1 text-xs",
                    taxiBookingStatusPillClass(booking.status),
                  )}
                >
                  {(booking.status ?? "—").replace(/_/g, " ")}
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
                              setSelectedBookingId(booking.id);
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
                              setSelectedBookingId(booking.id);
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
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        startIndex={startIndex}
        endIndex={endIndex}
        totalItems={totalItems}
        itemLabel="bookings"
        pageSize={limit}
        // pageSizeOptions={[10, 20, 50, 100]}
        onPageSizeChange={(size) => {
          setLimit(size);
          setPage(1);
        }}
      />

      <FilterDrawer
        isOpen={open}
        onClose={closeDrawer}
        onApply={() => { apply(); setPage(1); }}
        onReset={() => { reset(); setPage(1); }}
        activeCount={countActive(draft)}
      >
        <Input
          element="select"
          value={draft.city!}
          name="city"
          handler={handleChange}
          tag="City"
          placeholder="City"
          selectOptions={CITIES.map((city) => ({
            label: city,
            value: city,
          }))}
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
          selectOptions={TAXI_BOOKING_PLAN_OPTIONS.map((val) => ({
            label: val.replace(/_/g, " "),
            value: val,
          }))}
          tag="Verification Status"
          placeholder="All Statuses"
        />
        <Input
          element="select"
          value={draft.plan!}
          name="plan"
          handler={handleChange}
          selectOptions={["A", "B"].map((val) => ({
            label: val,
            value: val,
          }))}
          tag="Plan"
          placeholder="All Plans"
        />
      </FilterDrawer>

      {selectedBookingId && modalType === "view" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedBookingId(null)}
          title="Booking Details"
        >
          <ViewBooking bookingId={selectedBookingId} />
        </MyModal>
      )}

      {selectedBookingId && modalType === "edit" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedBookingId(null)}
          title="Edit Booking"
        >
          <EditBooking bookingId={selectedBookingId} />
        </MyModal>
      )}
    </>
  );
};

export default TaxiBookingsPage;
