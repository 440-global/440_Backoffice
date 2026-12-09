"use client"
import { AddCategoryForm, CategoryDetails } from "@/types/types"
import { FormEvent, useState } from "react"
import { Button, FileUpload, Input } from "../../ui"
import { useUpdateCategory } from "@/api/product"
import { useToast } from "@/components/ui/toast/ToastContext"
import { useQueryClient } from "@tanstack/react-query"
import { getApiError } from "@/lib/api-error"

type Props = {
  category: CategoryDetails
  onSuccess?: () => void
}

const EditCategory = ({ category, onSuccess }: Props) => {
  const [formValues, setFormValues] = useState<AddCategoryForm>({
    name: category.name ?? '',
    priority: category.priority != null ? String(category.priority) : '',
    image: null,
    description: category.description ?? '',
  })

  const { mutateAsync: updateCategory, isPending } = useUpdateCategory(category.id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;

    setFormValues(prevData => ({
      ...prevData,
      [name]: value,
    }));
  };

  const options = ["0", "1", "2", "3", "4", "5"].map(num => ({label: num, value: num}));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const name = formValues.name.trim();
    if (!name) {
      toast({ variant: "danger", title: "Error", description: "Enter a category name", duration: 2000 });
      return;
    }

    // Image upload is not wired yet, so the image is left unchanged.
    try {
      await updateCategory({
        name,
        ...(formValues.priority !== '' && formValues.priority != null && { priority: Number(formValues.priority) }),
        description: formValues.description,
      });
      toast({ variant: "success", title: "Success", description: "Category updated", duration: 2000 });
      await queryClient.invalidateQueries({ queryKey: ["category"] });
      onSuccess?.();
    } catch (err) {
      toast({ variant: "danger", title: "Error", description: getApiError(err).message, duration: 3000 });
    }
  };

  return (
    <div className="pb-20">
      <form onSubmit={handleSubmit}>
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
          element="select"
          placeholder="Select Priority"
          tag="Priority"
          name="priority"
          value={formValues.priority!}
          handler={handleChange}
          helperText="Higher numbers show first."
          selectOptions={options}
        />
        <FileUpload
          label="Category Image"
          name="image"
          fileType="image"
          maxSizeMB={3}
          onFilesChange={(files) => setFormValues({ ...formValues, image: files[0] })}
        />
        <Input
          element="textarea"
          tag="Description"
          placeholder="Enter category description"
          name="description"
          value={formValues.description}
          handler={handleChange}
        />
        <Button primary isFullWidth className="rounded-xl!" disabled={isPending}>
          {isPending ? 'Saving...' : 'Edit Category'}
        </Button>
      </form>
    </div>
  )
}

export default EditCategory
