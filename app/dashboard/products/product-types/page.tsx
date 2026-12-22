"use client";

import { useDeleteType, useGetProductTypes } from "@/api/product";
import MyModal from "@/components/dashboard/Modal";
import { ParentSubName } from "@/components/products/subcategory/ParentCategoryName";
import AddType from "@/components/products/types/AddType";
import EditType from "@/components/products/types/EditType";
import { ActionDropdown, Button } from "@/components/ui";
import { useConfirm } from "@/components/ui/confirm";
import {
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TablePagination,
  TableRow,
} from "@/components/ui/table/TableWrapper";
import {
  useCanCreate,
  useCanDelete,
  useCanManage,
  useCanUpdate,
  useCanView,
} from "@/hooks/use-can";
import { fmtDate } from "@/lib/format";
import { TypeDetails } from "@/types/types";
import React, { useEffect, useMemo, useState } from "react";
import { RiAddFill } from "react-icons/ri";

const ProductType = () => {
  const { data: types = [], isPending, error } = useGetProductTypes();
  const { mutateAsync: deleteType } = useDeleteType();
  const confirm = useConfirm();

  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  const [addModalOpen, setAddModalOpen] = useState(false);

  const [selectedTypeID, setSelectedTypeID] = useState<
    number | null
  >(null);
  const [selectedCategoryID, setSelectedCategoryID] = useState<number | null>(
    null,
  );
  const [modalType, setModalType] = useState<
    "view" | "edit" | "add-type" | null
  >(null);

  const [query, setQuery] = useState("");
  const filteredData: TypeDetails[] = useMemo(() => {
    if (!query) return types;

    if (!types.length) return [];

    type Row = (typeof types)[number];

    const searchableKeys = (
      Object.keys(types[0]) as (keyof Row)[]
    ).filter((key) => typeof types[0][key] === "string");

    return types.filter((row: Row) =>
      searchableKeys.some((key) =>
        String(row[key]).toLowerCase().includes(query.toLowerCase()),
      ),
    );
  }, [query, types]);

  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = Math.min(startIndex + rowsPerPage, filteredData.length);

  const paginatedData = filteredData.slice(startIndex, endIndex);

  const totalPages = Math.ceil(filteredData.length / rowsPerPage);

  const handleFilter = (value: string) => {
    setQuery(value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (size: number) => {
    setRowsPerPage(size);
    setCurrentPage(1);
  };

  const handleDelete = async (id: number) => {
    const ok = await confirm("Are you sure you want to delete this product type?");
    if (!ok) return;

    await deleteType(id);
  };

  const pageSizeOptions = [
    { label: "25", value: 25 },
    { label: "50", value: 50 },
    { label: "75", value: 75 },
    { label: "100", value: 100 }
  ]

  // Permissions
  const canUpdate = useCanUpdate("catalog");
  const canCreate = useCanCreate("catalog");
  const canDelete = useCanDelete("catalog");
  const canView = useCanView("catalog");

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-2xl font-bold">Types</h3>
        {canCreate && (
          <Button
            primary
            className="flex items-center gap-1"
            onClick={() => setAddModalOpen(true)}
          >
            <RiAddFill className="font-bold" />
            Add Types
          </Button>
        )}
      </div>

      {/* Categories Table */}
      <Table
        aria-label="Sub-Category Table"
        filterable
        onFilter={handleFilter}
        pageSize={rowsPerPage}
        onPageSizeChange={handlePageSizeChange}
      >
        <TableHeader>
          <TableRow>
            <TableColumn>Name</TableColumn>
            <TableColumn>Parent Sub-Category</TableColumn>
            <TableColumn>Created At</TableColumn>
            <TableColumn>Actions</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody isLoading={isPending}>
          {paginatedData.map((type, index) => (
            <TableRow className="bg-(--card)" key={index}>
              <TableCell>{type.name}</TableCell>
              <TableCell>
                <ParentSubName id={type.subCategoryId} />
              </TableCell>
              <TableCell>
                {fmtDate(type.createdAt)}
              </TableCell>
              <TableCell>
                <ActionDropdown
                  actions={[
                    ...(canView
                      ? [
                          {
                            label: "View products",
                            onClick: () => {
                              window.location.href = `/dashboard/products?productTypeId=${type.id}`;
                            },
                          },
                        ]
                      : []),
                    ...(canUpdate
                      ? [
                          {
                            label: "Edit",
                            onClick: () => {
                              setSelectedTypeID(type.id);
                              setModalType("edit");
                            },
                          },
                        ]
                      : []),
                    ...(canDelete
                      ? [
                          {
                            label: "Delete type",
                            onClick: () => {
                              handleDelete(type.id);
                            },
                            danger: true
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
        page={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        onPageSizeChange={handlePageSizeChange}
        pageSizeOptions={pageSizeOptions}
        startIndex={startIndex + 1}
        endIndex={endIndex}
        totalItems={filteredData.length}
        itemLabel="sub-categories"
      />

      {selectedTypeID && modalType === "edit" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedTypeID(null)}
          title="Edit Type"
        >
          <EditType typeId={selectedTypeID} onSuccess={() => setSelectedTypeID(null)} />
        </MyModal>
      )}

      {/* Add category Modal */}
      <MyModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(!addModalOpen)}
        title="Add Product Types"
      >
        <AddType onSuccess={() => setAddModalOpen(false)} />
      </MyModal>
    </>
  );
};

export default ProductType;
