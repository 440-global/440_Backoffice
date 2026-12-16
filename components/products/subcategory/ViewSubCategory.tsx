"use client"
import { useGetSubCatProductTypes, useGetSubCat } from '@/api/product'
import MyModal from '@/components/dashboard/Modal'
import { SubCategoryDeets, TypeDetails } from '@/types/types'
import { useState } from 'react'
import { RiAddFill, RiLoader5Fill } from 'react-icons/ri'
import AddType from '../types/AddType'
import { ActionDropdown, Button } from '@/components/ui'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@/components/ui/table/TableWrapper'
import EditType from '../types/EditType'

type Props = {
  categoryId: number
}

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

const ViewSubCategory = ({ categoryId }: Props) => {
  const { data: catTypes, isPending: isTypePending } = useGetSubCatProductTypes(Number(categoryId));
  const { data: cat, isPending: isCatPending } = useGetSubCat(categoryId);
  const [parentCatID, setParentCatID] = useState<number | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedTypeID, setSelectedTypeID] = useState<number | null>(null);

  const subCategory: SubCategoryDeets | undefined = cat;
  const types: TypeDetails[] = catTypes ?? [];

  if (isCatPending || isTypePending) {
    return (
      <div className="flex items-center justify-center py-20">
        <RiLoader5Fill className="animate-spin text-3xl text-(--primary)" />
      </div>
    )
  }

  if (!subCategory) {
    return (
      <div className="py-20 text-center text-sm text-(--muted)">
        Sub category not found.
      </div>
    )
  }

  const details = [
    { label: 'Slug', value: subCategory.subCategoryslug },
    { label: 'Parent category', value: subCategory.category?.name },
    { label: 'Created', value: formatDate(subCategory.createdAt) },
    { label: 'Last updated', value: formatDate(subCategory.updatedAt) },
  ]

  return (
    <div className="space-y-6 overflow-auto">
      {/* Sub category details */}
      <section className="rounded-xl border border-(--table-border) bg-(--card) p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-block rounded-full bg-(--elevated) px-2.5 py-0.5 text-xs font-medium text-(--primary)">
              {subCategory.category?.name}
            </span>
            <h2 className="mt-2 text-xl font-semibold text-(--text-primary)">
              {subCategory.name}
            </h2>
            <p className="mt-1 text-sm text-(--muted)">
              {subCategory.description || 'No description provided.'}
            </p>
          </div>
          {subCategory.category?.status !== undefined && (
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                subCategory.category.status
                  ? 'bg-(--success)/10 text-(--success)'
                  : 'bg-(--danger)/10 text-(--danger)'
              }`}
            >
              {subCategory.category.status ? 'Active' : 'Inactive'}
            </span>
          )}
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3">
          {details.map(({ label, value }) => (
            <div
              key={label}
              className="rounded-lg border border-(--table-border) bg-(--elevated) p-3"
            >
              <dt className="text-xs text-(--muted)">{label}</dt>
              <dd className="mt-1 truncate text-sm font-medium text-(--text)">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Product types */}
      <section className="overflow-hidden rounded-xl border border-(--table-border) bg-(--card)">
        <div className="flex items-center justify-between border-b border-(--table-border) p-4">
          <div>
            <h3 className="text-base font-semibold text-(--text-primary)">
              Product Types
            </h3>
            <p className="text-xs text-(--muted)">
              {types.length} {types.length === 1 ? 'type' : 'types'} under this sub category
            </p>
          </div>
          <Button
            onClick={() => {
              setAddModalOpen(true);
              setParentCatID(subCategory.categoryId);
            }}
            className="bg-(--primary) text-white hover:bg-(--primary-accent)"
          >
            <RiAddFill className="text-lg" />
            Add Type
          </Button>
        </div>

        {types.length === 0 ? (
          <p className="p-10 text-center text-sm text-(--muted)">
            No product types under this sub category yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table className="w-full text-left text-sm">
              <TableHeader>
                <TableRow className="text-xs uppercase tracking-wide text-(--medium-grey)">
                  <TableColumn>#</TableColumn>
                  <TableColumn>Name</TableColumn>
                  <TableColumn>Created</TableColumn>
                  <TableColumn></TableColumn>
                </TableRow>
              </TableHeader>
              <TableBody>
                {types.map((type, index) => (
                  <TableRow
                    key={type.id}
                    className="border-t border-(--table-border) transition-colors hover:bg-(--elevatedHover)"
                  >
                    <TableCell className="px-4 py-3 text-(--muted)">{index + 1}</TableCell>
                    <TableCell className="px-4 py-3 font-medium text-(--text)">{type.name}</TableCell>
                    <TableCell className="px-4 py-3 text-(--medium-grey)">
                      {formatDate(type.createdAt)}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-(--medium-grey)">
                      <ActionDropdown
                        actions={[
                          {
                            label: "Edit",
                            onClick: () => {
                              setSelectedTypeID(type.id);
                              setEditModalOpen(true);
                            },
                          }
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {
        (selectedTypeID && editModalOpen) && (
          <MyModal isOpen={editModalOpen} onClose={() => setEditModalOpen(false)} title="Add Product Type">
            <EditType
              typeId={selectedTypeID}
              onSuccess={() => setEditModalOpen(false)}
            />
          </MyModal>
        )
      }

      {
        parentCatID && addModalOpen && 
        <MyModal isOpen={addModalOpen} onClose={() => setAddModalOpen(false)} title="Add Product Type">
          <AddType
            subCategoryId={categoryId}
            categoryId={parentCatID}
          />
        </MyModal>
      }
    </div>
  )
}

export default ViewSubCategory