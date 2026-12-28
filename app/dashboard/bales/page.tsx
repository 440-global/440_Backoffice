"use client";

import { useGetBales, useRelistBale } from "@/api/bales";
import ViewBale from "@/components/bales/ViewBale";
import ViewSubscribers from "@/components/bales/ViewSubscribers";
import MyModal from "@/components/dashboard/Modal";
import { SupplierName } from "@/components/suppliers/SupplierName";
import {
  ActionDropdown,
  Badge,
  Button,
  Card,
  Dropdown,
  Input,
} from "@/components/ui";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TablePagination,
  TableRow,
} from "@/components/ui/table/TableWrapper";
import { useConfirm } from "@/components/ui/confirm";
import EditBale from "@/components/bales/EditBale";
import {
  BALE_STATUSES,
  RELISTABLE_BALE_STATUSES,
  labelize,
  type BaleStatus,
} from "@/lib/enums";
import { fmtNgn } from "@/lib/format";
import { BaleFilters, SingleBale, CategoryDetails } from "@/types/types";
import React, { useMemo, useState } from "react";
import {
  RiAddFill,
  RiArchive2Fill,
  RiArchiveLine,
  RiFilterLine,
} from "react-icons/ri";
import {
  useCanCreate,
  useCanDelete,
  useCanManage,
  useCanUpdate,
  useCanView,
} from "@/hooks/use-can";
import { useDraftFilters } from "@/hooks/use-draft-filters";
import FilterDrawer from "@/components/ui/filter_drawer";
import * as Slider from "@radix-ui/react-slider";
import { useGetCategories } from "@/api/product";

type BaleDrawerFilters = Omit<BaleFilters, "page" | "limit">;
const MAX_PRICE = 20_000_000;

const defaultFilters: BaleDrawerFilters = {
  categories: [],
  priceRange: { min: 0, max: MAX_PRICE },
  search: "",
};

const Bales = () => {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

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

  const queryParams = useMemo<BaleFilters>(
    () => ({ ...applied, page, limit }),
    [applied, page, limit],
  );
  const { data: cats } = useGetCategories();

  // Fetching the bale data. Search and status are filtered by the server, over every bale.
  const { data: getBales, isPending: isGetBalesLoading } =
    useGetBales(queryParams);
  const { mutate: relistBale } = useRelistBale();
  const confirm = useConfirm();

  const fetchedData: SingleBale[] = getBales?.data ?? [];
  const totalPages = getBales?.meta?.totalPages;
  const total = getBales?.meta?.total;

  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total!);

  const [selectedBaleId, setSelectedBaleId] = useState<number | null>(null);
  const [modalType, setModalType] = useState<
    "view" | "edit" | "view_subscribers" | null
  >(null);

  /** A pool whose end date has passed is "expired" to a customer even before the backend marks it so. */
  const isPastEnd = (bale: SingleBale) => new Date(bale.endIn) < new Date();
  const canRelist = (bale: SingleBale) =>
    RELISTABLE_BALE_STATUSES.includes(bale.status) &&
    (bale.status === "EXPIRED" || isPastEnd(bale));
  const shownStatus = (bale: SingleBale): BaleStatus =>
    bale.status === "OPEN" && isPastEnd(bale) ? "EXPIRED" : bale.status;

  const statusVariant = (status: BaleStatus) =>
    status === "OPEN"
      ? "success"
      : status === "EXPIRED" || status === "CANCELLED"
        ? "danger"
        : "primary";

  const handlePageSizeChange = (size: number) => {
    setLimit(size);
    setPage(1);
  };

  function shortenText(str: string, num: number) {
    if (str?.length > num) {
      return str.slice(0, num) + "...";
    } else {
      return str;
    }
  }

  // Permissions
  const canView = useCanView("bales");
  const canUpdate = useCanUpdate("bales");
  const canManage = useCanManage("bales");

  const countActive = (f: BaleDrawerFilters) =>
    (f.search ? 1 : 0) +
    ((f.categories?.length ?? 0) > 0 ? 1 : 0) +
    (f.priceRange &&
    (f.priceRange.min !== defaultFilters.priceRange!.min ||
      f.priceRange.max !== defaultFilters.priceRange!.max)
      ? 1
      : 0);

  const priceRange = draft.priceRange ?? defaultFilters.priceRange!;
  const selectedCategories = draft.categories ?? [];

  const toggleCategory = (id: number) =>
    setField(
      "categories",
      selectedCategories.includes(id)
        ? selectedCategories.filter((c) => c !== id)
        : [...selectedCategories, id],
    );

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-2xl font-bold">Bales</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card
          className={`shadow-none ${isGetBalesLoading ? "bg-(--elevated) animate-pulse" : "bg-(--primary)"} text-white py-6!`}
        >
          <div
            className={`p-3 w-fit rounded-xl ${isGetBalesLoading ? "bg-(--primary)/50" : "bg-white/50"} mb-2`}
          >
            <RiArchive2Fill />
          </div>
          <h1
            className={`text-sm font-medium ${
              isGetBalesLoading ? "text-(--muted)" : "text-white/90"
            }`}
          >
            Total Bales
          </h1>
          <p className={`mt-2 text-3xl font-bold tabular-nums`}>
            {isGetBalesLoading ? "—" : (total ?? 0).toLocaleString()}
          </p>
        </Card>
        <Card className={`shadow-none bg-(--elevated) py-6!`}>
          <div className={`p-3 w-fit rounded-xl bg-(--primary)/20 mb-2`}>
            <RiArchiveLine className="text-(--primary)" />
          </div>
          <h1 className={`text-sm font-medium text-(--muted)`}>
            Open on this page
          </h1>
          <p className={`mt-2 text-3xl font-bold tabular-nums`}>
            {isGetBalesLoading
              ? "—"
              : fetchedData
                  .filter((bale) => shownStatus(bale) === "OPEN")
                  .length.toLocaleString()}
          </p>
        </Card>
        <Card className={`shadow-none bg-(--elevated) py-6!`}>
          <div className={`p-3 w-fit rounded-xl bg-red-200 mb-2`}>
            <RiArchiveLine className="text-red-500" />
          </div>
          <h1 className={`text-sm font-medium text-(--muted)`}>
            Not open on this page
          </h1>
          <p className={`mt-2 text-3xl font-bold tabular-nums`}>
            {isGetBalesLoading
              ? "—"
              : fetchedData
                  .filter((bale) => shownStatus(bale) !== "OPEN")
                  .length.toLocaleString()}
          </p>
        </Card>
      </div>

      <div className="flex justify-self-end mb-2">
        <Button onClick={openDrawer} className="py-2! px-4! rounded-lg! gap-1!">
          <RiFilterLine />
          Filters{countActive(applied) > 0 && ` (${countActive(applied)})`}
        </Button>
      </div>

      {/* Bales Table */}
      <Table
        aria-label="Bales Table"
        pageSize={limit}
        onPageSizeChange={handlePageSizeChange}
      >
        <TableHeader>
          <TableRow>
            <TableColumn>Bale ID</TableColumn>
            <TableColumn>Product Name</TableColumn>
            <TableColumn>Image</TableColumn>
            <TableColumn>Total Slots</TableColumn>
            <TableColumn>Filled Slots</TableColumn>
            <TableColumn>Price</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Actions</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody isLoading={isGetBalesLoading}>
          {fetchedData.map((bale) => (
            <TableRow className="bg-(--card)" key={bale.id}>
              <TableCell>{bale?.id}</TableCell>
              <TableCell className="">
                {shortenText(bale.product.name, 30)}
              </TableCell>
              <TableCell>
                <img
                  src={bale.product.images[0]}
                  alt={shortenText(bale.product.name, 10)}
                  width={50}
                  height={50}
                  className="object-cover!"
                />
              </TableCell>
              <TableCell>{bale?.slot}</TableCell>
              <TableCell>{bale?.filledSlot}</TableCell>
              <TableCell>
                <div className="flex flex-col items-start gap-1">
                  <span>{fmtNgn(bale.price)}</span>
                  {bale.priceOverridden && (
                    <Badge variant="primary">Fixed price</Badge>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(shownStatus(bale))}>
                  {labelize(shownStatus(bale))}
                </Badge>
              </TableCell>
              <TableCell>
                <ActionDropdown
                  actions={[
                    ...(canView
                      ? [
                          {
                            label: "View",
                            onClick: () => {
                              setSelectedBaleId(bale.id);
                              setModalType("view");
                            },
                          },
                          {
                            label: "View Subscribers",
                            onClick: () => {
                              setSelectedBaleId(bale.id);
                              setModalType("view_subscribers");
                            },
                          },
                        ]
                      : []),
                    ...(canUpdate
                      ? [
                          {
                            label: "Edit",
                            onClick: () => {
                              setSelectedBaleId(bale.id);
                              setModalType("edit");
                            },
                          },
                        ]
                      : []),
                    // The backend relists only an open or expired pool, and picks the new end date itself.
                    ...(canRelist(bale) && canManage
                      ? [
                          {
                            label: "Relist bale",
                            primary: true,
                            onClick: async () => {
                              const ok = await confirm({
                                title: "Relist this bale?",
                                message: `It starts again with no slots taken and ends in 1 to 3 days. ${
                                  bale.priceOverridden
                                    ? "It keeps its fixed price."
                                    : "It takes the product's current price."
                                } This only works if nobody still has an unfinished order in it.`,
                              });
                              if (ok) relistBale({ id: bale.id });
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
        totalPages={totalPages ?? 1}
        totalItems={total}
        onPageChange={setPage}
        startIndex={startIndex}
        endIndex={endIndex}
        itemLabel="bale(s)"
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
          element="input"
          name="search"
          value={draft.search ?? ""}
          handler={handleChange}
          tag="Search"
          placeholder="Search for product..."
        />

        <div className="mb-4">
          <p className="text-sm font-medium mb-2">Categories</p>
          <div className="flex flex-wrap gap-2">
            {cats?.map((cat: CategoryDetails) => {
              const active = selectedCategories.includes(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategory(cat.id)}
                  className={`rounded-full px-3 py-1 text-sm border ${
                    active
                      ? "bg-(--primary) text-white border-(--primary)"
                      : "bg-(--card) border-(--table-border)"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-sm font-medium mb-2">Price range</p>
          <Slider.Root
            className="relative flex items-center w-full h-5 my-2"
            value={[priceRange.min, priceRange.max]}
            min={0}
            max={MAX_PRICE}
            step={1000}
            minStepsBetweenThumbs={1}
            onValueChange={([min, max]) => setField("priceRange", { min, max })}
          >
            <Slider.Track className="relative h-1 w-full bg-gray-300 rounded">
              <Slider.Range className="absolute h-full bg-(--primary)" />
            </Slider.Track>
            <Slider.Thumb
              aria-label="Minimum price"
              className="block w-4 h-4 bg-(--primary) rounded-full"
            />
            <Slider.Thumb
              aria-label="Maximum price"
              className="block w-4 h-4 bg-(--primary) rounded-full"
            />
          </Slider.Root>
          <div className="flex justify-between text-xs text-gray-700 mt-1">
            <span>&#8358;{priceRange.min.toLocaleString()}</span>
            <span>&#8358;{priceRange.max.toLocaleString()}</span>
          </div>
        </div>
      </FilterDrawer>

      {selectedBaleId && modalType === "view" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedBaleId(null)}
          title="Bale details"
        >
          <ViewBale baleId={selectedBaleId} />
        </MyModal>
      )}

      {selectedBaleId && modalType === "edit" && (
        <MyModal
          isOpen={true}
          onClose={() => {}}
          onXClose={() => setSelectedBaleId(null)}
          title="Edit bale"
        >
          <EditBale
            baleId={selectedBaleId}
            onSuccess={() => setSelectedBaleId(null)}
          />
        </MyModal>
      )}

      {selectedBaleId && modalType === "view_subscribers" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedBaleId(null)}
          title="Subscribers"
        >
          <ViewSubscribers baleId={selectedBaleId} />
        </MyModal>
      )}
    </>
  );
};

export default Bales;
