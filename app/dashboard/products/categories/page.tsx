"use client";

import { useGetCategories } from "@/api/product";
import MyModal from "@/components/dashboard/Modal";
import AddCategory from "@/components/products/category/AddCategory";
import EditCategory from "@/components/products/category/EditCategory";
import ViewCategory from "@/components/products/category/ViewCategory";
import { ActionDropdown, Button } from "@/components/ui";
import CopyButton from "@/components/ui/copy_button";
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
import { CategoryDetails } from "@/types/types";
import React, { useEffect, useMemo, useState } from "react";
import { RiAddFill } from "react-icons/ri";

const Categories = () => {
  // Fetching the categorys data
  const {
    data: getCategories = [],
    isPending: isGetCategoriesLoading,
    error,
  } = useGetCategories();

  useEffect(() => {
    console.log(getCategories);
  }, [getCategories]);

  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const [addModalOpen, setAddModalOpen] = useState(false);

  const [selectedCategoryID, setSelectedCategoryID] = useState<number | null>(
    null,
  );
  const [modalType, setModalType] = useState<"view" | "edit" | null>(null);

  const [query, setQuery] = useState("");
  const filteredData: CategoryDetails[] = useMemo(() => {
    if (!query) return getCategories;

    if (!getCategories.length) return [];

    type Row = (typeof getCategories)[number];

    const searchableKeys = (
      Object.keys(getCategories[0]) as (keyof Row)[]
    ).filter((key) => typeof getCategories[0][key] === "string");

    return getCategories.filter((row: Row) =>
      searchableKeys.some((key) =>
        String(row[key]).toLowerCase().includes(query.toLowerCase()),
      ),
    );
  }, [query, getCategories]);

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

  // Permissions
  const canView = useCanView("catalog");
  const canUpdate = useCanUpdate("catalog");
  const canCreate = useCanCreate("catalog");
  const canDelete = useCanDelete("catalog");
  const canManage = useCanManage("catalog");

  return (
    <>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-2xl font-bold">Categories</h3>
        {canCreate && (
          <Button
            primary
            className="flex items-center gap-1"
            onClick={() => setAddModalOpen(true)}
          >
            <RiAddFill className="font-bold" />
            Add Category
          </Button>
        )}
      </div>

      {/* Categories Table */}
      <Table
        aria-label="category Table"
        filterable
        onFilter={handleFilter}
        pageSize={rowsPerPage}
        onPageSizeChange={handlePageSizeChange}
      >
        <TableHeader>
          <TableRow>
            <TableColumn>Name</TableColumn>
            <TableColumn>Category Slug</TableColumn>
            <TableColumn>Visibility</TableColumn>
            <TableColumn>Actions</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody isLoading={isGetCategoriesLoading}>
          {paginatedData.map((category, index) => (
            <TableRow className="bg-(--card)" key={index}>
              <TableCell>{category.name}</TableCell>
              <TableCell>
                {category.categorySlug == null ? (
                  <span className="text-(--muted)">No slug</span>
                ) : (
                  category.categorySlug
                )}
              </TableCell>
              <TableCell>
                {category.status == true ? (
                  <span className="text-xs py-1 px-2 font-semibold rounded-full bg-green-200 text-green-600">
                    Not Hidden
                  </span>
                ) : (
                  <span className="text-xs py-1 px-2 font-semibold rounded-full bg-red-200 text-red-500">
                    Hidden
                  </span>
                )}
              </TableCell>
              <TableCell>
                <ActionDropdown
                  actions={[
                    ...(canView
                      ? [
                          {
                            label: "View",
                            onClick: () => {
                              setSelectedCategoryID(category.id);
                              setModalType("view");
                            },
                          },
                          {
                            label: "View products",
                            onClick: () => {
                              window.location.href = `/dashboard/products?categoryId=${category.id}`;
                            },
                          }
                        ]
                      : []),
                    ...(canUpdate
                      ? [
                          {
                            label: "Edit",
                            onClick: () => {
                              setSelectedCategoryID(category.id);
                              setModalType("edit");
                            },
                          },
                        ]
                      : []),
                  ]}
                >
                  <CopyButton
                    type="link"
                    value={`https://shop.4401.live/category/${category.categorySlug}`}
                    label="Copy category link"
                    showLabel
                  />
                </ActionDropdown>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <TablePagination
        page={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        startIndex={startIndex + 1}
        endIndex={endIndex}
        totalItems={filteredData.length}
        itemLabel="categories"
      />

      {selectedCategoryID && modalType === "view" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedCategoryID(null)}
          title="Category Details"
        >
          <ViewCategory categoryId={selectedCategoryID} />
        </MyModal>
      )}

      {selectedCategoryID && modalType === "edit" && (
        <MyModal
          isOpen={true}
          onClose={() => setSelectedCategoryID(null)}
          title="Edit Category"
        >
          <EditCategory
            categoryId={selectedCategoryID}
            onSuccess={() => setSelectedCategoryID(null)}
          />
        </MyModal>
      )}

      {/* Add category Modal */}
      <MyModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(!addModalOpen)}
        title="Add Category"
      >
        <AddCategory onSuccess={() => setAddModalOpen(false)} />
      </MyModal>
    </>
  );
};

export default Categories;
