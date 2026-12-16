"use client";
import { PayMerchantParams, PayMerchantStatus } from "@/types/types";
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
import { transactionStatusPillClass } from "@/lib/order-badges";
import { cn } from "@/components/ui/utils";
import { useGetTransactions } from "@/api/pay-merchant";
import ViewTransaction from "@/components/pay-merchant/ViewTransaction";
import EditTransaction from "@/components/pay-merchant/EditTransaction";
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

const PAY_MERCHANT_OPTIONS = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "PROCESSING",
  "CANCELLED",
  "FAILED",
  "COMPLETED",
  "REJECTED",
  "REFUNDED",
];

const CURRENCY_OPTIONS = ["USD", "CNY"];

type PayMerchantFilters = {
  status?: PayMerchantStatus;
  currency?: "USD" | "CNY";
  merchantId?: number | "";
};

const defaultFilters: PayMerchantFilters = {
  status: "SUBMITTED",
  currency: "USD",
  merchantId: undefined,
};

const PayMerchant = (props: Props) => {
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
  const [selectedTransactionId, setSelectedTransactionId] = useState<
    number | null
  >(null);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const queryParams = useMemo(
    () =>
      ({
        ...(applied.status ? { status: applied.status } : {}),
        ...(applied.currency ? { city: applied.currency } : {}),
        ...(applied.merchantId ? { merchantId: applied.merchantId } : {}),
        page,
        limit,
      }) as PayMerchantParams,
    [applied, page, limit],
  );

  const {
    data: transactionData,
    isPending: isTransactionsPending,
    error: isTransactionsError,
  } = useGetTransactions(queryParams);

  const fetchedData = transactionData?.data?.rows ?? [];
  const totalPages = transactionData?.data?.totalPages;
  // const page = transactionData?.meta?.page;
  const totalItems = transactionData?.data?.count;
  // const limit = transactionData?.meta?.limit;

  const [query, setQuery] = useState("");

  const filteredData = useMemo(() => {
    if (!fetchedData.length) return [];

    let data = [...fetchedData];

    if (query) {
      const q = query.toLowerCase();

      data = data.filter(
        (item) =>
          item.reference.toLowerCase().includes(q) ||
          // item.supplier.name.toLowerCase().includes(q) ||
          // item.productDetails.description.toLowerCase().includes(q) ||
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

  const countActive = (f: PayMerchantFilters) =>
    Object.values(f).filter(Boolean).length;

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Pay Merchant</h1>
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
        title="All Transactions"
      >
        <TableHeader>
          <TableRow>
            <TableColumn>ID</TableColumn>
            <TableColumn>Reference</TableColumn>
            <TableColumn>Merchant ID</TableColumn>
            <TableColumn>Currency</TableColumn>
            <TableColumn>Amount Foreign</TableColumn>
            <TableColumn>Amount (&#8358;)</TableColumn>
            <TableColumn>Total Amount (&#8358;)</TableColumn>
            <TableColumn>Supplier Name</TableColumn>
            <TableColumn>Attachments</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Actions</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody
          isLoading={isTransactionsPending}
          emptyContent={
            <div className="min-h-50 flex justify-center items-center flex-col gap-4 text-center">
              <LuSearchX size={48} className="text-(--primary)" />
              <div className="w-3/4">
                <h2 className="text-xl font-bold">No Transactions</h2>
                <p>
                  There are currently no transactions under these settings.
                  Please adjust the filters to get results
                </p>
              </div>
            </div>
          }
        >
          {paginatedData.map((transaction) => (
            <TableRow key={transaction.id} className="bg-(--surface)">
              <TableCell>{transaction.id}</TableCell>
              <TableCell>{transaction.reference}</TableCell>
              <TableCell>{transaction.merchantId}</TableCell>
              <TableCell>{transaction.currency}</TableCell>
              <TableCell>
                {transaction.amountForeign.toLocaleString()}
              </TableCell>
              <TableCell>
                &#8358;{transaction.amountNaira.toLocaleString()}
              </TableCell>
              <TableCell>
                &#8358;{transaction.totalPayableNaira.toLocaleString()}
              </TableCell>
              <TableCell>{transaction?.supplier.name || "N/A"}</TableCell>
              <TableCell>
                <img
                  src={transaction.attachments?.[0]?.url ?? "-"}
                  alt={`Attachment for ${transaction.reference}`}
                  className="w-16 h-16 object-cover rounded"
                />
              </TableCell>
              <TableCell>
                <span
                  className={cn(
                    "inline-flex rounded-full px-2.5 py-1 text-xs",
                    transactionStatusPillClass(transaction.status),
                  )}
                >
                  {(transaction.status ?? "—").replace(/_/g, " ")}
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
                              setSelectedTransactionId(transaction.id);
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
                              setSelectedTransactionId(transaction.id);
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
        onPageChange={setPage}
        startIndex={startIndex}
        endIndex={endIndex}
        totalItems={totalItems}
        itemLabel="transactions"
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
          value={draft.currency!}
          name="currency"
          handler={handleChange}
          tag="Currency"
          placeholder="Currency"
          genStyle="my-0! mt-3!"
          selectOptions={CURRENCY_OPTIONS.map((currency) => ({
            label: currency,
            value: currency,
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
          genStyle="my-0! mt-3!"
        />
        <Input
          element="select"
          value={draft.status!}
          name="status"
          handler={handleChange}
          selectOptions={PAY_MERCHANT_OPTIONS.map((val) => ({
            label: val.replace(/_/g, " "),
            value: val,
          }))}
          tag="Verification Status"
          placeholder="All Statuses"
          genStyle="my-0! mt-3!"
        />
      </FilterDrawer>

      {selectedTransactionId && modalType === "view" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedTransactionId(null)}
          title="Transaction Details"
        >
          <ViewTransaction transactionId={selectedTransactionId} />
        </MyModal>
      )}

      {selectedTransactionId && modalType === "edit" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedTransactionId(null)}
          title="Edit transaction"
        >
          <EditTransaction transactionId={selectedTransactionId} />
        </MyModal>
      )}
    </>
  );
};

export default PayMerchant;
