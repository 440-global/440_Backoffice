"use client"
import { AddCategoryForm } from "@/types/types"
import { FormEvent, useState } from "react"
import { Button, FileUpload, Input } from "../../ui"
import { useAddCategory } from "@/api/product"
import { useToast } from "@/components/ui/toast/ToastContext"
import { useQueryClient } from "@tanstack/react-query"
import { getApiError } from "@/lib/api-error"

type Props = {
  onSuccess?: () => void;
};

const emptyForm: AddCategoryForm = {
  name: '',
  priority: '',
  image: null,
  description: '',
};

const AddCategory = ({ onSuccess }: Props) => {
  const [formValues, setFormValues] = useState<AddCategoryForm>(emptyForm);

  const { mutateAsync: addCategory, isPending: isCategoryPending } = useAddCategory();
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const name = formValues.name.trim();
    if (!name) {
      toast({ variant: "danger", title: "Error", description: "Enter a category name", duration: 2000 });
      return;
    }

    // Image upload is not wired yet, so no image is sent.
    const data = [
      {
        name,
        ...(formValues.priority !== '' && formValues.priority != null && { priority: Number(formValues.priority) }),
        description: formValues.description,
      }
    ];

    try {
      await addCategory(data);
      toast({
        variant: "success",
        title: "Success",
        description: "Category added",
        duration: 2000
      });
      setFormValues(emptyForm);
      await queryClient.invalidateQueries({ queryKey: ["category"] });
      onSuccess?.();
    } catch (err) {
      // e.g. 409 "Category with name ... already exists"
      toast({
        variant: "danger",
        title: "Error",
        description: getApiError(err).message,
        duration: 3000
      });
    }
  }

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
          selectOptions={
            [
              { label: "1", value: "1" },
              { label: "2", value: "2" },
              { label: "3", value: "3" },
              { label: "4", value: "4" },
              { label: "5", value: "5" },
            ]
          }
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
        <Button primary isFullWidth className="rounded-xl!" disabled={isCategoryPending}>
          {isCategoryPending ? 'Adding Category...' : 'Add Category' }
        </Button>
      </form>
    </div>
  )
}

export default AddCategory
