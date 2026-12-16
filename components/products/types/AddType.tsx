"use client";

import {
  useCreateType,
  useGetCategories,
  useGetSubCategory,
} from "@/api/product";
import { Button, Input, Switch } from "@/components/ui";
import { useToast } from "@/components/ui/toast/ToastContext";
import { useNestedForm } from "@/hooks/use-nested-form";
import {
  CategoryDetails,
  ProductTypePayload,
  SubCategory,
  Type,
} from "@/types/types";
import { AxiosError } from "axios";
import { FormEvent, useEffect, useState } from "react";

type Props = {
  subCategoryId?: number;
  categoryId?: number;
  onSuccess?: () => void;
};

const defaultValues: ProductTypePayload = {
  name: "",
  categoryId: 0,
  subCategoryId: 0,
  description: "",
  status: false,
};

const AddType = ({ subCategoryId, categoryId, onSuccess }: Props) => {
  const [types, setTypes] = useState<ProductTypePayload[]>([]);
  const [isFetchCats, setIsFetchCats] = useState(false);

  const { formValues, setFormValues, handleChange } =
    useNestedForm<ProductTypePayload>(defaultValues);
  const { toast } = useToast();
  const { mutateAsync: addType, isPending: isTypePending } = useCreateType();
  const { data: cats } = useGetCategories({ enabled: isFetchCats });
  const { data: subCats } = useGetSubCategory(Number(formValues.categoryId));

  useEffect(() => {
    if (subCategoryId && categoryId) {
      setFormValues({
        name: "",
        categoryId: categoryId,
        subCategoryId: subCategoryId,
        description: "",
        status: false,
      });
    }
  }, [subCategoryId, categoryId]);

  // Clear the per-type fields but keep the selected category/sub-category
  const resetTypeFields = () =>
    setFormValues((prev) => ({
      ...defaultValues,
      categoryId: prev.categoryId,
      subCategoryId: prev.subCategoryId,
    }));

  // Stage the current form values into the types array
  const handleAddToList = (e: FormEvent) => {
    e.preventDefault();

    const trimmed = formValues.name.trim();
    const catId = Number(formValues.categoryId);
    const subCatId = Number(formValues.subCategoryId);

    if (trimmed === "") {
      toast({
        variant: "warning",
        title: "Warning",
        description: "Fill in the name field",
        duration: 2000,
      });
      return;
    }

    if (!catId || !subCatId) {
      toast({
        variant: "warning",
        title: "Warning",
        description: "Select a category and sub-category",
        duration: 2000,
      });
      return;
    }

    const isDuplicate = types.some(
      (t) =>
        t.subCategoryId === subCatId &&
        t.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (isDuplicate) {
      toast({
        variant: "warning",
        title: "Duplicate type",
        description: `"${trimmed}" is already in the list`,
        duration: 2000,
      });
      return;
    }

    setTypes((prev) => [
      ...prev,
      {
        name: trimmed,
        categoryId: catId,
        subCategoryId: subCatId,
        description: formValues.description?.trim() ?? "",
        status: !!formValues.status,
      },
    ]);

    resetTypeFields();
  };

  const handleRemove = (index: number) => {
    setTypes((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit the whole array to the endpoint
  const handleSubmitAll = async () => {
    if (types.length === 0) {
      toast({
        variant: "warning",
        title: "No types",
        description: "Add at least one type to the list first",
        duration: 2000,
      });
      return;
    }

    try {
      const res = await addType(types);

      if (res.status === 200 || res.status === 201) {
        toast({
          variant: "success",
          title: "Success",
          description:
            types.length === 1 ? "Type added" : `${types.length} types added`,
          duration: 2000,
        });

        setTypes([]);
        resetTypeFields();
        onSuccess?.();
      } else {
        toast({
          variant: "danger",
          title: "Error",
          description: "Something went wrong",
          duration: 2000,
        });
      }
    } catch (error: unknown) {
      const err = error as AxiosError<{ message: string }>;

      toast({
        variant: "danger",
        title: "Error",
        description:
          err.response?.data?.message || err.message || "Something went wrong",
        duration: 3000,
      });
    }
  };

  const categoryOptions = cats?.map((cat: CategoryDetails) => ({
    label: cat.name,
    value: String(cat.id),
  }));
  const subCategoryOptions = subCats?.map((sub: SubCategory) => ({
    label: sub.name,
    value: String(sub.id),
  }));

  return (
    <div className="pb-20">
      <form onSubmit={handleAddToList}>
        <Input
          input_type="text"
          element="input"
          placeholder="Enter type name"
          tag="Type Name"
          name="name"
          value={formValues.name}
          handler={handleChange}
        />

        {!categoryId && (
          <Input
            element="select"
            placeholder="Select a category"
            tag="Category"
            name="categoryId"
            value={formValues.categoryId}
            handler={handleChange}
            selectOptions={categoryOptions}
            onFocus={() => setIsFetchCats(true)}
            required
          />
        )}

        {!subCategoryId && (
          <Input
            element="select"
            placeholder="Select a sub-category"
            tag="Sub-category"
            name="subCategoryId"
            value={formValues.subCategoryId}
            handler={handleChange}
            selectOptions={subCategoryOptions}
            required
          />
        )}

        <Input
          element="textarea"
          placeholder="Enter description"
          tag="Description"
          name="description"
          value={formValues.description}
          handler={handleChange}
          optional
        />

        <div className="flex items-center justify-between mb-4 py-2">
          <span className="text-sm font-medium">Visibility</span>
          <Switch
            label="Visibility"
            checked={formValues.status!}
            onChange={(v) => setFormValues((prev) => ({ ...prev, status: v }))}
          />
        </div>

        <Button primary className="rounded-xl!" disabled={isTypePending}>
          Add to Type List
        </Button>
      </form>

      {types.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-medium mb-2">
            Types to submit ({types.length})
          </h3>
          <ul className="space-y-2">
            {types.map((type, index) => (
              <li
                key={`${type.name}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-(--table-border) p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{type.name}</p>
                  {type.description && (
                    <p className="truncate text-xs text-gray-500">{type.description}</p>
                  )}
                  <p className="text-xs text-gray-500">
                    {type.status ? "Visible" : "Hidden"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  disabled={isTypePending}
                  className="text-xs text-red-500 hover:underline shrink-0"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <Button
            primary
            isFullWidth
            type="button"
            className="rounded-xl! mt-4"
            disabled={isTypePending}
            onClick={handleSubmitAll}
          >
            {isTypePending
              ? "Submitting..."
              : `Submit ${types.length} ${types.length === 1 ? "Type" : "Types"}`}
          </Button>
        </div>
      )}
    </div>
  );
};

export default AddType;
