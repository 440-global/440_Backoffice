"use client";

import {
  useGetCategories,
  useGetProductType,
  useGetSubCategory,
  useUpdateType,
} from "@/api/product";
import { Button, Input, Switch } from "@/components/ui";
import { useToast } from "@/components/ui/toast/ToastContext";
import { useNestedForm } from "@/hooks/use-nested-form";
import {
  CategoryDetails,
  ProductTypePayload,
  SubCategory,
} from "@/types/types";
import { AxiosError } from "axios";
import { FormEvent } from "react";
import { RiLoader5Fill } from "react-icons/ri";

type Props = {
  typeId: number;
  onSuccess?: () => void;
};

type ProductType = NonNullable<ReturnType<typeof useGetProductType>["data"]>;

type FormProps = {
  typeId: number;
  type: ProductType;
  categories: CategoryDetails[];
  onSuccess?: () => void;
};

/* ---------- Wrapper: fetching + loading/error states only ---------- */

const EditType = ({ typeId, onSuccess }: Props) => {
  const { data: type, isPending: isTypeLoading, isError } =
    useGetProductType(typeId);
  const { data: categories = [], isPending: isCategoriesLoading } =
    useGetCategories({ enabled: true });

  if (isTypeLoading || isCategoriesLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <RiLoader5Fill className="animate-spin text-3xl text-(--primary)" />
      </div>
    );
  }

  if (isError || !type) {
    return (
      <p className="py-10 text-center text-sm text-(--muted)">
        Could not load this type.
      </p>
    );
  }

  return (
    <EditTypeForm
      key={typeId} // remount with fresh state if a different type is opened
      typeId={typeId}
      type={type}
      categories={categories}
      onSuccess={onSuccess}
    />
  );
};

/* ---------- Form: only mounts once the data is ready ---------- */

const EditTypeForm = ({ typeId, type, categories, onSuccess }: FormProps) => {
  const { mutateAsync: updateType, isPending: isUpdating } =
    useUpdateType(typeId);
  const { toast } = useToast();

  // Initial values come straight from the fetched type, so no effect is needed
  const { formValues, setFormValues, handleChange } =
    useNestedForm<ProductTypePayload>({
      name: type.name ?? "",
      categoryId: type.categoryId,
      subCategoryId: type.subCategoryId,
      description: type.description ?? "",
      status: !!type.status,
    });

  // Depends on the currently selected category, so it stays in the form
  const { data: subCats } = useGetSubCategory(Number(formValues.categoryId));

  // Changing the category invalidates the previously selected sub-category
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = Number(e.target.value);
    setFormValues((prev) => ({
      ...prev,
      categoryId: value,
      subCategoryId: 0,
    }));
  };

  const isUnchanged =
    formValues.name.trim() === (type.name ?? "") &&
    Number(formValues.categoryId) === type.categoryId &&
    Number(formValues.subCategoryId) === type.subCategoryId &&
    (formValues.description?.trim() ?? "") === (type.description ?? "") &&
    !!formValues.status === !!type.status;

  const handleSubmit = async (e: FormEvent) => {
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

    if (isUnchanged) {
      toast({
        variant: "warning",
        title: "No changes",
        description: "Change something before saving",
        duration: 2000,
      });
      return;
    }

    try {
      const res = await updateType({
        name: trimmed,
        categoryId: catId,
        subCategoryId: subCatId,
        description: formValues.description?.trim() ?? "",
        status: !!formValues.status,
      });

      if (res.status === 200 || res.status === 201) {
        toast({
          variant: "success",
          title: "Success",
          description: "Type updated",
          duration: 2000,
        });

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

  const categoryOptions = categories.map((cat: CategoryDetails) => ({
    label: cat.name,
    value: String(cat.id),
  }));
  const subCategoryOptions = subCats?.map((sub: SubCategory) => ({
    label: sub.name,
    value: String(sub.id),
  }));

  return (
    <div className="pb-8">
      <form onSubmit={handleSubmit}>
        <Input
          input_type="text"
          element="input"
          placeholder="Enter type name"
          tag="Type Name"
          name="name"
          value={formValues.name}
          handler={handleChange}
        />

        <Input
          element="select"
          placeholder="Select a category"
          tag="Category"
          name="categoryId"
          value={formValues.categoryId}
          handler={handleCategoryChange}
          selectOptions={categoryOptions}
          required
        />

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
            checked={!!formValues.status}
            onChange={(v) => setFormValues((prev) => ({ ...prev, status: v }))}
          />
        </div>

        <Button
          primary
          isFullWidth
          className="rounded-xl!"
          disabled={isUpdating || isUnchanged}
        >
          {isUpdating ? "Saving..." : "Save Changes"}
        </Button>
      </form>
    </div>
  );
};

export default EditType;