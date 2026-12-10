"use client";
import { AddCategoryForm } from "@/types/types";
import { FormEvent, useState } from "react";
import { Button, Input, Switch } from "../../ui";
import { useAddCategory } from "@/api/product";
import { useToast } from "@/components/ui/toast/ToastContext";
import { useNestedForm } from "@/hooks/use-nested-form";

type Props = {
  onSuccess: () => void;
};

const initialValues: AddCategoryForm = {
  name: "",
  description: "",
  status: false,
};

const AddCategory = ({ onSuccess }: Props) => {
  const {formValues, setFormValues, handleChange} = useNestedForm<AddCategoryForm>(initialValues);
  const [categories, setCategories] = useState<AddCategoryForm[]>([]);

  const { mutateAsync: addCategory, isPending: isCategoryPending } =
    useAddCategory();
  const { toast } = useToast();

  // Stage the current form values into the categories array
  const handleAddToList = (e: FormEvent) => {
    e.preventDefault();

    const name = formValues.name.trim();

    if (name === "") {
      toast({
        variant: "warning",
        title: "Empty name field",
        description: "Do not leave the name field empty",
      });
      return;
    }

    const isDuplicate = categories.some(
      (c) => c.name.toLowerCase() === name.toLowerCase(),
    );
    if (isDuplicate) {
      toast({
        variant: "warning",
        title: "Duplicate category",
        description: `"${name}" is already in the list`,
      });
      return;
    }

    setCategories((prev) => [
      ...prev,
      {
        name,
        description: formValues.description?.trim() ?? "",
        status: formValues.status,
      },
    ]);
    setFormValues(initialValues);
  };

  const handleRemove = (index: number) => {
    setCategories((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit the whole array to the endpoint
  const handleSubmitAll = async () => {
    if (categories.length === 0) {
      toast({
        variant: "warning",
        title: "No categories",
        description: "Add at least one category to the list first",
      });
      return;
    }

    try {
      const res = await addCategory(categories);

      if (res.status === 200 || res.status === 201) {
        toast({
          variant: "success",
          title: "Success",
          description:
            categories.length === 1
              ? "Category added"
              : `${categories.length} categories added`,
          duration: 2000,
        });
        setCategories([]);
        setFormValues(initialValues);
        onSuccess();
      } else {
        toast({
          variant: "danger",
          title: "Error",
          description: "Something went wrong",
          duration: 2000,
        });
      }
    } catch {
      toast({
        variant: "danger",
        title: "Error",
        description: "Something went wrong",
        duration: 2000,
      });
    }
  };

  return (
    <div className="pb-20">
      <form onSubmit={handleAddToList}>
        <Input
          input_type="text"
          element="input"
          placeholder="Enter category name"
          tag="Category Name"
          name="name"
          value={formValues.name}
          handler={handleChange}
          required
        />
        <Input
          element="textarea"
          tag="Description"
          placeholder="Enter category description"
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
          className="rounded-xl!"
          disabled={isCategoryPending}
        >
          Add to Category List
        </Button>
      </form>

      {categories.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-medium mb-2">
            Categories to submit ({categories.length})
          </h3>
          <ul className="space-y-2">
            {categories.map((category, index) => (
              <li
                key={`${category.name}-${index}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-(--table-border) p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">
                    {category.name}
                  </p>
                  {category.description && (
                    <p className="text-xs text-gray-500 line-clamp-2">
                      {category.description}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    {category.status ? "Visible" : "Hidden"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  disabled={isCategoryPending}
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
            disabled={isCategoryPending}
            onClick={handleSubmitAll}
          >
            {isCategoryPending
              ? "Submitting..."
              : `Submit ${categories.length} ${
                  categories.length === 1 ? "Category" : "Categories"
                }`}
          </Button>
        </div>
      )}
    </div>
  );
};

export default AddCategory;