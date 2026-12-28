"use client"

import { useDeleteProduct, useGetAllProducts, useGetCategories, useGetProductBySupplier, useGetSubCatProductTypes, useGetSubCategory } from '@/api/product'
import MyModal from '@/components/dashboard/Modal'
import AddProduct from '@/components/products/AddProduct'
import EditProduct from '@/components/products/EditProduct'
import BaleForm from '@/components/products/BaleForm'
import { ParentSubName } from '@/components/products/subcategory/ParentCategoryName'
import ViewProduct from '@/components/products/ViewProduct'
import { ActionDropdown, Badge, Button, Card, Dropdown, Input } from '@/components/ui'
import { useConfirm } from '@/components/ui/confirm'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TablePagination, TableRow } from '@/components/ui/table/TableWrapper'
import { useToast } from '@/components/ui/toast/ToastContext'
import { CategoryDetails, ProductFilters, SingleProduct, SubCategory, SupplierDetails, TypeDetails } from '@/types/types'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { RiAddFill, RiDeleteBinLine, RiEdit2Line, RiEraserLine, RiEye2Line, RiFilterLine, RiGlobalFill, RiMore2Fill, RiStackFill, RiTelegram2Fill } from 'react-icons/ri'
import { TbBoxOff } from "react-icons/tb";
import { useCanCreate, useCanDelete, useCanManage, useCanUpdate, useCanView } from '@/hooks/use-can'
import { useDraftFilters } from '@/hooks/use-draft-filters'
import { useGetSuppliers } from '@/api/supplier'
import FilterDrawer from '@/components/ui/filter_drawer'
import { useQueryClient } from '@tanstack/react-query'
import ConvertToMarkup from "@/components/products/ConvertToMarkup";
import { useSwitchToManual } from "@/api/markup";
import { getApiError } from "@/lib/api-error";

type ProductDrawerFilters = Omit<ProductFilters, "page" | "limit">

const defaultFilters: ProductDrawerFilters = {
  search: '',
  categoryId: 0,
  productTypeId: 0,
  supplierId: 0,
}

const Products = () => {
  const searchParams = useSearchParams();
  const supplierId = useMemo(() => {
    const raw = searchParams.get("supplierId");
    if (!raw) return null;

    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  }, [searchParams]);
  
  const categoryId = useMemo(() => {
    const raw = searchParams.get("categoryId");
    if (!raw) return null;

    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  }, [searchParams]);

  const subCategoryId = useMemo(() => {
    const raw = searchParams.get("subCategoryId");
    if (!raw) return null;

    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  }, [searchParams]);

  const productTypeId = useMemo(() => {
    const raw = searchParams.get("productTypeId");
    if (!raw) return null;

    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  }, [searchParams]);

  const router = useRouter();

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
    handleChange
  } = useDraftFilters(defaultFilters);

  const [isFetchSups, setIsFetchSups] = useState(false);
  const [isFetchCats, setIsFetchCats] = useState(false);
  const [selectedSubCatID, setSelectedSubCatID] = useState<number | null>(null);
  const { data: suppliers } = useGetSuppliers({ enabled: isFetchSups });
  const { data: cats } = useGetCategories({ enabled: isFetchCats });
  const { data: subCats } = useGetSubCategory(Number(draft.categoryId));
  const { data: productTypes } = useGetSubCatProductTypes(Number(selectedSubCatID));
  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    null,
  );
  const [modalType, setModalType] = useState<
    "view" | "edit" | "add" | "create-bale" | null
  >(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">(
    "all",
  );
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const queryParams = useMemo<ProductFilters>(
    () => ({
      ...applied,
      categoryId: applied.categoryId || categoryId || 0,
      subCategoryId: applied.subCategoryId || subCategoryId || 0,
      productTypeId: applied.productTypeId || productTypeId || 0,
      page,
      limit,
    }),
    [applied, categoryId, subCategoryId, productTypeId, page, limit],
  );

  const { mutate: deleteProduct } = useDeleteProduct();

  const filterBySupplier = supplierId !== null;
  const hasNoFilterParams = supplierId === null && categoryId === null && subCategoryId === null && productTypeId === null;

  // Only fire the "all products" request when we're not filtering by supplier
  const allProductsQuery = useGetAllProducts(queryParams, !filterBySupplier);
  const bySupplierQuery = useGetProductBySupplier(supplierId);

  const activeQuery = filterBySupplier ? bySupplierQuery : allProductsQuery;

  const products: SingleProduct[] = useMemo(
    () => activeQuery.data?.data ?? [],
    [activeQuery.data],
  );

  const total = activeQuery.data?.meta?.total ?? products.length;
  const totalPages = activeQuery.data?.meta?.totalPages;

  const isProductsPending = activeQuery.isPending;

  const filteredData = useMemo(() => {
    return products
      .filter((product: any) => {
        if (statusFilter === "all") return true;
        return product.isSpecial === (statusFilter === "true");
      })
      .filter((product: any) => {
        if (!query) return true;
        return product.name.toLowerCase().includes(query.toLowerCase());
      });
  }, [products, statusFilter, query]);

  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(page * limit, total);

  const handlePageSizeChange = (size: number) => {
    setLimit(size);
    setPage(1);
  }

  const truncateText = (str: string, words: number) =>
    str.slice(0, words) + "...";

  const confirm = useConfirm();
  const { toast } = useToast();

  const handleDelete = async (product: { id: number | string; name?: string }) => {
    const ok = await confirm({
      title: "Delete this product?",
      message: `${product.name ? `"${product.name}"` : "This product"} will be removed. Customers will no longer see it.`,
    });
    if (!ok) return;
    // The failure toast (with the backend's reason) comes from the mutation itself.
    deleteProduct(String(product.id));
  };

  // Permissions
  const canView = useCanView("products");
  const canUpdate = useCanUpdate("products");
  const canCreate = useCanCreate("products");
  const canDelete = useCanDelete("products");
  const canCreateBale = useCanCreate("bales");

  const [selected, setSelected] = useState<SingleProduct[]>([]);
  const [converting, setConverting] = useState<SingleProduct[] | null>(null);
  const toManual = useSwitchToManual();

  const manualSelected = selected.filter((p) => p.pricingMode !== "MARKUP");
  const markupSelected = selected.filter((p) => p.pricingMode === "MARKUP");

  const onSelectionChange = (keys: (string | number)[]) => {
    const known = new Map([...selected, ...filteredData].map((p) => [p.id, p]));
    setSelected(keys.map((k) => known.get(k as number)!).filter(Boolean));
  };

  const handleToManual = async () => {
    const ok = await confirm({
      title: "Switch to manual pricing?",
      message: `${markupSelected.length} product(s) will keep today's price and stop following the markup.`,
    });
    if (!ok) return;
    toManual.mutate(markupSelected.map((p) => Number(p.id)), { onSuccess: () => setSelected([]) });
  };

  const countActive = (f: ProductDrawerFilters) =>
    Object.values(f).filter(Boolean).length;

  const supplierOptions = suppliers?.map((supplier: SupplierDetails) => ({
    label: supplier.clubCode ? `${supplier.name} (${supplier.clubCode})` : supplier.name,
    value: String(supplier.id),
  }));
  const categoryOptions = cats?.map((cat: CategoryDetails) => ({ label: cat.name, value: String(cat.id) }));
  const subCategoryOptions = subCats?.map((sub: SubCategory) => ({ label: sub.name, value: String(sub.id) }));
  const typeOptions = productTypes?.map((type: TypeDetails) => ({ label: type.name, value: String(type.id) }));

  const queryClient = useQueryClient();

  const clearParams = () => {
    router.replace("/dashboard/products");
    setPage(1);
    queryClient.invalidateQueries({ queryKey: ["products", "all"] });
    reset();
  };

  const activeFilters = (
    filterBySupplier
      ? ["supplier", statusFilter !== "all" && "special status"]
      : [
          queryParams.search && "search",
          queryParams.supplierId && "supplier",
          queryParams.categoryId && "category",
          queryParams.subCategoryId && "sub-category",
          queryParams.productTypeId && "product type",
          statusFilter !== "all" && "special status",
        ]
  ).filter(Boolean) as string[];
  
  const hasActiveFilters = activeFilters.length > 0;
  
  const emptyMessage = !hasActiveFilters
    ? "No products returned from the server."
    : filterBySupplier && activeFilters.length === 1
      ? "This supplier does not currently have any products registered."
      : `No products match the selected ${activeFilters.join(", ")}.`;

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-2xl font-bold">Products</h3>
        {
          canCreate && (
            <Button
              primary
              className="flex items-center gap-1"
              onClick={() => setModalType("add")}
              // disabled={!supplierId}
            >
              <RiAddFill className="font-bold" />
              Add Product
            </Button>
          )
        }
      </div>

      {!filterBySupplier && (
        <p className="mb-4 text-sm text-(--muted)">
          Showing all products.{" "}
          <Link
            href="/dashboard/suppliers"
            className="text-(--primary) underline"
          >
            Pick a supplier
          </Link>{" "}
          to filter the list or add a product for that supplier.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card
          className={`shadow-none ${isProductsPending ? "bg-(--elevated) animate-pulse" : "bg-(--primary)"} text-white py-6!`}
        >
          <div
            className={`p-3 w-fit rounded-xl ${isProductsPending ? "bg-(--primary)/50" : "bg-white/50"} mb-2`}
          >
            <RiStackFill />
          </div>
          <h1
            className={`text-sm font-medium ${
              isProductsPending ? "text-(--muted)" : "text-white/90"
            }`}
          >
            Total Products
          </h1>
          <p className={`mt-2 text-3xl font-bold tabular-nums`}>
            {isProductsPending ? "—" : total}
          </p>
        </Card>
        <Card className={`shadow-none bg-(--elevated) py-6!`}>
          <div className={`p-3 w-fit rounded-xl bg-(--primary)/20 mb-2`}>
            <RiTelegram2Fill className="text-(--primary)" />
          </div>
          <h1 className={`text-sm font-medium text-(--muted)`}>
            Telegram Products
          </h1>
          <p className={`mt-2 text-3xl font-bold tabular-nums`}>
            {isProductsPending
              ? "—"
              : (
                  products.filter(
                    (product: any) => product.platform == "telegram",
                  ).length ?? 0
                ).toLocaleString()}
          </p>
        </Card>
        <Card className={`shadow-none bg-(--elevated) py-6!`}>
          <div className={`p-3 w-fit rounded-xl bg-(--primary)/20 mb-2`}>
            <RiGlobalFill className="text-(--primary)" />
          </div>
          <h1 className={`text-sm font-medium text-(--muted)`}>
            1688 Products
          </h1>
          <p className={`mt-2 text-3xl font-bold tabular-nums`}>
            {isProductsPending
              ? "—"
              : (
                  products.filter((product: any) => product.platform == "1688")
                    .length ?? 0
                ).toLocaleString()}
          </p>
        </Card>
      </div>

      <div className="flex justify-self-end gap-2 mb-2">
        {
          !hasNoFilterParams && (
            <Button
              className="py-2! px-4! rounded-lg! gap-1! bg-red-500"
              onClick={clearParams}
            >
              <RiEraserLine />
              Clear Params
            </Button>
          )
        }
        <Button onClick={openDrawer} className="py-2! px-4! rounded-lg! gap-1!">
          <RiFilterLine />
          Filters{countActive(applied) > 0 && ` (${countActive(applied)})`}
        </Button>
      </div>

      {selected.length > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-2 rounded-lg bg-(--elevated) p-3 text-sm">
          <span className="mr-auto">{selected.length} selected{selected.length > 500 && " (500 at most per action)"}</span>
          {manualSelected.length > 0 && (
            <Button primary disabled={manualSelected.length > 500} onClick={() => setConverting(manualSelected)}>
              Move to markup ({manualSelected.length})
            </Button>
          )}
          {markupSelected.length > 0 && (
            <Button disabled={markupSelected.length > 500} isLoading={toManual.isPending} onClick={handleToManual}>
              Switch to manual ({markupSelected.length})
            </Button>
          )}
          <Button onClick={() => setSelected([])}>Clear</Button>
        </div>
      )}
      {toManual.error && <p role="alert" className="mb-2 text-sm text-red-500">{getApiError(toManual.error).message}</p>}

      {/* Products Table */}
      <Table
        aria-label="product Table"
        pageSize={rowsPerPage}
        onPageSizeChange={handlePageSizeChange}
        selectable={canUpdate}
        selectedRowKeys={selected.map((p) => p.id)}
        onSelectionChange={onSelectionChange}
      >
        <TableHeader>
          <TableRow>
            <TableColumn checkbox rowIds={filteredData.map((p) => p.id)} />
            <TableColumn>ID</TableColumn>
            <TableColumn>Image</TableColumn>
            <TableColumn>Name</TableColumn>
            <TableColumn>Price</TableColumn>
            <TableColumn>Pricing</TableColumn>
            <TableColumn>Sub-Category</TableColumn>
            <TableColumn>Status</TableColumn>
            <TableColumn>Actions</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody
          isLoading={isProductsPending}
          emptyContent={
            <div className="min-h-75 flex justify-center items-center flex-col gap-4 text-center">
              <TbBoxOff size={48} className="text-(--primary)" />
              <div className="w-3/4">
                <h2 className="text-xl font-bold">
                  {hasActiveFilters ? "No matching products" : "No products"}
                </h2>
                <p>{emptyMessage}</p>
          
                <div className="mt-3 flex justify-center gap-2">
                  {hasActiveFilters && (
                    <Button onClick={clearParams}>Clear filters</Button>
                  )}
                  {(filterBySupplier || !hasActiveFilters) && (
                    <Link href="/dashboard/suppliers">
                      <Button primary>Browse suppliers</Button>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          }
        >
          {filteredData.map((product: any) => (
            <TableRow className="bg-(--card)" key={product.id} rowId={product.id}>
              <TableCell>{product.id}</TableCell>
              <TableCell>
                <img
                  src={product.images?.[0]}
                  alt={String(product.price)}
                  width={50}
                  height={50}
                  className="object-cover"
                />
              </TableCell>
              <TableCell>{truncateText(product.name, 30)}</TableCell>
              <TableCell>
                {product.currency ?? "₦"}{product.price.toLocaleString()}
                {product.originalPrice != null && (
                  <p className="text-xs text-(--muted)">Cost {product.costCurrency}{product.originalPrice.toLocaleString()}</p>
                )}
              </TableCell>
              <TableCell>
                {product.pricingMode === "MARKUP" ? (
                  <Badge variant="success">
                    Markup {product.appliedMarkupPercent}% ({product.markupSource?.toLowerCase().replace(/_/g, " ")})
                  </Badge>
                ) : product.pricingMode === "MANUAL" ? (
                  <span className="rounded-full bg-(--elevated) px-2 py-1 text-xs">Manual</span>
                ) : "—"}
              </TableCell>
              <TableCell>
                <ParentSubName id={product.subCategoryId} />
              </TableCell>
              <TableCell>
                {product.status && (
                  <Badge variant="success" className="lowercase">
                    Active
                  </Badge>
                )}
              </TableCell>
              <TableCell>
                <div onClick={(e) => e.stopPropagation()}>
                  <ActionDropdown
                    actions={[
                      ...(canView ? [
                        {
                          label: "View",
                          onClick: () => {
                            setModalType("view");
                            setSelectedProductId(product.id);
                          },
                        },
                      ] : []),
                      ...(canUpdate ? [
                        {
                          label: "Edit",
                          onClick: () => {
                            setSelectedProductId(product.id);
                            setModalType("edit");
                          },
                        },
                      ] : []),
                      ...(canCreateBale ? [
                        {
                          label: "Create Bale",
                          onClick: () => {
                            setSelectedProductId(product.id);
                            setModalType("create-bale");
                          },
                        },
                      ] : []),
                      ...(canDelete ? [
                        {
                          label: "Delete",
                          danger: true,
                          onClick: () => handleDelete(product),
                        },
                      ] : [])
                    ]}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TablePagination
        page={page}
        totalPages={totalPages!}
        onPageChange={setPage}
        startIndex={startIndex}
        endIndex={endIndex}
        totalItems={total}
        itemLabel="product(s)"
        className="mb-10"
      />

      <FilterDrawer
        isOpen={open}
        onClose={closeDrawer}
        onApply={apply}
        onReset={reset}
        activeCount={countActive(draft)}
      >
        <Input
          element="input"
          name="search"
          value={draft.search!}
          handler={handleChange}
          tag="Search"
          placeholder="Search for product..."
        />
        <Input
          element="select"
          name="statusFilter"
          value={statusFilter}
          handler={(e) => setStatusFilter(e.target.value as "all" | "true" | "false")}
          tag="Order Status"
          selectOptions={[
            { label: "All", value: "all" },
            { label: "Special", value: "true" },
            { label: "Not special", value: "false" },
          ]}
          placeholder="Select order status"
        />
        <Input 
          element="select" 
          placeholder="Select a supplier" 
          tag="Supplier" 
          name="supplierId" 
          value={draft.supplierId!} 
          handler={handleChange} 
          selectOptions={supplierOptions} 
          onFocus={() => setIsFetchSups(true)}
        />
        <Input 
          element="select" 
          placeholder="Select a category" 
          tag="Category" 
          name="categoryId" 
          value={draft.categoryId!} 
          handler={handleChange} 
          selectOptions={categoryOptions} 
          onFocus={() => setIsFetchCats(true)}
        />
        <Input 
          element="select" 
          placeholder="Select a sub-category" 
          tag="Sub-category" 
          name="selectedSubCatID" 
          value={selectedSubCatID} 
          handler={e => setSelectedSubCatID(e.target.value)} 
          selectOptions={subCategoryOptions}
        />
        <Input 
          element="select" 
          placeholder="Select a product type" 
          tag="Product type" 
          name="productTypeId" 
          value={draft.productTypeId!} 
          handler={handleChange} 
          selectOptions={typeOptions}
        />
      </FilterDrawer>

      {selectedProductId && modalType === "view" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedProductId(null)}
          title="Product Details"
        >
          <ViewProduct productId={selectedProductId} />
        </MyModal>
      )}

      {selectedProductId && modalType === "edit" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedProductId(null)}
          title="Edit Product Details"
        >
          <EditProduct
            productId={selectedProductId}
            onClose={() => setSelectedProductId(null)}
          />
        </MyModal>
      )}

      {selectedProductId && modalType === "create-bale" && (
        <MyModal
          isOpen={true}
          onXClose={() => setSelectedProductId(null)}
          onClose={() => {}}
          title="Create bale"
        >
          <BaleForm
            productId={selectedProductId}
            onSuccess={() => setSelectedProductId(null)}
          />
        </MyModal>
      )}

      {converting && (
        <MyModal isOpen onClose={() => {}} onXClose={() => setConverting(null)} title="Move to markup pricing">
          <ConvertToMarkup products={converting} onDone={() => { setConverting(null); setSelected([]); }} />
        </MyModal>
      )}

      {/* Add product Modal */}
      {modalType == "add" && (
        <MyModal
          isOpen={true}
          onClose={() => {}}
          onXClose={() => setModalType(null)}
          title="Add product"
        >
          <AddProduct
            onComplete={() => setModalType(null)}
            onCreated={(product) => {
              setSelectedProductId(product.id)
              setModalType("create-bale")
            }}
          />
        </MyModal>
      )}
    </>
  );
}

export default Products
