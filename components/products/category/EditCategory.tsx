"use client";
import { AddCategoryForm, AddMarketForm, CategoryDetails } from "@/types/types";
import { FormEvent, useEffect, useState } from "react";
import { Button, FileUpload, Input, Switch } from "../../ui";
import { useGetCategory, useUpdateCategory } from "@/api/product";
import { useNestedForm } from "@/hooks/use-nested-form";
import { RiErrorWarningFill, RiLoader5Line } from "react-icons/ri";
import { useToast } from "@/components/ui/toast/ToastContext";
import { AxiosError } from "axios";

type Props = {
  categoryId: number;
  onSuccess: () => void;
};

const defaultValues: AddCategoryForm = {
  name: "",
  description: "",
};

const EditCategory = ({ categoryId, onSuccess }: Props) => {
  const {
    data: category,
    isPending: categoryPending,
    error: categoryError,
  } = useGetCategory(categoryId);
  const { mutateAsync: updateCategory, isPending: updatePending, error: updateError } = useUpdateCategory(categoryId);
  const { toast } = useToast();

  const { formValues, setFormValues, handleChange } =
    useNestedForm<AddCategoryForm>(defaultValues);

  useEffect(() => {
    if (category) {
      setFormValues({
        name: category.name ?? "",
        description: category.description ?? "",
        status: category.status ?? false
      });
    }
  }, [category]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if(formValues.name == '') {
      toast({
        variant: 'warning',
        title: 'Empty name field',
        description: 'Do not leave the name field empty'
      });
      return;
    }

    try {
      const res = await updateCategory(formValues);

      if(res.status == 200 || res.status == 201) {
        toast({
          variant: 'success',
          title: 'Success',
          description: 'Category updated'
        });
        onSuccess();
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

  return (
    <>
      {categoryPending ? (
        <div className="h-full flex justify-center items-center">
          <RiLoader5Line className="animate-spin text-(--primary)" size={60} />
        </div>
      ) : categoryError ? (
        <div className="h-full flex flex-col gap-2 justify-center items-center">
          <RiErrorWarningFill className="text-red-500" size={60} />
          <p>Could not load this category.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <Input
            input_type="text"
            element="input"
            placeholder="Enter market name"
            tag="Category Name"
            name="name"
            value={formValues.name}
            handler={handleChange}
            required
          />
          <Input
            element="textarea"
            tag="Description"
            placeholder="Enter market description"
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
          <Button primary isFullWidth className="rounded-xl!" disabled={updatePending}>
            Edit Category
          </Button>
        </form>
      )}
    </>
  );
};

export default EditCategory;
